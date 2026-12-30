package main

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"regexp"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

type zarinpal struct{ merchant, origin, host string }

func (a *app) gateway() (zarinpal, bool) {
	p := zarinpal{merchant: os.Getenv("ZARINPAL_MERCHANT_ID"), origin: os.Getenv("APP_PUBLIC_URL"), host: "https://sandbox.zarinpal.com"}
	if os.Getenv("ZARINPAL_MODE") == "live" {
		p.host = "https://payment.zarinpal.com"
	}
	return p, p.merchant != "" && a.origins[p.origin]
}

type paymentResponse struct {
	Data struct {
		Code      int    `json:"code"`
		Authority string `json:"authority"`
		Ref       int64  `json:"ref_id"`
	} `json:"data"`
}

var authorityPattern = regexp.MustCompile("^[A-Za-z0-9]{20,64}$")

var paymentClient = &http.Client{Timeout: 7 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}

func (p zarinpal) call(ctx context.Context, operation string, fields map[string]any) (paymentResponse, error) {
	var result paymentResponse
	fields["merchant_id"] = p.merchant
	body, err := json.Marshal(fields)
	if err != nil {
		return result, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, p.host+"/pg/v4/payment/"+operation+".json", bytes.NewReader(body))
	if err != nil {
		return result, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	response, err := paymentClient.Do(req)
	if err != nil {
		return result, err
	}
	defer response.Body.Close()
	if response.StatusCode != 200 {
		return result, fmt.Errorf("gateway returned HTTP %d", response.StatusCode)
	}
	err = json.NewDecoder(io.LimitReader(response.Body, 64<<10)).Decode(&result)
	return result, err
}

func (a *app) startPayment(c *gin.Context) {
	p, enabled := a.gateway()
	if !enabled {
		fail(c, 503, "payment_unavailable")
		return
	}
	id, u, ctx := pathID(c), current(c), c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	var total int64
	var status string
	err = tx.QueryRowContext(ctx, "SELECT total,status FROM orders WHERE id=$1 AND user_id=$2 FOR UPDATE", id, u.ID).Scan(&total, &status)
	if err != nil {
		databaseError(c, err)
		return
	}
	if status != "pending_payment" {
		fail(c, 409, "invalid_transition")
		return
	}
	var authority string
	err = tx.QueryRowContext(ctx, "SELECT authority FROM payment_attempts WHERE order_id=$1", id).Scan(&authority)
	if errors.Is(err, sql.ErrNoRows) {
		result, gatewayErr := p.call(ctx, "request", map[string]any{
			"amount": total * 10, "description": fmt.Sprintf("Vafa order %d", id),
			"callback_url": p.origin + "/api/v1/payments/zarinpal/callback",
		})
		if gatewayErr != nil || result.Data.Code != 100 || !authorityPattern.MatchString(result.Data.Authority) {
			fail(c, 502, "gateway_failed")
			return
		}
		authority = result.Data.Authority
		_, err = tx.ExecContext(ctx, "INSERT INTO payment_attempts(order_id,authority,amount_rial) VALUES($1,$2,$3)", id, authority, total*10)
	}
	if err == nil {
		err = tx.Commit()
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.JSON(200, gin.H{"url": p.host + "/pg/StartPay/" + authority})
}

func (a *app) paymentCallback(c *gin.Context) {
	p, enabled := a.gateway()
	authority := c.Query("Authority")
	if !enabled || !authorityPattern.MatchString(authority) {
		fail(c, 400, "invalid_payment")
		return
	}
	c.Header("Cache-Control", "no-store")
	if c.Query("Status") != "OK" {
		c.Redirect(303, p.origin+"/account#payment=failed")
		return
	}
	ctx := c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	var id, owner, total, rial int64
	var status string
	var settled bool
	err = tx.QueryRowContext(ctx, `SELECT o.id,o.user_id,o.total,o.status,p.amount_rial,
 EXISTS(SELECT 1 FROM payments pay WHERE pay.order_id=o.id AND pay.kind='capture')
 FROM orders o JOIN payment_attempts p ON p.order_id=o.id WHERE p.authority=$1 FOR UPDATE OF o`, authority).Scan(&id, &owner, &total, &status, &rial, &settled)
	if err != nil {
		databaseError(c, err)
		return
	}
	if settled {
		c.Redirect(303, p.origin+"/account#payment=paid")
		return
	}
	if status != "pending_payment" || total*10 != rial {
		fail(c, 409, "invalid_payment")
		return
	}
	result, gatewayErr := p.call(ctx, "verify", map[string]any{"authority": authority, "amount": rial})
	if gatewayErr != nil || (result.Data.Code != 100 && result.Data.Code != 101) || result.Data.Ref < 1 {
		c.Redirect(303, p.origin+"/account#payment=failed")
		return
	}
	_, err = tx.ExecContext(ctx, "INSERT INTO payments(order_id,kind,amount,reference) VALUES($1,'capture',$2,$3)", id, total, "zarinpal:"+strconv.FormatInt(result.Data.Ref, 10))
	if err == nil {
		_, err = tx.ExecContext(ctx, "UPDATE orders SET status='paid' WHERE id=$1", id)
	}
	if err == nil {
		_, err = tx.ExecContext(ctx, "INSERT INTO order_status_history(order_id,actor_id,status) VALUES($1,$2,'paid')", id, owner)
	}
	if err == nil {
		err = record(ctx, tx, "payment.confirmed", id, owner, owner, "پرداخت برخط سفارش تأیید شد.")
	}
	if err == nil {
		err = tx.Commit()
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Redirect(303, p.origin+"/account#payment=paid")
}
