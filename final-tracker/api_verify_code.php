<?php
/**
 * api_verify_code.php
 * Verifies the 6-digit code submitted by the user against the one stored in the session.
 */

// Start the session to access the stored verification code.
session_start();

// Set the HTTP response header to JSON.
header('Content-Type: application/json');

// Get the JSON data from the JavaScript fetch() call.
$data = json_decode(file_get_contents('php://input'));
$entered_code = $data->verificationCode ?? '';

// --- Validation Checks ---

// Check 1: Ensure a verification process has actually been started.
if (!isset($_SESSION['verification_code']) || !isset($_SESSION['code_expires'])) {
    echo json_encode(['success' => false, 'message' => 'No verification process has been started or your session has expired.']);
    exit();
}

// Check 2: Ensure the code has not expired.
if (time() > $_SESSION['code_expires']) {
    // If expired, clear the session variables to force the user to start over.
    unset($_SESSION['verification_code'], $_SESSION['code_expires'], $_SESSION['email_for_reset']);
    echo json_encode(['success' => false, 'message' => 'Your verification code has expired. Please request a new one.']);
    exit();
}

// Check 3: Compare the user's input with the stored code.
if ($entered_code == $_SESSION['verification_code']) {
    // If the code is correct, set a flag in the session to allow the password to be changed.
    $_SESSION['code_verified'] = true; 
    echo json_encode(['success' => true, 'message' => 'Code verified successfully.']);
} else {
    // If the code is incorrect, return an error.
    echo json_encode(['success' => false, 'message' => 'The verification code is invalid.']);
}
?>