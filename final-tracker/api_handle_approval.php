<?php
/**
 * api_handle_approval.php
 * Handles an admin's decision to approve or deny a user's account registration.
 * On approval, it updates the user's status and sends a confirmation email with a header.
 * On denial, it deletes the user's record.
 */

// Include required files
require 'email_function.php'; // For sending emails
require 'db_connect.php';     // For database connection

// Set response header to JSON
header('Content-Type: application/json');

// Get the posted data (userId and isApproved flag)
$data = json_decode(file_get_contents('php://input'));
$userId = $data->userId ?? null;
$isApproved = $data->isApproved ?? null;

// Basic validation
if ($userId === null || $isApproved === null) {
    echo json_encode(['success' => false, 'message' => 'User ID and approval status are required.']);
    exit();
}

// --- Fetch User Details Before Making Changes ---
$stmt = $conn->prepare("SELECT email, full_name FROM users WHERE id = ?");
$stmt->bind_param("i", $userId);
$stmt->execute();
$result = $stmt->get_result();
if ($result->num_rows === 0) {
    echo json_encode(['success' => false, 'message' => 'User not found.']);
    exit();
}
$user = $result->fetch_assoc();
$userEmail = $user['email'];
$userName = $user['full_name'];
$stmt->close();

// --- Handle the Admin's Decision ---
if ($isApproved) {
    // --- CASE 1: USER IS APPROVED ---

    $stmt = $conn->prepare("UPDATE users SET status = 'Ongoing' WHERE id = ?");
    $stmt->bind_param("i", $userId);

    if ($stmt->execute()) {
        // --- Prepare and Send the Approval Email ---

        $subject = "Your UIP Tracker Account has been Approved!";
        
        // Define the path to your welcome header image.
        $headerImage = 'Welcome Header.png';

        // Build the new, professionally structured HTML body.
        $body = "
        <html>
        <body style='margin: 0; padding: 0; font-family: Poppins, sans-serif; background-color: #f4f4f4;'>
            <table align='center' border='0' cellpadding='0' cellspacing='0' width='100%' style='max-width: 600px; margin: 20px auto; border-collapse: collapse;'>
                
                <!-- Header Image Row -->
                <tr>
                    <td align='center' style='background-color: #ffffff;'>
                        <img src='cid:emailHeader' alt='Welcome to UIP Tracker' style='display: block; width: 100%; max-width: 600px;'>
                    </td>
                </tr>

                <!-- Main Content Row -->
                <tr>
                    <td bgcolor='#ffffff' style='padding: 40px 30px;'>
                        <table border='0' cellpadding='0' cellspacing='0' width='100%'>
                            <tr>
                                <td style='color: #555555; font-family: Poppins, sans-serif;'>
                                    <h2 style='font-size: 22px; margin: 0 0 20px 0; font-family: Montserrat, sans-serif; color: #021D44;'>Congratulations, {$userName}!</h2>
                                    <p style='margin: 0 0 15px 0; font-size: 16px; line-height: 24px;'>Your application for the UIP Attendance Tracker has been reviewed and your account is now <strong>active</strong>.</p>
                                    <p style='margin: 0 0 25px 0; font-size: 16px; line-height: 24px;'>You can now log in to the system using the email and password you registered with.</p>
                                    <p style='margin: 0 0 15px 0; font-size: 16px; line-height: 24px; font-weight: 600;'>Welcome aboard!</p>
                                    <p style='margin: 0; font-size: 16px; line-height: 24px;'>Regards,<br>The UIP Tracker Team</p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
                
                <!-- Footer Row -->
                <tr>
                    <td bgcolor='#f0f4ff' style='padding: 20px 30px; text-align: center;'>
                        <p style='margin: 0; font-size: 12px; color: #9197B3;'>&copy; " . date("Y") . " UIP Tracker. All rights reserved.</p>
                    </td>
                </tr>

            </table>
        </body>
        </html>
        ";

        // Call the email function, passing the header image path as the last argument.
        sendUIPEmail($userEmail, $userName, $subject, $body, $headerImage);
        
        echo json_encode(['success' => true, 'message' => 'User approved and notification sent.']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to update user status.']);
    }

} else {
    // --- CASE 2: USER IS DENIED ---

    $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
    $stmt->bind_param("i", $userId);
    
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'User denied and record deleted.']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to delete user record.']);
    }
}

$stmt->close();
$conn->close();
?>