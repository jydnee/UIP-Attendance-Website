<?php
/**
 * processes_signup.php (Example Filename)
 * Handles form submission from a multi-step signup, saves data to the 'applicants' table,
 * and sends a confirmation email upon successful database insertion.
 */

// --- Include Dependencies ---
// Includes the function used for sending emails.
require 'email_function.php'; 

// --- Database Connection ---
$servername = "localhost";
$username = "root";
$password = ""; 
$dbname = "uip_tracker_db";

try {
    $conn = new mysqli($servername, $username, $password, $dbname);
} catch (mysqli_sql_exception) {
    // If connection fails, stop the script and display a generic error.
    // In a live environment, you might want to log this error instead of showing it.
    die("Connection failed: Could not connect to the database.");
}

// --- Retrieve and Sanitize Form Data ---
// Uses the null coalescing operator (?? null) to safely get POST data.
// If a POST variable is not set, it defaults to null instead of causing an error.
$app_id = $_POST['application_id'] ?? null;
$first_name = $_POST['first_name'] ?? null;
$middle_initial = $_POST['middle_initial'] ?? null;
$last_name = $_POST['last_name'] ?? null;
$email = $_POST['email'] ?? null;

// Additional fields from the form
$profileName = $_POST['profileName'] ?? null; // Note: This might be redundant if you already have first/last name.
$birthdate = $_POST['birthdate'] ?? null;
$mobileNo = $_POST['mobileNo'] ?? null;
$university = $_POST['university'] ?? null;
$address = $_POST['address'] ?? null;
$skills = $_POST['skills'] ?? null;
$gdriveLink = $_POST['gdriveLink'] ?? null;
$company = $_POST['company'] ?? null;
$dutySchedule = $_POST['dutySchedule'] ?? null;
$startDate = $_POST['startDate'] ?? null;
$endDate = $_POST['endDate'] ?? null;
// Append seconds to time for proper database format (HH:MM:SS) if submitted.
$startShift = isset($_POST['startShift']) && $_POST['startShift'] ? $_POST['startShift'] . ':00' : null;
$endShift = isset($_POST['endShift']) && $_POST['endShift'] ? $_POST['endShift'] . ':00' : null;

// --- Prepare SQL Statement ---
// SQL query using prepared statements (?) to prevent SQL injection attacks.
$sql = "INSERT INTO applicants (
            application_id, first_name, middle_initial, last_name, email, 
            profileName, birthdate, mobileNo, university, address, skills, 
            gdriveLink, company, dutySchedule, startDate, endDate, startShift, endShift
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);

// Bind the PHP variables to the placeholders in the SQL query.
// The "s" characters indicate that all 18 variables will be treated as strings.
$stmt->bind_param("ssssssssssssssssss", 
    $app_id, $first_name, $middle_initial, $last_name, $email,
    $profileName, $birthdate, $mobileNo, $university, $address, $skills,
    $gdriveLink, $company, $dutySchedule, $startDate, $endDate, $startShift, $endShift
);

// --- Execute Query and Handle Result ---
try {
    // Execute the prepared statement.
    if ($stmt->execute()) {
        // --- On Successful Database Insertion ---

        // Prepare the content for the confirmation email.
        $recipient_email = $email;
        $recipient_name = $first_name . ' ' . $last_name;
        $subject = "Sign up confirmation email";
        $body = "
            <html>
            <body>
                <h3>Hello, {$recipient_name}!</h3>
                <p>Thank you for registering at UIP!</p>
                <p>We are currently reviewing the documents you have submitted for verification. We will notify you via email once the review process is complete and your account has been approved.</p>
                <p>We appreciate your patience.</p>
                <br>
                <p>Regards,<br>The UIP Tracker Team</p>
            </body>
            </html>
        ";

        // Call the external function to send the email.
        sendUIPEmail($recipient_email, $recipient_name, $subject, $body);

        // Redirect the user to a success page.
        header("Location: registration_success.html"); 
        exit(); // Terminate the script to ensure the redirect happens.

    }
} catch (mysqli_sql_exception $e) {
    // --- On Failed Database Insertion ---
    // This typically occurs if a UNIQUE constraint is violated (e.g., duplicate application_id or email).
    
    // Display a user-friendly error message.
    echo "Registration Failed! The Application ID or Email you entered is already registered. Please go back and try again.";
    
}

// Close the statement and the database connection to free up resources.
$stmt->close();
$conn->close();
?>