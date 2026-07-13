<?php
/**
 * email_function.php
 * Contains a reusable function for sending emails via Gmail SMTP using PHPMailer.
 * Now includes support for an optional embedded header image.
 */

// Import PHPMailer classes into the global namespace.
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\SMTP;

// Manually include the required PHPMailer files.
require 'PHPMailer/src/Exception.php';
require 'PHPMailer/src/PHPMailer.php';
require 'PHPMailer/src/SMTP.php';

/**
 * Sends a pre-configured email using Gmail.
 *
 * @param string      $recipient_email The email address of the recipient.
 * @param string      $recipient_name  The name of the recipient.
 * @param string      $subject         The subject of the email.
 * @param string      $body            The HTML body content of the email.
 * @param string|null $headerImagePath Optional. The local server path to the header image file.
 * @return bool                         Returns true on success, false on failure.
 */
function sendUIPEmail($recipient_email, $recipient_name, $subject, $body, $headerImagePath = null) {
    
    // Create a new PHPMailer instance; passing `true` enables exceptions.
    $mail = new PHPMailer(true);

    try {
        // --- Server Settings ---
        $mail->isSMTP();
        $mail->Host       = 'smtp.gmail.com';
        $mail->SMTPAuth   = true;
        $mail->Username   = 'uipattendancetracker@gmail.com'; // Your Gmail SMTP username.
        $mail->Password   = 'psbl gsmt lxgm hnlf';           // Your Gmail App Password.
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = 587;

        // --- Recipients ---
        $mail->setFrom('uipattendancetracker@gmail.com', 'UIP Tracker Admin');
        $mail->addAddress($recipient_email, $recipient_name);

        // --- Embedded Image Handling ---
        // Check if a header image path was provided and if the file exists.
        if ($headerImagePath && file_exists($headerImagePath)) {
            // Embed the image and give it a Content-ID (cid).
            // We will use this cid to reference the image in the HTML body.
            $mail->addEmbeddedImage($headerImagePath, 'emailHeader');
        }

        // --- Email Content ---
        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body    = $body; // The $body variable should now contain the <img src="cid:emailHeader"> tag where needed.

        // Attempt to send the email.
        $mail->send();
        return true;

    } catch (Exception $e) {
        // For debugging: You can log the error to your server's error log.
        // error_log("Message could not be sent. Mailer Error: {$mail->ErrorInfo}");
        return false;
    }
}
?>