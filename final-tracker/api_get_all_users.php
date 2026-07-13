<?php
// Filename: api_get_all_users.php (Corrected to show all active users)

header('Content-Type: application/json');
include 'db_connect.php';

try {
    // ===================================================================
    // === HIGHLIGHT: THIS IS THE ONLY LINE THAT HAS BEEN CHANGED ===
    // ===================================================================
    // The query now fetches users with any of the specified active statuses.
    $sql = "SELECT id, full_name, role, company, online_status, last_activity, picture_path 
            FROM users 
            WHERE status IN ('approved', 'Ongoing', 'Offboarded')";
    
    $result = $conn->query($sql);

    $all_users = [];
    while ($row = $result->fetch_assoc()) {
        // --- Format the data for DataTables ---

        // 1. Profile Picture (with fallback to initials)
        $avatar_html = '';
        if (!empty($row['picture_path']) && file_exists($row['picture_path'])) {
            $avatar_html = '<img src="' . htmlspecialchars($row['picture_path']) . '" alt="Profile" class="profile-pic">';
        } else {
            $initials = '';
            $parts = explode(' ', $row['full_name']);
            if (count($parts) > 1) {
                $initials = strtoupper(substr($parts[0], 0, 1) . substr(end($parts), 0, 1));
            } else {
                $initials = strtoupper(substr($row['full_name'], 0, 1));
            }
            $avatar_html = '<div style="width:40px; height:40px; border-radius:50%; background-color:#021D44; color:white; display:flex; align-items:center; justify-content:center; font-weight:bold; margin-right:12px;">' . $initials . '</div>';
        }
        $profile_html = '<div style="display: flex; align-items: center;">' . $avatar_html . htmlspecialchars($row['full_name']) . '</div>';


        // 2. Role Badge
        $role_class = 'bg-secondary'; // default
        if ($row['role'] === 'admin') $role_class = 'bg-admin';
        if ($row['role'] === 'intern') $role_class = 'bg-intern';
        if ($row['role'] === 'staff') $role_class = 'bg-staff';
        $role_html = '<span class="badge ' . $role_class . '">' . htmlspecialchars(ucfirst($row['role'])) . '</span>';

        // 3. Online Status Dot
        $status_class = strtolower($row['online_status']) === 'online' ? 'online' : 'offline';
        $status_html = '<span class="status-dot ' . $status_class . '"></span> ' . htmlspecialchars($row['online_status']);

        // 4. Add formatted data to the array
        $all_users[] = [
            "Profile" => $profile_html,
            "Name" => htmlspecialchars($row['full_name']), // For searching
            "Role" => $role_html,
            "Status" => $status_html,
            "Company" => htmlspecialchars($row['company'] ?? 'N/A'), // Added null check for safety
            "LastActivity" => $row['last_activity'] ? date("Y-m-d H:i:s", strtotime($row['last_activity'])) : 'N/A',
            // Add a raw role field to easily separate users in JavaScript
            "rawRole" => $row['role']
        ];
    }
    
    echo json_encode(['data' => $all_users]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

$conn->close();
?>