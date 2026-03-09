<?php
header("Content-Type: application/json; charset=UTF-8");

// ====== CORS ======
$ALLOW_ORIGIN = "http://localhost:5173";
header("Access-Control-Allow-Origin: $ALLOW_ORIGIN");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
  http_response_code(204);
  exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
  http_response_code(405);
  echo json_encode(["success" => false, "error" => "Method not allowed"]);
  exit;
}

$data = json_decode(file_get_contents("php://input"), true);
$email = isset($data["email"]) ? trim($data["email"]) : "";
$token = isset($data["token"]) ? trim($data["token"]) : "";
$new_password = isset($data["new_password"]) ? $data["new_password"] : "";

if ($email === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Invalid email."]);
  exit;
}
if ($token === "" || strlen($token) < 20) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Invalid token."]);
  exit;
}
//if ($new_password === "" || strlen($new_password) < 6) {
//  http_response_code(400);
//  echo json_encode(["success" => false, "error" => "Password must be at least 6 characters."]);
//  exit;
//}

// ===== DB =====
$DB_HOST = "aptitude.cse.buffalo.edu";
$DB_USER = "sliu224";
$DB_PASS = "50573862";
$DB_NAME = "cse442_2026_spring_team_e_db";
// $host = "localhost";
//$db = "cse442_2026_spring_team_e_db";
//$user = "root";
//$pass = "";

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
  $conn = new mysqli($host, $user, $pass, $db);
  $conn->set_charset("utf8mb4");

  // 取出 token_hash + expires + password_hash
  $stmt = $conn->prepare("SELECT reset_token_hash, reset_token_expires FROM users WHERE email = ? LIMIT 1");
  $stmt->bind_param("s", $email);
  $stmt->execute();
  $res = $stmt->get_result();
  if ($res->num_rows !== 1) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Invalid link (email not found)."]);
    exit;
  }
  $row = $res->fetch_assoc();
  $stmt->close();

  if (!$row["reset_token_hash"] || !$row["reset_token_expires"]) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Reset link is not active. Please request a new one."]);
    exit;
  }

  // 校验过期
  $now = new DateTime("now");
  $expires = new DateTime($row["reset_token_expires"]);
  if ($expires < $now) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Reset link expired. Please request a new one."]);
    exit;
  }

  // 校验 token
  $token_hash = hash("sha256", $token);
  if (!hash_equals($row["reset_token_hash"], $token_hash)) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Invalid reset token."]);
    exit;
  }

  // 更新密码bcrypt
  $new_password_hash = password_hash($new_password, PASSWORD_BCRYPT);

  $upd = $conn->prepare("UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL WHERE email = ?");
  $upd->bind_param("ss", $new_password_hash, $email);
  $upd->execute();
  $upd->close();

  echo json_encode(["success" => true]);
  $conn->close();
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Server error."]);
}