<?php
// Filename: api_get_penalties.php

header('Content-Type: application/json');
include 'db_connect.php';

try {
    // This query joins the penalties table with the users table.
    // FIX: Using 'u.full_name' and renaming it to 'name' for the frontend.
    $sql = "
        SELECT 
            p.id,
            u.full_name as name,
            p.hours,
            p.reason,
            p.type,
            p.date
        FROM 
            penalties p
        JOIN 
            users u ON p.user_id = u.id
        ORDER BY 
            p.date DESC
    ";
    
    $result = $conn->query($sql);

    // FIX: Added a check to see if the query itself failed.
    if ($result === false) {
        throw new Exception("SQL query failed: " . $conn->error);
    }
    
    $penalties = [];
    if ($result->num_rows > 0) {
        while($row = $result->fetch_assoc()) {
            $penalties[] = $row;
        }
    }
    
    echo json_encode($penalties);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$conn->close();
?>