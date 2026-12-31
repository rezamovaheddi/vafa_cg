CREATE TABLE IF NOT EXISTS users (
 id bigint AUTO_INCREMENT PRIMARY KEY,
 email varchar(255) NOT NULL UNIQUE,
 username varchar(255) UNIQUE,
 name text NOT NULL,
 phone text NOT NULL DEFAULT '',
 password_hash text NOT NULL,
 role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','seller','admin')),
 created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS refresh_tokens (
 id uuid PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id),
 digest varbinary(64) NOT NULL,
 expires_at datetime(6) NOT NULL,
 remembered boolean NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX IF NOT EXISTS refresh_user ON refresh_tokens(user_id);
CREATE TABLE IF NOT EXISTS categories (
 id bigint AUTO_INCREMENT PRIMARY KEY, name varchar(255) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS products (
 id bigint AUTO_INCREMENT PRIMARY KEY,
 seller_id bigint NOT NULL REFERENCES users(id),
 name text NOT NULL, slug varchar(255) NOT NULL UNIQUE, sku varchar(255) NOT NULL UNIQUE,
 summary text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '',
 brand text NOT NULL DEFAULT '', category_id bigint REFERENCES categories(id),
 price bigint NOT NULL CHECK (price BETWEEN 1 AND 1000000000000),
 discount_price bigint CHECK (discount_price > 0 AND discount_price < price),
 stock integer NOT NULL CHECK (stock >= 0),
 status varchar(32) NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published','archived','rejected')),
 images json NOT NULL DEFAULT '[]', attributes json NOT NULL DEFAULT '{}',
 variants json NOT NULL DEFAULT '[]', seo_title text NOT NULL DEFAULT '', seo_description text NOT NULL DEFAULT '',
 created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX IF NOT EXISTS products_owner ON products(seller_id,id);
CREATE INDEX IF NOT EXISTS products_status ON products(status,id);
CREATE TABLE IF NOT EXISTS addresses (
 id bigint AUTO_INCREMENT PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id), label text NOT NULL, recipient text NOT NULL, address text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS cart_items (
 user_id bigint NOT NULL REFERENCES users(id), product_id bigint NOT NULL REFERENCES products(id),
 quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 99), PRIMARY KEY(user_id, product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS wishlists (
 user_id bigint NOT NULL REFERENCES users(id), product_id bigint NOT NULL REFERENCES products(id),
 PRIMARY KEY(user_id,product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS orders (
 id bigint AUTO_INCREMENT PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id), idem varchar(128) NOT NULL, address_id bigint,
 shipping_address text NOT NULL, total bigint NOT NULL DEFAULT 0 CHECK(total >= 0),
 status varchar(32) NOT NULL DEFAULT 'pending_payment' CHECK(status IN ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
 created_at datetime(6) NOT NULL DEFAULT now(), UNIQUE(user_id,idem)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX IF NOT EXISTS orders_owner ON orders(user_id,id DESC);
CREATE TABLE IF NOT EXISTS order_items (
 order_id bigint NOT NULL REFERENCES orders(id), product_id bigint NOT NULL REFERENCES products(id),
 seller_id bigint NOT NULL REFERENCES users(id), name text NOT NULL,
 quantity integer NOT NULL CHECK(quantity > 0), price bigint NOT NULL CHECK(price > 0), PRIMARY KEY(order_id,product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX IF NOT EXISTS order_items_seller ON order_items(seller_id,order_id);
CREATE TABLE IF NOT EXISTS order_status_history (
 id bigint AUTO_INCREMENT PRIMARY KEY,
 order_id bigint NOT NULL REFERENCES orders(id), actor_id bigint NOT NULL REFERENCES users(id),
 status varchar(32) NOT NULL, created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS payments (
 id bigint AUTO_INCREMENT PRIMARY KEY, order_id bigint NOT NULL REFERENCES orders(id),
 amount bigint NOT NULL, kind varchar(32) NOT NULL CHECK(kind IN ('capture','refund')),
 reference varchar(255) NOT NULL UNIQUE, created_at datetime(6) NOT NULL DEFAULT now(), UNIQUE(order_id,kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS shipments (
 order_id bigint PRIMARY KEY REFERENCES orders(id), tracking text NOT NULL, created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS notifications (
 id bigint AUTO_INCREMENT PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id), event_id bigint UNIQUE, message text NOT NULL,
 read_at datetime(6), created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS support_tickets (
 id bigint AUTO_INCREMENT PRIMARY KEY, user_id bigint NOT NULL REFERENCES users(id),
 subject text NOT NULL, message text NOT NULL, reply text NOT NULL DEFAULT '',
 status varchar(32) NOT NULL DEFAULT 'open', created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS audit_logs (
 id bigint AUTO_INCREMENT PRIMARY KEY, actor_id bigint NOT NULL REFERENCES users(id),
 action text NOT NULL, target_id bigint NOT NULL, created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS outbox_events (
 id bigint AUTO_INCREMENT PRIMARY KEY, topic text NOT NULL, subject_id bigint NOT NULL,
 user_id bigint NOT NULL REFERENCES users(id), message text NOT NULL,
 created_at datetime(6) NOT NULL DEFAULT now(), published_at datetime(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE INDEX IF NOT EXISTS outbox_pending ON outbox_events(published_at,id);
CREATE TABLE IF NOT EXISTS consumed_events (id bigint PRIMARY KEY);

CREATE TABLE IF NOT EXISTS cache_versions (
 `key` varchar(255) PRIMARY KEY, version bigint NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS password_resets (
 digest varbinary(64) PRIMARY KEY,
 user_id bigint NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 expires_at datetime(6) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS discounts (
 id bigint AUTO_INCREMENT PRIMARY KEY,
 code varchar(255) NOT NULL UNIQUE,
 `percent` integer NOT NULL CHECK (`percent` BETWEEN 1 AND 99),
 active boolean NOT NULL DEFAULT true,
 max_uses integer NOT NULL CHECK (max_uses > 0),
 uses integer NOT NULL DEFAULT 0 CHECK (uses >= 0),
 created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code text NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount bigint NOT NULL DEFAULT 0 CHECK(discount_amount >= 0);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS line_discount bigint NOT NULL DEFAULT 0 CHECK(line_discount >= 0);
ALTER TABLE products ADD COLUMN IF NOT EXISTS parent_id bigint REFERENCES products(id);
ALTER TABLE products ADD COLUMN IF NOT EXISTS edition text NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS product_editions ON products(parent_id) ;

CREATE TABLE IF NOT EXISTS payment_attempts (
 order_id bigint PRIMARY KEY REFERENCES orders(id),
 authority varchar(255) NOT NULL UNIQUE,
 amount_rial bigint NOT NULL CHECK (amount_rial > 0),
 created_at datetime(6) NOT NULL DEFAULT now()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS web_sessions (
 digest binary(32) PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id),
 expires_at datetime NOT NULL,
 INDEX(expires_at)
);
CREATE TABLE IF NOT EXISTS login_limits (
 bucket binary(32) PRIMARY KEY,
 attempts int NOT NULL,
 expires_at datetime NOT NULL,
 INDEX(expires_at)
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
