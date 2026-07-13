<?php
// Filename: api_get_user_stats.php (FINAL CORRECTED VERSION)

session_start();
header('Content-Type: application/json');

// --- 1. SECURITY CHECK ---
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Access Denied. Please log in first.']);
    exit();
}
$user_id = $_SESSION['user_id'];

// --- 2. DATABASE CONNECTION ---
include 'db_connect.php';
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
    exit();
}

try {
    // ===================================================================
    // === HIGHLIGHT: CORRECTED THE COLUMN NAME IN THE SQL QUERY ===
    // ===================================================================
    // Replaced the non-existent 'deducted_hours' with the correct 'penalty_hours'.
    $stmt = $conn->prepare("
        SELECT 
            rendered_hours, 
            required_hours, 
            penalty_hours 
        FROM users 
        WHERE id = ?
    ");
    
    if ($stmt === false) {
        throw new Exception('SQL prepare statement failed: ' . $conn->error);
    }

    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 1) {
        $stats = $result->fetch_assoc();

        // --- 3. CALCULATE AND PREPARE DATA ---
        $rendered = floatval($stats['rendered_hours'] ?? 0);
        $required = floatval($stats['required_hours'] ?? 0);
        $penalty = floatval($stats['penalty_hours'] ?? 0);

        // Calculate remaining hours
        $remaining = max(0, $required - $rendered);

        // Prepare the final data object for JavaScript
        $response_data = [
            'renderedHours'  => $rendered,
            'requiredHours'  => $required,
            'penaltyHours'   => $penalty,
            'remainingHours' => $remaining,
            // Your frontend expects a 'deductedHours' value, so we will send the penalty_hours
            // value under that name as well.
            'deductedHours'  => $penalty 
        ];

        echo json_encode(['success' => true, 'data' => $response_data]);

    } else {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Could not find stats for the logged-in user.']);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'A server error occurred.', 'details' => $e->getMessage()]);
}

$stmt->close();
$conn->close();
?>