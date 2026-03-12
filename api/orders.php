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

/* =========================
   GET: Read orders
   ========================= */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    $email = $_GET["email"] ?? null;

    if ($email) {
        $stmt = $conn->prepare("
            SELECT o.order_id, o.address, o.driver, o.status, o.eta
            FROM orders o
            INNER JOIN users u ON o.user_id = u.id
            WHERE u.email = ?
            ORDER BY o.id ASC
        ");
        $stmt->bind_param("s", $email);
    } else {
        $stmt = $conn->prepare("
            SELECT order_id, address, driver, status, eta
            FROM orders
            ORDER BY id ASC
        ");
    }

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => "Failed to prepare query"]);
        exit;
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

        $status = strtoupper(trim($row["status"]));
        if (isset($counts[$status])) {
            $counts[$status]++;
        }
    }

    $stmt->close();

    echo json_encode([
        "success" => true,
        "counts" => $counts,
        "orders" => $orders
    ]);

    $conn->close();
    exit;
}

/* =========================
   POST: Create order
   ========================= */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);

    $email   = $data["email"] ?? "";
    $orderId = $data["order_id"] ?? "";
    $address = $data["address"] ?? "";
    $driver  = $data["driver"] ?? "";
    $status  = $data["status"] ?? "NEW";
    $eta     = $data["eta"] ?? "";

    if ($email === "" || $orderId === "" || $address === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields"]);
        $conn->close();
        exit;
    }

    $userStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $userStmt->bind_param("s", $email);
    $userStmt->execute();
    $userResult = $userStmt->get_result();

    if ($userResult->num_rows === 0) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "User not found"]);
        $userStmt->close();
        $conn->close();
        exit;
    }

    $userRow = $userResult->fetch_assoc();
    $userId = $userRow["id"];
    $userStmt->close();

    $insertStmt = $conn->prepare("
        INSERT INTO orders (order_id, user_id, address, driver, status, eta)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    $insertStmt->bind_param("sissss", $orderId, $userId, $address, $driver, $status, $eta);

    if ($insertStmt->execute()) {
        echo json_encode(["success" => true, "message" => "Order created"]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => "Failed to create order"]);
    }

    $insertStmt->close();
    $conn->close();
    exit;
}

/* =========================
   PATCH: Update driver
   ========================= */
if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
    $data = json_decode(file_get_contents("php://input"), true);

    $orderId = $data["order_id"] ?? "";
    $driver  = $data["driver"] ?? "";

    if ($orderId === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing order_id"]);
        $conn->close();
        exit;
    }

    $stmt = $conn->prepare("UPDATE orders SET driver = ? WHERE order_id = ?");
    $stmt->bind_param("ss", $driver, $orderId);

    if ($stmt->execute()) {
        if ($stmt->affected_rows === 0) {
            http_response_code(404);
            echo json_encode(["success" => false, "error" => "Order not found"]);
        } else {
            echo json_encode(["success" => true]);
        }
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => "Failed to update driver"]);
    }

    $stmt->close();
    $conn->close();
    exit;
}

http_response_code(405);
echo json_encode(["success" => false, "error" => "Method not allowed"]);
$conn->close();
?>