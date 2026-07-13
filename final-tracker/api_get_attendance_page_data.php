<?php
// Start the session to keep track of the logged-in user
session_start();
include 'db_connect.php';

// Set the header to indicate JSON content
header('Content-Type: application/json');

// Check if the user is logged in. If not, send an error message.
if (!isset($_SESSION['user_id'])) {
    // Send a 401 Unauthorized status code
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'User not authenticated.']);
    exit();
}

$userId = $_SESSION['user_id'];

try {
    // Fetch all necessary user data, including the picture_path
    $stmt = $conn->prepare("
        SELECT
            id,
            full_name,
            role,
            rendered_hours,
            required_hours,
            deducted_hours,
            email,
            picture_path
        FROM users
        WHERE id = ?
    ");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    $user = $result->fetch_assoc();
    $stmt->close();

    if (!$user) {
        http_response_code(404); // Not Found
        echo json_encode(['success' => false, 'message' => "User with ID $userId not found."]);
        exit();
    }
    
    // --- Process the data for the frontend ---
    $fullName = $user['full_name'] ?? $user['email']; // Fallback to email if name is null
    $nameParts = explode(' ', $fullName);
    $firstName = $nameParts[0];
    
    // Calculate remaining hours, ensuring it's not negative
    $remainingHours = ($user['required_hours'] ?? 0) - ($user['rendered_hours'] ?? 0);
    $remainingHours = max(0, $remainingHours);

    // --- Prepare the final data packet to send ---
    $response_data = [
        'success' => true,
        'user' => [
            'id' => $user['id'],
            'fullName' => $fullName,
            'firstName' => $firstName,
            'role' => $user['role'],
            'requiredHours' => $user['required_hours'] ?? 0,
            'renderedHours' => round((float)($user['rendered_hours'] ?? 0), 2),
            'remainingHours' => round($remainingHours, 2),
            'picturePath' => $user['picture_path'], // Send the picture path
             'deductedHours' => round((float)($user['deducted_hours'] ?? 0), 2)
        ]
    ];
    
    echo json_encode($response_data);

} catch (Exception $e) {
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'message' => 'A server error occurred.', 'error' => $e->getMessage()]);
}

$conn->close();
?>