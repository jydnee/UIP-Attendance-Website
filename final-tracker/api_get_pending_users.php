<?php
header('Content-Type: application/json');
include 'db_connect.php'; // Ensure you have your database connection file

$response = [];

try {
    // Added 'picture_path' to the SELECT statement
    $sql = "SELECT id, full_name, role, picture_path FROM users WHERE status = 'pending' ORDER BY created_at ASC";
    
    $result = $conn->query($sql);
    
    $pending_users = [];
    while ($row = $result->fetch_assoc()) {
        $pending_users[] = $row;
    }
    
    // Send the data back as JSON
    echo json_encode($pending_users);

} catch (Exception $e) {
    // Send a proper error response if something goes wrong
    http_response_code(500);
    echo json_encode(['error' => 'An error occurred while fetching pending users.', 'details' => $e->getMessage()]);
}

$conn->close();
?>