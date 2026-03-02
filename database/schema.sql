DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS drivers;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE drivers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  status ENUM('available','unavailable') NOT NULL DEFAULT 'available',
  phone VARCHAR(20) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT ''
);

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(20) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  address VARCHAR(255) NOT NULL,
  driver VARCHAR(100) NOT NULL DEFAULT '',
  status VARCHAR(50) NOT NULL DEFAULT 'New',
  eta VARCHAR(20) NOT NULL DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed drivers
INSERT INTO drivers (name, status, phone, address) VALUES
  ('Sam Kelly',    'unavailable', '555-0101', '123 New York'),
  ('Sean Paul',    'available',   '555-0102', '123 New York'),
  ('Bob Ross',     'available',   '555-0103', 'Kings Park'),
  ('Maya Cruz',    'available',   '555-0104', 'Midtown'),
  ('David Lin',    'unavailable', '555-0105', 'Queens Blvd'),
  ('Aisha Brown',  'available',   '555-0106', 'SoHo'),
  ('Carlos Vega',  'available',   '555-0107', 'Downtown'),
  ('Jin Park',     'unavailable', '555-0108', 'Brooklyn');
