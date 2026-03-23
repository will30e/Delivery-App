<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$host = "localhost";
$db   = "cse442_2026_spring_team_e_db";
$user = "sliu224";
$pass = "50573862";

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

function respond($code, $payload) {
    http_response_code($code);
    echo json_encode($payload);
    exit;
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

    $sql = "SELECT o.order_id, o.address, o.driver, o.status, o.eta FROM orders o";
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
        $orders[] = $row;

        $st = strtoupper(trim($row["status"]));
        if (isset($counts[$st])) {
            $counts[$st]++;
        }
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
   POST: Create order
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

            $activeStmt = $conn->prepare(
                "SELECT COUNT(*) AS cnt
                 FROM orders
                 WHERE driver = ?
                   AND status <> 'DELIVERED'"
            );
            if (!$activeStmt) {
                throw new Exception("Prepare failed: " . $conn->error);
            }

            $activeStmt->bind_param("s", $driver);
            $activeStmt->execute();
            $activeResult = $activeStmt->get_result();
            $activeRow = $activeResult->fetch_assoc();
            $activeCount = (int)$activeRow["cnt"];
            $activeStmt->close();

            if ($activeCount > 0) {
                $conn->rollback();
                respond(409, ["success" => false, "error" => "Driver already has an active order"]);
            }
        }

        $stmt = $conn->prepare(
            "INSERT INTO orders (order_id, user_id, address, driver, status, eta, latitude, longitude)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        );
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }

        $stmt->bind_param("sissssdd", $order_id, $userId, $address, $driver, $status, $eta, $latitude, $longitude);
        $stmt->execute();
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
        respond(500, ["success" => false, "error" => "Failed to create order"]);
    }
}

/* =========================
   PATCH: Assign / reassign driver
   ========================= */
if ($method === 'PATCH') {
    $data = json_decode(file_get_contents("php://input"), true);

    $order_id   = $data["order_id"] ?? "";
    $new_driver = $data["driver"] ?? "";

    if ($order_id === "" || $new_driver === "") {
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
                   AND status <> 'DELIVERED'"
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

            if ($newDriverActiveCount > 0 && $old_driver !== $new_driver) {
                $conn->rollback();
                respond(409, ["success" => false, "error" => "Driver already has an active order"]);
            }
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
