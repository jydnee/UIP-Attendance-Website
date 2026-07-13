<?php
// Filename: api_add_report.php (Final Corrected Version)

// Session must be started to access session variables
session_start(); 

header('Content-Type: application/json');
include 'db_connect.php';

// --- 1. CRITICAL SECURITY CHECK ---
// Always verify the user is logged in before proceeding.
if (!isset($_SESSION['user_id'])) {
    http_response_code(401); // Unauthorized
    echo json_encode(['success' => false, 'message' => 'Access Denied. You must be logged in.']);
    exit();
}

// Get the raw JSON data sent from the JavaScript
$data = json_decode(file_get_contents('php://input'), true);

// --- 2. GET THE USER ID FROM THE SECURE SESSION ---
// This is the ONLY trusted source for the user's identity.
$userId = $_SESSION['user_id']; 

// Get the rest of the data from the JSON payload
$ticketId = $data['ticketId'] ?? null;
$subject = $data['subject'] ?? null;
$details = $data['details'] ?? '';
$files = $data['files'] ?? null;

// --- 3. VALIDATION ---
if (empty($userId) || empty($ticketId) || empty($subject)) {
    http_response_code(400); // Bad Request
    echo json_encode(['success' => false, 'message' => 'Missing required report information.']);
    exit();
}

try {
    // --- 4. PREPARE AND EXECUTE SQL ---
    // We only insert user_id. The user_name will be looked up by the admin panel's JOIN query.
    $sql = "INSERT INTO reports (user_id, ticket_id, subject, details, files, status, submitted_at) VALUES (?, ?, ?, ?, ?, 'Pending', NOW())";
    
    $stmt = $conn->prepare($sql);
    if ($stmt === false) {
        throw new Exception('Failed to prepare the SQL statement.');
    }

    // Bind the parameters. 'issss' = Integer, String, String, String, String
    // THIS IS THE KEY FIX: We are now using the correct $userId from the session.
    $stmt->bind_param("issss", $userId, $ticketId, $subject, $details, $files);

    if ($stmt->execute()) {
        http_response_code(201); // Created
        echo json_encode(['success' => true, 'message' => 'Report created successfully']);
    } else {
        throw new Exception('Failed to execute the SQL statement.');
    }

    $stmt->close();

} catch (Exception $e) {
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'message' => 'A server error occurred.', 'error' => $e->getMessage()]);
}

$conn->close();
?>