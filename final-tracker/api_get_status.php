<?php
// Filename: api_get_status.php (FINAL, with Stale Session Handling)

date_default_timezone_set('Asia/Manila');
header('Content-Type: application/json');
session_start();
include 'db_connect.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'User not authenticated.']);
    exit();
}
$userId = $_SESSION['user_id'];
$response = [];

try {
    // --- STEP 1: GET USER'S SHIFT INFO ---
    $stmt_user = $conn->prepare("SELECT start_shift, end_shift FROM users WHERE id = ?");
    $stmt_user->bind_param("i", $userId);
    $stmt_user->execute();
    $user = $stmt_user->get_result()->fetch_assoc();
    $stmt_user->close();

    if (!$user) { throw new Exception('User not found.'); }
    
    $response['shift_start'] = $user['start_shift'];
    $response['shift_end'] = $user['end_shift'];

    if (empty($user['start_shift'])) {
        $response['status'] = 'no_shift_set';
        echo json_encode($response);
        exit();
    }

    // --- STEP 2: CHECK FOR AN OPEN SESSION FROM THE LAST 24 HOURS ---
    $stmt_open = $conn->prepare("SELECT id, time_in FROM attendance WHERE user_id = ? AND time_out IS NULL AND time_in >= NOW() - INTERVAL 24 HOUR LIMIT 1");
    $stmt_open->bind_param("i", $userId);
    $stmt_open->execute();
    $open_session = $stmt_open->get_result()->fetch_assoc();
    $stmt_open->close();

    // ===================================================================
    // === HIGHLIGHT: NEW LOGIC TO HANDLE STALE/FORGOTTEN TIME-INS ===
    // ===================================================================
    if ($open_session) {
        $timeInDate = new DateTime($open_session['time_in']);
        $shiftStart = new DateTime($timeInDate->format('Y-m-d') . ' ' . $user['start_shift']);
        $shiftEnd = new DateTime($timeInDate->format('Y-m-d') . ' ' . $user['end_shift']);

        if ($shiftEnd <= $shiftStart) { $shiftEnd->modify('+1 day'); }
        
        // Define the absolute end of the grace period for the old shift
        $gracePeriodEnd = (clone $shiftEnd)->modify('+25 minutes');
        $now = new DateTime();

        if ($now > $gracePeriodEnd) {
            // This session is STALE. The user forgot to time out.
            $stmt_update_stale = $conn->prepare("UPDATE attendance SET remark = 'Absent (Forgot Time-out)' WHERE id = ?");
            $stmt_update_stale->bind_param("i", $open_session['id']);
            $stmt_update_stale->execute();
            $stmt_update_stale->close();
            
            // Unset the open_session so the script proceeds to check for TODAY's status.
            $open_session = null;
        }
    }

    // --- STEP 3: DETERMINE CURRENT STATUS ---
    if ($open_session) {
        // --- A. USER HAS A VALID, CURRENT OPEN SESSION ---
        $response['status'] = 'can_time_out';
        $response['attendanceId'] = $open_session['id'];
        
        // This logic is now guaranteed to be for a valid, current session
        $timeInDate = new DateTime($open_session['time_in']);
        $shiftStart = new DateTime($timeInDate->format('Y-m-d') . ' ' . $user['start_shift']);
        $shiftEnd = new DateTime($timeInDate->format('Y-m-d') . ' ' . $user['end_shift']);
        if ($shiftEnd <= $shiftStart) { $shiftEnd->modify('+1 day'); }

        // Send the precise time window to the JavaScript
        $response['timeOutAllowedStart'] = $shiftEnd->format('c');
        $response['timeOutGracePeriodEnd'] = (clone $shiftEnd)->modify('+25 minutes')->format('c');

    } else {
        // --- B. USER HAS NO VALID OPEN SESSION ---
        $today = date('Y-m-d');
        $stmt_att_today = $conn->prepare("SELECT id FROM attendance WHERE user_id = ? AND attendance_date = ? AND time_out IS NOT NULL");
        $stmt_att_today->bind_param("is", $userId, $today);
        $stmt_att_today->execute();
        $attendance_today = $stmt_att_today->get_result()->fetch_assoc();
        $stmt_att_today->close();

        if ($attendance_today) {
            $response['status'] = 'timed_out';
        } else {
            $response['status'] = 'can_time_in';
        }
    }

    echo json_encode($response);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'An internal server error occurred.', 'details' => $e->getMessage()]);
}

if(isset($conn)) $conn->close();
?>