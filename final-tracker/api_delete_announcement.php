<?php
header('Content-Type: application/json');
include 'db_connect.php';

// Read the incoming ID from the request body
$data = json_decode(file_get_contents('php://input'), true);
$id = $data['id'] ?? 0; // Use a default value to prevent errors

if (empty($id)) {
    http_response_code(400); // Bad Request
    echo json_encode(['message' => 'Event ID is required.']);
    exit;
}

// --- Step 1: Get the image path BEFORE deleting the database record ---
// We need to know the file's location so we can delete it later.
$stmt_select = $conn->prepare("SELECT image_path FROM announcements WHERE id = ?");
$stmt_select->bind_param("i", $id);
$stmt_select->execute();
$result = $stmt_select->get_result();
$row = $result->fetch_assoc();
$imagePath = $row['image_path'] ?? null; // Store the path, will be null if no image
$stmt_select->close();


// --- Step 2: Delete the record from the database ---
// This part is the same as your original script.
$stmt_delete = $conn->prepare("DELETE FROM announcements WHERE id = ?");
$stmt_delete->bind_param("i", $id);

if ($stmt_delete->execute()) {
    // --- Step 3: If the database delete was successful, also delete the file from the server ---
    // This is the crucial new part.
    if ($imagePath && file_exists($imagePath)) {
        // The unlink() function deletes the file from the filesystem.
        unlink($imagePath); 
    }
    echo json_encode(['message' => 'Announcement deleted successfully']);
} else {
    http_response_code(500);
    echo json_encode(['message' => 'Failed to delete announcement']);
}

$stmt_delete->close();
$conn->close();
?>