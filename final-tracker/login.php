<?php
// LAGING UNANG-UNA ITO para gumana ang sessions
session_start();

// --- DATABASE CONNECTION ---
$servername = "localhost";
$username = "root";
$password = "";
$dbname = "uip_tracker_db";

$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error) {
  // Mas maganda kung hindi ipapakita ang specific error sa user
  die("Connection failed. Please try again later.");
}

// 1. Siguraduhing may isinubmit na data (POST request)
if ($_SERVER["REQUEST_METHOD"] == "POST") {

    $email = $_POST['email'];
    $password_from_form = $_POST['password'];

    // 2. Hahanapin ang user gamit ang email (gamit ang PREPARED STATEMENTS para iwas SQL injection)
    $sql = "SELECT id, full_name, email, password, role FROM users WHERE email = ?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    // 3. Suriin kung may nahanap na user
    if ($result->num_rows === 1) {
        $user = $result->fetch_assoc();
        
        // 4. I-verify ang password. Ang $user['password'] ay ang HASHED password mula sa DB
        if (password_verify($password_from_form, $user['password'])) {
            
            // --- LOGIN SUCCESSFUL! ---

            // 5. I-update ang online_status sa 'ONLINE'
                              // Update online status and last activity timestamp
            $updateStmt = $conn->prepare("UPDATE users SET online_status = 'ONLINE', last_activity = NOW() WHERE id = ?");
            $updateStmt = $conn->prepare($updateSql);
            $updateStmt->bind_param("i", $user['id']);
            $updateStmt->execute();

            // 6. I-save ang user data sa session para magamit sa ibang pages
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['full_name'] = $user['full_name'];
            $_SESSION['role'] = $user['role'];

            // 7. Gumawa ng array para i-save sa localStorage (para sa JavaScript)
            $user_data_for_js = [
                'id' => $user['id'],
                'full_name' => $user['full_name'],
                'role' => $user['role']
            ];

            // I-store ito sa session para makuha sa next page
            $_SESSION['user_data_for_js'] = json_encode($user_data_for_js);

            // 8. I-redirect papunta sa main page
            header("Location: user-onlineuser.html"); // O kung saan mo man gustong pumunta after login
            exit(); // Mahalaga ang exit() pagkatapos ng header redirect

        } else {
            // Mali ang password
            $_SESSION['login_error'] = "Invalid email or password.";
            header("Location: signin.php");
            exit();
        }

    } else {
        // Walang user na may ganoong email
        $_SESSION['login_error'] = "Invalid email or password.";
        header("Location: signin.php");
        exit();
    }

    $stmt->close();
    $conn->close();

} else {
    // Kung sinubukan i-access ang login.php nang direkta
    header("Location: signin.php");
    exit();
}
?>