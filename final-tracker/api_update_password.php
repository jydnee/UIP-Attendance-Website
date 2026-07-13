<?php
/**
 * api_update_password.php
 * Final step in the password reset process. Updates the user's password in the database
 * after validating that they have successfully completed the code verification step.
 */

// Start the session to access variables set during the verification process.
session_start();

// Set the HTTP response header to JSON.
header('Content-Type: application/json');

// --- Security Check ---
// This ensures that only a user who has verified a code can change a password.
// It prevents someone from calling this script directly to change any user's password.
if (!isset($_SESSION['code_verified']) || $_SESSION['code_verified'] !== true || !isset($_SESSION['email_for_reset'])) {
    http_response_code(403); // 403 Forbidden
    echo json_encode(['success' => false, 'message' => 'Unauthorized access. Please complete the verification process first.']);
    exit();
}

// --- Database Connection ---
$hostname = "localhost";
$username = "root";
$password = "";
$database = "uip_tracker_db";

$conn = new mysqli($hostname, $username, $password, $database);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
    exit();
}

// --- Process Incoming Request ---
// Get the JSON data from the JavaScript fetch() call.
$data = json_decode(file_get_contents('php://input'));
$newPassword = $data->newPassword ?? '';

// --- Server-Side Password Validation ---
// It's good practice to validate on the server, even if you also validate on the client.
if (strlen($newPassword) < 8) { // Example: check for minimum length.
    http_response_code(400); // 400 Bad Request
    echo json_encode(['success' => false, 'message' => 'Password must be at least 8 characters long.']);
    exit();
}

// --- Prepare Data for Update ---
// Get the email from the secure session, NOT from the user's request.
$email = $_SESSION['email_for_reset'];

// Hash the new password for secure storage.
$hashed_password = password_hash($newPassword, PASSWORD_DEFAULT);

// --- Update Database ---
// Prepare the SQL statement to update the password for the specific email.
$sql = "UPDATE users SET password = ? WHERE email = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ss", $hashed_password, $email);

if ($stmt->execute()) {
    // If the update is successful, send a success response.
    echo json_encode(['success' => true, 'message' => 'Password has been updated successfully.']);

} else {
    // If the database update fails, send a server error response.
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to update password. Please try again.']);
}

// Close the statement and connection.
$stmt->close();
$conn->close();

// Unset all session variables related to the password reset process.
// This prevents the same verified session from being used again.
unset($_SESSION['verification_code']);
unset($_SESSION['code_expires']);
unset($_SESSION['email_for_reset']);
unset($_SESSION['code_verified']);
?>