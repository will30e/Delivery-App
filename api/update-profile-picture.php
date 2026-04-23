<?php
require_once __DIR__ . '/bootstrap.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(200);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode([
    "success" => false,
    "error" => "Method not allowed"
  ]);
  exit;
}

/*
 * Compatible with possible frontend field names:
 * email field:
 *   - email
 *
 * file field:
 *   - image
 *   - profile_picture
 *   - file
 */

$email = trim($_POST['email'] ?? '');

if ($email === '') {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "Missing email"
  ]);
  exit;
}

$file = null;
$acceptedField = null;

$possibleFields = ['image', 'profile_picture', 'file'];

foreach ($possibleFields as $field) {
  if (isset($_FILES[$field])) {
    $file = $_FILES[$field];
    $acceptedField = $field;
    break;
  }
}

if ($file === null) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "No image uploaded"
  ]);
  exit;
}

if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "Upload failed",
    "upload_error_code" => $file['error'] ?? null
  ]);
  exit;
}

/* validate extension */
$allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
$originalName = $file['name'] ?? '';
$extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

if ($extension === '' || !in_array($extension, $allowedExtensions, true)) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "Invalid image format. Only jpg, jpeg, png, and webp are allowed."
  ]);
  exit;
}

/* validate mime type */
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = $finfo ? finfo_file($finfo, $file['tmp_name']) : '';
if ($finfo) {
  finfo_close($finfo);
}

$allowedMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

if ($mimeType === '' || !in_array($mimeType, $allowedMimeTypes, true)) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "Invalid MIME type"
  ]);
  exit;
}

/* file size limit: 5MB */
$maxSize = 5 * 1024 * 1024;
if (($file['size'] ?? 0) > $maxSize) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "Image is too large. Maximum size is 5MB."
  ]);
  exit;
}

/* find user first */
$stmt = $conn->prepare("
  SELECT id, email, profile_picture_url
  FROM users
  WHERE email = ?
  LIMIT 1
");

if (!$stmt) {
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Database prepare failed"
  ]);
  exit;
}

$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows !== 1) {
  http_response_code(404);
  echo json_encode([
    "success" => false,
    "error" => "User not found"
  ]);
  $stmt->close();
  $conn->close();
  exit;
}

$user = $result->fetch_assoc();
$userId = (int) $user['id'];
$oldProfilePictureUrl = $user['profile_picture_url'] ?? '';

$stmt->close();

/* upload directory */
$uploadDir = dirname(__DIR__) . '/uploads/profile_pictures/';

if (!is_dir($uploadDir)) {
  if (!mkdir($uploadDir, 0777, true) && !is_dir($uploadDir)) {
    http_response_code(500);
    echo json_encode([
      "success" => false,
      "error" => "Failed to create upload directory"
    ]);
    $conn->close();
    exit;
  }
}

/* generate new file name */
$newFileName = 'user_' . $userId . '_' . time() . '.' . $extension;
$targetPath = $uploadDir . $newFileName;

/* path stored in database */
$dbPath = '/uploads/profile_pictures/' . $newFileName;

/* move uploaded file */
if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Failed to save uploaded file"
  ]);
  $conn->close();
  exit;
}

/* update DB */
$updateStmt = $conn->prepare("
  UPDATE users
  SET profile_picture_url = ?
  WHERE email = ?
");

if (!$updateStmt) {
  @unlink($targetPath);
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Database prepare failed"
  ]);
  $conn->close();
  exit;
}

$updateStmt->bind_param("ss", $dbPath, $email);

if (!$updateStmt->execute()) {
  @unlink($targetPath);
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Failed to update profile picture"
  ]);
  $updateStmt->close();
  $conn->close();
  exit;
}

$updateStmt->close();

/* optionally delete old local picture */
if (!empty($oldProfilePictureUrl) && strpos($oldProfilePictureUrl, '/uploads/profile_pictures/') === 0) {
  $oldAbsolutePath = dirname(__DIR__) . $oldProfilePictureUrl;
  if (is_file($oldAbsolutePath)) {
    @unlink($oldAbsolutePath);
  }
}

echo json_encode([
  "success" => true,
  "message" => "Profile picture updated successfully",
  "profile_picture_url" => $dbPath,
  "accepted_file_field" => $acceptedField
]);

$conn->close();
?>