<?php
// Filename: db_connect.php (Final API-Safe Version)

// Set the timezone for all date/time functions
date_default_timezone_set('Asia/Manila'); 

// --- Database Credentials ---
$servername = "localhost";
$username = "root";
$password = ""; 
$dbname = "uip_tracker_db";

// --- Create and Validate the Connection ---
// The '@' symbol suppresses the default PHP warning, allowing us to handle the error cleanly.
$conn = @new mysqli($servername, $username, $password, $dbname);

// ===================================================================
// === HIGHLIGHT: THIS IS THE CRITICAL FIX THAT REPLACES die() ===
// ===================================================================
if ($conn->connect_error) {
    http_response_code(500); // Internal Server Error
    header('Content-Type: application/json');
    // Send a clean JSON error message that your JavaScript can understand
    echo json_encode([
        'success' => false, 
        'message' => 'Database Connection Failed: ' . $conn->connect_error
    ]);
    exit(); // Stop the script
}

// Set the character set for the connection
$conn->set_charset("utf8mb4");

?>