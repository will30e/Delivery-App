<?php
header("Content-Type: application/json");

$DB_HOST = "localhost";
$DB_USER = "sliu224";
$DB_PASS = "50573862";
$DB_NAME = "cse442_2026_spring_team_e_db";

$conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["error" => "DB connection failed"]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

$email = $data["email"] ?? "";
$password = $data["password"] ?? "";
$password_hash = password_hash($password, PASSWORD_DEFAULT);

if ($email === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["error" => "Missing fields"]);
    exit;
}


$sql = "INSERT INTO users (email, password_hash) VALUES (?, ?)";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ss", $email, $password_hash);

if ($stmt->execute()) {
    echo json_encode(["success" => true]);
} else {
    echo json_encode(["success" => false, "error" => $conn->error]);
}

$stmt->close();
$conn->close();
?>