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

$allowedMimeTypes = ['image/png', 'image/jpeg'];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($mimeType, $allowedMimeTypes, true)) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "Please upload a PNG or JPG image"
  ]);
  exit;
}

$imageBinary = file_get_contents($file['tmp_name']);
if ($imageBinary === false) {
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Failed to read uploaded image"
  ]);
  exit;
}

$base64Image = 'data:' . $mimeType . ';base64,' . base64_encode($imageBinary);

$stmt = $conn->prepare("
  UPDATE users
  SET profile_picture_url = ?
  WHERE email = ?
");

if (!$stmt) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Database prepare failed"]);
  exit;
}

$stmt->bind_param("ss", $base64Image, $email);

if ($stmt->execute()) {
  echo json_encode([
    "success" => true,
    "message" => "Profile picture updated successfully",
    "profile_picture_url" => $base64Image
  ]);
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