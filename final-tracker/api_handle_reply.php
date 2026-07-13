<?php
// Filename: api_handle_reply.php (Corrected)

header('Content-Type: application/json');
include 'db_connect.php';

$data = json_decode(file_get_contents('php://input'), true);
$id = $data['id'] ?? null;
$reply = $data['reply'] ?? null;

// Added a check for null values for better security
if (empty($id) || empty($reply)) {
    http_response_code(400);
    // Send a response that matches the JavaScript's expectation of a 'success' key
    echo json_encode(['success' => false, 'message' => 'Report ID and reply text are required.']);
    exit();
}

try {
    $sql = "UPDATE reports SET admin_reply = ? WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("si", $reply, $id);

    if ($stmt->execute()) {
            // Add 'success' => true to the response to match what the JavaScript expects.
        echo json_encode(['success' => true, 'message' => 'Reply added successfully.']);
    } else {
        throw new Exception('Statement execution failed.');
    }
    $stmt->close();
} catch (Exception $e) {
    http_response_code(500);
    // Also add 'success' => false to the error response for consistency
    echo json_encode(['success' => false, 'message' => 'Server error while adding reply.', 'error' => $e->getMessage()]);
}

$conn->close();
?>