<?php
require_once __DIR__ . '/bootstrap.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(["success" => false, "error" => "Method not allowed"]);
  exit;
}

$email = trim($_POST['email'] ?? '');

if ($email === '') {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Missing email"]);
  exit;
}

if (!isset($_FILES['image'])) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "No image uploaded"]);
  exit;
}

$file = $_FILES['image'];

if ($file['error'] !== UPLOAD_ERR_OK) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Upload failed"]);
  exit;
}

$allowedExtensions = ['jpg', 'jpeg', 'png'];
$originalName = $file['name'];
$extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

if (!in_array($extension, $allowedExtensions, true)) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "The format of the uploaded image is incorrect, please try again"
  ]);
  exit;
}

$stmt = $conn->prepare("SELECT id FROM users WHERE email = ? LIMIT 1");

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

$user = $result->fetch_assoc();
$userId = $user['id'];
$stmt->close();

$uploadDir = dirname(__DIR__) . '/uploads/profile_pictures/';

if (!is_dir($uploadDir)) {
  mkdir($uploadDir, 0777, true);
}

$newFileName = $userId . '_' . time() . '.' . $extension;
$targetPath = $uploadDir . $newFileName;
$dbPath = '/uploads/profile_pictures/' . $newFileName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Failed to save uploaded file"]);
  $conn->close();
  exit;
}

$updateStmt = $conn->prepare("
    UPDATE users
    SET profile_picture_url = ?
    WHERE email = ?
");

if (!$updateStmt) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Database prepare failed"]);
  $conn->close();
  exit;
}

$updateStmt->bind_param("ss", $dbPath, $email);

if ($updateStmt->execute()) {
  echo json_encode([
    "success" => true,
    "message" => "Profile picture updated successfully",
    "profile_picture_url" => $dbPath
  ]);
} else {
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Failed to update profile picture"
  ]);
}

$updateStmt->close();
$conn->close();
?>