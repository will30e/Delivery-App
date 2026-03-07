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
$db   = "cse442_2026_spring_team_e_db";
$user = "sliu224";
$pass = "50573862";

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    $conn->close();
    exit;
}

$status = $_GET["status"] ?? "";

if ($status !== "") {
    $stmt = $conn->prepare("SELECT id, name, status, phone, address FROM drivers WHERE status = ? ORDER BY name ASC");
    $stmt->bind_param("s", $status);
} else {
    $stmt = $conn->prepare("SELECT id, name, status, phone, address FROM drivers ORDER BY name ASC");
}

$stmt->execute();
$result = $stmt->get_result();

$drivers = [];
while ($row = $result->fetch_assoc()) {
    $drivers[] = $row;
}

$stmt->close();
$conn->close();

echo json_encode(["success" => true, "drivers" => $drivers]);
?>
