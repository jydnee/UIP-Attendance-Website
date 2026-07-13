<?php
// Filename: api_get_offboarding_requests.php

header('Content-Type: application/json');
include 'db_connect.php'; 

try {
    // This query joins the requests table with the users table.
    $sql = "
        SELECT 
            r.id, 
            r.intern_id, 
            u.full_name as name, 
            r.reason_for_leaving, 
            DATE_FORMAT(r.date_requested, '%M %d, %Y') as date_requested 
         FROM 
            offboarding_requests r
         JOIN 
            users u ON r.intern_id = u.id
         WHERE 
            r.request_status = 'pending'
         ORDER BY 
            r.date_requested DESC
    ";

    $result = $conn->query($sql);

    // Added a check to see if the query itself failed.
    if ($result === false) {
        throw new Exception("SQL query failed: " . $conn->error);
    }

    $requests = [];
    if ($result->num_rows > 0) {
        while($row = $result->fetch_assoc()) {
            $requests[] = $row;
        }
    }
    
    echo json_encode($requests);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$conn->close();
?>