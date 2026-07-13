<?php
// Filename: api_get_admin_stats.php (For the Admin Dashboard)

header('Content-Type: application/json');
include 'db_connect.php';

$response = [];

try {
    // This query correctly counts all approved/ongoing users and categorizes them by role.
    $sql = "
        SELECT
            COUNT(*) AS totalUsers,
            SUM(CASE WHEN role = 'intern' THEN 1 ELSE 0 END) AS totalInterns,
            SUM(CASE WHEN role = 'staff' THEN 1 ELSE 0 END) AS totalStaff
        FROM users
        WHERE status = 'approved' OR status = 'Ongoing';
    ";

    $stmt = $conn->prepare($sql);
    $stmt->execute();
    $result = $stmt->get_result();
    $stats = $result->fetch_assoc();

    $response['success'] = true;
    $response['message'] = 'Stats fetched successfully.';
    $response['data'] = $stats;

} catch (Exception $e) {
    http_response_code(500);
    $response['success'] = false;
    $response['message'] = 'Server error while fetching dashboard stats';
    $response['error'] = $e->getMessage();
}

$conn->close();
echo json_encode($response);
?>