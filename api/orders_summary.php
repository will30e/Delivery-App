<?php
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "error" => "Method not allowed"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once __DIR__ . "/config.php";

function geocodeAddressGeoapify($address, $apiKey)
{
    $url = "https://api.geoapify.com/v1/geocode/search?text=" .
        urlencode($address) .
        "&limit=1&apiKey=" . urlencode($apiKey);

    $response = @file_get_contents($url);

    if ($response === false) {
        return null;
    }

    $data = json_decode($response, true);

    // 测试出来的是 FeatureCollection + features
    if (
        !isset($data["features"]) ||
        !is_array($data["features"]) ||
        count($data["features"]) === 0
    ) {
        return null;
    }

    $coords = $data["features"][0]["geometry"]["coordinates"] ?? null;

    if (!$coords || count($coords) < 2) {
        return null;
    }

    // GeoJSON 顺序是 [lng, lat]
    return [
        "lng" => (float) $coords[0],
        "lat" => (float) $coords[1]
    ];
}

$conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "DB connection failed"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$conn->set_charset("utf8mb4");

$email = $_GET["email"] ?? "";

if ($email === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "error" => "Missing email parameter"
    ], JSON_UNESCAPED_UNICODE);
    $conn->close();
    exit;
}

// 1. 查用户
$userStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
if (!$userStmt) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Prepare failed",
        "detail" => $conn->error
    ], JSON_UNESCAPED_UNICODE);
    $conn->close();
    exit;
}

$userStmt->bind_param("s", $email);
$userStmt->execute();
$userResult = $userStmt->get_result();

if ($userResult->num_rows === 0) {
    echo json_encode([
        "success" => true,
        "counts" => [
            "NEW" => 0,
            "IN_QUEUE" => 0,
            "IN_TRANSIT" => 0,
            "DELIVERED" => 0
        ],
        "orders" => []
    ], JSON_UNESCAPED_UNICODE);

    $userStmt->close();
    $conn->close();
    exit;
}

$userRow = $userResult->fetch_assoc();
$user_id = (int) $userRow["id"];
$userStmt->close();

// 2. 查状态统计
$countStmt = $conn->prepare("
    SELECT status, COUNT(*) AS cnt
    FROM orders
    WHERE user_id = ?
    GROUP BY status
");
if (!$countStmt) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Prepare failed",
        "detail" => $conn->error
    ], JSON_UNESCAPED_UNICODE);
    $conn->close();
    exit;
}

$countStmt->bind_param("i", $user_id);
$countStmt->execute();
$countResult = $countStmt->get_result();

$counts = [
    "NEW" => 0,
    "IN_QUEUE" => 0,
    "IN_TRANSIT" => 0,
    "DELIVERED" => 0
];

while ($row = $countResult->fetch_assoc()) {
    $status = strtoupper($row["status"]);
    if (isset($counts[$status])) {
        $counts[$status] = (int) $row["cnt"];
    }
}
$countStmt->close();

// 3. 查订单
$ordersStmt = $conn->prepare("
    SELECT id, order_id, address, driver, status, eta, latitude, longitude
    FROM orders
    WHERE user_id = ?
    ORDER BY id ASC
");
if (!$ordersStmt) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Prepare failed",
        "detail" => $conn->error
    ], JSON_UNESCAPED_UNICODE);
    $conn->close();
    exit;
}

$ordersStmt->bind_param("i", $user_id);
$ordersStmt->execute();
$ordersResult = $ordersStmt->get_result();

$orders = [];

while ($row = $ordersResult->fetch_assoc()) {
    $needsGeocode =
        ($row["latitude"] === null || $row["longitude"] === null) &&
        !empty($row["address"]);

    if ($needsGeocode) {
        $coords = geocodeAddressGeoapify($row["address"], $GEOAPIFY_API_KEY);

        if ($coords) {
            $row["latitude"] = $coords["lat"];
            $row["longitude"] = $coords["lng"];

            $updateStmt = $conn->prepare("
                UPDATE orders
                SET latitude = ?, longitude = ?, geocoded_at = NOW()
                WHERE id = ?
            ");

            if ($updateStmt) {
                $lat = (float) $row["latitude"];
                $lng = (float) $row["longitude"];
                $id = (int) $row["id"];

                $updateStmt->bind_param("ddi", $lat, $lng, $id);
                $updateStmt->execute();
                $updateStmt->close();
            }
        }
    }

    $orders[] = [
        "order_id" => $row["order_id"],
        "address" => $row["address"],
        "driver" => $row["driver"],
        "status" => $row["status"],
        "eta" => $row["eta"],
        "latitude" => $row["latitude"] !== null ? (float) $row["latitude"] : null,
        "longitude" => $row["longitude"] !== null ? (float) $row["longitude"] : null
    ];
}
$ordersStmt->close();

echo json_encode([
    "success" => true,
    "counts" => $counts,
    "orders" => $orders
], JSON_UNESCAPED_UNICODE);

$conn->close();
?>