<?php
// Filename: api_get_user_stats.php (Updated to fetch the latest request status)

session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Access Denied. Please log in first.']);
    exit();
}
$user_id = $_SESSION['user_id'];

include 'db_connect.php';

try {
    // ===================================================================
    // === HIGHLIGHT: SQL QUERY UPDATED TO FETCH THE LATEST STATUS ===
    // ===================================================================
    // This subquery fetches the status of the user's most recent request.
    $stmt = $conn->prepare("
        SELECT 
            u.id,  
            u.full_name,             
            u.picture_path,         
            u.role, 
            u.rendered_hours, 
            u.required_hours, 
            u.penalty_hours,
            u.deducted_hours,
            (SELECT r.request_status 
             FROM offboarding_requests r 
             WHERE r.intern_id = u.id 
             ORDER BY r.date_requested DESC 
             LIMIT 1) AS offboarding_status
        FROM 
            users u
        WHERE 
            u.id = ?
    ");
    
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($stats = $result->fetch_assoc()) {
        $rendered = floatval($stats['rendered_hours'] ?? 0);
        $required = floatval($stats['required_hours'] ?? 0);
        $penalty = floatval($stats['penalty_hours'] ?? 0);
        $deducted = floatval($stats['deducted_hours'] ?? 0);
        $remaining = max(0, $required - $rendered);

        $response_data = [
            'id'             => $stats['id'],   
            'fullName'       => $stats['full_name'],      
            'picturePath'    => $stats['picture_path'],    
            'role'           => $stats['role'],           
            'renderedHours'  => $rendered,
            'requiredHours'  => $required,
            'penaltyHours'   => $penalty,
            'remainingHours' => $remaining,
            'deductedHours'  => $deducted,
            'offboarding_status' => $stats['offboarding_status'] ?? 'none'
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