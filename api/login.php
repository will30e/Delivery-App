<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* $host = "localhost";
$db = "cse442_2026_spring_team_e_db";
$user = "root";
$pass = ""; */

$host = "localhost";
$db = "cse442_2026_spring_team_e_db";
$user = "sliu224";
$pass = "50573862";


$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Database connection failed"
    ]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

$email = $data["email"] ?? "";
$password = $data["password"] ?? "";

if ($email === "" || $password === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "Missing email or password"
    ]);
    exit;
}

$stmt = $conn->prepare("SELECT id, email, password_hash FROM users WHERE email = ?");
if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Prepare failed",
        "details" => $conn->error
    ]);
    exit;
}

$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows !== 1) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "error" => "Invalid email or password"
    ]);
    exit;
}

$row = $result->fetch_assoc();
$stored = $row["password_hash"];

// 开发阶段兼容：支持哈希密码，也支持旧的明文密码
$isValid =
    password_verify($password, $stored) ||
    $password === $stored;

if ($isValid) {
    echo json_encode([
        "success" => true,
        "user" => [
            "id" => $row["id"],
            "email" => $row["email"]
        ]
    ]);
} else {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "error" => "Invalid email or password"
    ]);
}

$stmt->close();
$conn->close();
?>