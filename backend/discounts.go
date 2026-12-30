package main

import (
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
)

var couponPattern = regexp.MustCompile("^[A-Z0-9_-]{3,30}$")

func (a *app) saveCoupon(c *gin.Context) {
	var in struct {
		Code    string `json:"code"`
		Percent int    `json:"percent" binding:"min=1,max=99"`
		MaxUses int    `json:"max_uses" binding:"min=1,max=1000000"`
		Active  *bool  `json:"active" binding:"required"`
	}
	if c.ShouldBindJSON(&in) != nil {
		fail(c, 400, "invalid_coupon")
		return
	}
	in.Code = strings.ToUpper(strings.TrimSpace(in.Code))
	if !couponPattern.MatchString(in.Code) {
		fail(c, 400, "invalid_coupon")
		return
	}
	a.query(c, `WITH changed AS (
  INSERT INTO discounts(code,percent,max_uses,active) VALUES($1,$2,$3,$4)
  ON CONFLICT(code) DO UPDATE SET percent=excluded.percent,max_uses=excluded.max_uses,active=excluded.active RETURNING *
 ), logged AS (INSERT INTO audit_logs(actor_id,action,target_id) SELECT $5,'discount.saved',id FROM changed)
 SELECT to_jsonb(changed) FROM changed`, in.Code, in.Percent, in.MaxUses, *in.Active, current(c).ID)
}
