<?php
header("Content-Type: application/json; charset=UTF-8");

// ====== CORS ======

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = [
  "http://localhost:5173",
  "https://aptitude.cse.buffalo.edu",
  "https://cattle.cse.buffalo.edu"
];

if (in_array($origin, $allowed, true)) {
  header("Access-Control-Allow-Origin: $origin");
} else {
  // 兜底：不回 Origin 也行，避免线上直接被挡（你们也可以改成严格白名单）
  header("Access-Control-Allow-Origin: *");
}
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
$new_password = isset($data["new_password"]) ? (string) $data["new_password"] : "";

// ===== validate =====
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

// 密码校验别注释：否则可重置为空
if ($new_password === "" || strlen($new_password) < 8) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Password must be at least 8 characters."]);
  exit;
}

// ===== DB: 直接复用你们的 db.php（最稳，不影响登录注册） =====
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
  require_once __DIR__ . "/db.php"; // 这里应该创建 $conn，并 set_charset

  // 取出 token_hash + expires
  $stmt = $conn->prepare("SELECT reset_token_hash, reset_token_expires FROM users WHERE email = ? LIMIT 1");
  $stmt->bind_param("s", $email);
  $stmt->execute();
  $res = $stmt->get_result();

  if ($res->num_rows !== 1) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Invalid link."]);
    exit;
  }

  $row = $res->fetch_assoc();
  $stmt->close();

  if (empty($row["reset_token_hash"]) || empty($row["reset_token_expires"])) {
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

  // 校验 token（sha256 hex）
  $token_hash = hash("sha256", $token);
  if (!hash_equals($row["reset_token_hash"], $token_hash)) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Invalid reset token."]);
    exit;
  }

  // 更新密码（推荐 PASSWORD_DEFAULT）
  $new_password_hash = password_hash($new_password, PASSWORD_DEFAULT);

  // 成功后清空 token（防复用）
  $upd = $conn->prepare(
    "UPDATE users
     SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL
     WHERE email = ?"
  );
  $upd->bind_param("ss", $new_password_hash, $email);
  $upd->execute();
  $upd->close();

  $conn->close();
  echo json_encode(["success" => true]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Server error."]);
}