<?php
// Filename: api_update_intern_status.php

header('Content-Type: application/json');
include 'db_connect.php';

// Get the data sent from the JavaScript fetch() function
$data = json_decode(file_get_contents('php://input'), true);

// Validate the input
if (!$data || !isset($data['id']) || !isset($data['status'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid input. Both ID and status are required.']);
    exit;
}

$internId = intval($data['id']);
$newStatus = $data['status'];

// Make sure the status is one of the allowed values
$allowedStatuses = ['Ongoing', 'Offboarded', 'Terminated', 'pending'];
if (!in_array($newStatus, $allowedStatuses)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid status value provided.']);
    exit;
}

try {
    // Prepare a secure statement to update the user's status
    $stmt = $conn->prepare("UPDATE users SET status = ? WHERE id = ?");
    $stmt->bind_param("si", $newStatus, $internId);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Intern status updated successfully.']);
    } else {
        throw new Exception("Failed to execute statement.");
    }
    
    $stmt->close();

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$conn->close();
?>