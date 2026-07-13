<?php
/**
 * api_send_code.php
 * Verifies if an email exists, generates a secure password reset code,
 * stores it in the session, and sends it to the user's email address.
 */

// Start a session to securely store the verification code on the server.
session_start();

// --- Include Dependencies ---
require 'email_function.php'; // Contains the sendUIPEmail() function.

// --- Set HTTP Response Header ---
// Ensures the client-side JavaScript correctly interprets the response.
header('Content-Type: application/json');

// --- Database Connection ---
$hostname = "localhost";
$username = "root";
$password = "";
$database = "uip_tracker_db";

$conn = new mysqli($hostname, $username, $password, $database);
if ($conn->connect_error) {
    echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
    exit();
}

// --- Process Incoming Request ---
// Get the JSON data sent from the JavaScript fetch() call.
$data = json_decode(file_get_contents('php://input'));
$email = $data->email ?? '';

// Basic validation for the email input.
if (empty($email)) {
    echo json_encode(['success' => false, 'message' => 'Email address is required.']);
    exit();
}

// --- Verify Email Existence ---
// Check if the provided email is registered in the 'users' table. This is a crucial security step.
$stmt = $conn->prepare("SELECT full_name FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    // If no user is found with that email, return an error.
    echo json_encode(['success' => false, 'message' => 'This email address is not registered.']);
    $stmt->close();
    $conn->close();
    exit();
}
$user = $result->fetch_assoc();
$full_name = $user['full_name'] ?? $email; // Use the user's full name if available.

// --- Generate and Store Verification Code ---
// If the email exists, proceed to generate and send the code.
$verification_code = random_int(100000, 999999);

// Store the code, the email it belongs to, and an expiration time in the session.
// This data is stored on the server, not the client, for security.
$_SESSION['verification_code'] = $verification_code;
$_SESSION['email_for_reset'] = $email;
$_SESSION['code_expires'] = time() + 600; // Code is valid for 10 minutes (60 seconds * 10).

// --- Prepare and Send Email ---
$subject = "Your Password Reset Code";

// Define the path to your header image file.
// Make sure this path is correct relative to where this PHP script is located.
$headerImage = 'Default Header.png';

// Build the HTML body, now including the embedded image.
// The src="cid:emailHeader" part tells the email client to look for the image
// that we embedded with the Content-ID 'emailHeader'.
$subject = "Your Password Reset Code";

// Define the path to your header image file.
$headerImage = 'Default Header.png';

// Build the new, professionally structured HTML body.
$body = "s
<html>
<body style='margin: 0; padding: 0; font-family: Poppins, sans-serif; background-color: #f4f4f4;'>
    <table align='center' border='0' cellpadding='0' cellspacing='0' width='100%' style='max-width: 600px; margin: 20px auto; border-collapse: collapse;'>
        
        <!-- Header Image Row -->
        <tr>
            <td align='center' style='background-color: #ffffff;'>
                <img src='cid:emailHeader' alt='UIP Tracker Header' style='display: block; width: 100%; max-width: 600px;'>
            </td>
        </tr>

        <!-- Main Content Row -->
        <tr>
            <td bgcolor='#ffffff' style='padding: 40px 30px;'>
                <table border='0' cellpadding='0' cellspacing='0' width='100%'>
                    <tr>
                        <td style='color: #555555; font-family: Poppins, sans-serif;'>
                            <h2 style='font-size: 22px; margin: 0 0 20px 0; font-family: Montserrat, sans-serif; color: #021D44;'>Password Reset Request</h2>
                            <p style='margin: 0 0 15px 0; font-size: 16px; line-height: 24px;'>Hello {$full_name},</p>
                            <p style='margin: 0 0 25px 0; font-size: 16px; line-height: 24px;'>A request was made to reset your password. Your verification code is:</p>
                        </td>
                    </tr>
                    <tr>
                        <td align='center' style='padding: 20px 0;'>
                            <!-- The Verification Code Block -->
                            <div style='background-color: #f0f4ff; border: 1px dashed #9CBEEF; border-radius: 8px; padding: 15px 20px; display: inline-block;'>
                                <h1 style='font-size: 36px; letter-spacing: 8px; margin: 0; color: #021D44; font-family: monospace;'>{$verification_code}</h1>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style='color: #555555; font-family: Poppins, sans-serif;'>
                            <p style='margin: 25px 0 15px 0; font-size: 14px; line-height: 20px;'>This code will expire in 10 minutes. If you did not request a password reset, you can safely ignore this email.</p>
                            <p style='margin: 0; font-size: 16px; line-height: 24px;'>Regards,<br>The UIP Tracker Team</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        
        <!-- Footer Row (Optional but recommended) -->
        <tr>
            <td bgcolor='#f0f4ff' style='padding: 20px 30px; text-align: center;'>
                <p style='margin: 0; font-size: 12px; color: #9197B3;'>&copy; " . date("Y") . " UIP Tracker. All rights reserved.</p>
            </td>
        </tr>

    </table>
</body>
</html>
";

// Use the existing email function, but now pass the header image path as the 5th argument.
if (sendUIPEmail($email, $full_name, $subject, $body, $headerImage)) {
    echo json_encode(['success' => true, 'message' => 'A verification code has been sent to your email.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to send verification email. Please try again later.']);
}

$stmt->close();
$conn->close();
?>