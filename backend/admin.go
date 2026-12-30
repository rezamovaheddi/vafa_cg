package main

import (
	"encoding/json"
	"fmt"
	"net/url"
	"regexp"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const publicFields = "p.id,p.name,p.parent_id,p.edition,p.slug,p.brand,p.summary,p.description,p.images,p.attributes,p.variants,p.price,p.discount_price,p.stock,c.name AS category"

func (a *app) catalog(c *gin.Context) {
	query := list + "SELECT " + publicFields + " FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.status='published' ORDER BY p.id DESC LIMIT 30 OFFSET $1) row"
	page := offset(c)
	if page == 0 {
		a.cached(c, "vafa:catalog", query, page)
		return
	}
	a.query(c, query, page)
}

func (a *app) adminRoutes(r *gin.RouterGroup) {
	r.GET("/dashboard", a.analytics)
	r.GET("/products", a.products)
	r.POST("/products", a.saveProduct)
	r.PUT("/products/:id", a.saveProduct)
	r.PATCH("/products/:id/status", a.productStatus)
	r.GET("/products/:id/analytics", a.analytics)
	r.GET("/categories", func(c *gin.Context) {
		a.cached(c, "vafa:categories", list+"SELECT id,name FROM categories ORDER BY name) row")
	})
	r.GET("/orders", func(c *gin.Context) {
		u := current(c)
		a.query(c, list+`SELECT o.id,o.status,o.created_at,sum(i.quantity*i.price-i.line_discount) AS total,sum(i.quantity) AS units
  FROM orders o JOIN order_items i ON i.order_id=o.id WHERE ($1 OR i.seller_id=$2)
  GROUP BY o.id ORDER BY o.id DESC LIMIT 30 OFFSET $3) row`, u.Role == "admin", u.ID, offset(c))
	})
	admin := r.Group("", a.roles("admin"))
	admin.PATCH("/orders/:id", a.orderStatus)
	admin.POST("/categories", func(c *gin.Context) {
		var in struct {
			Name string `json:"name" binding:"required,max=100"`
		}
		if c.ShouldBindJSON(&in) != nil {
			fail(c, 400, "invalid_data")
			return
		}
		if _, err := a.db.ExecContext(c.Request.Context(), "INSERT INTO categories(name) VALUES($1)", in.Name); err != nil {
			databaseError(c, err)
			return
		}
		c.Status(204)
	})
	admin.GET("/discounts", func(c *gin.Context) {
		a.query(c, list+"SELECT * FROM discounts ORDER BY id DESC LIMIT 30 OFFSET $1) row", offset(c))
	})
	admin.PUT("/discounts", a.saveCoupon)
	admin.GET("/users", func(c *gin.Context) {
		a.query(c, list+"SELECT id,name,email,role,created_at FROM users ORDER BY id DESC LIMIT 30 OFFSET $1) row", offset(c))
	})
	admin.PATCH("/users/:id", a.changeRole)
	admin.GET("/audit", func(c *gin.Context) {
		a.query(c, list+"SELECT id,actor_id,action,target_id,created_at FROM audit_logs ORDER BY id DESC LIMIT 30 OFFSET $1) row", offset(c))
	})
	admin.GET("/payments", func(c *gin.Context) {
		a.query(c, list+"SELECT * FROM payments ORDER BY id DESC LIMIT 30 OFFSET $1) row", offset(c))
	})
	admin.GET("/shipping", func(c *gin.Context) {
		a.query(c, list+"SELECT * FROM shipments ORDER BY created_at DESC LIMIT 30 OFFSET $1) row", offset(c))
	})
	admin.GET("/support", func(c *gin.Context) {
		a.query(c, list+"SELECT * FROM support_tickets ORDER BY id DESC LIMIT 30 OFFSET $1) row", offset(c))
	})
	admin.PATCH("/support/:id", func(c *gin.Context) {
		var in struct {
			Reply string `json:"reply" binding:"required,max=5000"`
		}
		if c.ShouldBindJSON(&in) != nil {
			fail(c, 400, "invalid_data")
			return
		}
		a.mutate(c, "UPDATE support_tickets SET reply=$1,status='answered' WHERE id=$2", in.Reply, pathID(c))
	})
}

func (a *app) products(c *gin.Context) {
	u := current(c)
	order := map[string]string{"price": "p.price ASC,p.id DESC", "stock": "p.stock ASC,p.id DESC", "name": "p.name ASC,p.id DESC"}[c.Query("sort")]
	if order == "" {
		order = "p.id DESC"
	}
	a.query(c, list+"SELECT p.* FROM products p WHERE ($1 OR p.seller_id=$2) AND ($3='' OR p.status=$3) AND ($4='' OR p.name ILIKE '%'||$4||'%' OR p.sku ILIKE '%'||$4||'%') ORDER BY "+order+" LIMIT 30 OFFSET $5) row", u.Role == "admin", u.ID, c.Query("status"), strings.TrimSpace(c.Query("q")), offset(c))
}

type productInput struct {
	Parent         *int64              `json:"parent_id"`
	Edition        string              `json:"edition" binding:"max=100"`
	Name           string              `json:"name" binding:"required,max=180"`
	Slug           string              `json:"slug" binding:"required,max=120"`
	SKU            string              `json:"sku" binding:"required,max=80"`
	Summary        string              `json:"summary" binding:"max=500"`
	Description    string              `json:"description" binding:"max=20000"`
	Brand          string              `json:"brand" binding:"max=120"`
	Category       *int64              `json:"category_id"`
	Price          int64               `json:"price" binding:"required,min=1,max=1000000000000"`
	Discount       *int64              `json:"discount_price"`
	Stock          int                 `json:"stock" binding:"min=0,max=1000000"`
	Images         []string            `json:"images" binding:"max=12"`
	Attributes     map[string]string   `json:"attributes" binding:"max=40"`
	Variants       []map[string]string `json:"variants" binding:"max=40"`
	SEOTitle       string              `json:"seo_title" binding:"max=180"`
	SEODescription string              `json:"seo_description" binding:"max=500"`
}

var slugPattern = regexp.MustCompile("^[a-z0-9]+(-[a-z0-9]+)*$")

func (a *app) saveProduct(c *gin.Context) {
	var p productInput
	if c.ShouldBindJSON(&p) != nil || !slugPattern.MatchString(p.Slug) || strings.TrimSpace(p.Name) == "" {
		fail(c, 400, "invalid_product")
		return
	}
	for _, image := range p.Images {
		parsed, err := url.Parse(image)
		if err != nil || parsed.Scheme != "https" || parsed.Host == "" || len(image) > 2000 {
			fail(c, 400, "invalid_image_url")
			return
		}
	}
	if p.Images == nil {
		p.Images = []string{}
	}
	if p.Attributes == nil {
		p.Attributes = map[string]string{}
	}
	if p.Variants == nil {
		p.Variants = []map[string]string{}
	}
	images, _ := json.Marshal(p.Images)
	attributes, _ := json.Marshal(p.Attributes)
	variants, _ := json.Marshal(p.Variants)
	u := current(c)
	args := []any{p.Name, p.Slug, p.SKU, p.Summary, p.Description, p.Brand, p.Category, p.Price, p.Discount, p.Stock, images, attributes, variants, p.SEOTitle, p.SEODescription, u.ID}
	query := `INSERT INTO products(name,slug,sku,summary,description,brand,category_id,price,discount_price,stock,images,attributes,variants,seo_title,seo_description,seller_id)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`
	event := "product.created"
	if c.Request.Method == "PUT" {
		query = `UPDATE products SET name=$1,slug=$2,sku=$3,summary=$4,description=$5,brand=$6,category_id=$7,price=$8,discount_price=$9,stock=$10,images=$11,attributes=$12,variants=$13,seo_title=$14,seo_description=$15,
  edition=$19, status=CASE WHEN NOT $18 AND status IN ('published','pending','rejected') THEN 'draft' ELSE status END
  WHERE (seller_id=$16 OR $18) AND id=$17 RETURNING id`
		args = append(args, pathID(c), u.Role == "admin", strings.TrimSpace(p.Edition))
		event = "inventory.updated"
	}
	ctx := c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	if c.Request.Method == "POST" && p.Parent != nil {
		var owner int64
		err = tx.QueryRowContext(ctx, `SELECT seller_id FROM products WHERE id=$1 AND parent_id IS NULL AND (seller_id=$2 OR $3) FOR SHARE`, *p.Parent, u.ID, u.Role == "admin").Scan(&owner)
		if err != nil {
			databaseError(c, err)
			return
		}
		if strings.TrimSpace(p.Edition) == "" {
			fail(c, 400, "invalid_product")
			return
		}
		args[15] = owner
		args = append(args, *p.Parent, strings.TrimSpace(p.Edition))
		query = `INSERT INTO products(name,slug,sku,summary,description,brand,category_id,price,discount_price,stock,images,attributes,variants,seo_title,seo_description,seller_id,parent_id,edition)
   VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id`
	}
	var id int64
	if err = tx.QueryRowContext(ctx, query, args...).Scan(&id); err == nil {
		err = record(ctx, tx, event, id, u.ID, u.ID, "")
	}
	if err == nil {
		err = tx.Commit()
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.JSON(200, gin.H{"id": id})
}

func (a *app) productStatus(c *gin.Context) {
	var in struct {
		Status string `json:"status" binding:"required,oneof=draft pending published archived rejected"`
	}
	if c.ShouldBindJSON(&in) != nil {
		fail(c, 400, "invalid_data")
		return
	}
	u := current(c)
	if u.Role == "seller" && in.Status != "pending" && in.Status != "archived" {
		fail(c, 403, "forbidden")
		return
	}
	ctx := c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	var seller int64
	err = tx.QueryRowContext(ctx, `UPDATE products SET status=$1 WHERE id=$2 AND ($3 OR seller_id=$4) RETURNING seller_id`, in.Status, pathID(c), u.Role == "admin", u.ID).Scan(&seller)
	if err == nil {
		err = record(ctx, tx, "product."+in.Status, pathID(c), u.ID, seller, "وضعیت محصول تغییر کرد: "+in.Status)
	}
	if err == nil {
		err = tx.Commit()
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Status(204)
}

var transitions = map[string][]string{
	"pending_payment": {"paid", "cancelled"}, "paid": {"processing", "refunded"},
	"processing": {"shipped", "refunded"}, "shipped": {"delivered"}, "delivered": {"refunded"},
}

func (a *app) orderStatus(c *gin.Context) {
	var in struct {
		Status    string `json:"status" binding:"required"`
		Reference string `json:"reference" binding:"max=120"`
		Tracking  string `json:"tracking" binding:"max=120"`
	}
	if c.ShouldBindJSON(&in) != nil {
		fail(c, 400, "invalid_data")
		return
	}
	u, id, ctx := current(c), pathID(c), c.Request.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		databaseError(c, err)
		return
	}
	defer tx.Rollback()
	var previous string
	var owner, total int64
	if err = tx.QueryRowContext(ctx, "SELECT user_id,total,status FROM orders WHERE id=$1 FOR UPDATE", id).Scan(&owner, &total, &previous); err != nil {
		databaseError(c, err)
		return
	}
	allowed := false
	for _, next := range transitions[previous] {
		if next == in.Status {
			allowed = true
		}
	}
	if !allowed {
		fail(c, 409, "invalid_transition")
		return
	}
	if previous == "pending_payment" {
		var started bool
		if err = tx.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM payment_attempts WHERE order_id=$1)", id).Scan(&started); err != nil {
			databaseError(c, err)
			return
		}
		if started {
			fail(c, 409, "payment_in_progress")
			return
		}
	}
	topic := "order.status_changed"
	switch in.Status {
	case "paid", "refunded":
		if strings.TrimSpace(in.Reference) == "" {
			fail(c, 400, "payment_reference_required")
			return
		}
		kind := "capture"
		if in.Status == "refunded" {
			kind = "refund"
			total = -total
			topic = "payment.refunded"
		} else {
			topic = "payment.confirmed"
		}
		_, err = tx.ExecContext(ctx, "INSERT INTO payments(order_id,kind,amount,reference) VALUES($1,$2,$3,$4)", id, kind, total, in.Reference)
	case "shipped":
		if strings.TrimSpace(in.Tracking) == "" {
			fail(c, 400, "tracking_required")
			return
		}
		_, err = tx.ExecContext(ctx, "INSERT INTO shipments(order_id,tracking) VALUES($1,$2)", id, in.Tracking)
	case "cancelled":
		_, err = tx.ExecContext(ctx, "SELECT p.id FROM products p JOIN order_items i ON i.product_id=p.id WHERE i.order_id=$1 ORDER BY p.id FOR UPDATE OF p", id)
		if err == nil {
			_, err = tx.ExecContext(ctx, "UPDATE products p SET stock=p.stock+i.quantity FROM order_items i WHERE i.order_id=$1 AND i.product_id=p.id", id)
		}
	}
	if err == nil {
		_, err = tx.ExecContext(ctx, "UPDATE orders SET status=$1 WHERE id=$2", in.Status, id)
	}
	if err == nil {
		_, err = tx.ExecContext(ctx, "INSERT INTO order_status_history(order_id,actor_id,status) VALUES($1,$2,$3)", id, u.ID, in.Status)
	}
	if err == nil {
		err = record(ctx, tx, topic, id, u.ID, owner, "وضعیت سفارش تغییر کرد: "+in.Status)
	}
	if err == nil {
		err = tx.Commit()
	}
	if err != nil {
		databaseError(c, err)
		return
	}
	c.Status(204)
}

func (a *app) changeRole(c *gin.Context) {
	var in struct {
		Role string `json:"role" binding:"required,oneof=customer seller admin"`
	}
	u := current(c)
	if c.ShouldBindJSON(&in) != nil || u.ID == pathID(c) {
		fail(c, 400, "invalid_role")
		return
	}
	a.query(c, `WITH changed AS (UPDATE users SET role=$1 WHERE id=$2 RETURNING id,role),
 logged AS (INSERT INTO audit_logs(actor_id,action,target_id) SELECT $3,'user.role_changed',id FROM changed)
 SELECT to_jsonb(changed) FROM changed`, in.Role, pathID(c), u.ID)
}

func (a *app) analytics(c *gin.Context) {
	u := current(c)
	end := time.Now().UTC().Truncate(24 * time.Hour).Add(24 * time.Hour)
	start := end.AddDate(0, 0, -30)
	for key, dest := range map[string]*time.Time{"from": &start, "to": &end} {
		if value := c.Query(key); value != "" {
			parsed, err := time.Parse("2006-01-02", value)
			if err != nil {
				fail(c, 400, "invalid_date")
				return
			}
			*dest = parsed
			if key == "to" {
				*dest = parsed.AddDate(0, 0, 1)
			}
		}
	}
	if !start.Before(end) || end.Sub(start) > 367*24*time.Hour {
		fail(c, 400, "invalid_date")
		return
	}
	id := pathID(c)
	if id != 0 {
		var exists bool
		err := a.db.QueryRowContext(c.Request.Context(), "SELECT EXISTS(SELECT 1 FROM products WHERE id=$1 AND ($2 OR seller_id=$3))", id, u.Role == "admin", u.ID).Scan(&exists)
		if err != nil {
			databaseError(c, err)
			return
		}
		if !exists {
			fail(c, 404, "not_found")
			return
		}
	}
	key := fmt.Sprintf("vafa:analytics:%s:%d:%d:%s:%s", u.Role, u.ID, id, start.Format("2006-01-02"), end.Format("2006-01-02"))
	a.cached(c, key, `WITH scoped AS (
 SELECT i.*,o.status,o.created_at FROM order_items i JOIN orders o ON o.id=i.order_id
 WHERE ($1 OR i.seller_id=$2) AND ($3=0 OR i.product_id=$3) AND o.created_at >= $4 AND o.created_at < $5
 ), sold AS (SELECT * FROM scoped WHERE status IN ('paid','processing','shipped','delivered')),
 days AS (SELECT date_trunc('day',created_at AT TIME ZONE 'UTC') AS day,sum(quantity) units,sum(quantity*price-line_discount) revenue FROM sold GROUP BY 1 ORDER BY 1),
 best AS (SELECT product_id,min(name) name,sum(quantity) units,sum(quantity*price-line_discount) revenue FROM sold GROUP BY product_id ORDER BY units DESC LIMIT 8),
 inventory AS (SELECT count(*) products,coalesce(sum(stock),0) stock,count(*) FILTER(WHERE stock<5) low_stock FROM products WHERE ($1 OR seller_id=$2) AND ($3=0 OR id=$3))
 SELECT jsonb_build_object('revenue',(SELECT coalesce(sum(quantity*price-line_discount),0) FROM sold),
 'units',(SELECT coalesce(sum(quantity),0) FROM sold),'orders',(SELECT count(DISTINCT order_id) FROM scoped),
 'pending',(SELECT count(DISTINCT order_id) FROM scoped WHERE status='pending_payment'),
 'completed',(SELECT count(DISTINCT order_id) FROM scoped WHERE status='delivered'),
 'returned',(SELECT count(DISTINCT order_id) FROM scoped WHERE status='refunded'),
 'customers',CASE WHEN $1 THEN (SELECT count(*) FROM users WHERE role='customer') ELSE NULL END,
 'inventory',(SELECT to_jsonb(inventory) FROM inventory),'series',(SELECT coalesce(jsonb_agg(days),'[]') FROM days),
 'best',(SELECT coalesce(jsonb_agg(best),'[]') FROM best))`, u.Role == "admin", u.ID, id, start, end)
}
