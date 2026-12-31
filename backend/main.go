package main

import (
	"context"
	"database/sql"
	_ "embed"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"sync/atomic"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/redis/go-redis/v9"
)

//go:embed migrations/001.sql
var schema string

//go:embed migrations/002.sql
var supplementalSchema string

type app struct {
	recoverySlots chan struct{}
	db            *sql.DB
	redis         *redis.Client
	rabbit        string
	secret        []byte
	origins       map[string]bool
	secure        bool
	brokerReady   atomic.Bool
}

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func main() {
	if err := run(); err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGTERM, os.Interrupt)
	defer stop()
	secret := os.Getenv("JWT_SECRET")
	production := env("APP_ENV", "development") == "production"
	if len(secret) < 32 || (production && strings.HasPrefix(secret, "development-")) {
		return errors.New("configure a distinct JWT_SECRET of at least 32 bytes")
	}
	db, err := sql.Open("pgx", os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer db.Close()
	db.SetMaxOpenConns(20)
	db.SetMaxIdleConns(8)
	db.SetConnMaxLifetime(30 * time.Minute)
	cache := redis.NewClient(&redis.Options{Addr: env("REDIS_ADDR", "redis:6379"), Password: os.Getenv("REDIS_PASSWORD"), DialTimeout: 500 * time.Millisecond, ReadTimeout: 500 * time.Millisecond, WriteTimeout: 500 * time.Millisecond, MaxRetries: -1})
	defer cache.Close()
	a := &app{db: db, redis: cache, rabbit: os.Getenv("RABBITMQ_URL"), secret: []byte(secret), secure: production, origins: map[string]bool{}, recoverySlots: make(chan struct{}, 8)}
	for _, origin := range strings.Split(env("APP_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"), ",") {
		a.origins[strings.TrimSpace(origin)] = true
	}
	boot, cancel := context.WithTimeout(ctx, 20*time.Second)
	defer cancel()
	tx, err := db.BeginTx(boot, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err = tx.ExecContext(boot, "SELECT pg_advisory_xact_lock(810422)"); err != nil {
		return err
	}
	if _, err = tx.ExecContext(boot, schema+"\n"+supplementalSchema); err != nil {
		return err
	}
	if err = tx.Commit(); err != nil {
		return err
	}
	if err := a.seed(boot); err != nil {
		return err
	}
	go a.events(ctx)
	server := &http.Server{Addr: env("API_ADDR", ":8090"), Handler: a.router(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 20 * time.Second, IdleTimeout: 60 * time.Second}
	done := make(chan error, 1)
	go func() { done <- server.ListenAndServe() }()
	select {
	case err := <-done:
		return err
	case <-ctx.Done():
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return server.Shutdown(shutdown)
	}
}

func (a *app) router() *gin.Engine {
	r := gin.New()
	_ = r.SetTrustedProxies(nil)
	r.Use(gin.Logger(), gin.CustomRecovery(func(c *gin.Context, recovered any) {
		slog.Error("request panic", "path", c.FullPath())
		fail(c, 500, "internal_error")
	}))
	r.Use(func(c *gin.Context) {
		method, origin := c.Request.Method, c.GetHeader("Origin")
		if origin != "" && a.origins[origin] {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Credentials", "true")
			c.Header("Access-Control-Allow-Headers", "Content-Type, X-Vafa-CSRF, Idempotency-Key")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		}
		if method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		if method != "GET" && method != "HEAD" && (!a.origins[origin] || c.GetHeader("X-Vafa-CSRF") != "1") {
			fail(c, 403, "csrf")
			return
		}
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 256<<10)
		c.Next()
	})
	r.GET("/health/live", func(c *gin.Context) { c.JSON(200, gin.H{"status": "ok"}) })
	r.GET("/health/ready", func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c.Request.Context(), time.Second)
		defer cancel()
		db := a.db.PingContext(ctx) == nil
		cache := a.redis.Ping(ctx).Err() == nil
		broker := a.brokerReady.Load()
		status := 200
		if !db || !cache || !broker {
			status = 503
		}
		c.JSON(status, gin.H{"postgres": db, "redis": cache, "rabbitmq": broker})
	})
	v := r.Group("/api/v1")
	v.GET("/products", a.catalog)
	v.POST("/auth/register", a.limit, a.register)
	v.POST("/auth/login", a.limit, a.login)
	v.POST("/auth/refresh", a.refresh)
	v.POST("/auth/forgot-password", a.limit, a.forgotPassword)
	v.POST("/auth/reset-password", a.limit, a.resetPassword)
	v.GET("/payments/zarinpal/callback", a.paymentCallback)
	account := v.Group("", a.auth)
	account.POST("/auth/logout", a.logout)
	account.GET("/purchase-eligibility", a.purchaseAge, func(c *gin.Context){c.JSON(200,gin.H{"eligible":true})})
 account.GET("/me", func(c *gin.Context) { a.query(c,`SELECT jsonb_build_object('id',id,'name',name,'email',email,'phone',phone,'role',role,'birth_date',birth_date) FROM users WHERE id=$1`,current(c).ID) })
	account.PATCH("/me", a.profile)
	account.PUT("/me/password", a.limit, a.password)
	a.customerRoutes(account)
	account.POST("/orders/:id/payment", a.purchaseAge,a.startPayment)
	admin := account.Group("/admin", a.roles("seller", "admin"))
	a.adminRoutes(admin)
	return r
}

func fail(c *gin.Context, status int, code string) {
	c.AbortWithStatusJSON(status, gin.H{"error": code})
}

func databaseError(c *gin.Context, err error) {
	var pg *pgconn.PgError
	switch {
	case errors.Is(err, sql.ErrNoRows):
		fail(c, 404, "not_found")
	case errors.As(err, &pg) && pg.Code == "23505":
		fail(c, 409, "duplicate")
	case pg != nil && (pg.Code == "23503" || pg.Code == "23514"):
		fail(c, 400, "invalid_data")
	default:
		slog.Error("database request failed", "route", c.FullPath(), "error", err)
		fail(c, 500, "internal_error")
	}
}

func (a *app) query(c *gin.Context, query string, args ...any) {
	var data []byte
	if err := a.db.QueryRowContext(c.Request.Context(), query, args...).Scan(&data); err != nil {
		databaseError(c, err)
		return
	}
	c.Data(200, "application/json", data)
}

func (a *app) cached(c *gin.Context, key, query string, args ...any) {
	ctx := c.Request.Context()
	// Read the committed generation from PostgreSQL so a Redis outage cannot
	// resurrect an entry after an unsuccessful cache invalidation.
	generationKey := key
	secondary := ""
	if strings.HasPrefix(key, "vafa:cart:") {
		secondary = "vafa:catalog"
	}
	if strings.HasPrefix(key, "vafa:analytics:") {
		generationKey = "vafa:analytics"
		secondary = "vafa:catalog"
	}
	var version, relatedVersion int64
	err := a.db.QueryRowContext(ctx, `SELECT
   coalesce((SELECT version FROM cache_versions WHERE key=$1),0),
   coalesce((SELECT version FROM cache_versions WHERE key=$2),0)`, generationKey, secondary).Scan(&version, &relatedVersion)
	if err != nil {
		databaseError(c, err)
		return
	}
	key = fmt.Sprintf("%s:%d:%d", key, version, relatedVersion)
	if value, err := a.redis.Get(ctx, key).Bytes(); err == nil {
		c.Data(200, "application/json", value)
		return
	}
	var value []byte
	if err := a.db.QueryRowContext(ctx, query, args...).Scan(&value); err != nil {
		databaseError(c, err)
		return
	}
	a.redis.Set(ctx, key, value, 15*time.Second)
	c.Data(200, "application/json", value)
}
