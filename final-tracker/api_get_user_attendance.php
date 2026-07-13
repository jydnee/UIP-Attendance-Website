<?php
header('Content-Type: application/json');
include 'db_connect.php'; // Make sure this path is correct

// Get the user ID from the URL parameter (e.g., ?id=3)
$userId = $_GET['id'];

if (empty($userId)) {
    http_response_code(400); // Bad Request
    echo json_encode(['error' => 'User ID is required.']);
    exit();
}

$response = [];

try {
    // Select all attendance records for the specific user
    $sql = "SELECT date, time_in, time_out FROM attendance WHERE user_id = ? ORDER BY date DESC";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    $attendance_logs = [];
    if ($result->num_rows > 0) {
        while($row = $result->fetch_assoc()) {
            $attendance_logs[] = $row;
        }
    }
    
    $response = $attendance_logs; // The top-level response is the array of logs
    $stmt->close();

} catch (Exception $e) {
    http_response_code(500);
    $response = ['error' => 'A server error occurred.', 'details' => $e->getMessage()];
}

$conn->close();
echo json_encode($response);
?>