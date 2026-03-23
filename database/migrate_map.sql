-- Migration: Add coordinate columns for map feature
-- Run ONCE in phpMyAdmin. Safe to skip if columns already exist.

-- If your DB has the old column names (latitude/longitude/geocoded_at), run this first:
-- ALTER TABLE orders CHANGE COLUMN latitude dest_lat DECIMAL(10,7) DEFAULT NULL;
-- ALTER TABLE orders CHANGE COLUMN longitude dest_lng DECIMAL(10,7) DEFAULT NULL;
-- ALTER TABLE orders DROP COLUMN IF EXISTS geocoded_at;  (keep this column — it's still used)

ALTER TABLE drivers
  ADD COLUMN IF NOT EXISTS lat DECIMAL(10,7) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS lng DECIMAL(10,7) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMP NULL DEFAULT NULL;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS dest_lat DECIMAL(10,7) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS dest_lng DECIMAL(10,7) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS geocoded_at TIMESTAMP NULL DEFAULT NULL;

-- Seed driver coordinates (NYC area)
UPDATE drivers SET lat = 40.7580, lng = -73.9855 WHERE name = 'Sean Paul' AND lat IS NULL;
UPDATE drivers SET lat = 40.7282, lng = -73.7949 WHERE name = 'Bob Ross' AND lat IS NULL;
UPDATE drivers SET lat = 40.7549, lng = -73.9840 WHERE name = 'Maya Cruz' AND lat IS NULL;
UPDATE drivers SET lat = 40.7233, lng = -74.0030 WHERE name = 'Aisha Brown' AND lat IS NULL;
UPDATE drivers SET lat = 40.7145, lng = -74.0071 WHERE name = 'Carlos Vega' AND lat IS NULL;

-- Seed destination for test order
UPDATE orders SET dest_lat = 40.7484, dest_lng = -73.9967 WHERE order_id = 'D1001' AND dest_lat IS NULL;
