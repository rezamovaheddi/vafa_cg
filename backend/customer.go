package main

import (
	"context"
	"database/sql"
	"errors"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

const list = "SELECT coalesce(jsonb_agg(to_jsonb(row)),'[]') FROM ("

func (a *app) customerRoutes(r *gin.RouterGroup) {
	r.GET("/dashboard", func(c *gin.Context) {
		id := current(c).ID
		a.cached(c, userKey("dashboard", id), `SELECT jsonb_build_object('total',count(*),'active',count(*) FILTER(WHERE status IN ('pending_payment','paid','processing','shipped')),'completed',count(*) FILTER(WHERE status='delivered'),'recent',(SELECT coalesce(jsonb_agg(to_jsonb(recent)),'[]') FROM (SELECT id,status,total,created_at FROM orders WHERE user_id=$1 ORDER BY id DESC LIMIT 5) recent)) FROM orders WHERE user_id=$1`, id)
	})
	r.GET("/orders", func(c *gin.Context) {
		a.query(c, list+"SELECT id,status,total,created_at FROM orders WHERE user_id=$1 ORDER BY id DESC LIMIT 30 OFFSET $2) row", current(c).ID, offset(c))
	})
	r.GET("/orders/:id", a.orderDetails)
	r.POST("/orders", a.purchaseAge,a.checkout)
	r.GET("/cart", func(c *gin.Context) {
		id := current(c).ID
		a.cached(c, userKey("cart", id), list+`SELECT i.product_id,concat_ws(' — ',p.name,nullif(p.edition,'')) AS name,p.status,p.stock,i.quantity,coalesce(p.discount_price,p.price) AS price FROM cart_items i JOIN products p ON p.id=i.product_id WHERE i.user_id=$1 ORDER BY p.id) row`, id)
	})
	r.PUT("/cart/:id", a.cart)
	r.GET("/wishlist", func(c *gin.Context) {
		a.query(c, list+"SELECT p.id,p.name,p.edition,p.slug,coalesce(p.discount_price,p.price) AS price FROM wishlists w JOIN products p ON p.id=w.product_id WHERE w.user_id=$1 AND p.status='published' ORDER BY p.id DESC LIMIT 30 OFFSET $2) row", current(c).ID, offset(c))
	})
	r.PUT("/wishlist/:id", func(c *gin.Context) {
		a.mutate(c, `INSERT INTO wishlists(user_id,product_id) SELECT $1,id FROM products WHERE id=$2 AND status='published' ON CONFLICT DO NOTHING`, current(c).ID, pathID(c))
	})
	r.DELETE("/wishlist/:id", func(c *gin.Context) {
		a.mutate(c, "DELETE FROM wishlists WHERE user_id=$1 AND product_id=$2", current(c).ID, pathID(c))
	})
	r.GET("/addresses", func(c *gin.Context) {
		a.query(c, list+"SELECT id,label,recipient,address FROM addresses WHERE user_id=$1 ORDER BY id DESC) row", current(c).ID)
	})
	r.POST("/addresses", a.address)
	r.PUT("/addresses/:id", a.address)
	r.DELETE("/addresses/:id", func(c *gin.Context) {
		a.mutate(c, "DELETE FROM addresses WHERE user_id=$1 AND id=$2", current(c).ID, pathID(c))
	})
	r.GET("/payments", func(c *gin.Context) {
		a.query(c, list+"SELECT p.id,p.order_id,p.kind,p.amount,p.reference,p.created_at FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.user_id=$1 ORDER BY p.id DESC LIMIT 30 OFFSET $2) row", current(c).ID, offset(c))
	})
	r.GET("/notifications", func(c *gin.Context) {
		a.query(c, list+"SELECT id,message,created_at,read_at FROM notifications WHERE user_id=$1 ORDER BY id DESC LIMIT 30 OFFSET $2) row", current(c).ID, offset(c))
	})
	r.PATCH("/notifications/:id", func(c *gin.Context) {
		a.mutate(c, "UPDATE notifications SET read_at=now() WHERE user_id=$1 AND id=$2", current(c).ID, pathID(c))
	})
	r.GET("/support", func(c *gin.Context) {
		a.query(c, list+"SELECT id,subject,message,reply,status,created_at FROM support_tickets WHERE user_id=$1 ORDER BY id DESC LIMIT 30 OFFSET $2) row", current(c).ID, offset(c))
	})
	r.POST("/support", func(c *gin.Context) {
		var in struct {
			Subject string `json:"subject" binding:"required,max=160"`
			Message string `json:"message" binding:"required,max=5000"`
		}
		if c.ShouldBindJSON(&in) != nil {
			fail(c, 400, "invalid_data")
			return
		}
		a.mutate(c, "INSERT INTO support_tickets(user_id,subject,message) VALUES($1,$2,$3)", current(c).ID, in.Subject, in.Message)
	})
}

func pathID(c *gin.Context) int64 { value, _ := strconv.ParseInt(c.Param("id"), 10, 64); return value }
func offset(c *gin.Context) int {
	value, _ := strconv.Atoi(c.Query("page"))
	return min(max(value, 1), 10000)*30 - 30
}
func (a *app) mutate(c *gin.Context, query string, args ...any) {
	if _, err := a.db.ExecContext(c.Request.Context(), query, args...); err != nil {
		databaseError(c, err)
		return
	}
	c.Status(204)
}

func (a *app) address(c *gin.Context) {
	var in struct {
		Label     string `json:"label" binding:"required,max=80"`
		Recipient string `json:"recipient" binding:"required,max=120"`
		Address   string `json:"address" binding:"required,max=1000"`
	}
	if c.ShouldBindJSON(&in) != nil {
		fail(c, 400, "invalid_data")
		return
	}
	if c.Request.Method == "POST" {
		a.mutate(c, "INSERT INTO addresses(user_id,label,recipient,address) VALUES($1,$2,$3,$4)", current(c).ID, in.Label, in.Recipient, in.Address)
	} else {
		a.mutate(c, "UPDATE addresses SET label=$3,recipient=$4,address=$5 WHERE user_id=$1 AND id=$2", current(c).ID, pathID(c), in.Label, in.Recipient, in.Address)
	}
}

func (a *app) cart(c *gin.Context) {
	var in struct {
		Quantity int `json:"quantity" binding:"min=0,max=99"`
	}
	if c.ShouldBindJSON(&in) != nil || pathID(c) < 1 {
		fail(c, 400, "invalid_data")
		return
	}
	id := current(c).ID
	ctx := c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	if _, err = tx.ExecContext(ctx, "SELECT id FROM users WHERE id=$1 FOR UPDATE", id); err != nil {
		databaseError(c, err)
		return
	}
	if in.Quantity == 0 {
		_, err = tx.ExecContext(ctx, "DELETE FROM cart_items WHERE user_id=$1 AND product_id=$2", id, pathID(c))
	} else {
		var result sql.Result
		result, err = tx.ExecContext(ctx, `INSERT INTO cart_items(user_id,product_id,quantity) SELECT $1,id,$3 FROM products WHERE id=$2 AND status='published' AND stock >= $3 ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=excluded.quantity`, id, pathID(c), in.Quantity)
		if err == nil {
			if n, _ := result.RowsAffected(); n == 0 {
				fail(c, 409, "stock_unavailable")
				return
			}
		}
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	if err = tx.Commit(); err != nil {
		databaseError(c, err)
		return
	}
	c.Status(204)
}

func (a *app) orderDetails(c *gin.Context) {
	_, gatewayEnabled := a.gateway()
	a.query(c, `SELECT jsonb_build_object('id',o.id,'status',o.status,'total',o.total,'discount_amount',o.discount_amount,'coupon_code',o.coupon_code,'created_at',o.created_at,'shipping_address',o.shipping_address,'tracking',s.tracking,
  'gateway_enabled',$3::boolean,
 'payments',(SELECT coalesce(jsonb_agg(jsonb_build_object('kind',kind,'amount',amount,'reference',reference,'created_at',created_at) ORDER BY id),'[]') FROM payments WHERE order_id=o.id),
 'items',(SELECT jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'price',price)) FROM order_items WHERE order_id=o.id),
 'history',(SELECT jsonb_agg(jsonb_build_object('status',status,'created_at',created_at) ORDER BY id) FROM order_status_history WHERE order_id=o.id))
 FROM orders o LEFT JOIN shipments s ON s.order_id=o.id WHERE o.id=$1 AND o.user_id=$2`, pathID(c), current(c).ID, gatewayEnabled)
}

func (a *app) checkout(c *gin.Context) {
	var in struct {
		AddressID int64  `json:"address_id" binding:"required,gt=0"`
		Coupon    string `json:"coupon" binding:"max=30"`
	}
	key := c.GetHeader("Idempotency-Key")
	if c.ShouldBindJSON(&in) != nil || len(key) < 16 || len(key) > 100 {
		fail(c, 400, "invalid_checkout")
		return
	}
	ctx := c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	u := current(c)
	var order, previousAddress int64
	var previousCoupon string
	coupon := strings.ToUpper(strings.TrimSpace(in.Coupon))
	if _, err = tx.ExecContext(ctx, "SELECT id FROM users WHERE id=$1 FOR UPDATE", u.ID); err != nil {
		databaseError(c, err)
		return
	}
	err = tx.QueryRowContext(ctx, "SELECT id,address_id,coupon_code FROM orders WHERE user_id=$1 AND idem=$2", u.ID, key).Scan(&order, &previousAddress, &previousCoupon)
	if err == nil {
		if previousAddress != in.AddressID || previousCoupon != coupon {
			fail(c, 409, "idempotency_conflict")
			return
		}
		c.JSON(200, gin.H{"id": order})
		return
	}
	if !errors.Is(err, sql.ErrNoRows) {
		databaseError(c, err)
		return
	}
	err = tx.QueryRowContext(ctx, `INSERT INTO orders(user_id,idem,address_id,shipping_address) SELECT $1,$2,id,recipient || ' — ' || address FROM addresses WHERE id=$3 AND user_id=$1 RETURNING id`, u.ID, key, in.AddressID).Scan(&order)
	if err != nil {
		databaseError(c, err)
		return
	}
	var ordered, available int
	var total int64
	err = tx.QueryRowContext(ctx, `WITH locked AS MATERIALIZED (
 SELECT p.id,p.seller_id,concat_ws(' — ',p.name,nullif(p.edition,'')) AS name,p.stock,p.status,coalesce(p.discount_price,p.price) price,c.quantity
 FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.user_id=$1 ORDER BY p.id FOR UPDATE OF p
 ), inserted AS (
 INSERT INTO order_items(order_id,product_id,seller_id,name,quantity,price)
 SELECT $2,id,seller_id,name,quantity,price FROM locked WHERE status='published' AND stock>=quantity
 RETURNING product_id,quantity,price
 )
 SELECT (SELECT count(*) FROM locked),count(*),coalesce(sum(quantity*price),0) FROM inserted`, u.ID, order).Scan(&ordered, &available, &total)
	if err != nil {
		databaseError(c, err)
		return
	}
	if ordered == 0 || ordered != available || total > 1000000000000000 {
		fail(c, 409, "cart_unavailable")
		return
	}
	var discount int64
	if coupon != "" {
		var percent int64
		err = tx.QueryRowContext(ctx, `UPDATE discounts SET uses=uses+1 WHERE code=$1 AND active AND uses<max_uses RETURNING percent`, coupon).Scan(&percent)
		if errors.Is(err, sql.ErrNoRows) {
			fail(c, 409, "invalid_coupon")
			return
		}
		if err != nil {
			databaseError(c, err)
			return
		}
		discount = total * percent / 100
		// Allocate across items with cumulative rounding so item totals reconcile.
		_, err = tx.ExecContext(ctx, `WITH lines AS (
   SELECT product_id,quantity*price gross,sum(quantity*price) OVER (ORDER BY product_id) running
   FROM order_items WHERE order_id=$1
  ) UPDATE order_items i SET line_discount=floor(l.running*$2::numeric/100)-floor((l.running-l.gross)*$2::numeric/100)
  FROM lines l WHERE i.order_id=$1 AND i.product_id=l.product_id`, order, percent)
		if err != nil {
			databaseError(c, err)
			return
		}
	}
	statements := []struct {
		query string
		args  []any
	}{
		{"UPDATE products p SET stock=p.stock-i.quantity FROM order_items i WHERE i.order_id=$1 AND i.product_id=p.id", []any{order}},
		{"UPDATE orders SET total=$2,discount_amount=$3,coupon_code=$4 WHERE id=$1", []any{order, total - discount, discount, coupon}},
		{"DELETE FROM cart_items WHERE user_id=$1", []any{u.ID}},
		{"INSERT INTO order_status_history(order_id,actor_id,status) VALUES($1,$2,'pending_payment')", []any{order, u.ID}},
	}
	for _, statement := range statements {
		if _, err = tx.ExecContext(ctx, statement.query, statement.args...); err != nil {
			databaseError(c, err)
			return
		}
	}
	if err = record(ctx, tx, "order.created", order, u.ID, u.ID, "سفارش ثبت شد و در انتظار پرداخت است."); err == nil {
		err = tx.Commit()
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.JSON(201, gin.H{"id": order})
}

func record(ctx context.Context, tx *sql.Tx, topic string, subject, actor, recipient int64, message string) error {
	if _, err := tx.ExecContext(ctx, "INSERT INTO audit_logs(actor_id,action,target_id) VALUES($1,$2,$3)", actor, topic, subject); err != nil {
		return err
	}
	_, err := tx.ExecContext(ctx, "INSERT INTO outbox_events(topic,subject_id,user_id,message) VALUES($1,$2,$3,$4)", topic, subject, recipient, message)
	return err
}

func (a *app) purchaseAge(c *gin.Context){
 var eligible bool
 err:=a.db.QueryRowContext(c.Request.Context(),"SELECT COALESCE(birth_date <= (now() AT TIME ZONE 'UTC')::date - interval '18 years',false) FROM users WHERE id=$1",current(c).ID).Scan(&eligible)
 if err!=nil||!eligible {c.Abort(); fail(c,403,"age_restricted");return}
 c.Next()
}
