<?php
// api_handle_profile_change.php

// Set the response content type to JSON to ensure the client interprets it correctly.
header('Content-Type: application/json');

// Include the database connection script.
include 'db_connect.php';

// --- (Development Only) ---
// Enable full error reporting for debugging purposes.
// This should be removed or commented out in a live production environment
// to avoid exposing server details to users.
ini_set('display_errors', 1);
error_reporting(E_ALL);


// --- 1. RETRIEVE AND VALIDATE INPUT ---

// Get the raw JSON data sent from the JavaScript fetch() call.
$data = json_decode(file_get_contents('php://input'), true);

// Use the null coalescing operator (??) to safely get the intern_id and action.
// If the key doesn't exist, the variable will be set to null.
$intern_id = $data['intern_id'] ?? null;
$action = $data['action'] ?? null; // Expected values: 'approve' or 'decline'

// Validate the received data. The script requires a valid intern_id and a specific action.
if (!$intern_id || !in_array($action, ['approve', 'decline'])) {
    // If validation fails, send a "400 Bad Request" HTTP status code.
    http_response_code(400);
    // Send a JSON response with an error message and stop the script.
    echo json_encode(['success' => false, 'error' => 'Invalid or missing intern_id or action.']);
    exit();
}


// --- 2. PERFORM DATABASE OPERATIONS WITHIN A TRANSACTION ---

// Start a transaction. This ensures data integrity. All queries inside this block
// must succeed. If any one of them fails, all changes will be undone (rolled back).
$conn->begin_transaction();

try {
    // --- APPROVE LOGIC ---
    // This block only runs if the administrator approved the changes.
    if ($action === 'approve') {
        
        // Step 1: Fetch all the pending data for the specified user.
        // We need this data to update the main columns.
        $stmt_get = $conn->prepare("SELECT pending_company, pending_duty_schedule, pending_start_date, pending_end_date, pending_start_shift, pending_end_shift FROM users WHERE id = ?");
        $stmt_get->bind_param("i", $intern_id);
        $stmt_get->execute();
        $result = $stmt_get->get_result();
        
        if ($result->num_rows === 0) {
            // If no user is found, throw an exception to trigger the rollback.
            throw new Exception("User with ID {$intern_id} not found.");
        }
        $pending_data = $result->fetch_assoc();
        $stmt_get->close();

        // Step 2: Dynamically build the UPDATE query.
        // This makes the code flexible; we only update columns that have pending data.
        $update_parts = [];  // Will hold strings like "company = ?"
        $update_params = []; // Will hold the values for the placeholders
        $types = "";         // Will hold the data types for bind_param (e.g., "ssi")

        foreach ($pending_data as $pending_col => $value) {
            // Only include columns that actually have a pending value (are not NULL).
            if ($value !== null) {
                // Get the main column name by removing the 'pending_' prefix.
                // Example: 'pending_company' becomes 'company'.
                $main_col = str_replace('pending_', '', $pending_col);
                
                $update_parts[] = "{$main_col} = ?";
                $update_params[] = $value;
                $types .= "s"; // Assuming all are strings for simplicity.
            }
        }

        // Only proceed with the update if there was at least one pending field to move.
        if (!empty($update_parts)) {
             // Step 3: Execute the update to move pending data to the main columns.
            $sql_update_main = "UPDATE users SET " . implode(', ', $update_parts) . " WHERE id = ?";
            $update_params[] = $intern_id; // Add the user ID to the end of the parameters list.
            $types .= "i";                 // Add the integer type for the user ID.

            $stmt_update = $conn->prepare($sql_update_main);
            if ($stmt_update === false) throw new Exception("Failed to prepare update statement: " . $conn->error);
            
            // Use the splat operator (...) to pass the array of parameters to bind_param.
            $stmt_update->bind_param($types, ...$update_params);
            if (!$stmt_update->execute()) throw new Exception("Failed to execute update: " . $stmt_update->error);
            
            $stmt_update->close();
        }
    }

    // --- LOGIC FOR BOTH APPROVE AND DECLINE ---
    // Step 4: Regardless of the action, clear all the 'pending_*' fields by setting them to NULL.
    // This resets the user's state, ready for new change requests.
    $sql_clear_pending = "UPDATE users SET 
                            pending_company = NULL, 
                            pending_duty_schedule = NULL, 
                            pending_start_date = NULL, 
                            pending_end_date = NULL, 
                            pending_start_shift = NULL, 
                            pending_end_shift = NULL 
                          WHERE id = ?";
    
    $stmt_clear = $conn->prepare($sql_clear_pending);
    if ($stmt_clear === false) throw new Exception("Failed to prepare clear statement: " . $conn->error);

    $stmt_clear->bind_param("i", $intern_id);
    if (!$stmt_clear->execute()) throw new Exception("Failed to clear pending fields: " . $stmt_clear->error);
    
    $stmt_clear->close();

    // If the script reaches this point without any errors, commit the transaction.
    // This makes all the database changes permanent.
    $conn->commit();
    echo json_encode(['success' => true, 'message' => "Request has been successfully " . ($action === 'approve' ? 'approved and updated.' : 'declined.')]);

} catch (Exception $e) {
    // If any exception was thrown, roll back the transaction.
    // This undoes any database changes made since begin_transaction() was called.
    $conn->rollback();
    // Send a "500 Internal Server Error" status code.
    http_response_code(500);
    // Send a JSON response with the specific error message.
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

// Close the database connection to free up server resources.
$conn->close();
?>