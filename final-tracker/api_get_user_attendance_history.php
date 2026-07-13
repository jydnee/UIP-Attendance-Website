<?php
session_start();
header('Content-Type: application/json');
include 'db_connect.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'User not authenticated']);
    exit();
}
$userId = $_SESSION['user_id'];

try {
    $stmt = $conn->prepare("
        SELECT 
            attendance_date,
            time_in,
            time_out,
            remark,
            rendered_today
        FROM attendance
        WHERE user_id = ?
        ORDER BY attendance_date DESC
    ");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    $history = [];
    while ($row = $result->fetch_assoc()) {
        $history[] = $row;
    }
    $stmt->close();
    
    echo json_encode($history);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$conn->close();
?>