<?php
// Filename: api_handle_offboarding_request.php

header('Content-Type: application/json');
include 'db_connect.php';

$data = json_decode(file_get_contents('php://input'), true);

if (!$data || !isset($data['request_id']) || !isset($data['intern_id']) || !isset($data['action'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid input. Required data is missing.']);
    exit;
}

$requestId = $data['request_id'];
$internId  = $data['intern_id'];
$action    = $data['action'];

// --- THIS IS THE MYSQLi FIX ---
// Start a transaction
$conn->begin_transaction(); 

try {
    if ($action === 'approve') {
        // Step 1: Update the user's status to 'Offboarded'
        $stmt1 = $conn->prepare("UPDATE users SET status = 'Offboarded' WHERE id = ?");
        $stmt1->bind_param("i", $internId);
        $stmt1->execute();
        $stmt1->close();

        // Step 2: Update the request's status to 'approved'
        $stmt2 = $conn->prepare("UPDATE offboarding_requests SET request_status = 'approved' WHERE id = ?");
        $stmt2->bind_param("i", $requestId);
        $stmt2->execute();
        $stmt2->close();

    } elseif ($action === 'decline') {
        // If declining, just update the request's status
        $stmt = $conn->prepare("UPDATE offboarding_requests SET request_status = 'declined' WHERE id = ?");
        $stmt->bind_param("i", $requestId);
        $stmt->execute();
        $stmt->close();
        
    } else {
        throw new Exception("Invalid action specified.");
    }
    
    // If everything succeeded, commit the changes
    $conn->commit(); 
    echo json_encode(['success' => true, 'message' => "Request has been successfully " . $action . "d."]);

} catch (Exception $e) {
    // If any error occurred, roll back all changes
    $conn->rollback(); 
    http_response_code(500);
    echo json_encode(['error' => 'Operation failed: ' . $e->getMessage()]);
}

$conn->close();
?>