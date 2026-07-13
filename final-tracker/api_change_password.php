<?php
// Filename: api_change_password.php (FINAL CORRECTED VERSION)
session_start();
header('Content-Type: application/json');

// --- 1. SECURITY CHECK ---
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Access Denied. Please log in first.']);
    exit();
}
$user_id = $_SESSION['user_id'];

// --- 2. GET DATA ---
$data = json_decode(file_get_contents('php://input'), true);
$currentPassword = $data['currentPassword'] ?? '';
$newPassword = $data['newPassword'] ?? '';

if (empty($currentPassword) || empty($newPassword)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'All fields are required.']);
    exit();
}

// --- 3. DATABASE CONNECTION ---
include 'db_connect.php';
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
    exit();
}

try {
    // --- 4. VERIFY CURRENT PASSWORD ---
    $stmt = $conn->prepare("SELECT password FROM users WHERE id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'User not found.']);
        exit();
    }

    $user = $result->fetch_assoc();
    $hashedPasswordFromDB = $user['password'];

    if (!password_verify($currentPassword, $hashedPasswordFromDB)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Current password is incorrect.']);
        exit();
    }

    // ===================================================================
    // === HIGHLIGHT: THIS IS THE CRITICAL FIX FOR HASHING CONSISTENCY ===
    // ===================================================================
    // Use the modern PASSWORD_DEFAULT constant. This ensures that PHP always uses
    // the best, most secure algorithm available on your server (currently BCrypt).
    // This is the key to making it compatible with the login script.
    $newHashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

    // --- 5. UPDATE THE PASSWORD IN THE DATABASE ---
    $updateStmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
    $updateStmt->bind_param("si", $newHashedPassword, $user_id);
    
    if ($updateStmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Password updated successfully!']);
    } else {
        throw new Exception('Failed to update password in the database.');
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'An internal server error occurred.', 'error' => $e->getMessage()]);
} finally {
    if (isset($stmt)) $stmt->close();
    if (isset($updateStmt)) $updateStmt->close();
    $conn->close();
}
?>