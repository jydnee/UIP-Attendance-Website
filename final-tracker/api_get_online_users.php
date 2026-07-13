<?php

// Filename: api_get_online_users.php (Final Corrected Version)

header('Content-Type: application/json');
include 'db_connect.php';

// The required structure for DataTables: an object with a "data" key
$response = ['data' => []];

try {
    $sql = "
        SELECT 
            id, 
            full_name, 
            role, 
            last_activity,
            online_status, 
            picture_path 
        FROM users
        WHERE status = 'approved' OR status = 'ongoing'; -- Shows all active users
    ";
    
    $result = $conn->query($sql);
    
    if ($result) {
        // ===================================================================
        // === THIS ENTIRE 'while' LOOP HAS BEEN REBUILT AND CORRECTED ===
        // ===================================================================
        while($row = $result->fetch_assoc()) {
            
            // --- Build the HTML for the 'User' column ---
            
            // 1. Start the container div
            $user_html = '<div style="display: flex; align-items: center;">';

            // 2. Decide whether to show a real picture OR a fallback avatar
            if (!empty($row['picture_path'])) {
                // If a picture path exists, add the image tag for it
                $user_html .= '<img src="' . htmlspecialchars($row['picture_path']) . '" alt="profile" class="profile-pic">';
            } else {
                // If NO picture exists, create the fallback avatar with initials
                $name_parts = array_filter(explode(' ', trim($row['full_name'])));

                $initials = '?'; // Default for users with no name
                if (!empty($name_parts)) {
                    $first_part = reset($name_parts);
                    $last_part = end($name_parts);    
                    $initials = strtoupper(substr($first_part, 0, 1));
                    if (count($name_parts) > 1) {
                        $initials .= strtoupper(substr($last_part, 0, 1));
                    }
                }
                // Add the avatar div
                $user_html .= '<div class="user-avatar">' . $initials . '</div>';
            }

            // 3. ALWAYS add the user's full name next to their picture/avatar
            $user_html .= '<span class="user-name" style="margin-left: 12px;">' . htmlspecialchars($row['full_name']) . '</span>';
            
            // 4. Close the main container div
            $user_html .= '</div>';
            
            
            // --- Build the HTML for the other columns ---
            
            $role_class = 'bg-' . strtolower($row['role']);
            $role_html = '<span class="badge ' . $role_class . '">' . htmlspecialchars($row['role']) . '</span>';
            
            $status_class = strtolower($row['online_status']);
            $status_html = '<span class="status-dot ' . $status_class . '"></span> ' . htmlspecialchars($row['online_status']);
            
            $last_activity = $row['last_activity'] ? date('Y-m-d H:i:s', strtotime($row['last_activity'])) : 'N/A';
            
            // Add all the processed data to the final response array
            $response['data'][] = [
                "User"          => $user_html,
                "Role"          => $role_html,
                "Status"        => $status_html,
                "Last Activity" => $last_activity
            ];
        }
    } else {
        // This will run if the SQL query itself has an error
        throw new Exception("SQL query failed: " . $conn->error);
    }
} catch (Exception $e) {
    // This will catch any errors and send a clean JSON error message
    http_response_code(500);
    $response = ['error' => 'Server error', 'details' => $e->getMessage(), 'data' => []];
}

$conn->close();
echo json_encode($response);
?>