<?php
header('Content-Type: application/json');
include 'db_connect.php'; // Make sure this path is correct

// For now, we will add a placeholder for 'lastActivity' and 'status'
// You would build a real system to track this later.
$sql = "
    SELECT 
        id, 
        full_name AS name, 
        role, 
        'profile-generic.png' AS profile,
        'OFFLINE' AS status, 
        created_at AS lastActivity 
    FROM users;
";

$result = $conn->query($sql);

$users = [];
if ($result && $result->num_rows > 0) {
    while($row = $result->fetch_assoc()) {
        $users[] = $row;
    }
}

echo json_encode($users);
$conn->close();
?>