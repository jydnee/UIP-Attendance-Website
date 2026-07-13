<?php
// Filename: api_login.php (FINAL, VALIDATED VERSION)

// Always start the session at the very top. This is critical for login to work across pages.
session_start();

// Set the header to JSON *before* any other output.
header('Content-Type: application/json');

// Include the robust database connection script.
// If this fails, it will correctly send a JSON error and exit.
include 'db_connect.php'; 

// Get the JSON data sent from the JavaScript fetch call.
$data = json_decode(file_get_contents('php://input'), true);
$email = $data['email'] ?? null;
$password = $data['password'] ?? null;

// Validate that we received the data we need.
if (!$email || !$password) {
    http_response_code(400); // Bad Request
    echo json_encode(['success' => false, 'message' => 'Email and password are required.']);
    exit();
}

try {
    // Prepare a statement to find the user by their email address.
    $stmt = $conn->prepare("SELECT id, full_name, role, status, password, picture_path FROM users WHERE email = ? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    // Check if a user was found.
    if ($user = $result->fetch_assoc()) {
        // Verify the submitted password against the hash in the database.
        if (password_verify($password, $user['password'])) {
            
            $status_for_check = strtolower($user['status']);
            $allowed_statuses = ['approved', 'ongoing', 'offboarded'];

            if (in_array($status_for_check, $allowed_statuses)) {
                // --- LOGIN SUCCESSFUL ---
                
                // Regenerate the session ID for security and store the user's data.
                session_regenerate_id(true);
                $_SESSION['user_id'] = $user['id'];
                $_SESSION['user_role'] = $user['role'];

                // Update their online status.
                if ($status_for_check !== 'offboarded') {
                    $updateStmt = $conn->prepare("UPDATE users SET online_status = 'ONLINE', last_activity = NOW() WHERE id = ?");
                    $updateStmt->bind_param("i", $user['id']);
                    $updateStmt->execute();
                    $updateStmt->close();
                }
                
                // Remove the password hash before sending the data to the browser.
                unset($user['password']);
                
                // Send the final success response.
                echo json_encode(['success' => true, 'message' => 'Login successful!', 'user' => $user]);

            } else {
                // Handle inactive accounts (pending, denied, terminated).
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'Your account is not active. Status: ' . ucfirst($user['status'])]);
            }
        } else {
            // Handle incorrect password.
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Invalid credentials.']);
        }
    } else {
        // Handle user not found.
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Invalid credentials.']);
    }

} catch (Exception $e) {
    // Catch any unexpected database or other server errors.
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

// Close the database connections.
$stmt->close();
$conn->close();
?>