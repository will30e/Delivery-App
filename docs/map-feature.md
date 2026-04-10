# Map Feature — How It Works

## Overview

The map shows all active (non-offline) delivery drivers on a live map inside the Dashboard. Managers can see where their drivers are in real time and track active deliveries.

---

## The Three Layers

### 1. Database (MySQL)

Two tables got new columns for the map:

**drivers** — got `lat`, `lng`, and `location_updated_at`
```
| id | name       | status    | lat       | lng        |
|----|------------|-----------|-----------|------------|
| 1  | Sean Paul  | busy      | 40.7580   | -73.9855   |
| 2  | Bob Ross   | available | 40.7282   | -73.7949   |
| 3  | Maya Cruz  | busy      | 40.7549   | -73.9840   |
```

**orders** — got `dest_lat` and `dest_lng` (the delivery destination coordinates)
```
| order_id | driver    | status     | dest_lat  | dest_lng   |
|----------|-----------|------------|-----------|------------|
| MAP-001  | Sean Paul | In Transit | 40.7484   | -73.9967   |
```

These columns are added by running `database/migrate_map.sql` in phpMyAdmin.

---

### 2. Backend (`api/map.php`)

A single PHP file with two endpoints:

#### `GET /api/map.php?email=user@example.com`

This is what the map calls every 5 seconds to get fresh data.

**What it does, step by step:**

1. Takes the logged-in manager's email from the URL
2. Looks up that manager's user ID in the `users` table
3. Queries all non-offline drivers, LEFT JOINed with their active orders
4. For each driver, checks: *does the active order belong to THIS manager?*
   - If yes → sets `mine: true` and includes order details (destination, address, status)
   - If no → sets `mine: false` and hides order details
5. Returns a JSON array of drivers

**Example response:**
```json
{
  "success": true,
  "drivers": [
    {
      "id": 1,
      "name": "Sean Paul",
      "status": "busy",
      "lat": 40.758,
      "lng": -73.9855,
      "mine": true,
      "active_order": {
        "order_id": "MAP-001",
        "address": "350 5th Ave, New York",
        "dest_lat": 40.7484,
        "dest_lng": -73.9967,
        "order_status": "In Transit"
      }
    },
    {
      "id": 2,
      "name": "Bob Ross",
      "status": "available",
      "lat": 40.7282,
      "lng": -73.7949,
      "mine": false,
      "active_order": null
    }
  ]
}
```

#### `PATCH /api/map.php`

Updates a driver's GPS coordinates. Body: `{ "driver_id": 1, "lat": 40.76, "lng": -73.98 }`

This would be called by a driver's mobile app (not used in the frontend yet).

---

### 3. Frontend (`components/DeliveryMap.jsx`)

A React component using [react-leaflet](https://react-leaflet.js.org/) that lives inside the Dashboard page.

#### How it works:

1. **On mount**: Fetches driver data from `GET /api/map.php?email=...`
2. **Every 5 seconds**: Re-fetches to get updated positions (polling)
3. **Renders markers** on the map for each driver

#### Marker colors and behavior:

| Driver Status | Color | Clickable? | Pulse Animation |
|--------------|-------|------------|-----------------|
| Available | Green | Yes (by everyone) | None |
| Busy (your driver) | Blue | Yes | Strong pulse |
| Busy (someone else's driver) | Gray | No | Subtle pulse |

#### What happens when you click a marker:

- **Available driver**: Shows a popup with name, status, and phone number
- **Your busy driver**: Shows popup with name, phone, AND order details (order ID, destination address, delivery status). Also draws a **dashed blue line** from the driver to the delivery destination.
- **Other manager's busy driver**: Not clickable — you can see they exist, but can't see their delivery info

#### The "ownership" rule:

> A busy driver is "yours" if the order they're delivering was created by you (your `user_id` matches the order's `user_id`).

This means Manager A and Manager B can both see the same driver on the map, but only the manager who placed the order can click on them and see the route.

---

## File Map

```
database/
  migrate_map.sql        ← Run once to add lat/lng columns + seed data

api/
  map.php                ← GET (poll drivers) + PATCH (update location)

frontend/src/
  components/
    DeliveryMap.jsx      ← The map React component
    DeliveryMap.css      ← Map marker styles + animations
  pages/
    Dashboard.jsx        ← Mounts <DeliveryMap /> below the orders table
```

---

## How to Set Up Locally

1. **Run the migration** in phpMyAdmin:
   - Open `database/migrate_map.sql` and execute it

2. **Seed test data** (so you have drivers on the map):
   ```sql
   -- Assign drivers to orders for your test user
   UPDATE orders SET driver = 'Sean Paul', status = 'In Transit'
     WHERE order_id = 'YOUR-ORDER-ID';
   UPDATE drivers SET status = 'busy' WHERE name = 'Sean Paul';
   ```

3. **Install frontend dependencies**:
   ```bash
   cd frontend
   npm install react-leaflet leaflet
   ```

4. **Copy API to XAMPP**:
   ```bash
   sudo cp -r api/ /Applications/XAMPP/xamppfiles/htdocs/s26-shallow-seek/api/
   ```

5. **Run dev server**: `npm run dev` → open Dashboard → map should appear with markers

---

## Common Issues

| Problem | Cause | Fix |
|---------|-------|-----|
| Map is blank, no markers | No drivers with lat/lng in DB | Run `migrate_map.sql` to seed coordinates |
| All markers are green | No drivers set to `busy` | Run `UPDATE drivers SET status = 'busy' WHERE name = '...'` |
| Can't click blue marker / no route line | Order's `dest_lat`/`dest_lng` is NULL | `UPDATE orders SET dest_lat = 40.74, dest_lng = -73.99 WHERE order_id = '...'` |
| 500 error in console | DB credentials wrong in `map.php` | Update `$user`/`$pass` to match your local MySQL |
| Markers don't update position | PATCH endpoint not being called | Expected — no driver mobile app yet, positions are static seeds |
