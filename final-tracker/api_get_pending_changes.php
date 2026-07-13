<?php
// api_get_pending_changes.php
header('Content-Type: application/json');
include 'db_connect.php'; 

// Siguraduhing may database connection
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed.']);
    exit();
}

$sql = "SELECT 
            id, 
            full_name,
            pending_company, 
            pending_duty_schedule, 
            pending_start_date, 
            pending_end_date,
            pending_start_shift, 
            pending_end_shift,
            updated_at AS date_submitted 
        FROM users 
        WHERE 
            pending_company IS NOT NULL OR
            pending_duty_schedule IS NOT NULL OR
            pending_start_date IS NOT NULL OR
            pending_end_date IS NOT NULL OR
            pending_start_shift IS NOT NULL OR
            pending_end_shift IS NOT NULL
        ORDER BY updated_at DESC";

$result = $conn->query($sql);

// =======================================================
// === ITO ANG MAHALAGANG DAGDAG (ERROR CHECKING) ===
// =======================================================
if ($result === false) {
    http_response_code(500); // Internal Server Error
    // Ipakita ang eksaktong error mula sa database para madali i-debug
    echo json_encode(['success' => false, 'error' => 'SQL Query Failed: ' . $conn->error]);
    $conn->close();
    exit();
}
// =======================================================

$pending_changes = [];
// Ang 'if ($result)' ay hindi na kailangan dahil na-check na natin sa itaas,
// pero okay lang din kung iwanan.
while ($row = $result->fetch_assoc()) {
    $changes_summary = [];
    if ($row['pending_company']) $changes_summary[] = "Company";
    if ($row['pending_duty_schedule']) $changes_summary[] = "Duty Schedule";
    if ($row['pending_start_date']) $changes_summary[] = "Start Date";
    if ($row['pending_end_date']) $changes_summary[] = "End Date";
    if ($row['pending_start_shift'] || $row['pending_end_shift']) $changes_summary[] = "Shift";

    $row['changes_summary'] = implode(', ', $changes_summary);
    $pending_changes[] = $row;
}

echo json_encode($pending_changes);

$conn->close();
?>