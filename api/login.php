<?php
require_once __DIR__ . '/bootstrap.php';

$data = json_decode(file_get_contents("php://input"), true);

$email = trim($data["email"] ?? "");
$password = (string) ($data["password"] ?? "");

if ($email === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing email or password"]);
    exit;
}

$stmt = $conn->prepare("
    SELECT id, email, name, profile_picture_url, password_hash
    FROM users
    WHERE email = ?
    LIMIT 1
");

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
            "email" => $row["email"],
            "name" => $row["name"] ?? "",
            "profile_picture_url" => $row["profile_picture_url"] ?? ""
        ]
    ]);
} else {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Invalid email or password"]);
}

$stmt->close();
$conn->close();
?>