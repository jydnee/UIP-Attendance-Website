<?php
/**
 * register.php
 * Handles new user registration, file uploads, database insertion, and email confirmation.
 */

// For development: displays all PHP errors. Remove or comment out when deploying.
ini_set('display_errors', 1);
error_reporting(E_ALL);

// --- Include Dependencies ---
require 'email_function.php'; // Includes the function used for sending emails.

// Set the HTTP response header to JSON for the frontend.
header('Content-Type: application/json');

// --- Database Connection ---
$hostname = "localhost";
$username = "root";
$password = "";
$database = "uip_tracker_db";

$conn = new mysqli($hostname, $username, $password, $database);
if ($conn->connect_error) {
    // If connection fails, stop and send a server error response.
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed: ' . $conn->connect_error]);
    exit();
}

// --- Request Method Validation ---
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405); // Method Not Allowed
    echo json_encode(['success' => false, 'message' => 'Invalid request method.']);
    exit();
}

// --- Retrieve and Sanitize Form Data ---
$email = $_POST['email'] ?? '';
$password_plain = $_POST['password'] ?? '';
$app_id = $_POST['application_id'] ?? null;
$first_name = $_POST['first_name'] ?? '';
$middle_initial = $_POST['middle_initial'] ?? '';
$last_name = $_POST['last_name'] ?? '';
$mobile_no = $_POST['mobile_no'] ?? '';
$birthday = $_POST['birthday'] ?? null;
$province = $_POST['province'] ?? '';
$city = $_POST['city_municipality'] ?? '';
$barangay = $_POST['barangay'] ?? '';
$street = $_POST['street'] ?? '';
$start_date = $_POST['start_date'] ?? null;
$end_date = $_POST['end_date'] ?? null;
$start_shift = $_POST['start_shift'] ?? null;
$end_shift = $_POST['end_shift'] ?? null;
$duty_schedule = $_POST['duty_schedule'] ?? '';
$university = $_POST['university'] ?? '';
$required_hours = isset($_POST['required_hours']) ? (int)$_POST['required_hours'] : 0;
$gdrive_link = $_POST['gdrive_link'] ?? '';
$company = $_POST['company'] ?? '';
$skills = $_POST['skills'] ?? '';

// --- Core Data Validation ---
if (empty($email) || empty($password_plain) || empty($first_name) || empty($last_name) || empty($app_id)) {
    http_response_code(400); // Bad Request
    echo json_encode(['success' => false, 'message' => 'Required user information is missing.']);
    exit();
}

// --- Data Preparation ---
$full_name = trim($first_name . ' ' . $middle_initial . ' ' . $last_name);
$full_address = trim($street . ', ' . $barangay . ', ' . $city . ', ' . $province);
$hashed_password = password_hash($password_plain, PASSWORD_DEFAULT);
$role = 'intern'; // Default role for new sign-ups.

// --- Handle File Uploads ---
$upload_dir = 'uploads/';
if (!is_dir($upload_dir)) {
    mkdir($upload_dir, 0777, true);
}

$picture_target_path = null;
if (isset($_FILES['picture']) && $_FILES['picture']['error'] == UPLOAD_ERR_OK) {
    $picture_name = time() . '_' . preg_replace("/[^a-zA-Z0-9.]/", "_", basename($_FILES['picture']['name']));
    $picture_target_path = $upload_dir . $picture_name;
    if (!move_uploaded_file($_FILES['picture']['tmp_name'], $picture_target_path)) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to move uploaded picture.']);
        exit();
    }
}

$resume_target_path = null;
if (isset($_FILES['resume']) && $_FILES['resume']['error'] == UPLOAD_ERR_OK) {
    $resume_name = time() . '_' . preg_replace("/[^a-zA-Z0-9.]/", "_", basename($_FILES['resume']['name']));
    $resume_target_path = $upload_dir . $resume_name;
    if (!move_uploaded_file($_FILES['resume']['tmp_name'], $resume_target_path)) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to move uploaded resume.']);
        exit();
    }
}

// --- Insert Data into Database & Send Email ---
try {
    // =======================================================
    // ===              DUPLICATE EMAIL CHECK              ===
    // =======================================================
    // Check if the email already exists before trying to insert.
    $checkStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $checkStmt->bind_param("s", $email);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows > 0) {
        // If a row is found, the email is already registered. Send a clean error.
        http_response_code(409); // 409 Conflict
        echo json_encode(['success' => false, 'message' => 'This email address is already registered. Please use a different email or sign in.']);
        $checkStmt->close();
        $conn->close();
        exit(); // Stop the script here.
    }
    $checkStmt->close(); // Close the statement if no duplicate was found.


    // If the script reaches this point, the email is not a duplicate. Proceed to insert.
    $sql = "INSERT INTO users (
                application_id, full_name, email, password, role,
                mobile_no, birthday, full_address,
                start_date, end_date, start_shift, end_shift,
                duty_schedule, university, required_hours, gdrive_link,
                company, skills, picture_path, resume_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    $stmt = $conn->prepare($sql);
    
    // Bind all 20 PHP variables to the 20 placeholders.
    $stmt->bind_param("isssssssssssssisssss",
        $app_id, $full_name, $email, $hashed_password, $role,
        $mobile_no, $birthday, $full_address,
        $start_date, $end_date, $start_shift, $end_shift,
        $duty_schedule, $university, $required_hours, $gdrive_link,
        $company, $skills, $picture_target_path, $resume_target_path
    );

    // Execute the query and check for success.
    if ($stmt->execute()) {
        // If database insert is successful, send the confirmation email.
        $recipient_name = $first_name . ' ' . $last_name;
        $subject = "UIP Tracker - Application Received";
        $headerImage = 'Default Header.png'; // Make sure this image exists

        $body = "
        <html>
        <body style='margin: 0; padding: 0; font-family: Poppins, sans-serif; background-color: #f4f4f4;'>
            <table align='center' border='0' cellpadding='0' cellspacing='0' width='100%' style='max-width: 600px; margin: 20px auto; border-collapse: collapse;'>
                <tr>
                    <td align='center' style='background-color: #ffffff;'>
                        <img src='cid:emailHeader' alt='UIP Tracker Header' style='display: block; width: 100%; max-width: 600px;'>
                    </td>
                </tr>
                <tr>
                    <td bgcolor='#ffffff' style='padding: 40px 30px;'>
                        <h2 style='font-size: 22px; margin: 0 0 20px 0; font-family: Montserrat, sans-serif; color: #021D44;'>Hello, {$first_name}!</h2>
                        <p style='margin: 0 0 15px 0; font-size: 16px; line-height: 24px;'>Thank you for registering with UIP Tracker!</p>
                        <p style='margin: 0 0 25px 0; font-size: 16px; line-height: 24px;'>We have received your application and are currently reviewing the documents you submitted. We will notify you via email once the review process is complete and your account has been approved.</p>
                        <p style='margin: 0 0 15px 0; font-size: 16px; line-height: 24px;'>We appreciate your patience.</p>
                        <p style='margin: 0; font-size: 16px; line-height: 24px;'>Regards,<br>The UIP Tracker Team</p>
                    </td>
                </tr>
                <tr>
                    <td bgcolor='#f0f4ff' style='padding: 20px 30px; text-align: center;'>
                        <p style='margin: 0; font-size: 12px; color: #9197B3;'>&copy; " . date("Y") . " UIP Tracker. All rights reserved.</p>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        ";

        // Send the email and then the success response to JavaScript.
        sendUIPEmail($email, $recipient_name, $subject, $body, $headerImage);
        echo json_encode(['success' => true, 'message' => 'Registration successful!']);

    } else {
        // Handle a failed insert that wasn't a duplicate key.
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database insert failed: ' . $stmt->error]);
    }

    $stmt->close();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'A server exception occurred: ' . $e->getMessage()]);
}

// Always close the database connection at the end.
$conn->close();
?>