<?php
header("Content-Type: application/json");

$DB_HOST = "localhost";
$DB_USER = "sliu224";
$DB_PASS = "50573862";
$DB_NAME = "cse442_2026_spring_team_e_db";

$conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["error" => "DB connection failed"]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";

if ($email === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["error" => "Missing fields"]);
    exit;
}

$password_hash = password_hash($password, PASSWORD_DEFAULT);

$conn->begin_transaction();

try {
    // 1. 插入用户
    $sql = "INSERT INTO users (email, password_hash) VALUES (?, ?)";
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception("Prepare failed for users insert: " . $conn->error);
    }

    $stmt->bind_param("ss", $email, $password_hash);

    if (!$stmt->execute()) {
        throw new Exception("User insert failed: " . $stmt->error);
    }

    // 拿到新注册用户的 id
    $user_id = $conn->insert_id;
    $stmt->close();

    // 2. 给这个用户自动创建几条测试订单
    $orderSql = "INSERT INTO orders (order_id, user_id, address, driver, status, eta) VALUES (?, ?, ?, ?, ?, ?)";
    $orderStmt = $conn->prepare($orderSql);

    if (!$orderStmt) {
        throw new Exception("Prepare failed for orders insert: " . $conn->error);
    }

    $testOrders = [
        ["ORD" . time() . "A", $user_id, "145 Maple Rd, Buffalo NY", "Driver_Alex", "pending", "25 min"],
        ["ORD" . time() . "B", $user_id, "220 Niagara St, Buffalo NY", "Driver_Jason", "assigned", "18 min"],
        ["ORD" . time() . "C", $user_id, "18 W Ferry St, Buffalo NY", "Driver_Sam", "delivering", "10 min"]
    ];

    foreach ($testOrders as $order) {
        $order_id = $order[0];
        $uid = $order[1];
        $address = $order[2];
        $driver = $order[3];
        $status = $order[4];
        $eta = $order[5];

        $orderStmt->bind_param("sissss", $order_id, $uid, $address, $driver, $status, $eta);

        if (!$orderStmt->execute()) {
            throw new Exception("Order insert failed: " . $orderStmt->error);
        }
    }

    $orderStmt->close();

    // 3. 全部成功才提交
    $conn->commit();

    echo json_encode([
        "success" => true,
        "user_id" => $user_id,
        "message" => "User registered and test orders created"
    ]);

} catch (Exception $e) {
    $conn->rollback();
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}

$conn->close();
?>