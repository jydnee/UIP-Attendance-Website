<?php
/**
 * api_update_profile.php
 * REWRITTEN TO USE THE EXISTING pending_... COLUMNS IN THE 'users' TABLE
 */
ini_set('display_errors', 1);
error_reporting(E_ALL);

session_start();
header('Content-Type: application/json');

// --- Helper function for sending JSON responses ---
function send_json_response($success, $message, $http_code = 200) {
    http_response_code($http_code);
    echo json_encode(['success' => $success, 'message' => $message]);
    exit();
}

// --- 1. SECURITY & DATABASE CONNECTION ---
if (!isset($_SESSION['user_id'])) {
    send_json_response(false, 'Access Denied. Please log in.', 401);
}
$user_id = $_SESSION['user_id'];

include 'db_connect.php';

// --- 2. DEFINE FIELD MAPPINGS ---
// Maps the form field names from your HTML/JS to the database column names.
$field_map = [
    // Immediate updates
    'profileName' => 'full_name',
    'birthdate'   => 'birthday',
    'email'       => 'email',
    'mobileNo'    => 'mobile_no',
    'university'  => 'university',
    'address'     => 'full_address',
    'skills'      => 'skills',
    'gdriveLink'  => 'gdrive_link',
    // Pending updates (maps to your 'pending_...' columns)
    'company'      => 'pending_company',
    'dutySchedule' => 'pending_duty_schedule',
    'startDate'    => 'pending_start_date',
    'endDate'      => 'pending_end_date',
    'startShift'   => 'pending_start_shift',
    'endShift'     => 'pending_end_shift'
];

$sql_parts = [];
$params = [];
$types = "";

// --- 3. HANDLE FILE UPLOADS (e.g., Profile Picture) ---
$upload_dir = __DIR__ . '/uploads/';
if (!is_dir($upload_dir)) {
    mkdir($upload_dir, 0775, true);
}

if (isset($_FILES['picture']) && $_FILES['picture']['error'] == UPLOAD_ERR_OK) {
    $picture_name = time() . '_' . uniqid() . '_' . basename($_FILES['picture']['name']);
    $target_file = $upload_dir . $picture_name;
    if (move_uploaded_file($_FILES['picture']['tmp_name'], $target_file)) {
        $sql_parts[] = "picture_path = ?";
        $params[] = 'uploads/' . $picture_name;
        $types .= "s";
    }
}

// --- 4. PROCESS ALL FORM FIELDS ---
// This loop dynamically builds the SQL query for all fields, immediate and pending.
foreach ($field_map as $post_key => $db_col) {
    if (isset($_POST[$post_key]) && !empty($_POST[$post_key])) {
        $sql_parts[] = "{$db_col} = ?";
        $params[] = $_POST[$post_key];
        $types .= "s"; // Assume all are strings for simplicity
    }
}

// --- 5. EXECUTE THE DATABASE UPDATE ---
if (empty($sql_parts)) {
    send_json_response(true, 'No changes were detected to update.');
}

try {
    $sql = "UPDATE users SET " . implode(', ', $sql_parts) . " WHERE id = ?";
    $params[] = $user_id;
    $types .= "i";

    $stmt = $conn->prepare($sql);
    if ($stmt === false) {
        throw new Exception("SQL prepare failed: " . $conn->error);
    }

    $stmt->bind_param($types, ...$params);

    if ($stmt->execute()) {
        send_json_response(true, 'Your profile has been updated. Changes requiring approval have been submitted.');
    } else {
        throw new Exception("Database execution failed: " . $stmt->error);
    }

    $stmt->close();
    $conn->close();

} catch (Exception $e) {
    send_json_response(false, 'Server error: ' . $e->getMessage(), 500);
}
?>