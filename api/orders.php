<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* $host = "localhost";
$db = "cse442_2026_spring_team_e_db";
$user = "root";
$pass = ""; */


$host = "localhost";
$db   = "cse442_2026_spring_team_e_db";
$user = "sliu224";
$pass = "50573862";

$conn = new mysqli($host, $user, $pass, $db);


if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "DB connection failed"
    ]);
    exit;
}

function respond($code, $payload) {
    http_response_code($code);
    echo json_encode($payload);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

/* =========================
   GET: get orders by email
   ========================= */
if ($method === 'GET') {
    $email = $_GET["email"] ?? "";

    if ($email === "") {
        respond(400, [
            "success" => false,
            "error" => "Missing email parameter"
        ]);
    }

    $stmt = $conn->prepare(
        "SELECT o.order_id, o.address, o.driver, o.status, o.eta
         FROM orders o
         INNER JOIN users u ON o.user_id = u.id
         WHERE u.email = ?
         ORDER BY o.id ASC"
    );

    if (!$stmt) {
        respond(500, [
            "success" => false,
            "error" => "Prepare failed",
            "details" => $conn->error
        ]);
    }

    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    while ($row = $result->fetch_assoc()) {
        $orders[] = $row;
    }

    $stmt->close();

    respond(200, [
        "success" => true,
        "orders" => $orders
    ]);
}

/* =========================
   POST: create order
   ========================= */
if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);

    $order_id = $data["order_id"] ?? "";
    $email    = $data["email"] ?? "";
    $address  = $data["address"] ?? "";
    $driver   = $data["driver"] ?? "Unassigned";
    $status   = strtoupper($data["status"] ?? "NEW");
    $eta      = $data["eta"] ?? "";

    if ($order_id === "" || $address === "" || $email === "") {
        respond(400, [
            "success" => false,
            "error" => "Missing required fields (order_id, email, address)"
        ]);
    }

    $userStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    if (!$userStmt) {
        respond(500, [
            "success" => false,
            "error" => "Prepare failed",
            "details" => $conn->error
        ]);
    }

    $userStmt->bind_param("s", $email);
    $userStmt->execute();
    $userResult = $userStmt->get_result();

    if ($userResult->num_rows === 0) {
        $userStmt->close();
        respond(404, [
            "success" => false,
            "error" => "User not found"
        ]);
    }

    $userRow = $userResult->fetch_assoc();
    $user_id = $userRow["id"];
    $userStmt->close();

    $conn->begin_transaction();

    try {
        // 如果创建时直接指定司机，则检查司机存在且没有活跃订单
        if ($driver !== "" && $driver !== "Unassigned") {
            $driverStmt = $conn->prepare("SELECT id FROM drivers WHERE name = ?");
            if (!$driverStmt) {
                throw new Exception("Prepare failed (select driver): " . $conn->error);
            }

            $driverStmt->bind_param("s", $driver);
            $driverStmt->execute();
            $driverResult = $driverStmt->get_result();

            if ($driverResult->num_rows === 0) {
                $driverStmt->close();
                $conn->rollback();
                respond(404, [
                    "success" => false,
                    "error" => "Driver not found"
                ]);
            }
            $driverStmt->close();

            $activeStmt = $conn->prepare(
                "SELECT COUNT(*) AS cnt
                 FROM orders
                 WHERE driver = ?
                   AND status <> 'DELIVERED'"
            );
            if (!$activeStmt) {
                throw new Exception("Prepare failed (check driver active orders): " . $conn->error);
            }

            $activeStmt->bind_param("s", $driver);
            $activeStmt->execute();
            $activeResult = $activeStmt->get_result();
            $activeRow = $activeResult->fetch_assoc();
            $activeCount = (int)$activeRow["cnt"];
            $activeStmt->close();

            if ($activeCount > 0) {
                $conn->rollback();
                respond(409, [
                    "success" => false,
                    "error" => "Driver already has an active order"
                ]);
            }
        }

        $stmt = $conn->prepare(
            "INSERT INTO orders (order_id, user_id, address, driver, status, eta)
             VALUES (?, ?, ?, ?, ?, ?)"
        );

        if (!$stmt) {
            throw new Exception("Prepare failed (insert order): " . $conn->error);
        }

        $stmt->bind_param("sissss", $order_id, $user_id, $address, $driver, $status, $eta);
        $stmt->execute();
        $stmt->close();

        if ($driver !== "" && $driver !== "Unassigned") {
            $busyStmt = $conn->prepare("UPDATE drivers SET status = 'busy' WHERE name = ?");
            if (!$busyStmt) {
                throw new Exception("Prepare failed (set busy on create): " . $conn->error);
            }

            $busyStmt->bind_param("s", $driver);
            $busyStmt->execute();
            $busyStmt->close();
        }

        $conn->commit();

        respond(200, [
            "success" => true
        ]);
    } catch (Exception $e) {
        $conn->rollback();
        respond(500, [
            "success" => false,
            "error" => "Failed to create order",
            "details" => $e->getMessage()
        ]);
    }
}

/* =========================
   PATCH: assign / reassign / unassign
   ========================= */
if ($method === 'PATCH') {
    $data = json_decode(file_get_contents("php://input"), true);

    $order_id   = $data["order_id"] ?? "";
    $new_driver = $data["driver"] ?? "";

    if ($order_id === "" || $new_driver === "") {
        respond(400, [
            "success" => false,
            "error" => "Missing required fields"
        ]);
    }

    $conn->begin_transaction();

    try {
        // 1) 查订单
        $orderStmt = $conn->prepare(
            "SELECT driver, status FROM orders WHERE order_id = ?"
        );
        if (!$orderStmt) {
            throw new Exception("Prepare failed (select order): " . $conn->error);
        }

        $orderStmt->bind_param("s", $order_id);
        $orderStmt->execute();
        $orderResult = $orderStmt->get_result();

        if ($orderResult->num_rows === 0) {
            $orderStmt->close();
            $conn->rollback();
            respond(404, [
                "success" => false,
                "error" => "Order not found"
            ]);
        }

        $orderRow = $orderResult->fetch_assoc();
        $old_driver = $orderRow["driver"] ?? "";
        $order_status = strtoupper($orderRow["status"] ?? "");
        $orderStmt->close();

        // 可选限制：已送达订单不允许改司机
        if ($order_status === "DELIVERED") {
            $conn->rollback();
            respond(400, [
                "success" => false,
                "error" => "Delivered order cannot be reassigned"
            ]);
        }

        // 2) 如果不是撤销，而是分配新司机，则检查司机存在
        if ($new_driver !== "Unassigned") {
            $driverStmt = $conn->prepare(
                "SELECT id, status FROM drivers WHERE name = ?"
            );
            if (!$driverStmt) {
                throw new Exception("Prepare failed (select driver): " . $conn->error);
            }

            $driverStmt->bind_param("s", $new_driver);
            $driverStmt->execute();
            $driverResult = $driverStmt->get_result();

            if ($driverResult->num_rows === 0) {
                $driverStmt->close();
                $conn->rollback();
                respond(404, [
                    "success" => false,
                    "error" => "Driver not found"
                ]);
            }
            $driverStmt->close();

            // 3) 新规则：一个司机不能同时拥有多个未完成订单
            // 如果 new_driver 已经有活跃订单，且不是当前订单原来的司机，则不允许再分配
            $activeStmt = $conn->prepare(
                "SELECT COUNT(*) AS cnt
                 FROM orders
                 WHERE driver = ?
                   AND status <> 'DELIVERED'"
            );
            if (!$activeStmt) {
                throw new Exception("Prepare failed (check new driver active orders): " . $conn->error);
            }

            $activeStmt->bind_param("s", $new_driver);
            $activeStmt->execute();
            $activeResult = $activeStmt->get_result();
            $activeRow = $activeResult->fetch_assoc();
            $newDriverActiveCount = (int)$activeRow["cnt"];
            $activeStmt->close();

            if ($newDriverActiveCount > 0 && $old_driver !== $new_driver) {
                $conn->rollback();
                respond(409, [
                    "success" => false,
                    "error" => "Driver already has an active order"
                ]);
            }
        }

        // 4) 更新订单 driver
        $updateOrderStmt = $conn->prepare(
            "UPDATE orders SET driver = ? WHERE order_id = ?"
        );
        if (!$updateOrderStmt) {
            throw new Exception("Prepare failed (update order): " . $conn->error);
        }

        $updateOrderStmt->bind_param("ss", $new_driver, $order_id);
        $updateOrderStmt->execute();
        $updateOrderStmt->close();

        // 5) 如果分配了新司机，把新司机设为 busy
        if ($new_driver !== "Unassigned") {
            $busyStmt = $conn->prepare(
                "UPDATE drivers SET status = 'busy' WHERE name = ?"
            );
            if (!$busyStmt) {
                throw new Exception("Prepare failed (set busy): " . $conn->error);
            }

            $busyStmt->bind_param("s", $new_driver);
            $busyStmt->execute();
            $busyStmt->close();
        }

        // 6) 释放旧司机：只有当他没有别的未完成订单时，才改回 available
        if ($old_driver !== "" && $old_driver !== "Unassigned" && $old_driver !== $new_driver) {
            $checkOldStmt = $conn->prepare(
                "SELECT COUNT(*) AS cnt
                 FROM orders
                 WHERE driver = ?
                   AND status <> 'DELIVERED'"
            );
            if (!$checkOldStmt) {
                throw new Exception("Prepare failed (check old driver): " . $conn->error);
            }

            $checkOldStmt->bind_param("s", $old_driver);
            $checkOldStmt->execute();
            $oldResult = $checkOldStmt->get_result();
            $oldRow = $oldResult->fetch_assoc();
            $activeCount = (int)$oldRow["cnt"];
            $checkOldStmt->close();

            if ($activeCount === 0) {
                $releaseStmt = $conn->prepare(
                    "UPDATE drivers SET status = 'available' WHERE name = ?"
                );
                if (!$releaseStmt) {
                    throw new Exception("Prepare failed (release old driver): " . $conn->error);
                }

                $releaseStmt->bind_param("s", $old_driver);
                $releaseStmt->execute();
                $releaseStmt->close();
            }
        }

        $conn->commit();

        respond(200, [
            "success" => true,
            "order_id" => $order_id,
            "driver" => $new_driver
        ]);
    } catch (Exception $e) {
        $conn->rollback();
        respond(500, [
            "success" => false,
            "error" => "Failed to update assignment",
            "details" => $e->getMessage()
        ]);
    }
}

respond(405, [
    "success" => false,
    "error" => "Method not allowed"
]);
?>