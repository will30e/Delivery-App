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
  if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['error'] === UPLOAD_ERR_FORM_SIZE) {
    echo json_encode(["success" => false, "error" => "The uploaded image is too large"]);
  } else {
    echo json_encode(["success" => false, "error" => "Upload failed"]);
  }
  exit;
}

<<<<<<< HEAD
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

$allowed = [
  'image/jpeg' => 'jpg',
  'image/png' => 'png'
];

if (!isset($allowed[$mime])) {
=======
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = $finfo ? finfo_file($finfo, $file['tmp_name']) : false;
if ($finfo) finfo_close($finfo);

if ($mime !== 'image/png' && $mime !== 'image/jpeg') {
>>>>>>> origin/dev
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "error" => "The format of the uploaded image is incorrect, please try again"
  ]);
  exit;
}

<<<<<<< HEAD
$extension = $allowed[$mime];

=======
if ($file['size'] > 5 * 1024 * 1024) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "The uploaded image is too large"]);
  exit;
}

$extension = $mime === 'image/png' ? 'png' : 'jpg';

>>>>>>> origin/dev
$stmt = $conn->prepare("SELECT id, profile_picture_url FROM users WHERE email = ? LIMIT 1");

if (!$stmt) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Database prepare failed"]);
  exit;
}

$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();
<<<<<<< HEAD

if ($result->num_rows !== 1) {
  http_response_code(404);
  echo json_encode(["success" => false, "error" => "User not found"]);
  $stmt->close();
  $conn->close();
  exit;
}

$user = $result->fetch_assoc();
$userId = $user['id'];
$oldPath = $user['profile_picture_url'] ?? '';
$stmt->close();

/*
  Save files outside /api:
  /data/web/.../s26-shallow-seek/uploads/profile/
*/
$uploadDir = __DIR__ . '/../uploads/profile/';

if (!is_dir($uploadDir)) {
  if (!mkdir($uploadDir, 0775, true)) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Failed to create upload directory"]);
    $conn->close();
    exit;
  }
}

if (!is_writable($uploadDir)) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Upload directory is not writable"]);
  $conn->close();
  exit;
}

$newFileName = $userId . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $extension;
$targetPath = $uploadDir . $newFileName;

/*
  Public path saved to database.
  Frontend should use this as image src.
*/
$dbPath = '/uploads/profile/' . $newFileName;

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
  @unlink($targetPath);
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Database prepare failed"]);
  $conn->close();
  exit;
}

$updateStmt->bind_param("ss", $dbPath, $email);

if ($updateStmt->execute()) {
  if (!empty($oldPath) && strpos($oldPath, '/uploads/profile/') === 0) {
    $oldAbs = __DIR__ . '/..' . $oldPath;
    if (is_file($oldAbs)) {
      @unlink($oldAbs);
    }
  }

  echo json_encode([
    "success" => true,
    "message" => "Profile picture updated successfully",
    "profile_picture_url" => $dbPath,
    "image_url" => $dbPath
=======

if ($result->num_rows !== 1) {
  http_response_code(404);
  echo json_encode(["success" => false, "error" => "User not found"]);
  $stmt->close();
  $conn->close();
  exit;
}

$user = $result->fetch_assoc();
$userId = $user['id'];
$oldPath = $user['profile_picture_url'];
$stmt->close();

$uploadDir = __DIR__ . '/uploads/profile/';

if (!is_dir($uploadDir)) {
  mkdir($uploadDir, 0755, true);
}

$newFileName = $userId . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $extension;
$targetPath = $uploadDir . $newFileName;
$dbPath = '/api/uploads/profile/' . $newFileName;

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
  @unlink($targetPath);
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Database prepare failed"]);
  $conn->close();
  exit;
}

$updateStmt->bind_param("ss", $dbPath, $email);

if ($updateStmt->execute()) {
  if (!empty($oldPath)) {
    $oldAbs = __DIR__ . preg_replace('#^/api#', '', $oldPath);
    if (is_file($oldAbs)) @unlink($oldAbs);
  }
  echo json_encode([
    "success" => true,
    "message" => "Profile picture updated successfully",
    "profile_picture_url" => $dbPath
>>>>>>> origin/dev
  ]);
} else {
  @unlink($targetPath);
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Failed to update profile picture"
  ]);
}

$updateStmt->close();
$conn->close();
?>