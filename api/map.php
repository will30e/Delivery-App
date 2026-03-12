<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, PATCH, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$host = "localhost";
$db   = "cse442_2026_spring_team_e_db";
$user = "sliu224";
$pass = "50573862";

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

function respond($code, $payload) {
    http_response_code($code);
    echo json_encode($payload);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

/* =========================
   GET: Poll driver locations + active orders
   ========================= */
if ($method === 'GET') {
    $email = $_GET["email"] ?? null;
    $managerId = null;

    if ($email) {
        $userStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
        if (!$userStmt) {
            respond(500, ["success" => false, "error" => "Prepare failed"]);
        }
        $userStmt->bind_param("s", $email);
        $userStmt->execute();
        $userResult = $userStmt->get_result();
        if ($userResult->num_rows === 1) {
            $managerId = (int)$userResult->fetch_assoc()["id"];
        }
        $userStmt->close();
    }

    $stmt = $conn->prepare(
        "SELECT d.id, d.name, d.status, d.phone, d.lat, d.lng, d.location_updated_at,
                o.order_id, o.address AS dest_address, o.dest_lat, o.dest_lng,
                o.status AS order_status, o.user_id AS order_owner_id
         FROM drivers d
         LEFT JOIN orders o ON o.driver = d.name AND o.status NOT IN ('DELIVERED', 'Delivered', 'Cancelled')
         WHERE d.status != 'offline'
         ORDER BY d.name ASC"
    );

    if (!$stmt) {
        respond(500, ["success" => false, "error" => "Prepare failed"]);
    }

    $stmt->execute();
    $result = $stmt->get_result();

    $driversMap = [];

    while ($row = $result->fetch_assoc()) {
        $driverId = (int)$row["id"];
        $orderOwnerId = $row["order_owner_id"] !== null ? (int)$row["order_owner_id"] : null;
        $isMine = $managerId !== null && $orderOwnerId === $managerId;

        if (!isset($driversMap[$driverId])) {
            $driversMap[$driverId] = [
                "id"                  => $driverId,
                "name"                => $row["name"],
                "status"              => $row["status"],
                "phone"               => $row["phone"],
                "lat"                 => $row["lat"] !== null ? (float)$row["lat"] : null,
                "lng"                 => $row["lng"] !== null ? (float)$row["lng"] : null,
                "location_updated_at" => $row["location_updated_at"],
                "mine"                => false,
                "active_order"        => null
            ];
        }

        if ($row["order_id"] !== null) {
            $driversMap[$driverId]["mine"] = $isMine;

            // Only expose order details if it belongs to this manager
            if ($isMine) {
                $driversMap[$driverId]["active_order"] = [
                    "order_id"     => $row["order_id"],
                    "address"      => $row["dest_address"],
                    "dest_lat"     => $row["dest_lat"] !== null ? (float)$row["dest_lat"] : null,
                    "dest_lng"     => $row["dest_lng"] !== null ? (float)$row["dest_lng"] : null,
                    "order_status" => $row["order_status"]
                ];
            }
        }
    }

    $stmt->close();
    $conn->close();

    respond(200, [
        "success" => true,
        "drivers" => array_values($driversMap)
    ]);
}

/* =========================
   PATCH: Update driver location
   ========================= */
if ($method === 'PATCH') {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        respond(400, ["success" => false, "error" => "Invalid JSON body"]);
    }

    $driverId = $data["driver_id"] ?? null;
    $lat      = $data["lat"] ?? null;
    $lng      = $data["lng"] ?? null;

    if (!$driverId || $lat === null || $lng === null) {
        respond(400, ["success" => false, "error" => "Missing required fields: driver_id, lat, lng"]);
    }

    if (!is_numeric($lat) || !is_numeric($lng)) {
        respond(400, ["success" => false, "error" => "lat and lng must be numeric"]);
    }

    $lat = (float)$lat;
    $lng = (float)$lng;

    if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
        respond(400, ["success" => false, "error" => "Coordinates out of range"]);
    }

    $stmt = $conn->prepare(
        "UPDATE drivers SET lat = ?, lng = ?, location_updated_at = NOW() WHERE id = ?"
    );
    if (!$stmt) {
        respond(500, ["success" => false, "error" => "Prepare failed"]);
    }

    $stmt->bind_param("ddi", $lat, $lng, $driverId);
    $stmt->execute();

    if ($stmt->affected_rows === 0) {
        $checkStmt = $conn->prepare("SELECT id FROM drivers WHERE id = ?");
        $checkStmt->bind_param("i", $driverId);
        $checkStmt->execute();
        $checkResult = $checkStmt->get_result();

        if ($checkResult->num_rows === 0) {
            $checkStmt->close();
            $stmt->close();
            $conn->close();
            respond(404, ["success" => false, "error" => "Driver not found"]);
        }
        $checkStmt->close();
    }

    $stmt->close();
    $conn->close();

    respond(200, ["success" => true, "message" => "Location updated"]);
}

$conn->close();
respond(405, ["success" => false, "error" => "Method not allowed"]);
?>
