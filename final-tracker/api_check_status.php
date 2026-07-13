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
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed.']);
    exit();
}

// ========== GET EMAIL FROM JAVASCRIPT ==========
$data = json_decode(file_get_contents('php://input'));

if (!isset($data->email) || empty($data->email)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Email is required.']);
    exit();
}

$email = $data->email;

// ========== DATABASE CHECKING ==========
$sql = "SELECT status FROM users WHERE email = ? LIMIT 1";
$stmt = $conn->prepare($sql);
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 1) {
    // If the email was found...
    $user = $result->fetch_assoc();
    
    // Convert status to lowercase for reliable comparison
    $status = trim(strtolower($user['status'])); 
    $message = ''; // Initialize the message variable

    // Determine the message based on the status
    switch ($status) {
        case 'approved':
            $message = 'Congratulations! Your application has been approved. You can now log in.';
            break;
        case 'pending':
            $message = 'Your application is still pending. Please wait for the administrator to review it.';
            break;
        case 'denied':
            $message = 'We regret to inform you that your application has been denied.';
            break;
        case 'ongoing':
            $message = 'Your internship is currently ongoing. You can access the system.';
            break;
        case 'offboarded':
            $message = 'This account has been successfully off-boarded. You can log in to download your certificate.';
            break;
        case 'terminated':
            $message = 'This account has been terminated. Please contact an administrator for more information.';
            break;
        default:
            $message = 'Your application has an unknown status. Please contact support.';
            break;
    }

    // Return the status and message for JavaScript to use
    echo json_encode(['status' => $status, 'message' => $message]);

} else {
    // If the email was not found...
    http_response_code(404); // Not Found
    echo json_encode(['status' => 'not_found', 'message' => 'This email is not registered in our system.']);
}

// Always close the statement and connection at the end
$stmt->close();
$conn->close();
?>