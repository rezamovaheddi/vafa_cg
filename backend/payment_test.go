package main

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestGatewayVerificationContract(t *testing.T) {
	service := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" || r.URL.Path != "/pg/v4/payment/verify.json" {
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
		}
		var body struct {
			Merchant  string `json:"merchant_id"`
			Amount    int64  `json:"amount"`
			Authority string `json:"authority"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil || body.Amount != 960000 || body.Merchant != "merchant" || body.Authority != "test-authority" {
			t.Errorf("unexpected body %+v (%v)", body, err)
		}
		_, _ = w.Write([]byte(`{"data":{"code":101,"ref_id":126634}}`))
	}))
	defer service.Close()
	provider := zarinpal{host: service.URL, merchant: "merchant"}
	result, err := provider.call(context.Background(), "verify", map[string]any{"amount": 960000, "authority": "test-authority"})
	if err != nil || result.Data.Ref != 126634 || result.Data.Code != 101 {
		t.Fatalf("bad verification result: %+v (%v)", result, err)
	}
}
