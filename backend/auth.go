package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"fmt"
	"net/http"
	"net/mail"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

type user struct {
	ID    int64  `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
	Phone string `json:"phone"`
	Role  string `json:"role"`
}

type credentials struct {
	Email    string `json:"email" binding:"required,max=254"`
	Password string `json:"password" binding:"required,max=72"`
	Remember bool   `json:"remember"`
}
type registration struct {
 BirthDate string `json:"birth_date" binding:"required"`
	credentials
	Name    string `json:"name" binding:"required,max=120"`
	Phone   string `json:"phone" binding:"max=40"`
	Confirm string `json:"confirm" binding:"required,eqfield=Password"`
}

var missingHash, _ = bcrypt.GenerateFromPassword([]byte("invalid-account-placeholder"), bcrypt.DefaultCost)

func (a *app) seed(ctx context.Context) error {
	username, password := os.Getenv("ADMIN_USERNAME"), os.Getenv("ADMIN_PASSWORD")
	if username == "" && password == "" {
		return nil
	}
	if username == "" || len(password) == 0 || len(password) > 72 || (a.secure && (len(password) < 16 || strings.EqualFold(password, username))) {
		return errors.New("invalid administrator seed credentials")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	_, err = a.db.ExecContext(ctx, "INSERT INTO users(username,email,name,password_hash,role) VALUES($1,$2,'مدیر وفا',$3,'admin') ON CONFLICT(username) DO NOTHING", username, env("ADMIN_EMAIL", "admin@vafa.test"), string(hash))
	return err
}

func (a *app) limit(c *gin.Context) {
	ctx := c.Request.Context()
	key := "vafa:rate:" + c.FullPath() + ":" + c.ClientIP()
	count, err := a.redis.Eval(ctx, `local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n`, []string{key}).Int()
	if err != nil {
		fail(c, 503, "auth_unavailable")
		return
	}
	if count > 25 {
		c.Header("Retry-After", "60")
		fail(c, 429, "rate_limited")
		return
	}
	c.Next()
}

func (a *app) register(c *gin.Context) {
	var in registration
	if c.ShouldBindJSON(&in) != nil || len(in.Password) < 10 || len(in.Password) > 72 || strings.TrimSpace(in.Name) == "" {
		fail(c, 400, "invalid_registration")
		return
	}
	dob, dateErr := time.Parse("2006-01-02", in.BirthDate)
 if dateErr != nil || dob.After(time.Now().UTC()) || dob.Year()<1900 {fail(c,400,"invalid_birth_date");return}
 in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	address, err := mail.ParseAddress(in.Email)
	if err != nil || address.Address != in.Email {
		fail(c, 400, "invalid_email")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		fail(c, 400, "invalid_password")
		return
	}
	var u user
	err = a.db.QueryRowContext(c.Request.Context(), `INSERT INTO users(email,name,phone,password_hash,birth_date) VALUES($1,$2,$3,$4,$5) RETURNING id,name,email,phone,role`, in.Email, strings.TrimSpace(in.Name), in.Phone, string(hash),in.BirthDate).Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role)
	if err != nil {
		databaseError(c, err)
		return
	}
	a.newSession(c, u, in.Remember, 201)
}

func (a *app) login(c *gin.Context) {
	var in credentials
	if c.ShouldBindJSON(&in) != nil || len(in.Password) > 72 {
		fail(c, 400, "invalid_credentials")
		return
	}
	var u user
	var hash string
	err := a.db.QueryRowContext(c.Request.Context(), "SELECT id,name,email,phone,role,password_hash FROM users WHERE email=$1 OR username=$1", strings.ToLower(strings.TrimSpace(in.Email))).Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role, &hash)
	if errors.Is(err, sql.ErrNoRows) {
		hash = string(missingHash)
	} else if err != nil {
		databaseError(c, err)
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(in.Password)) != nil || u.ID == 0 {
		fail(c, 401, "invalid_credentials")
		return
	}
	a.newSession(c, u, in.Remember, 200)
}

func makeSecret() (string, []byte) {
	raw := base64.RawURLEncoding.EncodeToString(randBytes(32))
	sum := sha256.Sum256([]byte(raw))
	return raw, sum[:]
}

func randBytes(n int) []byte {
	buffer := make([]byte, n)
	rand.Read(buffer)
	return buffer
}

func (a *app) newSession(c *gin.Context, u user, remember bool, status int) {
	duration := 24 * time.Hour
	if remember {
		duration = 30 * 24 * time.Hour
	}
	expires := time.Now().Add(duration)
	raw, digest := makeSecret()
	var sid string
	if err := a.db.QueryRowContext(c.Request.Context(), `INSERT INTO refresh_tokens(id,user_id,digest,expires_at,remembered) VALUES(gen_random_uuid(),$1,$2,$3,$4) RETURNING id`, u.ID, digest, expires, remember).Scan(&sid); err != nil {
		databaseError(c, err)
		return
	}
	a.issue(c, u, sid, raw, expires, remember, status)
}

func (a *app) cookie(c *gin.Context, name, value string, age int) {
	http.SetCookie(c.Writer, &http.Cookie{Name: name, Value: value, Path: "/api/v1", MaxAge: age, HttpOnly: true, Secure: a.secure, SameSite: http.SameSiteLaxMode})
}

func (a *app) issue(c *gin.Context, u user, sid, raw string, expires time.Time, remember bool, status int) {
	now := time.Now()
	ttl := 5 * time.Minute
	claims := jwt.RegisteredClaims{Issuer: "vafa", Subject: strconv.FormatInt(u.ID, 10), ID: sid, IssuedAt: jwt.NewNumericDate(now), ExpiresAt: jwt.NewNumericDate(now.Add(ttl))}
	signed, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(a.secret)
	if err != nil {
		fail(c, 500, "internal_error")
		return
	}
	age, refreshAge := 0, 0
	if remember {
		age = int(ttl.Seconds())
		refreshAge = max(1, int(time.Until(expires).Seconds()))
	}
	a.cookie(c, "vafa_access", signed, age)
	a.cookie(c, "vafa_refresh", sid+"."+raw, refreshAge)
	c.Header("Cache-Control", "no-store")
	c.JSON(status, u)
}

func (a *app) refresh(c *gin.Context) {
	value, _ := c.Cookie("vafa_refresh")
	sid, raw, ok := strings.Cut(value, ".")
	if !ok || len(sid) != 36 || len(raw) != 43 {
		fail(c, 401, "session_expired")
		return
	}
	old := sha256.Sum256([]byte(raw))
	next, digest := makeSecret()
	var u user
	var expires time.Time
	var remember bool
	err := a.db.QueryRowContext(c.Request.Context(), `UPDATE refresh_tokens t SET digest=$1 FROM users u WHERE t.id::text=$2 AND t.digest=$3 AND t.expires_at>now() AND u.id=t.user_id RETURNING u.id,u.name,u.email,u.phone,u.role,t.expires_at,t.remembered`, digest, sid, old[:]).Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role, &expires, &remember)
	if errors.Is(err, sql.ErrNoRows) {
		fail(c, 401, "session_expired")
		return
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	a.issue(c, u, sid, next, expires, remember, 200)
}

func (a *app) auth(c *gin.Context) {
	value, _ := c.Cookie("vafa_access")
	claims := &jwt.RegisteredClaims{}
	token, err := jwt.ParseWithClaims(value, claims, func(*jwt.Token) (any, error) { return a.secret, nil }, jwt.WithValidMethods([]string{"HS256"}), jwt.WithIssuer("vafa"), jwt.WithExpirationRequired())
	if err != nil || !token.Valid {
		fail(c, 401, "session_expired")
		return
	}
	id, err := strconv.ParseInt(claims.Subject, 10, 64)
	if err != nil {
		fail(c, 401, "session_expired")
		return
	}
	var u user
	err = a.db.QueryRowContext(c.Request.Context(), `SELECT u.id,u.name,u.email,u.phone,u.role FROM users u JOIN refresh_tokens t ON t.user_id=u.id WHERE u.id=$1 AND t.id=$2 AND t.expires_at>now()`, id, claims.ID).Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role)
	if errors.Is(err, sql.ErrNoRows) {
		fail(c, 401, "session_expired")
		return
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Header("Cache-Control", "no-store")
	c.Set("user", u)
	c.Set("session", claims.ID)
	c.Next()
}

func current(c *gin.Context) user { return c.MustGet("user").(user) }

func (a *app) roles(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		for _, role := range roles {
			if current(c).Role == role {
				c.Next()
				return
			}
		}
		fail(c, 403, "forbidden")
	}
}

func (a *app) logout(c *gin.Context) {
	if _, err := a.db.ExecContext(c.Request.Context(), "DELETE FROM refresh_tokens WHERE id=$1", c.MustGet("session")); err != nil {
		databaseError(c, err)
		return
	}
	a.cookie(c, "vafa_access", "", -1)
	a.cookie(c, "vafa_refresh", "", -1)
	c.Status(204)
}

func (a *app) profile(c *gin.Context) {
	var in struct {
 BirthDate string `json:"birth_date"`
		Name  string `json:"name" binding:"required,max=120"`
		Phone string `json:"phone" binding:"max=40"`
	}
	if c.ShouldBindJSON(&in) != nil || strings.TrimSpace(in.Name) == "" {
		fail(c, 400, "invalid_data")
		return
	}
	if in.BirthDate!="" {d,err:=time.Parse("2006-01-02",in.BirthDate); if err!=nil||d.After(time.Now().UTC())||d.Year()<1900 {fail(c,400,"invalid_birth_date");return}}
 a.query(c, `UPDATE users SET birth_date=coalesce(birth_date,NULLIF($4,'')::date),name=$1,phone=$2 WHERE id=$3 RETURNING jsonb_build_object('id',id,'name',name,'email',email,'phone',phone,'role',role,'birth_date',birth_date)`, strings.TrimSpace(in.Name), in.Phone, current(c).ID,in.BirthDate)
}

func (a *app) password(c *gin.Context) {
	var in struct {
		Previous string `json:"previous" binding:"required,max=72"`
		Password string `json:"password" binding:"required,min=10,max=72"`
	}
	if c.ShouldBindJSON(&in) != nil || len(in.Password) > 72 {
		fail(c, 400, "invalid_password")
		return
	}
	ctx := c.Request.Context()
	u := current(c)
	var old string
	if err := a.db.QueryRowContext(ctx, "SELECT password_hash FROM users WHERE id=$1", u.ID).Scan(&old); err != nil {
		databaseError(c, err)
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(old), []byte(in.Previous)) != nil {
		fail(c, 401, "invalid_credentials")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(in.Password), bcrypt.DefaultCost)
	if err != nil {
		fail(c, 400, "invalid_password")
		return
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	result, err := tx.ExecContext(ctx, "UPDATE users SET password_hash=$1 WHERE id=$2 AND password_hash=$3", string(hash), u.ID, old)
	if err != nil {
		databaseError(c, err)
		return
	}
	if n, _ := result.RowsAffected(); n != 1 {
		fail(c, 409, "password_changed")
		return
	}
	if _, err = tx.ExecContext(ctx, "DELETE FROM refresh_tokens WHERE user_id=$1", u.ID); err != nil {
		databaseError(c, err)
		return
	}
	if err = tx.Commit(); err != nil {
		databaseError(c, err)
		return
	}
	a.cookie(c, "vafa_access", "", -1)
	a.cookie(c, "vafa_refresh", "", -1)
	c.Status(204)
}

func userKey(name string, id int64) string { return fmt.Sprintf("vafa:%s:%d", name, id) }
