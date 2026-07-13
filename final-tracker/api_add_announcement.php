<?php
// Make sure you include your database connection script
include 'db_connect.php';

// Set the response header to JSON
header('Content-Type: application/json');

// --- 1. Define the Upload Directory ---
// IMPORTANT: You must create a folder named 'uploads' inside your 'uip' directory.
// The final path on your server will be 'htdocs/uip/uploads/'.
$uploadDir = 'uploads/'; 
$imagePathForDb = null; // This will store the path we save in the database.

// --- 2. Handle the File Upload (if a file was sent) ---
// Check if the 'eventImage' file was uploaded and there were no errors.
if (isset($_FILES['eventImage']) && $_FILES['eventImage']['error'] === UPLOAD_ERR_OK) {
    
    // Create the upload directory if it doesn't already exist.
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $tmpName = $_FILES['eventImage']['tmp_name'];
    
    // To prevent security issues and file overwrites, create a unique filename.
    $originalName = basename($_FILES['eventImage']['name']);
    $fileExtension = pathinfo($originalName, PATHINFO_EXTENSION);
    $safeFileName = 'event_' . time() . '_' . uniqid() . '.' . $fileExtension;
    
    $targetPath = $uploadDir . $safeFileName;

    // Move the uploaded file from its temporary location to your permanent directory.
    if (move_uploaded_file($tmpName, $targetPath)) {
        // If the file move is successful, store the path to be saved in the database.
        $imagePathForDb = $targetPath;
    } else {
        // If the file move fails, stop the script and send an error.
        http_response_code(500);
        echo json_encode(['message' => 'Failed to move the uploaded file. Check folder permissions.']);
        exit;
    }
}

// --- 3. Get Text Data from the $_POST Array ---
// When using FormData, text fields are accessed via $_POST, not from php://input.
$title = $_POST['title'] ?? '';
$content = $_POST['content'] ?? '';
$event_date = $_POST['event_date'] ?? null;
$status = $_POST['status'] ?? 'Ongoing';
$posted_by = $_POST['posted_by'] ?? 'UIP Staff';

// A simple validation to ensure required fields are not empty.
if (empty($title) || empty($content) || empty($event_date)) {
    http_response_code(400); // Bad Request
    echo json_encode(['message' => 'Title, content, and event date are required.']);
    exit;
}

// --- 4. Insert the Event Data into the Database ---
// Note the addition of the 'image_path' column in the SQL statement.
$sql = "INSERT INTO announcements (title, content, event_date, status, posted_by, image_path) VALUES (?, ?, ?, ?, ?, ?)";
$stmt = $conn->prepare($sql);

// The type string "ssssss" now has 6 characters for the 6 fields.
$stmt->bind_param("ssssss", $title, $content, $event_date, $status, $posted_by, $imagePathForDb);

if ($stmt->execute()) {
    echo json_encode(['message' => 'Announcement added successfully']);
} else {
    http_response_code(500);
    echo json_encode(['message' => 'Failed to add announcement to the database.']);
}

$stmt->close();
$conn->close();
?>