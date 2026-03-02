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

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Retrieve orders for a specific user by email
    $email = $_GET["email"] ?? "";

    if ($email === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing email parameter"]);
        exit;
    }

    $stmt = $conn->prepare(
        "SELECT o.order_id, o.address, o.driver, o.status, o.eta
         FROM orders o
         INNER JOIN users u ON o.user_id = u.id
         WHERE u.email = ?
         ORDER BY o.id ASC"
    );
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    while ($row = $result->fetch_assoc()) {
        $orders[] = $row;
    }

    $stmt->close();
    echo json_encode(["success" => true, "orders" => $orders]);

} elseif ($method === 'POST') {
    // Create a new order linked to a user
    $data = json_decode(file_get_contents("php://input"), true);

    $order_id = $data["order_id"] ?? "";
    $email    = $data["email"] ?? "";
    $address  = $data["address"] ?? "";
    $driver   = $data["driver"] ?? "";
    $status   = $data["status"] ?? "New";
    $eta      = $data["eta"] ?? "";

    if ($order_id === "" || $address === "" || $email === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields (order_id, email, address)"]);
        exit;
    }

    // Look up the user ID from email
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
    $user_id = $userRow["id"];
    $userStmt->close();

    // Insert the order
    $stmt = $conn->prepare("INSERT INTO orders (order_id, user_id, address, driver, status, eta) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("sissss", $order_id, $user_id, $address, $driver, $status, $eta);

    if ($stmt->execute()) {
        echo json_encode(["success" => true]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => $conn->error]);
    }

    $stmt->close();
} elseif ($method === 'PATCH') {
    $data = json_decode(file_get_contents("php://input"), true);

    $order_id = $data["order_id"] ?? "";
    $driver   = $data["driver"] ?? "";

    if ($order_id === "" || $driver === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields (order_id, driver)"]);
        exit;
    }

    $stmt = $conn->prepare("UPDATE orders SET driver = ? WHERE order_id = ?");
    $stmt->bind_param("ss", $driver, $order_id);
    $stmt->execute();

    if ($stmt->affected_rows === 0) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "Order not found"]);
    } else {
        echo json_encode(["success" => true]);
    }

    $stmt->close();
} else {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
}

$conn->close();
?>
