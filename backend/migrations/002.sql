CREATE TABLE IF NOT EXISTS password_resets (
 digest bytea PRIMARY KEY,
 user_id bigint NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS discounts (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 code text NOT NULL UNIQUE,
 percent integer NOT NULL CHECK (percent BETWEEN 1 AND 99),
 active boolean NOT NULL DEFAULT true,
 max_uses integer NOT NULL CHECK (max_uses > 0),
 uses integer NOT NULL DEFAULT 0 CHECK (uses >= 0),
 created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code text NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount bigint NOT NULL DEFAULT 0 CHECK(discount_amount >= 0);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS line_discount bigint NOT NULL DEFAULT 0 CHECK(line_discount >= 0);
ALTER TABLE products ADD COLUMN IF NOT EXISTS parent_id bigint REFERENCES products(id);
ALTER TABLE products ADD COLUMN IF NOT EXISTS edition text NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS product_editions ON products(parent_id) WHERE parent_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS payment_attempts (
 order_id bigint PRIMARY KEY REFERENCES orders(id),
 authority text NOT NULL UNIQUE,
 amount_rial bigint NOT NULL CHECK (amount_rial > 0),
 created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
