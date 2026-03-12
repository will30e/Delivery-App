<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$host = "localhost";
$db = "cse442_2026_spring_team_e_db";
$user = "root";
$pass = "";


/* $host = "localhost";
$db   = "cse442_2026_spring_team_e_db";
$user = "sliu224";
$pass = "50573862"; */

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

$email = $_GET["email"] ?? "";

if ($email === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing email parameter"]);
    exit;
}

// Get user ID
$userStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$userStmt->bind_param("s", $email);
$userStmt->execute();
$userResult = $userStmt->get_result();

if ($userResult->num_rows === 0) {
    echo json_encode(["success" => true, "counts" => ["NEW" => 0, "IN_QUEUE" => 0, "IN_TRANSIT" => 0, "DELIVERED" => 0], "orders" => []]);
    $userStmt->close();
    $conn->close();
    exit;
}

$userRow = $userResult->fetch_assoc();
$user_id = $userRow["id"];
$userStmt->close();

// Get status counts
$countStmt = $conn->prepare("SELECT status, COUNT(*) as cnt FROM orders WHERE user_id = ? GROUP BY status");
$countStmt->bind_param("i", $user_id);
$countStmt->execute();
$countResult = $countStmt->get_result();

$counts = ["NEW" => 0, "IN_QUEUE" => 0, "IN_TRANSIT" => 0, "DELIVERED" => 0];
while ($row = $countResult->fetch_assoc()) {
    $status = strtoupper($row["status"]);
    if (isset($counts[$status])) {
        $counts[$status] = (int)$row["cnt"];
    }
}
$countStmt->close();

// Get orders list
$ordersStmt = $conn->prepare(
    "SELECT order_id, address, driver, status, eta FROM orders WHERE user_id = ? ORDER BY id ASC"
);
$ordersStmt->bind_param("i", $user_id);
$ordersStmt->execute();
$ordersResult = $ordersStmt->get_result();

$orders = [];
while ($row = $ordersResult->fetch_assoc()) {
    $orders[] = $row;
}
$ordersStmt->close();

echo json_encode(["success" => true, "counts" => $counts, "orders" => $orders]);

$conn->close();
?>
