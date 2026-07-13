<?php
header('Content-Type: application/json');

// ========== DATABASE CONNECTION ==========
$hostname = "localhost";
$username = "root";
$password = "";
$database = "uip_tracker_db";

$conn = new mysqli($hostname, $username, $password, $database);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['exists' => false, 'message' => 'Database connection failed.']);
    exit();
}

// ========== PAGKUHA NG EMAIL MULA SA JAVASCRIPT ==========
$json_data = file_get_contents('php://input');
$data = json_decode($json_data);

if (!isset($data->email)) {
    http_response_code(400);
    echo json_encode(['exists' => false, 'message' => 'Email is required.']);
    exit();
}

$email = $data->email;

// ========== PAG-CHECK SA DATABASE ==========
$sql = "SELECT id FROM users WHERE email = ? LIMIT 1";
$stmt = $conn->prepare($sql);
// --- CORRECTION: Added the missing '$' to the variable '$email' below ---
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 1) {
    // KUNG MAY EMAIL, MAGPADALA NG SUCCESS
    echo json_encode(['exists' => true]);
} else {
    // KUNG WALANG EMAIL, MAGPADALA NG ERROR
    http_response_code(404); // Not Found
    echo json_encode(['exists' => false, 'message' => 'This email is not registered in our system.']);
}

$stmt->close();
$conn->close();
?>