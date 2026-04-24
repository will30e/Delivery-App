CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  reset_token_hash VARCHAR(64) DEFAULT NULL,
  reset_token_expires DATETIME DEFAULT NULL,
  profile_picture_url VARCHAR(255) DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS drivers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  status ENUM('available','busy','offline') NOT NULL DEFAULT 'available',
  phone VARCHAR(20) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT '',
  lat DECIMAL(10,7) DEFAULT NULL,
  lng DECIMAL(10,7) DEFAULT NULL,
  location_updated_at TIMESTAMP NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(20) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  address VARCHAR(255) NOT NULL,
  driver VARCHAR(100) NOT NULL DEFAULT '',
  status VARCHAR(50) NOT NULL DEFAULT 'New',
  eta VARCHAR(20) NOT NULL DEFAULT '',
  eta_started_at INT UNSIGNED NOT NULL DEFAULT 0,
  dest_lat DECIMAL(10,7) DEFAULT NULL,
  dest_lng DECIMAL(10,7) DEFAULT NULL,
  geocoded_at TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed drivers
INSERT IGNORE INTO drivers (name, status, phone, address) VALUES
  ('Sam Kelly',    'offline',   '555-0101', '123 New York'),
  ('Sean Paul',    'available', '555-0102', '123 New York'),
  ('Bob Ross',     'available', '555-0103', 'Kings Park'),
  ('Maya Cruz',    'available', '555-0104', 'Midtown'),
  ('David Lin',    'offline',   '555-0105', 'Queens Blvd'),
  ('Aisha Brown',  'available', '555-0106', 'SoHo'),
  ('Carlos Vega',  'available', '555-0107', 'Downtown'),
  ('Jin Park',     'offline',   '555-0108', 'Brooklyn');

-- Seed test user (password: "password123")
INSERT IGNORE INTO users (email, password_hash) VALUES
  ('testing@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Seed test order
INSERT IGNORE INTO orders (order_id, user_id, address, driver, status) VALUES
  ('D1001', (SELECT id FROM users WHERE email = 'testing@gmail.com'), '123 Test Ave', '', 'New');


