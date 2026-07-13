<?php
// Filename: api_update_offboarding_status.php

header('Content-Type: application/json');
include 'db_connect.php';

$data = json_decode(file_get_contents('php://input'), true);
$requestId = $data['requestId'] ?? null;
$userId = $data['userId'] ?? null;
$action = $data['action'] ?? null; // 'approve' or 'decline'

if (!$requestId || !$userId || !in_array($action, ['approve', 'decline'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Request ID, User ID, and a valid action are required.']);
    exit;
}

$conn->begin_transaction(); 

try {
    $newStatus = ($action === 'approve') ? 'approved' : 'declined';
    $stmt1 = $conn->prepare("UPDATE offboarding_requests SET request_status = ? WHERE id = ?");
    $stmt1->bind_param("si", $newStatus, $requestId);
    $stmt1->execute();

    if ($action === 'approve') {
        $stmt2 = $conn->prepare("UPDATE users SET status = 'Offboarded' WHERE id = ?");
        $stmt2->bind_param("i", $userId);
        $stmt2->execute();
    }
    
    $conn->commit(); 
    echo json_encode(['success' => true, 'message' => "Request has been successfully {$newStatus}."]);

} catch (Exception $e) {
    $conn->rollback(); 
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database update failed: ' . $e->getMessage()]);
}

$conn->close();
?>