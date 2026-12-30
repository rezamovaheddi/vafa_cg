package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func TestAuthRejectsExpiredAndWrongIssuer(t *testing.T) {
	a := &app{secret: []byte("test-secret-used-only-for-signing-tokens")}
	now := time.Now()
	for _, tc := range []struct {
		name, issuer string
		expires      time.Time
	}{
		{"expired", "vafa", now.Add(-time.Minute)},
		{"wrong issuer", "unrelated", now.Add(time.Minute)},
	} {
		t.Run(tc.name, func(t *testing.T) {
			claims := jwt.RegisteredClaims{Issuer: tc.issuer, Subject: "1", ExpiresAt: jwt.NewNumericDate(tc.expires)}
			token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(a.secret)
			if err != nil {
				t.Fatal(err)
			}
			router := gin.New()
			router.GET("/", a.auth, func(c *gin.Context) { t.Error("invalid token reached authenticated handler") })
			req := httptest.NewRequest(http.MethodGet, "/", nil)
			req.AddCookie(&http.Cookie{Name: "vafa_access", Value: token})
			response := httptest.NewRecorder()
			router.ServeHTTP(response, req)
			if response.Code != http.StatusUnauthorized {
				t.Fatalf("status = %d, want 401", response.Code)
			}
		})
	}
}
