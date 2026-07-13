<?php
// Start the session to identify the logged-in user
session_start();
header('Content-Type: application/json');
include 'db_connect.php';

// 1. SECURITY CHECK: Ensure a user is logged in via the session.
if (!isset($_SESSION['user_id'])) {
    http_response_code(401); // Unauthorized
    echo json_encode(['success' => false, 'message' => 'User not authenticated.']);
    exit();
}

// 2. Get the user ID securely from the session.
$userId = $_SESSION['user_id'];

try {
    // 3. Prepare and execute the database query for THIS user only.
    // --- THIS IS THE FINAL FIX ---
    // Changed 'created_at' to 'submitted_at' to match your likely table structure.
    $stmt = $conn->prepare("
        SELECT id, ticket_id, subject, status, admin_reply 
        FROM reports 
        WHERE user_id = ? 
        ORDER BY submitted_at DESC
    ");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    $reports = [];
    while ($row = $result->fetch_assoc()) {
        $reports[] = $row;
    }
    $stmt->close();
    
    // 4. Send the data back in the expected format.
    echo json_encode(['success' => true, 'data' => $reports]);

} catch (Exception $e) {
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'message' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$conn->close();
?>