<?php
require_once __DIR__ . '/bootstrap.php';

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
  $email = trim($_GET['email'] ?? '');

  if ($email === '') {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing email"]);
    exit;
  }

  $stmt = $conn->prepare("
        SELECT id, email, name, profile_picture_url
        FROM users
        WHERE email = ?
        LIMIT 1
    ");

  if (!$stmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database prepare failed"]);
    exit;
  }

  $stmt->bind_param("s", $email);
  $stmt->execute();
  $result = $stmt->get_result();

  if ($result->num_rows !== 1) {
    http_response_code(404);
    echo json_encode(["success" => false, "error" => "User not found"]);
    $stmt->close();
    $conn->close();
    exit;
  }

  $row = $result->fetch_assoc();

  echo json_encode([
    "success" => true,
    "user" => [
      "id" => $row["id"],
      "email" => $row["email"],
      "name" => $row["name"] ?? "",
      "profile_picture_url" => $row["profile_picture_url"] ?? ""
    ]
  ]);

  $stmt->close();
  $conn->close();
  exit;
}

if ($method === 'POST') {
  $data = json_decode(file_get_contents("php://input"), true);

  $email = trim($data["email"] ?? "");
  $name = trim($data["name"] ?? "");

  if ($email === '' || $name === '') {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing email or name"]);
    exit;
  }

  $stmt = $conn->prepare("
        UPDATE users
        SET name = ?
        WHERE email = ?
    ");

  if (!$stmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database prepare failed"]);
    exit;
  }

  $stmt->bind_param("ss", $name, $email);

  if ($stmt->execute()) {
    echo json_encode([
      "success" => true,
      "message" => "Profile updated successfully"
    ]);
  } else {
    http_response_code(500);
    echo json_encode([
      "success" => false,
      "error" => "Failed to update profile"
    ]);
  }

  $stmt->close();
  $conn->close();
  exit;
}

http_response_code(405);
echo json_encode(["success" => false, "error" => "Method not allowed"]);
?>
