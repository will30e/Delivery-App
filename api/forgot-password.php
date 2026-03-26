<?php
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . "/PHPMailer/src/Exception.php";
require_once __DIR__ . "/PHPMailer/src/PHPMailer.php";
require_once __DIR__ . "/PHPMailer/src/SMTP.php";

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
$allowed_hosts = [
  "cattle.cse.buffalo.edu",
  "aptitude.cse.buffalo.edu"
];

$current_host = $_SERVER['HTTP_HOST'] ?? '';

// 只允许已知 host，防止 Host Header 被乱传
if (!in_array($current_host, $allowed_hosts, true)) {
  $current_host = "cattle.cse.buffalo.edu"; // fallback
}

$FRONTEND_BASE = "https://" . $current_host . "/CSE442/2026-Spring/cse-442e/backup/frontend";
$reset_url = $FRONTEND_BASE . "/#/reset-password?token=" . urlencode($token) . "&email=" . urlencode($email);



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