<?php
// Set the correct headers and include your database connection
header('Content-Type: application/json');
include 'db_connect.php';

// Use a more robust way to define the upload directory path
$uploadDir = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';

// --- Step 1: Get all data from the $_POST superglobal array ---
$id = $_POST['id'] ?? 0;
$title = $_POST['title'] ?? '';
// ... (rest of the variables)
$content = $_POST['content'] ?? '';
$event_date = $_POST['event_date'] ?? null;
$posted_by = $_POST['posted_by'] ?? 'UIP Staff';
$status = $_POST['status'] ?? 'Ongoing';

if (empty($id)) {
    http_response_code(400);
    echo json_encode(['message' => 'Event ID is required.']);
    exit;
}

// --- Step 2: Get the current image path from the database ---
$stmt_select = $conn->prepare("SELECT image_path FROM announcements WHERE id = ?");
$stmt_select->bind_param("i", $id);
$stmt_select->execute();
$result = $stmt_select->get_result();
$existing_row = $result->fetch_assoc();
$currentImagePath = $existing_row['image_path'] ?? null;
$stmt_select->close();

$imagePathForDb = $currentImagePath; // Start with the old path

// --- Step 3: Handle a new file upload, if one exists ---
if (isset($_FILES['eventImage']) && $_FILES['eventImage']['error'] === UPLOAD_ERR_OK) {
    
    // --- Delete the old image file if it exists ---
    if ($currentImagePath && file_exists($currentImagePath)) {
        unlink($currentImagePath);
    }

    // Create the upload directory if it doesn't already exist.
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    // Process and save the new file
    $tmpName = $_FILES['eventImage']['tmp_name'];
    $originalName = basename($_FILES['eventImage']['name']);
    $fileExtension = pathinfo($originalName, PATHINFO_EXTENSION);
    $safeFileName = 'event_' . time() . '_' . uniqid() . '.' . $fileExtension;
    
    // Construct the full destination path
    $newTargetPath = $uploadDir . DIRECTORY_SEPARATOR . $safeFileName;
    // Construct the path to be saved in the database (relative path)
    $dbPath = 'uploads' . DIRECTORY_SEPARATOR . $safeFileName;

    if (move_uploaded_file($tmpName, $newTargetPath)) {
        // If the move is successful, update the path for the database.
        $imagePathForDb = $dbPath; 
    } else {
        // If it fails, send a specific error message.
        http_response_code(500);
        echo json_encode(['message' => 'Critical Error: move_uploaded_file() failed.']);
        exit;
    }
}

// --- Step 4: Update the database record with all the new information ---
$sql_update = "UPDATE announcements SET title = ?, content = ?, event_date = ?, status = ?, posted_by = ?, image_path = ? WHERE id = ?";
$stmt_update = $conn->prepare($sql_update);
$stmt_update->bind_param("ssssssi", $title, $content, $event_date, $status, $posted_by, $imagePathForDb, $id);

if ($stmt_update->execute()) {
    echo json_encode(['message' => 'Announcement updated successfully']);
} else {
    http_response_code(500);
    echo json_encode(['message' => 'Failed to update announcement in the database.']);
}

$stmt_update->close();
$conn->close();
?>