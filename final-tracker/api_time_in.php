<?php
// Filename: api_time_in.php (Complete and Corrected Version)

date_default_timezone_set('Asia/Manila');
header('Content-Type: application/json');
session_start();
include 'db_connect.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['message' => 'User not authenticated.']);
    exit();
}

$userId = $_SESSION['user_id'];
$today = date('Y-m-d');
$timeIn = date('Y-m-d H:i:s'); // Current timestamp for time_in

$conn->begin_transaction();

try {
    // 1. Fetch user's shift and duty schedule
      $stmt_shift = $conn->prepare("SELECT start_shift, duty_schedule FROM users WHERE id = ?");
    $stmt_shift->bind_param("i", $userId);
    $stmt_shift->execute();
    $user = $stmt_shift->get_result()->fetch_assoc();
    $stmt_shift->close();

    if (!$user || empty($user['start_shift'])) {
        throw new Exception('Your shift or duty schedule is not set. You cannot time in.');
    }

    // 2. Validate against duty schedule (including weekends)
    $now = new DateTime();
    $dayOfWeek = $now->format('N'); // 1 (Mon) to 7 (Sun)
    
    // This is a simplified check. You can make this more robust.
    // E.g., check for 'M', 'T', 'W', 'Th', 'F', 'S', 'Su' in the duty_schedule string.
    $isWeekend = ($dayOfWeek == 6 || $dayOfWeek == 7);
    if ($isWeekend && strpos(strtoupper($user['duty_schedule']), 'S') === false) {
        throw new Exception('Time-in is not available on weekends.');
    }

    // 3. Time window validation
    $shiftStart = new DateTime($today . ' ' . $user['start_shift']);
    $timeInAllowedStart = (clone $shiftStart)->modify('-15 minutes');
    $absentCutoff = (clone $shiftStart)->modify('+121 minutes');

    if ($now < $timeInAllowedStart) {
        throw new Exception('You are too early. Time-in is available from ' . $timeInAllowedStart->format('h:i A') . '.');
    }
    if ($now >= $absentCutoff) {
        // Here you might want to insert a record with 'absent' remark
        throw new Exception('You are more than 2 hours late and have been marked absent.');
    }
    
    // 4. Prevent duplicate time-in for the same day
    $stmt_check = $conn->prepare("SELECT id FROM attendance WHERE user_id = ? AND attendance_date = ?");
    $stmt_check->bind_param("is", $userId, $today);
    $stmt_check->execute();
    if ($stmt_check->get_result()->num_rows > 0) {
        throw new Exception('You have already timed in for today.');
    }
    $stmt_check->close();
    
    // Calculate the difference in minutes from the official shift start time.
    $minutesDifference = round(($now->getTimestamp() - $shiftStart->getTimestamp()) / 60);

    $remark = 'Late'; // Default to Late if not On Time
    $deducted_hours = 0.00; // Use a float for consistency

    // Rule: On Time (up to 15 minutes is still considered on time)
    if ($minutesDifference <= 15) {
        $remark = 'On Time';
        $deducted_hours = 0.00;
    } 
    // Rule: 16 to 30 minutes late
    elseif ($minutesDifference >= 16 && $minutesDifference <= 30) {
        $deducted_hours = 1.00;
    } 
    // Rule: 31 to 120 minutes late
    elseif ($minutesDifference >= 31 && $minutesDifference <= 120) {
        $deducted_hours = 2.00;
    }
    // Note: The absent rule (121+ minutes) is handled by the time window validation above.
    
    // 6. Insert the attendance record with the correct remark and deduction
    $stmt_insert = $conn->prepare("INSERT INTO attendance (user_id, attendance_date, time_in, remark, deducted_hours) VALUES (?, ?, ?, ?, ?)");
    $stmt_insert->bind_param("isssd", $userId, $today, $timeIn, $remark, $deducted_hours);
    $stmt_insert->execute();
    
    if($stmt_insert->affected_rows === 0) {
        throw new Exception('Failed to record time-in. Please try again.');
    }
    $stmt_insert->close();
    
    // 7. Commit the transaction and send success message
    $conn->commit();
    echo json_encode(['message' => 'Time-in successful! Remark: ' . $remark]);

} catch (Exception $e) {
    $conn->rollback(); // Rollback any changes if an error occurred
    http_response_code(400);
    echo json_encode(['message' => 'Error: ' . $e->getMessage()]);
}

$conn->close();
?>