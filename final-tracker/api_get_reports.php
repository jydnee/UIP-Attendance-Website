<?php
header('Content-Type: application/json');
include 'db_connect.php';

// I've kept your original response structure
$response = ['message' => 'failure', 'data' => []];

try {
    // ===================================================================
    // === THE CRITICAL FIX: USING A LEFT JOIN TO GET THE USER'S NAME ===
    // ===================================================================
    $sql = "
        SELECT 
            r.id,               -- The report's own ID (for 'Application ID')
            r.ticket_id,
            r.subject,
            r.details,
            r.files,
            r.status,
            r.date_fixed,
            r.admin_reply,
            r.user_id,          -- The ID of the user who submitted it
            u.full_name AS user_name -- Get the user's full name from the 'users' table
        FROM 
            reports AS r
        LEFT JOIN 
            users AS u ON r.user_id = u.id
        ORDER BY 
            r.submitted_at DESC; -- Show the newest reports first
    ";
    
    $result = $conn->query($sql);
    
    $reports = [];
    if ($result) {
        while($row = $result->fetch_assoc()) {
            // This handles cases where the user might have been deleted
            $row['user_name'] = $row['user_name'] ?? 'N/A';
            $reports[] = $row;
        }
    } else {
        // Throw an error if the query fails, which will be caught below
        throw new Exception("SQL query failed: " . $conn->error);
    }
    
    $response['message'] = 'success';
    $response['data'] = $reports;

} catch (Exception $e) {
    http_response_code(500);
    // You can optionally include the error detail for debugging
    $response['message'] = 'Server Error: ' . $e->getMessage();
}

$conn->close();
echo json_encode($response);
?>