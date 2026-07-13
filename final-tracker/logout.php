<?php
// logout.php (Improved Version)
session_start();
include 'db_connect.php'; // Make sure this path is correct

// Only try to update status if a user is actually logged in
if (isset($_SESSION['user_id'])) {
    $user_id = $_SESSION['user_id'];
    
    // Set the user's status to OFFLINE in the database
    $stmt = $conn->prepare("UPDATE users SET online_status = 'OFFLINE' WHERE id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $stmt->close();
}

// Destroy the session and redirect to the sign-in page
session_unset();
session_destroy();
header("Location: signin.html");
exit();
?>