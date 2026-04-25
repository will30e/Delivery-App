<?php
require_once __DIR__ . '/api/bootstrap.php';

$stmt = $conn->prepare("UPDATE drivers SET status = 'offline' WHERE name = ?");
$name = "Sean Paul";
$stmt->bind_param("s", $name);
$stmt->execute();

echo "Updated Sean Paul to offline. Rows affected: " . $conn->affected_rows;
$stmt->close();
$conn->close();
?>
