<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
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

$data = json_decode(file_get_contents("php://input"), true);

$email = trim($data["email"] ?? "");
$password = (string) ($data["password"] ?? "");

if ($email === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing email or password"]);
    exit;
}

$stmt = $conn->prepare("SELECT id, email, password_hash FROM users WHERE email = ? LIMIT 1");
if (!$stmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Something went wrong"]);
    exit;
}

$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows !== 1) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Invalid email or password"]);
    $stmt->close();
    $conn->close();
    exit;
}

$row = $result->fetch_assoc();

if (password_verify($password, $row["password_hash"])) {
    echo json_encode([
        "success" => true,
        "user" => [
            "id" => $row["id"],
            "email" => $row["email"]
        ]
    ]);
} else {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Invalid email or password"]);
}

$stmt->close();
$conn->close();
?>