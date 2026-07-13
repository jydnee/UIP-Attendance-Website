<?php
// Filename: api_request_offboarding.php

header('Content-Type: application/json');
session_start(); // We need the session to get the user's ID

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Access Denied.']);
    exit();
}
$userId = $_SESSION['user_id'];

include 'db_connect.php';

// The reason can be made dynamic if you have a text field for it,
// but for now, this is the default.
$reason = 'Completed required hours.'; 

try {
    // 1. Security Check: Verify again on the server that the user has completed their hours.
    $userStmt = $conn->prepare("SELECT rendered_hours, required_hours FROM users WHERE id = ?");
    $userStmt->bind_param("i", $userId);
    $userStmt->execute();
    $user = $userStmt->get_result()->fetch_assoc();

    if (!$user || $user['rendered_hours'] < $user['required_hours']) {
        http_response_code(403); // Forbidden
        echo json_encode(['success' => false, 'message' => 'You have not completed your required hours yet.']);
        exit;
    }

    // 2. Duplicate Check: Prevents spamming the admin with pending requests.
    $checkStmt = $conn->prepare("SELECT id FROM offboarding_requests WHERE intern_id = ? AND request_status = 'pending'");
    $checkStmt->bind_param("i", $userId);
    $checkStmt->execute();
    if ($checkStmt->get_result()->num_rows > 0) {
        http_response_code(409); // Conflict
        echo json_encode(['success' => false, 'message' => 'You already have a pending off-boarding request.']);
        exit;
    }

    // 3. If all checks pass, insert the new request into the database.
    $insertStmt = $conn->prepare(
        "INSERT INTO offboarding_requests (intern_id, reason_for_leaving, date_requested, request_status) VALUES (?, ?, NOW(), 'pending')"
    );
    $insertStmt->bind_param("is", $userId, $reason);

    if ($insertStmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Off-boarding request sent successfully! An admin will review it shortly.']);
    } else {
        throw new Exception("Database insert failed.");
    }
    
    $conn->close();

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'A server error occurred: ' . $e->getMessage()]);
}
?>