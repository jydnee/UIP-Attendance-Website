<?php
header('Content-Type: application/json');
include 'db_connect.php';

$data = json_decode(file_get_contents('php://input'), true);
$userId = $data['userId'];

if ($userId) {
    // This is its only job: update the user's last activity timestamp
    $stmt = $conn->prepare("UPDATE users SET last_activity = NOW() WHERE id = ?");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $stmt->close();
}

$conn->close();
echo json_encode(['status' => 'success']);
?>