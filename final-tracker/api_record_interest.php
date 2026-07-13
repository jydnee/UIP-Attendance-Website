<?php
// Set the content type header to signal that the response will be in JSON format.
header('Content-Type: application/json');

// Include your database connection script.
// Ensure the path is correct based on your file structure.
include 'db_connect.php';

// --- 1. GET DATA FROM THE INCOMING REQUEST ---
// Get the raw POST data sent from the JavaScript fetch() call.
$json_data = file_get_contents('php://input');

// Decode the JSON string into a PHP associative array.
// The 'true' argument makes it an array instead of an object.
$data = json_decode($json_data, true);


// --- 2. VALIDATE THE INCOMING DATA ---
// Check if 'announcementId' and 'userId' exist and are not empty.
if (!isset($data['announcementId']) || !isset($data['userId'])) {
    // If data is missing, send a failure response and stop the script.
    echo json_encode(['success' => false, 'message' => 'Invalid input: Missing required data.']);
    exit;
}

// Sanitize and assign variables. Casting to (int) ensures they are numbers.
$announcementId = (int)$data['announcementId'];
$userId = (int)$data['userId'];

// A final check to ensure the IDs are valid numbers greater than zero.
if ($announcementId <= 0 || $userId <= 0) {
    echo json_encode(['success' => false, 'message' => 'Invalid input: IDs must be positive integers.']);
    exit;
}


// --- 3. PREPARE AND EXECUTE THE DATABASE QUERY ---
// Define the SQL query.
// 'INSERT IGNORE' is used to prevent errors on duplicate entries.
// If a user tries to click 'Interested' on the same announcement twice,
// the UNIQUE KEY constraint in your database would normally cause an error.
// 'IGNORE' tells MySQL to simply skip the insertion without throwing an error.
$sql = "INSERT IGNORE INTO announcement_interests (announcement_id, user_id) VALUES (?, ?)";

// Prepare the SQL statement to prevent SQL injection.
$stmt = $conn->prepare($sql);
if ($stmt === false) {
    // If the statement preparation fails, it's a server-side error.
    echo json_encode(['success' => false, 'message' => 'Database error: Could not prepare statement.']);
    exit;
}

// Bind the variables to the placeholders in the prepared statement.
// "ii" means both parameters are integers.
$stmt->bind_param("ii", $announcementId, $userId);

// Execute the statement.
if ($stmt->execute()) {
    // Check if a new row was actually inserted.
    if ($stmt->affected_rows > 0) {
        // If affected_rows is 1, a new interest was successfully recorded.
        echo json_encode(['success' => true, 'message' => 'Your interest has been successfully recorded.']);
    } else {
        // If affected_rows is 0, it means the record already existed and IGNORE worked.
        // This is still considered a success from the user's perspective.
        echo json_encode(['success' => true, 'message' => 'You have already shown interest in this announcement.']);
    }
} else {
    // If execute() fails, there was a problem with the database operation.
    echo json_encode(['success' => false, 'message' => 'Database error: Could not record your interest.']);
}


// --- 4. CLEAN UP ---
// Close the prepared statement.
$stmt->close();
// Close the database connection.
$conn->close();

?>