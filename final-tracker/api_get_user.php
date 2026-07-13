<?php
// Filename: api_get_users.php (Corrected)

header('Content-Type: application/json');
// Make sure you are using the correct filename for your database connection
include 'db_connect.php'; 

try {
    // ===================================================================
    // === HIGHLIGHT: THE SQL QUERY HAS BEEN MODIFIED ===
    // ===================================================================
    // This query now gets all users who are interns AND whose status is NOT 'pending'.
    // This will automatically exclude staff, admins, and any unapproved intern accounts.
    $sql = "
        SELECT 
            id,
            full_name as name,
            status,
            role
        FROM 
            users
        WHERE
            role = 'intern' 
            AND status != 'pending' -- This new line filters out pending accounts
        ORDER BY 
            full_name ASC
    ";
    
    $result = $conn->query($sql);

    // Error check for the query itself
    if ($result === false) {
        throw new Exception("SQL query failed: " . $conn->error);
    }

    $users = [];
    if ($result->num_rows > 0) {
        while($row = $result->fetch_assoc()) {
            $users[] = $row;
        }
    }
    
    echo json_encode($users);

} catch (Exception $e) {
    http_response_code(500);
    // Provide a detailed error message for easier debugging
    echo json_encode(['error' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$conn->close();
?>