CREATE TABLE IF NOT EXISTS users (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 email text NOT NULL UNIQUE,
 username text UNIQUE,
 name text NOT NULL,
 phone text NOT NULL DEFAULT '',
 password_hash text NOT NULL,
 role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','seller','admin')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS refresh_tokens (
 id uuid PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id),
 digest bytea NOT NULL,
 expires_at timestamptz NOT NULL,
 remembered boolean NOT NULL
);
CREATE INDEX IF NOT EXISTS refresh_user ON refresh_tokens(user_id);
CREATE TABLE IF NOT EXISTS categories (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS products (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 seller_id bigint NOT NULL REFERENCES users(id),
 name text NOT NULL, slug text NOT NULL UNIQUE, sku text NOT NULL UNIQUE,
 summary text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '',
 brand text NOT NULL DEFAULT '', category_id bigint REFERENCES categories(id),
 price bigint NOT NULL CHECK (price BETWEEN 1 AND 1000000000000),
 discount_price bigint CHECK (discount_price > 0 AND discount_price < price),
 stock integer NOT NULL CHECK (stock >= 0),
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published','archived','rejected')),
 images jsonb NOT NULL DEFAULT '[]', attributes jsonb NOT NULL DEFAULT '{}',
 variants jsonb NOT NULL DEFAULT '[]', seo_title text NOT NULL DEFAULT '', seo_description text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_owner ON products(seller_id,id);
CREATE INDEX IF NOT EXISTS products_status ON products(status,id);
CREATE TABLE IF NOT EXISTS addresses (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id), label text NOT NULL, recipient text NOT NULL, address text NOT NULL
);
CREATE TABLE IF NOT EXISTS cart_items (
 user_id bigint NOT NULL REFERENCES users(id), product_id bigint NOT NULL REFERENCES products(id),
 quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 99), PRIMARY KEY(user_id, product_id)
);
CREATE TABLE IF NOT EXISTS wishlists (
 user_id bigint NOT NULL REFERENCES users(id), product_id bigint NOT NULL REFERENCES products(id),
 PRIMARY KEY(user_id,product_id)
);
CREATE TABLE IF NOT EXISTS orders (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id), idem text NOT NULL, address_id bigint,
 shipping_address text NOT NULL, total bigint NOT NULL DEFAULT 0 CHECK(total >= 0),
 status text NOT NULL DEFAULT 'pending_payment' CHECK(status IN ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,idem)
);
CREATE INDEX IF NOT EXISTS orders_owner ON orders(user_id,id DESC);
CREATE TABLE IF NOT EXISTS order_items (
 order_id bigint NOT NULL REFERENCES orders(id), product_id bigint NOT NULL REFERENCES products(id),
 seller_id bigint NOT NULL REFERENCES users(id), name text NOT NULL,
 quantity integer NOT NULL CHECK(quantity > 0), price bigint NOT NULL CHECK(price > 0), PRIMARY KEY(order_id,product_id)
);
CREATE INDEX IF NOT EXISTS order_items_seller ON order_items(seller_id,order_id);
CREATE TABLE IF NOT EXISTS order_status_history (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 order_id bigint NOT NULL REFERENCES orders(id), actor_id bigint NOT NULL REFERENCES users(id),
 status text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payments (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, order_id bigint NOT NULL REFERENCES orders(id),
 amount bigint NOT NULL, kind text NOT NULL CHECK(kind IN ('capture','refund')),
 reference text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(order_id,kind)
);
CREATE TABLE IF NOT EXISTS shipments (
 order_id bigint PRIMARY KEY REFERENCES orders(id), tracking text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS notifications (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id), event_id bigint UNIQUE, message text NOT NULL,
 read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS support_tickets (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, user_id bigint NOT NULL REFERENCES users(id),
 subject text NOT NULL, message text NOT NULL, reply text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'open', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor_id bigint NOT NULL REFERENCES users(id),
 action text NOT NULL, target_id bigint NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS outbox_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, topic text NOT NULL, subject_id bigint NOT NULL,
 user_id bigint NOT NULL REFERENCES users(id), message text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz
);
CREATE INDEX IF NOT EXISTS outbox_pending ON outbox_events(id) WHERE published_at IS NULL;
CREATE TABLE IF NOT EXISTS consumed_events (id bigint PRIMARY KEY);

CREATE TABLE IF NOT EXISTS cache_versions (
 key text PRIMARY KEY, version bigint NOT NULL DEFAULT 1
);

CREATE OR REPLACE FUNCTION bump_vafa_cache() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
 cache_key text := 'vafa:' || TG_ARGV[0];
 owner_id bigint;
BEGIN
 IF TG_NARGS = 2 AND TG_ARGV[1] = 'user' THEN
  IF TG_OP = 'DELETE' THEN owner_id := OLD.user_id;
  ELSE owner_id := NEW.user_id;
  END IF;
  cache_key := cache_key || ':' || owner_id::text;
 END IF;
 INSERT INTO cache_versions(key) VALUES(cache_key)
 ON CONFLICT(key) DO UPDATE SET version = cache_versions.version + 1;
 RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER cache_products AFTER INSERT OR UPDATE OR DELETE ON products
FOR EACH STATEMENT EXECUTE FUNCTION bump_vafa_cache('catalog');
CREATE OR REPLACE TRIGGER cache_categories AFTER INSERT OR UPDATE OR DELETE ON categories
FOR EACH STATEMENT EXECUTE FUNCTION bump_vafa_cache('categories');
CREATE OR REPLACE TRIGGER cache_cart AFTER INSERT OR UPDATE OR DELETE ON cart_items
FOR EACH ROW EXECUTE FUNCTION bump_vafa_cache('cart','user');
CREATE OR REPLACE TRIGGER cache_dashboard AFTER UPDATE OR DELETE ON orders
FOR EACH ROW EXECUTE FUNCTION bump_vafa_cache('dashboard','user');
CREATE OR REPLACE TRIGGER cache_analytics_orders AFTER UPDATE OR DELETE ON orders
FOR EACH STATEMENT EXECUTE FUNCTION bump_vafa_cache('analytics');
CREATE OR REPLACE TRIGGER cache_analytics_users AFTER INSERT OR DELETE OR UPDATE OF role ON users
FOR EACH STATEMENT EXECUTE FUNCTION bump_vafa_cache('analytics');
