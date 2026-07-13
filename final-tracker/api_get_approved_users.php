<?php
header('Content-Type: application/json');
include 'db_connect.php';

$response = [];

try {
    // This query is now more robust.
    // It explicitly checks that last_activity is NOT NULL before checking the time.
    $sql = "
        SELECT 
            u.id, 
            u.full_name AS name, 
            u.role, 
            'profile-generic.png' AS profile,
            CASE 
                WHEN u.last_activity IS NOT NULL AND u.last_activity >= (NOW() - INTERVAL 5 MINUTE) THEN 'ONLINE'
                ELSE 'OFFLINE'
            END AS status,
            u.last_activity AS lastActivity 
        FROM 
            users u
        WHERE 
            u.status = 'approved';
    ";

    $result = $conn->query($sql);

    if ($result === false) {
        throw new Exception("SQL query failed: " . $conn->error);
    }
    
    $users = [];
    if ($result->num_rows > 0) {
        while($row = $result->fetch_assoc()) {
            $users[] = $row;
        }
    }
    $response = $users;

} catch (Exception $e) {
    http_response_code(500);
    $response = ['error' => 'A server error occurred.', 'details' => $e->getMessage()];
}

$conn->close();
echo json_encode($response);
?>