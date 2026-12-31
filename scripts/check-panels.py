"""Live integration checks. Run only against a disposable development database."""
import concurrent.futures
import http.cookiejar
import json
import os
import subprocess
import time
import urllib.error
import urllib.request
import uuid

BASE = os.getenv("PANEL_TEST_URL", "http://localhost:3000")
TEST_DATABASE = os.getenv("PANEL_TEST_DATABASE", "vafa")
PASSWORD = "a-practice-password"
TAG = uuid.uuid4().hex[:12]


class Client:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))

    def request(self, path, method="GET", data=None, expected=200, **headers):
        values = {"Origin": BASE, "X-Vafa-CSRF": "1", **headers}
        body = None
        if data is not None:
            values["Content-Type"] = "application/json"
            body = json.dumps(data).encode()
        req = urllib.request.Request(BASE + "/api/v1" + path, body, values, method=method)
        try:
            res = self.http.open(req, timeout=15)
        except urllib.error.HTTPError as error:
            res = error
        with res:
            content = res.read()
            assert res.status in (expected if isinstance(expected, tuple) else (expected,)), (method, path, res.status, content)
            return json.loads(content) if content else None


def register(label):
    account = Client()
    email = f"{label}-{TAG}@example.test"
    user = account.request(
        "/auth/register", "POST",
        {"birth_date":"1990-01-01","name": label, "email": email, "password": PASSWORD, "confirm": PASSWORD},
        201,
    )
    return account, user["id"], email


customer, customer_id, email = register("customer")
seller, sid, _ = register("seller")
other_seller, other_id, _ = register("other")
admin = Client()
admin.request("/auth/login", "POST", {
    "email": os.getenv("ADMIN_USERNAME", "admin"),
    "password": os.getenv("ADMIN_PASSWORD", "admin"),
})
customer.request("/admin/dashboard", expected=403)
customer.request("/me", "PATCH", {"name": "Bad origin"}, 403, Origin="https://example.test")
customer.request("/auth/logout", "POST", expected=204)
customer.request("/me", expected=401)
customer.request("/auth/login", "POST", {"email": email, "password": PASSWORD})
old_refresh = next(cookie.value for cookie in customer.jar if cookie.name == "vafa_refresh")
customer.request("/auth/refresh", "POST")
new_refresh = next(cookie.value for cookie in customer.jar if cookie.name == "vafa_refresh")
assert old_refresh != new_refresh
Client().request("/auth/refresh", "POST", expected=401, Cookie="vafa_refresh=" + old_refresh)
for uid in (sid, other_id):
    admin.request(f"/admin/users/{uid}", "PATCH", {"role": "seller"})
product = seller.request("/admin/products", "POST", {
    "name": "Practice book " + TAG, "sku": "BOOK-" + TAG,
    "slug": "practice-book-" + TAG, "stock": 3, "price": 48000,
})["id"]
assert all(row["id"] != product for row in customer.request("/products"))
seller.request(f"/admin/products/{product}/status", "PATCH", {"status": "published"}, 403)
other_seller.request(f"/admin/products/{product}/analytics", expected=404)
assert all(row["id"] != product for row in other_seller.request("/admin/products"))
seller.request(f"/admin/products/{product}/status", "PATCH", {"status": "pending"}, 204)
admin.request(f"/admin/products/{product}/status", "PATCH", {"status": "published"}, 204)
assert any(row["id"] == product for row in customer.request("/products"))
edition = seller.request("/admin/products", "POST", {
    "name": "Practice book " + TAG, "sku": "EDITION-" + TAG,
    "slug": "edition-" + TAG, "parent_id": product, "edition": "Hardcover",
    "stock": 7, "price": 86000,
})["id"]
admin.request(f"/admin/products/{edition}/status", "PATCH", {"status": "published"}, 204)
assert next(row for row in customer.request("/products") if row["id"] == edition)["parent_id"] == product
coupon = "QA-" + TAG.upper()
admin.request("/admin/discounts", "PUT", {"code": coupon, "percent": 10, "max_uses": 1, "active": True})
customer.request("/addresses", "POST", {"label": "Home", "recipient": "Test", "address": "Test address"}, 204)
address_id = customer.request("/addresses")[0]["id"]
customer.request(f"/wishlist/{product}", "PUT", expected=204)
assert customer.request("/wishlist")[0]["id"] == product
assert customer.request("/cart") == []
customer.request(f"/cart/{product}", "PUT", {"quantity": 2}, 204)
assert customer.request("/cart")[0]["quantity"] == 2

def checkout():
    # Both requests use the same credentials and idempotency key.
    cookie = "; ".join(c.name + "=" + c.value for c in customer.jar)
    return Client().request("/orders", "POST", {"address_id": address_id, "coupon": coupon}, (200, 201),
                            **{"Idempotency-Key": TAG * 2, "Cookie": cookie})

outages = os.getenv("PANEL_TEST_OUTAGES") == "1"
if outages:
    subprocess.run(["docker", "compose", "stop", "-t", "3", "redis", "rabbitmq"], check=True)
try:
    if outages:
        Client().request("/auth/login", "POST", {"email": email, "password": PASSWORD}, 503)
        assert any(row["id"] == product for row in customer.request("/products"))
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        futures = [pool.submit(checkout), pool.submit(checkout)]
        first, second = [future.result() for future in futures]
    if outages:
        order_id = first["id"]
        result = subprocess.check_output([
            "docker", "compose", "exec", "-T", "postgres", "psql", "-U", "vafa", "-d", TEST_DATABASE,
            "-Atc", f"SELECT count(*) FROM outbox_events WHERE topic='order.created' AND subject_id={int(order_id)} AND published_at IS NULL",
        ], text=True).strip()
        assert result == "1", result
finally:
    if outages:
        subprocess.run(["docker", "compose", "start", "redis", "rabbitmq"], check=True)
assert first["id"] == second["id"]
order = first["id"]
assert customer.request("/cart") == []
assert customer.request("/orders")[0]["id"] == order
assert len(customer.request(f"/orders/{order}")["history"]) == 1
assert next(row["stock"] for row in customer.request("/products") if row["id"] == product) == 1
assert all(row["id"] != order for row in other_seller.request("/admin/orders"))
admin.request(f"/admin/orders/{order}", "PATCH", {"status": "paid", "reference": "TEST-" + TAG}, 204)
assert customer.request("/payments")[0]["amount"] == 86400
details = customer.request(f"/orders/{order}")
assert details["discount_amount"] == 9600 and details["payments"][0]["kind"] == "capture"
assert next(row for row in admin.request("/admin/discounts") if row["code"] == coupon)["uses"] == 1
assert seller.request(f"/admin/products/{product}/analytics")["revenue"] == 86400
assert next(row for row in customer.request("/products") if row["id"] == edition)["stock"] == 7
assert seller.request(f"/admin/products/{product}/analytics")["units"] == 2
for _ in range(240 if outages else 60):
    if any("سفارش ثبت شد" in item["message"] for item in customer.request("/notifications")):
        break
    time.sleep(0.5)
else:
    raise AssertionError("RabbitMQ consumer did not persist notification")
print(f"PASS: session rotation, CSRF, RBAC, approval, independent editions, coupon checkout, payment, invoice data, analytics, outbox (order {order})")

if outages:
    subprocess.run([
        "docker", "compose", "exec", "-T", "postgres", "psql", "-U", "vafa", "-d", TEST_DATABASE,
        "-c", f"UPDATE refresh_tokens SET expires_at=now()-interval '1 minute' WHERE user_id={int(customer_id)}",
    ], check=True, stdout=subprocess.DEVNULL)
    customer.request("/auth/refresh", "POST", expected=401)
    customer.request("/me", expected=401)
    print("PASS: fail-closed login, PostgreSQL checkout and catalog during outages, pending outbox and recovery")


mailpit = os.getenv("PANEL_TEST_MAILPIT_URL")
if mailpit:
    user, _, recovery_email = register("recovery")
    user.request("/auth/forgot-password", "POST", {"email": recovery_email}, 204)
    for _ in range(20):
        with urllib.request.urlopen(mailpit + "/api/v1/messages", timeout=5) as response:
            messages = json.load(response)["messages"]
        message = next((msg for msg in messages if any(to["Address"] == recovery_email for to in msg["To"])), None)
        if message:
            break
        time.sleep(0.5)
    assert message, "SMTP message missing"
    with urllib.request.urlopen(mailpit + "/api/v1/message/" + message["ID"], timeout=5) as response:
        body = json.load(response)["Text"]
    token = body.split("#reset=", 1)[1].split()[0]
    reset = {"token": token, "password": "new-strong-password", "confirm": "new-strong-password"}
    Client().request("/auth/reset-password", "POST", reset, 204)
    Client().request("/auth/reset-password", "POST", reset, 400)
    user.request("/me", expected=401)
    user.request("/auth/login", "POST", {"email": recovery_email, "password": PASSWORD}, 401)
    user.request("/auth/login", "POST", {"email": recovery_email, "password": reset["password"]})
    print("PASS: real SMTP delivery, single-use reset and session revocation")
