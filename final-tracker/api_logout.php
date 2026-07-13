<?php
/**
 * api_logout.php
 * Logs out the currently authenticated user by updating their status in the database,
 * destroying the session, and redirecting them to the sign-in page.
 */

// Start the session to access the logged-in user's information.
session_start();

// --- Security Check: Ensure a user is actually logged in ---
if (isset($_SESSION['user_id'])) {
    
    // Include the database connection.
    include 'db_connect.php'; 

    // Get the user ID from the secure server-side session, not from user input.
    $userId = $_SESSION['user_id'];

    try {
        // Prepare a statement to set the user's status to OFFLINE.
        $sql = "UPDATE users SET online_status = 'OFFLINE', last_activity = NOW() WHERE id = ?";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("i", $userId);
        $stmt->execute();
        $stmt->close();
    } catch (Exception $e) {
        // If the database update fails, it should not prevent the user from being logged out.
        // You can log this error for debugging purposes.
        // error_log('Failed to update user status on logout for user ID ' . $userId . ': ' . $e->getMessage());
    }
    
    $conn->close();
}

// --- Destroy the Session ---
// Unset all session variables.
$_SESSION = array();

// If you want to kill the session, also delete the session cookie.
// Note: This will destroy the session, and not just the session data!
if (ini_get("session.use_cookies")) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000,
        $params["path"], $params["domain"],
        $params["secure"], $params["httponly"]
    );
}

session_destroy();

// --- Redirect to Sign-in Page ---
header("Location: signin.html");
exit(); 
?>