<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(200);
  exit();
}

require_once __DIR__ . "/PHPMailer/src/Exception.php";
require_once __DIR__ . "/PHPMailer/src/PHPMailer.php";
require_once __DIR__ . "/PHPMailer/src/SMTP.php";



header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
  http_response_code(405);
  echo json_encode(["success" => false, "error" => "Method not allowed"]);
  exit;
}

$data = json_decode(file_get_contents("php://input"), true);
$email = isset($data["email"]) ? trim($data["email"]) : "";

if ($email === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Invalid email."]);
  exit;
}

// ===== DB (match your login.php) =====
//$host = "localhost";
//$db = "cse442_2026_spring_team_e_db";
//$user = "sliu224";
//$pass = "50573862";
$host = "localhost";
$db = "cse442_2026_spring_team_e_db";
$user = "root";
$pass = ""; // XAMPP 默认空密码

$conn = new mysqli($host, $user, $pass, $db);
if ($conn->connect_error) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "DB connection failed"]);
  exit;
}
$conn->set_charset("utf8mb4");

// ===== Find user =====
$stmt = $conn->prepare("SELECT id FROM users WHERE email = ? LIMIT 1");
$stmt->bind_param("s", $email);
$stmt->execute();
$res = $stmt->get_result();
$u = $res->fetch_assoc();
$stmt->close();

// 防邮箱枚举
$HIDE_USER_EXISTENCE = true;
if (!$u) {
  $conn->close();
  if ($HIDE_USER_EXISTENCE)
    echo json_encode(["success" => true]);
  else
    echo json_encode(["success" => false, "error" => "Email not found."]);
  exit;
}

// ===== Token =====
$token = bin2hex(random_bytes(32));      // 64 chars
$token_hash = hash("sha256", $token);
$expires = (new DateTime())->add(new DateInterval("PT30M"))->format("Y-m-d H:i:s");

// ===== Save token =====
$upd = $conn->prepare("UPDATE users SET reset_token_hash = ?, reset_token_expires = ? WHERE email = ?");
$upd->bind_param("sss", $token_hash, $expires, $email);
if (!$upd->execute()) {
  $upd->close();
  $conn->close();
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Failed to create reset token."]);
  exit;
}
$upd->close();

// ===== Reset link =====
$FRONTEND_BASE = "http://localhost:5173"; // TODO: 部署后改成线上域名
$reset_url = $FRONTEND_BASE . "/reset-password?token=" . urlencode($token) . "&email=" . urlencode($email);

// ===== PHPMailer =====
require_once __DIR__ . "/PHPMailer/src/Exception.php";
require_once __DIR__ . "/PHPMailer/src/PHPMailer.php";
require_once __DIR__ . "/PHPMailer/src/SMTP.php";

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// 126 SMTP
$SMTP_HOST = "smtp.126.com";
$SMTP_PORT = 465;
$SMTP_USER = "liushuning2004@126.com";
$SMTP_PASS = "PSS85ku4sra2fxX8";

$mail = new PHPMailer(true);

try {
  $mail->isSMTP();
  $mail->Host = $SMTP_HOST;
  $mail->SMTPAuth = true;
  $mail->Username = $SMTP_USER;
  $mail->Password = $SMTP_PASS;
  $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
  $mail->Port = $SMTP_PORT;

  $mail->setFrom($SMTP_USER, "Shallow Seek");
  $mail->addAddress($email);

  $mail->isHTML(true);
  $mail->Subject = "Password Reset Link";
  $mail->Body = "
    <p>You requested to reset your password.</p>
    <p><a href='{$reset_url}'>Reset Password</a></p>
    <p>This link expires in 30 minutes.</p>
  ";
  $mail->AltBody = "Reset Password: {$reset_url}\nExpires in 30 minutes.";

  $mail->send();
} catch (Exception $e) {
  $conn->close();
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Failed to send email."]);
  exit;
}

$conn->close();
echo json_encode(["success" => true]);