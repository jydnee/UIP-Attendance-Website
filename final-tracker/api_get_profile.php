<?php
/**
 * api_get_profile.php
 * Fetches all profile data for the currently authenticated user from the database.
 * This endpoint requires a user to be logged in (i.e., have a user_id in their session).
 */

// Start the session to access the logged-in user's ID.
session_start();

// Set the HTTP response header to JSON to ensure the client-side JavaScript parses it correctly.
header('Content-Type: application/json');

// --- Security Check: Authentication ---
// Verify that a user_id exists in the session. If not, the user is not logged in.
if (!isset($_SESSION['user_id'])) {
    http_response_code(401); // 401 Unauthorized
    echo json_encode(['success' => false, 'message' => 'Access Denied. Please log in to view profile information.']);
    exit();
}
$user_id = $_SESSION['user_id'];

// --- Database Connection ---
// Includes the database connection script.
// Ensure 'db_connect.php' is in the same directory or provide the correct path.
include 'db_connect.php'; 

// Check for a connection error after including the file.
if ($conn->connect_error) {
    http_response_code(500); // 500 Internal Server Error
    echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
    exit();
}

// --- Prepare and Execute SQL Query ---
$sql = "SELECT 
            id,              
            application_id,  
            full_name, 
            email, mobile_no, birthday, full_address, 
            start_date, end_date, start_shift, end_shift, 
            duty_schedule, university, required_hours, gdrive_link,
            company, skills, picture_path, resume_path, role,
            pending_company, pending_duty_schedule, 
            pending_start_date, pending_end_date,
            pending_start_shift, pending_end_shift
        FROM users WHERE id = ? LIMIT 1";


// Prepare the statement to prevent SQL injection.
$stmt = $conn->prepare($sql);
if ($stmt === false) {
    // If the SQL query itself is invalid, this will catch the error.
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'SQL prepare error: ' . $conn->error]);
    $conn->close();
    exit();
}

// Bind the session user_id to the placeholder (?) in the SQL query. 'i' specifies the type is an integer.
$stmt->bind_param("i", $user_id);

// Execute the prepared statement.
$stmt->execute();

// Get the result set from the executed statement.
$result = $stmt->get_result();

// --- Process and Return Result ---

// Check if exactly one user was found.
if ($result->num_rows === 1) {
    // Fetch the data as an associative array (column_name => value).
    $user_data = $result->fetch_assoc();

    // Send a successful response back to the JavaScript with the user data.
    echo json_encode(['success' => true, 'data' => $user_data]);
} else {
    // If no user is found with the stored session ID (e.g., user was deleted).
    http_response_code(404); // 404 Not Found
    echo json_encode(['success' => false, 'message' => 'User profile could not be found.']);
}

// Close the statement and the database connection to free up server resources.
$stmt->close();
$conn->close();
?>