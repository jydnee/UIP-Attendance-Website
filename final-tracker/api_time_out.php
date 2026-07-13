<?php
// Filename: api_time_out.php 
// --- UPDATED SCRIPT ---

date_default_timezone_set('Asia/Manila');
header('Content-Type: application/json');
session_start();
include 'db_connect.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'User not authenticated.']);
    exit();
}
$userId = $_SESSION['user_id'];

$data = json_decode(file_get_contents('php://input'), true);
if (!isset($data['attendanceId'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid input. Attendance ID is missing.']);
    exit();
}
$attendanceId = $data['attendanceId'];
$timeOut = date('Y-m-d H:i:s');

// --- Standard work hours definition ---
$standardWorkHours = 8.0;

$conn->begin_transaction();

try {
    // --- CHANGE 1: We no longer need to select 'deducted_hours' here ---
    // We only need the time_in to calculate the duration.
    $stmt1 = $conn->prepare("SELECT time_in FROM attendance WHERE id = ? AND user_id = ? AND time_out IS NULL");
    $stmt1->bind_param("ii", $attendanceId, $userId);
    $stmt1->execute();
    $result1 = $stmt1->get_result();
    
    if ($result1->num_rows == 0) {
        throw new Exception('Attendance record not found or already timed out.');
    }
    $row = $result1->fetch_assoc();
    $timeIn = new DateTime($row['time_in']);
    $stmt1->close();

     // First, fetch the pre-calculated deduction from the attendance record itself
    $stmt_deduction = $conn->prepare("SELECT deducted_hours FROM attendance WHERE id = ?");
    $stmt_deduction->bind_param("i", $attendanceId);
    $stmt_deduction->execute();
    $deduction_row = $stmt_deduction->get_result()->fetch_assoc();
    $dailyDeduction = (float)$deduction_row['deducted_hours'];
    $stmt_deduction->close();

    // Calculate the gross hours worked
    $timeOutObj = new DateTime($timeOut);
    $interval = $timeIn->diff($timeOutObj);
    $totalSeconds = ($interval->days * 24 * 3600) + ($interval->h * 3600) + ($interval->i * 60) + $interval->s;
    $grossRendered = $totalSeconds / 3600;
    
    // 1. First, calculate the net hours by subtracting the pre-calculated deduction.
    $netRendered = max(0, $grossRendered - $dailyDeduction);

    // 2. THEN, cap the final result at a maximum of 8.
    $renderedToday = min($netRendered, 8.00);
    // --- CHANGE 4: Update the attendance record with ALL calculated values ---
    // Now we include the 'deducted_hours' in the UPDATE statement.
    $stmt2 = $conn->prepare("UPDATE attendance SET time_out = ?, rendered_today = ?, deducted_hours = ? WHERE id = ?");
    // The parameter types are now "sddi" (string, double, double, integer)
    $stmt2->bind_param("sddi", $timeOut, $renderedToday, $deductedForToday, $attendanceId);
    $stmt2->execute();
    $stmt2->close();
    
    // Add today's final hours to the user's total in the 'users' table
    $stmt3 = $conn->prepare("UPDATE users SET rendered_hours = rendered_hours + ? WHERE id = ?");
    $stmt3->bind_param("di", $renderedToday, $userId);
    $stmt3->execute();
    $stmt3->close();
    
    // --- CHANGE 5: Use the newly calculated deduction to update user's total ---
    if ($deductedForToday > 0) {
        $stmt4 = $conn->prepare("UPDATE users SET deducted_hours = deducted_hours + ? WHERE id = ?");
        $stmt4->bind_param("di", $deductedForToday, $userId);
        $stmt4->execute();
        $stmt4->close();
    }
    
    $conn->commit();
    echo json_encode(['success' => true, 'message' => 'Time-out successful! You rendered ' . round($renderedToday, 2) . ' hours today.']);

} catch (Exception $e) {
    $conn->rollback();
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
}

$conn->close();
?>