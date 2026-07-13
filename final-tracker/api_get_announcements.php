<?php
// Set the HTTP header to indicate that the response will be in JSON format.
// This tells the browser how to interpret the data it receives.
header('Content-Type: application/json');

// Include the database connection file. This script establishes a connection
// to the MySQL database and makes the $conn variable available.
include 'db_connect.php';

// --- 1. GET PARAMETERS FROM THE REQUEST URL ---

// Get the user_id from the URL (e.g., ...?user_id=123).
// If it's not provided, default to 0. This is used to check if the specific user is interested.
$current_user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : 0;

// Get the context from the URL (e.g., ...?context=user).
// This determines who is asking for the data.
// If the context is 'user', we will filter out past events.
// If it's not provided, we default to 'admin', which shows all events.
$context = isset($_GET['context']) ? $_GET['context'] : 'admin';


// --- 2. CONSTRUCT THE SQL QUERY ---

// This is the base SQL query. We will add more to it conditionally.
$sql = "
    SELECT 
        a.id, a.title, a.content, a.status, a.posted_by, a.image_path,
        DATE_FORMAT(a.event_date, '%M %d, %Y') as event_date_formatted,
        DATE_FORMAT(a.created_at, '%M %d, %Y') as date,
        a.event_date,
        COUNT(DISTINCT ai.user_id) AS interest_count,
        MAX(CASE WHEN ai.user_id = ? THEN 1 ELSE 0 END) AS is_interested
    FROM 
        announcements a
    LEFT JOIN 
        announcement_interests ai ON a.id = ai.announcement_id
";

// --- THIS IS THE DYNAMIC FILTERING LOGIC ---
// Check if the request is coming from a regular user.
if ($context === 'user') {
    // If it is a user, append a WHERE clause to the SQL query.
    // This clause filters the results to only include announcements where the
    // event_date is today or in the future. CURDATE() gets the server's current date.
    $sql .= " WHERE a.event_date >= CURDATE() ";
}
// If the context is 'admin', no WHERE clause is added, so all announcements will be fetched.
// --- END OF DYNAMIC FILTERING LOGIC ---


// Append the final parts of the query after the optional WHERE clause.
// GROUP BY is necessary because we are using an aggregate function (COUNT).
// ORDER BY sorts the results, showing the most recently created announcements first.
$sql .= "
    GROUP BY a.id
    ORDER BY a.created_at DESC
";


// --- 3. PREPARE AND EXECUTE THE QUERY SAFELY ---

// Prepare the SQL statement. This is a security measure to prevent SQL injection.
$stmt = $conn->prepare($sql);
if ($stmt === false) {
    // If preparation fails, send an error and exit.
    echo json_encode(['error' => 'Failed to prepare the SQL statement.']);
    exit();
}

// Bind the PHP variable $current_user_id to the '?' placeholder in the SQL query.
// The "i" specifies that the variable is an integer.
$stmt->bind_param("i", $current_user_id);

// Execute the prepared statement.
$stmt->execute();

// Get the result set from the executed query.
$result = $stmt->get_result();


// --- 4. PROCESS THE RESULTS ---

// Initialize an empty array to store the announcements.
$announcements = [];

// Check if the query returned any rows.
if ($result->num_rows > 0) {
    // Loop through each row of the result set.
    while($row = $result->fetch_assoc()) {
        // Convert the 'is_interested' value (which is 1 or 0) into a true boolean (true/false).
        // This is easier for JavaScript to handle.
        $row['is_interested'] = (bool)$row['is_interested'];
        
        // Add the processed row to our announcements array.
        $announcements[] = $row;
    }
}


// --- 5. SEND THE RESPONSE AND CLEAN UP ---

// Encode the final array into a JSON string and echo it as the response.
echo json_encode($announcements);

// Close the statement and the database connection to free up resources.
$stmt->close();
$conn->close();
?>