package main

import (
	"context"
	"crypto/sha256"
	"crypto/tls"
	"database/sql"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/mail"
	"net/smtp"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

func (a *app) forgotPassword(c *gin.Context) {
	var input struct {
		Email string `json:"email" binding:"required,email,max=254"`
	}
	if c.ShouldBindJSON(&input) != nil {
		fail(c, 400, "invalid_email")
		return
	}
	origin := os.Getenv("APP_PUBLIC_URL")
	address := os.Getenv("SMTP_ADDR")
	sender := os.Getenv("SMTP_FROM")
	if !a.origins[origin] || address == "" || sender == "" {
		fail(c, 503, "recovery_unavailable")
		return
	}
	select {
	case a.recoverySlots <- struct{}{}:
	default:
		fail(c, 503, "recovery_unavailable")
		return
	}
	email := strings.ToLower(strings.TrimSpace(input.Email))
	go func() {
		defer func() { <-a.recoverySlots }()
		ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
		defer cancel()
		if err := a.deliverRecovery(ctx, email, origin, address, sender); err != nil {
			slog.Warn("password recovery delivery failed")
		}
	}()
	c.Status(204)
}

func (a *app) deliverRecovery(ctx context.Context, email, origin, address, sender string) error {
	var id int64
	err := a.db.QueryRowContext(ctx, "SELECT id FROM users WHERE email=$1", email).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	raw, digest := makeSecret()
	_, err = a.db.ExecContext(ctx, `INSERT INTO password_resets(digest,user_id,expires_at) VALUES($1,$2,now()+interval '20 minutes')
 ON CONFLICT(user_id) DO UPDATE SET digest=excluded.digest,expires_at=excluded.expires_at`, digest, id)
	if err != nil {
		return err
	}
	link := origin + "/account#reset=" + url.QueryEscape(raw)
	if err = sendRecovery(ctx, address, sender, email, link, a.secure); err != nil {
		_, _ = a.db.ExecContext(ctx, "DELETE FROM password_resets WHERE digest=$1", digest)
	}
	return err
}

func sendRecovery(ctx context.Context, address, sender, recipient, link string, secure bool) error {
	from, err := mail.ParseAddress(sender)
	if err != nil || from.Address != sender {
		return errors.New("invalid sender")
	}
	host, _, err := net.SplitHostPort(address)
	if err != nil {
		return err
	}
	dialer := net.Dialer{Timeout: 4 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", address)
	if err != nil {
		return err
	}
	defer conn.Close()
	if err = conn.SetDeadline(time.Now().Add(7 * time.Second)); err != nil {
		return err
	}
	client, err := smtp.NewClient(conn, host)
	if err != nil {
		return err
	}
	defer client.Close()
	if supported, _ := client.Extension("STARTTLS"); supported {
		if err = client.StartTLS(&tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}); err != nil {
			return err
		}
	} else if secure || os.Getenv("SMTP_ALLOW_PLAIN") != "true" {
		return errors.New("SMTP STARTTLS required")
	}
	if username := os.Getenv("SMTP_USERNAME"); username != "" {
		if err = client.Auth(smtp.PlainAuth("", username, os.Getenv("SMTP_PASSWORD"), host)); err != nil {
			return err
		}
	}
	if err = client.Mail(sender); err != nil {
		return err
	}
	if err = client.Rcpt(recipient); err != nil {
		return err
	}
	writer, err := client.Data()
	if err != nil {
		return err
	}
	if _, err = fmt.Fprintf(writer, "From: %s\r\nTo: %s\r\nSubject: Vafa password recovery\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\nUse this single-use link within 20 minutes:\r\n%s\r\n", sender, recipient, link); err != nil {
		return err
	}
	return writer.Close()
}

func (a *app) resetPassword(c *gin.Context) {
	var input struct {
		Token    string `json:"token" binding:"required,len=43"`
		Password string `json:"password" binding:"required,min=10,max=72"`
		Confirm  string `json:"confirm" binding:"required,eqfield=Password"`
	}
	if c.ShouldBindJSON(&input) != nil || len(input.Password) > 72 {
		fail(c, 400, "invalid_password")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		fail(c, 400, "invalid_password")
		return
	}
	digest := sha256.Sum256([]byte(input.Token))
	ctx := c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	var id int64
	err = tx.QueryRowContext(ctx, `DELETE FROM password_resets WHERE digest=$1 AND expires_at>now() RETURNING user_id`, digest[:]).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		fail(c, 400, "invalid_reset")
		return
	}
	if err == nil {
		_, err = tx.ExecContext(ctx, "UPDATE users SET password_hash=$1 WHERE id=$2", string(hash), id)
	}
	if err == nil {
		_, err = tx.ExecContext(ctx, "DELETE FROM refresh_tokens WHERE user_id=$1", id)
	}
	if err == nil {
		err = tx.Commit()
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	a.cookie(c, "vafa_access", "", -1)
	a.cookie(c, "vafa_refresh", "", -1)
	c.Status(204)
}
