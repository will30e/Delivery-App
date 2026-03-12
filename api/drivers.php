<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, PATCH, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("X-Drivers-Version: patch-enabled-v1");


if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    echo json_encode([
        "success" => true,
        "preflight" => "ok",
        "version" => "patch-v2"
    ]);
    exit;
}

$host = "localhost";
$db = "cse442_2026_spring_team_e_db";
$user = "root";
$pass = "";


/* $host = "localhost";
$db   = "cse442_2026_spring_team_e_db";
$user = "sliu224";
$pass = "50573862"; */

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "DB connection failed",
        "details" => $conn->connect_error
    ]);
    exit;
}

function respond($code, $payload) {
    http_response_code($code);
    echo json_encode($payload);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $status = trim($_GET["status"] ?? "");

    if ($status !== "") {
        $status = strtolower($status);

        if (!in_array($status, ['available', 'busy', 'offline'])) {
            respond(400, [
                "success" => false,
                "error" => "Invalid status filter"
            ]);
        }

        $stmt = $conn->prepare(
            "SELECT id, name, status, phone, address
             FROM drivers
             WHERE status = ?
             ORDER BY name ASC"
        );
        if (!$stmt) {
            respond(500, [
                "success" => false,
                "error" => "Prepare failed",
                "details" => $conn->error
            ]);
        }

        $stmt->bind_param("s", $status);
    } else {
        $stmt = $conn->prepare(
            "SELECT id, name, status, phone, address
             FROM drivers
             ORDER BY name ASC"
        );
        if (!$stmt) {
            respond(500, [
                "success" => false,
                "error" => "Prepare failed",
                "details" => $conn->error
            ]);
        }
    }

    $stmt->execute();
    $result = $stmt->get_result();

    $drivers = [];
    while ($row = $result->fetch_assoc()) {
        $drivers[] = $row;
    }

    $stmt->close();
    $conn->close();

    respond(200, [
        "success" => true,
        "drivers" => $drivers
    ]);
}

if ($method === 'PATCH') {
    $raw = file_get_contents("php://input");
    $data = json_decode($raw, true);

    if (!is_array($data)) {
        respond(400, [
            "success" => false,
            "error" => "Invalid JSON body",
            "raw" => $raw
        ]);
    }

    $driverId = $data["id"] ?? null;
    $action = trim($data["action"] ?? "");

    if (!$driverId || $action === "") {
        respond(400, [
            "success" => false,
            "error" => "Missing required fields"
        ]);
    }

    $conn->begin_transaction();

    try {
        $stmt = $conn->prepare(
            "SELECT id, name, status
             FROM drivers
             WHERE id = ?"
        );
        if (!$stmt) {
            throw new Exception("Prepare failed (select driver): " . $conn->error);
        }

        $stmt->bind_param("i", $driverId);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            $stmt->close();
            $conn->rollback();
            respond(404, [
                "success" => false,
                "error" => "Driver not found"
            ]);
        }

        $driver = $result->fetch_assoc();
        $stmt->close();

        $driverName = $driver["name"];
        $currentStatus = strtolower($driver["status"]);

        if ($action === "set_offline") {
            if ($currentStatus !== "available") {
                $conn->rollback();
                respond(409, [
                    "success" => false,
                    "error" => "Only available drivers can be set offline"
                ]);
            }

            $update = $conn->prepare(
                "UPDATE drivers SET status = 'offline' WHERE id = ?"
            );
            if (!$update) {
                throw new Exception("Prepare failed (set offline): " . $conn->error);
            }

            $update->bind_param("i", $driverId);
            $update->execute();
            $update->close();

            $conn->commit();
            respond(200, [
                "success" => true,
                "message" => "Driver set to offline"
            ]);
        }

        if ($action === "set_available") {
            if ($currentStatus === "busy") {
                $check = $conn->prepare(
                    "SELECT COUNT(*) AS cnt
                     FROM orders
                     WHERE driver = ?
                       AND status <> 'DELIVERED'"
                );
                if (!$check) {
                    throw new Exception("Prepare failed (check active orders): " . $conn->error);
                }

                $check->bind_param("s", $driverName);
                $check->execute();
                $checkResult = $check->get_result();
                $row = $checkResult->fetch_assoc();
                $activeCount = (int)$row["cnt"];
                $check->close();

                if ($activeCount > 0) {
                    $conn->rollback();
                    respond(409, [
                        "success" => false,
                        "error" => "Driver still has active orders"
                    ]);
                }
            }

            $update = $conn->prepare(
                "UPDATE drivers SET status = 'available' WHERE id = ?"
            );
            if (!$update) {
                throw new Exception("Prepare failed (set available): " . $conn->error);
            }

            $update->bind_param("i", $driverId);
            $update->execute();
            $update->close();

            $conn->commit();
            respond(200, [
                "success" => true,
                "message" => "Driver set to available"
            ]);
        }

        $conn->rollback();
        respond(400, [
            "success" => false,
            "error" => "Invalid action"
        ]);
    } catch (Exception $e) {
        $conn->rollback();
        respond(500, [
            "success" => false,
            "error" => "Failed to update driver status",
            "details" => $e->getMessage()
        ]);
    }
}

$conn->close();

respond(405, [
    "success" => false,
    "error" => "Method not allowed"
]);
?>