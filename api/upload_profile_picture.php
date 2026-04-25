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
  echo json_encode(["success" => false, "error" => "No file uploaded"]);
  exit;
}

$file = $_FILES['image'];

if ($file['error'] !== UPLOAD_ERR_OK) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Upload failed"]);
  exit;
}

if ($file['size'] > 5 * 1024 * 1024) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "The uploaded image is too large"]);
  exit;
}

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = $finfo ? finfo_file($finfo, $file['tmp_name']) : false;
if ($finfo) {
  finfo_close($finfo);
}

if ($mime !== 'image/png' && $mime !== 'image/jpeg') {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "The format of the uploaded image is incorrect, please try again"
  ]);
  exit;
}

$imageData = file_get_contents($file['tmp_name']);

if ($imageData === false) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Failed to read uploaded file"]);
  exit;
}

$base64Image = 'data:' . $mime . ';base64,' . base64_encode($imageData);

$stmt = $conn->prepare("
  UPDATE users
  SET profile_picture_url = ?
  WHERE email = ?
");

if (!$stmt) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Database prepare failed"]);
  $conn->close();
  exit;
}

$stmt->bind_param("ss", $base64Image, $email);

if ($stmt->execute()) {
  if ($stmt->affected_rows < 1) {
    http_response_code(404);
    echo json_encode(["success" => false, "error" => "User not found"]);
  } else {
    echo json_encode([
      "success" => true,
      "message" => "Profile picture updated successfully",
      "profile_picture_url" => $base64Image,
      "image_url" => $base64Image
    ]);
  }
} else {
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Failed to update profile picture"
  ]);
}

$stmt->close();
$conn->close();
?>