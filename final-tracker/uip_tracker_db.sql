-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Aug 21, 2025 at 07:19 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.1.25

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `uip_tracker_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `announcements`
--

CREATE TABLE `announcements` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `status` varchar(50) DEFAULT NULL,
  `author_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `event_date` date DEFAULT NULL,
  `posted_by` varchar(255) DEFAULT 'UIP Staff',
  `image_path` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `announcements`
--

INSERT INTO `announcements` (`id`, `title`, `content`, `status`, `author_id`, `created_at`, `event_date`, `posted_by`, `image_path`) VALUES
(2, 'TownHall Meeting', 'Greeting Interns!\n\nWe are having our monthly townhall meeting. this is for everyone to relax, enjoy and have fun. the table is open for everyone. here is the google meet link\nhttps://meet.google.com/bxo-phnt-ezp', 'Ongoing', NULL, '2025-08-14 17:36:02', '2025-08-01', 'UIP Staff', NULL),
(3, 'GARBAGE CLEANUP', 'Hello Interns! \n\nOn August 13, 2025 we will have a garbage cleanup so please take your personal things home', 'Ongoing', NULL, '2025-08-14 17:38:04', '2025-08-13', 'UIP Staff', NULL),
(4, 'sample announcement', 'Meeting', 'Ongoing', NULL, '2025-08-18 02:34:13', '2025-08-13', 'UIP Staff', NULL),
(9, 'MAGIC ANNOUNCEMENT', 'HAHHAHAHAHAHHA', 'Ongoing', NULL, '2025-08-20 05:53:45', '2025-09-22', 'VisVis Travel & Tours', 'uploads/event_1755669225_68a562e92f1b3.png'),
(10, 'CROWN JEWEL', 'magic wonder', 'Ongoing', NULL, '2025-08-20 05:54:23', '2025-08-20', 'UIP Staff', 'uploads/event_1755669263_68a5630feaedd.png');

-- --------------------------------------------------------

--
-- Table structure for table `attendance`
--

CREATE TABLE `attendance` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `time_in` datetime DEFAULT NULL,
  `time_out` datetime DEFAULT NULL,
  `remark` varchar(50) DEFAULT NULL,
  `deducted_hours` decimal(5,2) NOT NULL DEFAULT 0.00,
  `rendered_today` decimal(5,2) DEFAULT NULL,
  `attendance_date` date DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `attendance`
--

INSERT INTO `attendance` (`id`, `user_id`, `time_in`, `time_out`, `remark`, `deducted_hours`, `rendered_today`, `attendance_date`) VALUES
(4, 6, NULL, NULL, 'Absent', 0.00, NULL, '2025-08-21'),
(5, 2, NULL, NULL, 'Absent', 0.00, NULL, '2025-08-21');

-- --------------------------------------------------------

--
-- Table structure for table `offboarding_requests`
--

CREATE TABLE `offboarding_requests` (
  `id` int(11) NOT NULL,
  `intern_id` int(11) NOT NULL,
  `reason_for_leaving` text DEFAULT NULL,
  `request_status` enum('pending','approved','declined') NOT NULL DEFAULT 'pending',
  `date_requested` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `penalties`
--

CREATE TABLE `penalties` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `user_name` varchar(255) NOT NULL,
  `hours` decimal(5,2) NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `type` enum('Penalty','Deduction') NOT NULL,
  `date` date NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `reports`
--

CREATE TABLE `reports` (
  `id` int(11) NOT NULL,
  `ticket_id` varchar(255) NOT NULL,
  `subject` varchar(255) NOT NULL,
  `details` text DEFAULT NULL,
  `files` varchar(255) DEFAULT NULL,
  `status` varchar(50) NOT NULL,
  `date_fixed` varchar(50) DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `user_id` int(11) DEFAULT NULL,
  `user_name` varchar(255) DEFAULT NULL,
  `admin_reply` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `reports`
--

INSERT INTO `reports` (`id`, `ticket_id`, `subject`, `details`, `files`, `status`, `date_fixed`, `submitted_at`, `user_id`, `user_name`, `admin_reply`) VALUES
(21, '2025-FC2ATM7N7E', 'sample report', '<p>report i want to change my schedule to monday, wednesday, friday to monday to friday</p>', 'https:/hjsfhkdlhfk.org', 'Fixed', '2025-08-13 08:19:46', '2025-08-13 08:19:09', 2, 'intern sample', 'duly noted. I already changed the schedule'),
(22, '2025-L0HEGU6JJ2', 'another sample', '<p>miks sample</p>', 'https:/hatdog.org', 'Pending', NULL, '2025-08-13 08:24:03', 3, 'Dani Mondragon', NULL),
(23, '2025-26R2SULE4E', 'dfafagaf', '<p>dhlsakjfhak</p>', 'sdfas', 'Pending', NULL, '2025-08-14 10:06:32', 3, 'Dani Mondragon', NULL),
(24, '2025-XP393KVQGD', 'dfafagaf', '<p>sdfasfEnter Details</p>', 'sdfas', 'Pending', NULL, '2025-08-14 10:13:02', 3, 'Dani Mondragon', NULL),
(25, '2025-HS60YAF147', 'dfafagaf', '<p>sdfasdEnter Details</p>', 'sdfas', 'Pending', NULL, '2025-08-14 10:14:02', 3, 'Dani Mondragon', NULL),
(26, '2025-HS60YAF147', 'dfafagaf', '<p>sdfasdEnter Details</p>', 'sdfas', 'Pending', NULL, '2025-08-14 10:17:25', 3, 'Dani Mondragon', NULL),
(27, '2025-A96Y36G33P', 'dfafagaf', '<p>Enter Details</p>', 'sdfas', 'Pending', NULL, '2025-08-14 10:17:45', 3, 'Dani Mondragon', NULL),
(28, '2025-ZOFU7REH0I', 'SAMPLE SAMPLE', '<h1>HEREMEOUT</h1><p><br></p><p>Cause tonight will be the night that I will fall for you~</p>', 'http://localhost/uip-tracker/admin-help.html', 'Pending', NULL, '2025-08-14 10:26:13', 2, 'intern sample', 'over again don\' make me change my mindd~~'),
(29, '2025-W9BJ8TCT9L', 'SAaknfkldsfna;lsk', '<p>Enter Details</p>', 'http://localhost/uip-tracker/admin-help.html', 'Pending', NULL, '2025-08-14 11:15:13', 2, 'intern sample', 'aksldhfdjsfhla'),
(30, '2025-OXGJJ0U8JL', 'Change Schedule', '<p>jsblafjklabfliaewioaf</p>', 'http://localhost/uip-tracker/admin-help.html', 'Pending', NULL, '2025-08-14 11:21:35', 2, 'intern sample', 'jkdbjbajb'),
(31, '2025-2C7HITNBTB', 'Change Schedule', '<p>sample data </p>', 'http://localhost/uip-tracker/admin-help.html', 'Pending', NULL, '2025-08-18 02:37:20', 2, 'intern sample', 'reply');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `application_id` int(255) DEFAULT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('intern','staff','admin') NOT NULL,
  `status` enum('pending','approved','denied','Ongoing','Offboarded','Terminated') NOT NULL DEFAULT 'pending',
  `rendered_hours` int(11) DEFAULT 0,
  `required_hours` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `penalty_hours` decimal(5,2) NOT NULL DEFAULT 0.00,
  `deducted_hours` decimal(5,2) NOT NULL DEFAULT 0.00,
  `last_activity` timestamp NULL DEFAULT NULL,
  `online_status` enum('ONLINE','OFFLINE') NOT NULL DEFAULT 'OFFLINE',
  `company` varchar(100) DEFAULT NULL,
  `skills` text DEFAULT NULL,
  `picture_path` varchar(255) DEFAULT NULL,
  `resume_path` varchar(255) DEFAULT NULL,
  `mobile_no` varchar(20) DEFAULT NULL,
  `birthday` date DEFAULT NULL,
  `full_address` text DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `start_shift` time DEFAULT NULL,
  `end_shift` time DEFAULT NULL,
  `duty_schedule` varchar(100) DEFAULT NULL,
  `university` varchar(150) DEFAULT NULL,
  `gdrive_link` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `application_id`, `full_name`, `email`, `password`, `role`, `status`, `rendered_hours`, `required_hours`, `created_at`, `penalty_hours`, `deducted_hours`, `last_activity`, `online_status`, `company`, `skills`, `picture_path`, `resume_path`, `mobile_no`, `birthday`, `full_address`, `start_date`, `end_date`, `start_shift`, `end_shift`, `duty_schedule`, `university`, `gdrive_link`) VALUES
(1, NULL, 'Administrator User', 'admin@uip.com', '$2b$10$mqDcopxJlC577d6FMiVCRenMfY1n3Runk7ug1hlJsGws5rXHzd126', 'admin', 'approved', 0, 300, '2025-08-11 15:30:45', 0.00, 0.00, '2025-08-21 17:17:52', 'OFFLINE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(2, NULL, 'intern sample', 'intern@gmail.com', '$2y$10$ttEnJa0pyuRLed4bX1AeHO1tyYhmAQVKjFF.28P7Xw7sqZu6IcHdu', 'intern', 'approved', 0, 300, '2025-08-12 09:37:30', 0.00, 0.00, '2025-08-21 15:34:59', 'OFFLINE', 'VisVis Travel & Tours', NULL, NULL, NULL, NULL, NULL, NULL, '2025-08-14', '2025-09-05', '08:00:00', '05:00:00', 'M-F', 'Polytechnic University of the Philippines', NULL),
(3, NULL, 'Dani Mondragon', 'dani@gmail.com', '$2b$10$AaMPLop1yZBmSFoKp2mBSe1739ZTPRKx5R1oL3NoyhWssEXbHTniG', 'intern', 'approved', 0, 300, '2025-08-12 11:59:17', 0.00, 0.00, '2025-08-18 09:48:15', 'OFFLINE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(4, NULL, 'sayrows sangual', 'sayrows@gmail.com', 'sayrows123', 'intern', 'pending', 0, 300, '2025-08-13 08:25:20', 0.00, 0.00, NULL, 'OFFLINE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(5, NULL, 'ic duque', 'ic@gmail.com', 'ic123', 'staff', 'approved', 0, 0, '2025-08-13 08:26:23', 0.00, 0.00, NULL, 'OFFLINE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(6, 9999, 'Jaydine C. Nuval', 'jaydinenuval@gmail.com', '$2y$10$xuQ8nKipZwowQctxPjG8r.wFbPI//Z8zswmQsooxw3s.PWA.EBw5i', 'intern', 'approved', 0, 300, '2025-08-20 05:22:41', 0.00, 0.00, '2025-08-21 17:18:09', 'ONLINE', 'VisVis Travel & Tours', 'Programming', 'uploads/1755667361_2x2.png', 'uploads/1755667361_OJT_Resume_NuvalJaydine_C..pdf', '0964-801-2321', '2005-07-22', '129 Progreso st, Bagong Barrio, City of Caloocan, National Capital Region (NCR)', '2025-07-14', '2025-09-05', '08:00:00', '17:00:00', 'M-F', 'Polytechnic University of the Philippines', 'https://drive.google.com/drive/folders/1yOlIis9MA8dHHdjHqkW-C6eUdF0vjSrv?usp=drive_link'),
(7, 1, 'Xzhyross Mc Ler G Sangual', 'Xzhyrosssangual@gmail.com', '$2y$10$KoWbgNN3thqBZDMRPcsnt.iOAjN3Rx7vv.Sgn/5n32QWn0Odh6f9a', 'intern', 'approved', 0, 300, '2025-08-20 07:54:20', 0.00, 0.00, '2025-08-21 16:53:32', 'OFFLINE', 'VisVis Travel & Tours', 'Programming', 'uploads/1755676460_tracker_logo.png', 'uploads/1755676460_active_users__2_.pdf', '0984-586-2146', '1998-10-09', '123 Sampaguita St, North Caloocan, City of Caloocan, National Capital Region (NCR)', '2025-08-20', '2025-10-20', '15:00:00', '12:00:00', 'M-F', 'Polytechnic University of the Philippines', 'https://drive.google.com/drive/folders/1yOlIis9MA8dHHdjHqkW-C6eUdF0vjSrv?usp=drive_link');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `announcements`
--
ALTER TABLE `announcements`
  ADD PRIMARY KEY (`id`),
  ADD KEY `author_id` (`author_id`);

--
-- Indexes for table `attendance`
--
ALTER TABLE `attendance`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `offboarding_requests`
--
ALTER TABLE `offboarding_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`intern_id`);

--
-- Indexes for table `penalties`
--
ALTER TABLE `penalties`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `reports`
--
ALTER TABLE `reports`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `announcements`
--
ALTER TABLE `announcements`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `attendance`
--
ALTER TABLE `attendance`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `offboarding_requests`
--
ALTER TABLE `offboarding_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `penalties`
--
ALTER TABLE `penalties`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `reports`
--
ALTER TABLE `reports`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `announcements`
--
ALTER TABLE `announcements`
  ADD CONSTRAINT `announcements_ibfk_1` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `attendance`
--
ALTER TABLE `attendance`
  ADD CONSTRAINT `attendance_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `offboarding_requests`
--
ALTER TABLE `offboarding_requests`
  ADD CONSTRAINT `offboarding_requests_ibfk_1` FOREIGN KEY (`intern_id`) REFERENCES `users` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

-- Adds a column to automatically track the timestamp of the last update to a user record.
ALTER TABLE users ADD updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Adds columns to store user-requested profile changes that are pending admin approval.
ALTER TABLE users
ADD pending_company VARCHAR(255) NULL DEFAULT NULL,
ADD pending_duty_schedule VARCHAR(255) NULL DEFAULT NULL,
ADD pending_start_date DATE NULL DEFAULT NULL,
ADD pending_end_date DATE NULL DEFAULT NULL,
ADD pending_start_shift TIME NULL DEFAULT NULL,
ADD pending_end_shift TIME NULL DEFAULT NULL;

-- Table to track which users are interested in specific announcements
CREATE TABLE announcement_interests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    announcement_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_interest (announcement_id, user_id)
);
