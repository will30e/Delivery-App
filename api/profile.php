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

  $stmt = $conn->prepare("\n    SELECT id, email, name, profile_picture_url\n    FROM users\n    WHERE email = ?\n    LIMIT 1\n  ");

  if (!$stmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database prepare failed"]);
    exit;
  }

  $stmt->bind_param('s', $email);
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
      "id" => $row['id'],
      "email" => $row['email'],
      "name" => $row['name'] ?? '',
      "profile_picture_url" => $row['profile_picture_url'] ?? ''
    ]
  ]);

  $stmt->close();
  $conn->close();
  exit;
}

if ($method === 'POST') {
  $data = json_decode(file_get_contents('php://input'), true);

  $email = trim($data['email'] ?? '');
  $name = trim($data['name'] ?? '');

  if ($email === '' || $name === '') {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing email or name"]);
    exit;
  }

  $stmt = $conn->prepare("\n    UPDATE users\n    SET name = ?\n    WHERE email = ?\n  ");

  if (!$stmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database prepare failed"]);
    exit;
  }

  $stmt->bind_param('ss', $name, $email);

  if (!$stmt->execute()) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Failed to update profile"]);
    $stmt->close();
    $conn->close();
    exit;
  }

  $stmt->close();

  $fetchStmt = $conn->prepare("\n    SELECT id, email, name, profile_picture_url\n    FROM users\n    WHERE email = ?\n    LIMIT 1\n  ");

  if (!$fetchStmt) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database prepare failed"]);
    $conn->close();
    exit;
  }

  $fetchStmt->bind_param('s', $email);
  $fetchStmt->execute();
  $result = $fetchStmt->get_result();
  $row = $result->fetch_assoc();

  echo json_encode([
    "success" => true,
    "message" => "Profile updated successfully",
    "user" => [
      "id" => $row['id'] ?? null,
      "email" => $row['email'] ?? $email,
      "name" => $row['name'] ?? $name,
      "profile_picture_url" => $row['profile_picture_url'] ?? ''
    ]
  ]);

  $fetchStmt->close();
  $conn->close();
  exit;
}

http_response_code(405);
echo json_encode(["success" => false, "error" => "Method not allowed"]);
?>
