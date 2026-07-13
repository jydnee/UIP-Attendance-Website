<?php
// Filename: api_get_attendance.php

header('Content-Type: application/json');
include 'db_connect.php';

try {
    // MODIFICATION: Added 'a.remark' and 'a.deducted_hours' to the SELECT statement.
    $sql = "
        SELECT 
            a.id,
            u.full_name as name,
            a.attendance_date as date,
            a.time_in,
            a.time_out,
            a.rendered_today,
            a.remark,
            a.deducted_hours
        FROM 
            attendance a
        JOIN 
            users u ON a.user_id = u.id
        ORDER BY 
            a.attendance_date DESC, a.time_in DESC
    ";
    
    $result = $conn->query($sql);

    if ($result === false) {
        throw new Exception("SQL query failed: " . $conn->error);
    }

    $attendance_logs = [];
    if ($result->num_rows > 0) {
        while($row = $result->fetch_assoc()) {
            $attendance_logs[] = $row;
        }
    }
    
    echo json_encode($attendance_logs);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$conn->close();
?>