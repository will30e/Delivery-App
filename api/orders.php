<?php
// Cache bust: 2026-04-06 - removed driver active order validation
require_once __DIR__ . '/bootstrap.php';

function geocodeAddress($address, $apiKey) {
    $url = "https://api.geoapify.com/v1/geocode/search?text=" .
        urlencode($address) . "&limit=1&apiKey=" . urlencode($apiKey);
    $response = @file_get_contents($url);
    if ($response === false) return null;
    $data = json_decode($response, true);
    if (!isset($data["features"]) || !is_array($data["features"]) || count($data["features"]) === 0) return null;
    $coords = $data["features"][0]["geometry"]["coordinates"] ?? null;
    if (!$coords || count($coords) < 2) return null;
    return ["lng" => (float)$coords[0], "lat" => (float)$coords[1]];
}

$method = $_SERVER['REQUEST_METHOD'];

/* =========================
   GET: Read orders
   ========================= */
if ($method === 'GET') {
    $email  = $_GET["email"] ?? null;
    $status = $_GET["status"] ?? null;
    $driver = $_GET["driver"] ?? null;

    $validStatuses = ['New', 'In Transit', 'Delivered', 'Cancelled'];

    if ($status !== null && $status !== '') {
        if (!in_array($status, $validStatuses)) {
            respond(400, ["success" => false, "error" => "Invalid filter parameter."]);
        }
    }

    $sql = "SELECT o.id, o.order_id, o.address, o.driver, o.status, o.eta, o.eta_started_at, o.dest_lat, o.dest_lng FROM orders o";
    $where = [];
    $types = "";
    $params = [];

    if ($email) {
        $sql .= " INNER JOIN users u ON o.user_id = u.id";
        $where[] = "u.email = ?";
        $types .= "s";
        $params[] = $email;
    }

    if ($status !== null && $status !== '') {
        $where[] = "o.status = ?";
        $types .= "s";
        $params[] = $status;
    }

    if ($driver !== null && $driver !== '') {
        $where[] = "o.driver = ?";
        $types .= "s";
        $params[] = $driver;
    }

    if (count($where) > 0) {
        $sql .= " WHERE " . implode(" AND ", $where);
    }

    $sql .= " ORDER BY o.id ASC";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(500, ["success" => false, "error" => "Prepare failed"]);
    }

    if (count($params) > 0) {
        $stmt->bind_param($types, ...$params);
    }

    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    $counts = [
        "NEW" => 0,
        "IN_QUEUE" => 0,
        "IN_TRANSIT" => 0,
        "DELIVERED" => 0
    ];

    while ($row = $result->fetch_assoc()) {
        // Geocode if missing coordinates
        $needsGeocode = ($row["dest_lat"] === null || $row["dest_lng"] === null) && !empty($row["address"]);
        if ($needsGeocode) {
            $coords = geocodeAddress($row["address"], $GEOAPIFY_API_KEY);
            if ($coords) {
                $row["dest_lat"] = $coords["lat"];
                $row["dest_lng"] = $coords["lng"];
                $updateStmt = $conn->prepare("UPDATE orders SET dest_lat = ?, dest_lng = ?, geocoded_at = NOW() WHERE id = ?");
                if ($updateStmt) {
                    $lat = (float)$row["dest_lat"];
                    $lng = (float)$row["dest_lng"];
                    $oid = (int)$row["id"];
                    $updateStmt->bind_param("ddi", $lat, $lng, $oid);
                    $updateStmt->execute();
                    $updateStmt->close();
                }
            }
        }

        $st = strtoupper(trim($row["status"]));
        if (isset($counts[$st])) {
            $counts[$st]++;
        }

        $orders[] = [
            "order_id"      => $row["order_id"],
            "address"       => $row["address"],
            "driver"        => $row["driver"],
            "status"        => $row["status"],
            "eta"           => $row["eta"],
            "eta_started_at" => (int)$row["eta_started_at"],
            "latitude"      => $row["dest_lat"] !== null ? (float)$row["dest_lat"] : null,
            "longitude"     => $row["dest_lng"] !== null ? (float)$row["dest_lng"] : null
        ];
    }

    $stmt->close();
    $conn->close();

    respond(200, [
        "success" => true,
        "counts" => $counts,
        "orders" => $orders
    ]);
}

/* =========================
   POST: Create order - NO VALIDATION
   ========================= */
if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);

    $order_id = $data["order_id"] ?? "";
    $email    = $data["email"] ?? "";
    $address  = $data["address"] ?? "";
    $driver   = $data["driver"] ?? "Unassigned";
    $status   = strtoupper($data["status"] ?? "NEW");
    $eta      = $data["eta"] ?? "";
    $latitude = isset($data["latitude"]) && is_numeric($data["latitude"]) ? (float)$data["latitude"] : null;
    $longitude = isset($data["longitude"]) && is_numeric($data["longitude"]) ? (float)$data["longitude"] : null;
    $eta_started_at = time(); // Start timer immediately when order is created

    if ($order_id === "" || $address === "" || $email === "") {
        respond(400, ["success" => false, "error" => "Missing required fields"]);
    }

    $userStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    if (!$userStmt) {
        respond(500, ["success" => false, "error" => "Prepare failed"]);
    }

    $userStmt->bind_param("s", $email);
    $userStmt->execute();
    $userResult = $userStmt->get_result();

    if ($userResult->num_rows === 0) {
        $userStmt->close();
        respond(404, ["success" => false, "error" => "User not found"]);
    }

    $userRow = $userResult->fetch_assoc();
    $userId = $userRow["id"];
    $userStmt->close();

    $conn->begin_transaction();

    try {
        if ($driver !== "" && $driver !== "Unassigned") {
            $driverStmt = $conn->prepare("SELECT id FROM drivers WHERE name = ?");
            if (!$driverStmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }

            $driverStmt->bind_param("s", $driver);
            $driverStmt->execute();
            $driverResult = $driverStmt->get_result();

            if ($driverResult->num_rows === 0) {
                $driverStmt->close();
                $conn->rollback();
                respond(404, ["success" => false, "error" => "Driver not found"]);
            }
            $driverStmt->close();
        }

        $stmt = $conn->prepare(
            "INSERT INTO orders (order_id, user_id, address, driver, status, eta, eta_started_at, dest_lat, dest_lng)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        );
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }

        $stmt->bind_param("sissssidd", $order_id, $userId, $address, $driver, $status, $eta, $eta_started_at, $latitude, $longitude);
        $stmt->execute();
        error_log("[ORDER CREATE] Created order $order_id with eta_started_at=$eta_started_at, affected rows=" . $stmt->affected_rows);
        $stmt->close();

        if ($driver !== "" && $driver !== "Unassigned") {
            $busyStmt = $conn->prepare("UPDATE drivers SET status = 'busy' WHERE name = ?");
            if (!$busyStmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }

            $busyStmt->bind_param("s", $driver);
            $busyStmt->execute();
            $busyStmt->close();
        }

        $conn->commit();
        respond(200, ["success" => true]);
    } catch (Exception $e) {
        $conn->rollback();
        respond(500, ["success" => false, "error" => "Failed to create order: " . $e->getMessage()]);
    }
}

/* =========================
   PATCH: Assign / reassign driver
   ========================= */
if ($method === 'PATCH') {
    $data = json_decode(file_get_contents("php://input"), true);

    $order_id   = $data["order_id"] ?? "";
    $new_driver = $data["driver"] ?? "";
    $new_status = $data["status"] ?? "";

    if ($order_id === "") {
        respond(400, ["success" => false, "error" => "Missing required fields"]);
    }

    // Handle status-only updates (for auto-transitions)
    if ($new_status !== "" && $new_driver === "") {
        $new_status = strtoupper($new_status);
        try {
            $stmt = $conn->prepare("UPDATE orders SET status = ? WHERE order_id = ?");
            if (!$stmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }
            $stmt->bind_param("ss", $new_status, $order_id);
            $stmt->execute();
            $stmt->close();
            respond(200, ["success" => true]);
        } catch (Exception $e) {
            respond(500, ["success" => false, "error" => "Failed to update status: " . $e->getMessage()]);
        }
    }

    // Handle driver updates (original logic)
    if ($new_driver === "") {
        respond(400, ["success" => false, "error" => "Missing required fields"]);
    }

    $conn->begin_transaction();

    try {
        $orderStmt = $conn->prepare(
            "SELECT driver, status FROM orders WHERE order_id = ?"
        );
        if (!$orderStmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }

        $orderStmt->bind_param("s", $order_id);
        $orderStmt->execute();
        $orderResult = $orderStmt->get_result();

        if ($orderResult->num_rows === 0) {
            $orderStmt->close();
            $conn->rollback();
            respond(404, ["success" => false, "error" => "Order not found"]);
        }

        $orderRow = $orderResult->fetch_assoc();
        $old_driver = $orderRow["driver"] ?? "";
        $order_status = strtoupper($orderRow["status"] ?? "");
        $orderStmt->close();

        if ($order_status === "DELIVERED") {
            $conn->rollback();
            respond(400, ["success" => false, "error" => "Delivered order cannot be reassigned"]);
        }

        if ($new_driver !== "Unassigned") {
            $driverStmt = $conn->prepare(
                "SELECT id, status FROM drivers WHERE name = ?"
            );
            if (!$driverStmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }

            $driverStmt->bind_param("s", $new_driver);
            $driverStmt->execute();
            $driverResult = $driverStmt->get_result();

            if ($driverResult->num_rows === 0) {
                $driverStmt->close();
                $conn->rollback();
                respond(404, ["success" => false, "error" => "Driver not found"]);
            }
            $driverStmt->close();

            $activeStmt = $conn->prepare(
                "SELECT COUNT(*) AS cnt
                 FROM orders
                 WHERE driver = ?
                   AND UPPER(status) <> 'DELIVERED'"
            );
            if (!$activeStmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }

            $activeStmt->bind_param("s", $new_driver);
            $activeStmt->execute();
            $activeResult = $activeStmt->get_result();
            $activeRow = $activeResult->fetch_assoc();
            $newDriverActiveCount = (int)$activeRow["cnt"];
            $activeStmt->close();
        }

        $updateOrderStmt = $conn->prepare(
            "UPDATE orders SET driver = ? WHERE order_id = ?"
        );
        if (!$updateOrderStmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }

        $updateOrderStmt->bind_param("ss", $new_driver, $order_id);
        $updateOrderStmt->execute();
        $updateOrderStmt->close();

        if ($new_driver !== "Unassigned") {
            $busyStmt = $conn->prepare(
                "UPDATE drivers SET status = 'busy' WHERE name = ?"
            );
            if (!$busyStmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }

            $busyStmt->bind_param("s", $new_driver);
            $busyStmt->execute();
            $busyStmt->close();
        }

        if ($old_driver !== "" && $old_driver !== "Unassigned" && $old_driver !== $new_driver) {
            $checkOldStmt = $conn->prepare(
                "SELECT COUNT(*) AS cnt
                 FROM orders
                 WHERE driver = ?
                   AND status <> 'DELIVERED'"
            );
            if (!$checkOldStmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }

            $checkOldStmt->bind_param("s", $old_driver);
            $checkOldStmt->execute();
            $oldResult = $checkOldStmt->get_result();
            $oldRow = $oldResult->fetch_assoc();
            $activeCount = (int)$oldRow["cnt"];
            $checkOldStmt->close();

            if ($activeCount === 0) {
                $releaseStmt = $conn->prepare(
                    "UPDATE drivers SET status = 'available' WHERE name = ?"
                );
                if (!$releaseStmt) {
                    throw new Exception("Prepare failed: " . $conn->error);
                }

                $releaseStmt->bind_param("s", $old_driver);
                $releaseStmt->execute();
                $releaseStmt->close();
            }
        }

        $conn->commit();
        respond(200, ["success" => true]);
    } catch (Exception $e) {
        $conn->rollback();
        respond(500, ["success" => false, "error" => "Failed to update assignment"]);
    }
}

$conn->close();
respond(405, ["success" => false, "error" => "Method not allowed"]);
?>
