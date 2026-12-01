CREATE TABLE customers (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  owner TEXT NOT NULL CHECK (owner IN ('lan','minh'))
);
--> statement-breakpoint
CREATE TABLE products (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE batches (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  created_at TEXT NOT NULL,
  lines INTEGER NOT NULL,
  orders INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE orders (
  code TEXT PRIMARY KEY,
  sale_date TEXT NOT NULL,
  customer TEXT NOT NULL REFERENCES customers(code),
  batch TEXT NOT NULL REFERENCES batches(id)
);
--> statement-breakpoint
CREATE TABLE sales_lines (
  order_code TEXT NOT NULL REFERENCES orders(code),
  line_code TEXT NOT NULL,
  sku TEXT NOT NULL REFERENCES products(code),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_price INTEGER NOT NULL CHECK(unit_price >= 0),
  PRIMARY KEY (order_code, line_code)
);
--> statement-breakpoint
CREATE INDEX orders_by_customer ON orders(customer);
--> statement-breakpoint
CREATE INDEX customers_by_owner ON customers(owner);
--> statement-breakpoint
CREATE TABLE demo_sessions (
  id TEXT PRIMARY KEY,
  visitor TEXT NOT NULL,
  persona TEXT NOT NULL CHECK(persona IN ('manager','lan','minh')),
  expires INTEGER NOT NULL
);
