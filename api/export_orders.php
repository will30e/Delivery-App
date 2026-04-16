<?php
require_once __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  http_response_code(405);
  exit;
}

$email = $_GET['email'] ?? null;
$status = $_GET['status'] ?? null;
$driver = $_GET['driver'] ?? null;

$sql = "SELECT o.order_id, o.address, COALESCE(o.driver, '') AS driver_name, o.status, FROM_UNIXTIME(o.eta_started_at) AS created_at FROM orders o";
$where = [];
$types = '';
$params = [];

if ($email) {
  $sql .= " INNER JOIN users u ON o.user_id = u.id";
  $where[] = "u.email = ?";
  $types .= 's';
  $params[] = $email;
}
if ($status) {
  $where[] = "o.status = ?";
  $types .= 's';
  $params[] = $status;
}
if ($driver) {
  $where[] = "o.driver = ?";
  $types .= 's';
  $params[] = $driver;
}
if ($where) {
  $sql .= ' WHERE ' . implode(' AND ', $where);
}
$sql .= ' ORDER BY o.id ASC';

$stmt = $conn->prepare($sql);
if (!$stmt) {
  http_response_code(500);
  exit;
}
if ($params) {
  $stmt->bind_param($types, ...$params);
}
$stmt->execute();
$result = $stmt->get_result();

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="order_history.csv"');

$out = fopen('php://output', 'w');
fputcsv($out, ['order_id', 'destination', 'driver_name', 'status', 'created_at']);

while ($row = $result->fetch_assoc()) {
  fputcsv($out, [
    $row['order_id'],
    $row['address'],
    $row['driver_name'],
    $row['status'],
    $row['created_at'],
  ]);
}

fclose($out);
$stmt->close();
$conn->close();
?>