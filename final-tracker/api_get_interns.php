<?php
header('Content-Type: application/json');
include 'db_connect.php';

// It now has a WHERE clause to select only approved interns.
$sql = "
    SELECT 
        id, 
        full_name as name, 
        status 
    FROM 
        users 
    WHERE 
        status = 'approved' AND role = 'intern'
"; 

$result = $conn->query($sql);

$approved_interns = [];
if ($result && $result->num_rows > 0) {
    while($row = $result->fetch_assoc()) {
        $approved_interns[] = $row;
    }
}

echo json_encode($approved_interns);
$conn->close();
?>