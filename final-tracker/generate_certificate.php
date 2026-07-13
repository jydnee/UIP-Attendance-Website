<?php
// Filename: generate_certificate.php

// Make sure the intern ID is provided in the URL
if (!isset($_GET['intern_id'])) {
    die("Error: Intern ID not specified.");
}

// Include your database connection and the FPDF library
require 'db_connect.php';
require 'lib/fpdf.php'; // Adjust path if you placed it elsewhere

$internId = intval($_GET['intern_id']);

// Fetch the intern's details from the database, only need full_name and company now
// since supervisor details are hardcoded
$stmt = $conn->prepare("SELECT full_name, company FROM users WHERE id = ? AND status = 'Offboarded'");
$stmt->bind_param("i", $internId);
$stmt->execute();
$result = $stmt->get_result();
$intern = $result->fetch_assoc();
$stmt->close();

if (!$intern) {
    die("Error: Could not find a valid off-boarded intern with this ID.");
}

$internName = $intern['full_name'];
$internCompany = $intern['company'] ?? 'Unified Internship Program (UIP) Incorporated'; // Default if company is not set
$completionDate = date("F j, Y"); // Gets the current date

// --- Hardcoded Supervisor Details ---
$supervisorName = 'Firstname M.I Lastname'; // Hardcoded Supervisor Name
$supervisorTitle = 'Internship Supervisor'; // Hardcoded Supervisor Title
$supervisorSignaturePath = 'signatures/supervisor_signature.png'; // Path to Supervisor's signature image

// --- Hardcoded Company Head Details ---
$headName = 'Firstname M.I Lastname'; // Hardcoded Company Head Name
$headTitle = 'CEO, UIP Incorporated'; // Hardcoded Company Head Title
$headSignaturePath = 'signatures/head_signature.png';         // Path to Company Head's signature image


// --- PDF Generation Starts Here ---

$pdf = new FPDF('L', 'mm', 'A4'); // 'L' for Landscape orientation
$pdf->AddPage();

// --- Design Elements ---
// 1. Add Background Image
$pdf->Image('background.png', 0, 0, 297, 210);

// 2. Add Logo
$logoWidth = 35; // Slightly reduced logo size
$pageWidth = $pdf->GetPageWidth();
$x = ($pageWidth - $logoWidth) / 2;
$y = 15; // Moved logo up
$pdf->Image('UIP logo.png', $x, $y, $logoWidth, 35);


// 3. Set Colors for text
$pdf->SetTextColor(30, 70, 120);

// Title
$pdf->SetFont('Arial', 'B', 40); // Slightly smaller title font
$pdf->SetY(55); // Moved title up
$pdf->Cell(0, 20, 'Certificate of Internship', 0, 1, 'C');

// Body Text
$pdf->SetFont('Arial', '', 18); // Slightly smaller body font
$pdf->SetY(78); // Moved up
$pdf->Cell(0, 10, 'This is to certify that', 0, 1, 'C');

// Intern's Name (Bold and Italic)
$pdf->SetFont('Arial', 'BI', 26); // Slightly smaller intern name font
$pdf->SetY(90); // Moved up
$pdf->Cell(0, 20, $internName, 0, 1, 'C');

// More Body Text - Modified to include the specific company
$pdf->SetFont('Arial', '', 18); // Slightly smaller body font
$pdf->SetY(105); // Moved up
$pdf->Cell(0, 10, 'has successfully completed the internship program at', 0, 1, 'C');

// Specific Company Name (bold and slightly larger)
$pdf->SetFont('Arial', 'B', 20); // Slightly smaller company name font
$pdf->SetY(115); // Moved up
$pdf->Cell(0, 10, $internCompany, 0, 1, 'C');

// "Under UIP Incorporated"
$pdf->SetFont('Arial', '', 14); // Smaller font
$pdf->SetY(125); // Moved up
$pdf->Cell(0, 10, 'under Unified Internship Program (UIP) Incorporated', 0, 1, 'C');


// Completion Date
$pdf->SetFont('Arial', '', 18); // Smaller font
$pdf->SetY(135); // Adjusted Y position to be higher
$pdf->Cell(0, 10, "on {$completionDate}", 0, 1, 'C');


// --- Signatures Section ---
$signatureAreaStartY = 150; // Starting Y for the entire signature block - significantly moved up
$signatureLineY = $signatureAreaStartY + 20; // Y position for the horizontal line (reduced spacing)

$signatureImageWidth = 45; // Slightly reduced width of signature image
$signatureImageHeight = 18; // Slightly reduced height of signature image
$nameTitleSpacing = 3; // Reduced spacing between name and title

// Calculate X positions to ensure good spacing
$leftMargin = 50; // Increased left margin
$rightMargin = 50; // Increased right margin
$availableWidth = $pageWidth - $leftMargin - $rightMargin;

// Calculate X for left signature block (Supervisor)
$supervisorX = $leftMargin;
$supervisorBlockWidth = $signatureImageWidth + 10; // Width for the supervisor's name/title cell

// Calculate X for right signature block (Company Head)
// This needs to be precisely calculated to ensure it starts at the right distance from the left block
// Let's ensure there's a clear gap between the two blocks
$gapBetweenBlocks = 60; // Adjust this value to control the space between signatures
$headX = $supervisorX + $supervisorBlockWidth + $gapBetweenBlocks;
$headBlockWidth = $signatureImageWidth + 10; // Width for the head's name/title cell


// --- Horizontal Lines above signatures (MODIFIED) ---
$pdf->SetDrawColor(30, 70, 120); // Set line color

// Line for Supervisor
$pdf->Line($supervisorX, $signatureLineY, $supervisorX + $supervisorBlockWidth, $signatureLineY);

// Line for Company Head
$pdf->Line($headX, $signatureLineY, $headX + $headBlockWidth, $signatureLineY);


// --- Supervisor Signature Block ---
$pdf->SetFont('Arial', 'B', 12); // Smaller font
$pdf->SetXY($supervisorX, $signatureLineY + $nameTitleSpacing); // Position name below the line
$pdf->Cell($supervisorBlockWidth, 5, $supervisorName, 0, 1, 'C'); // Centered under its image block

$pdf->SetFont('Arial', '', 10); // Smaller font
$pdf->SetX($supervisorX);
$pdf->Cell($supervisorBlockWidth, 5, $supervisorTitle, 0, 1, 'C'); // Centered under its image block

// Add Supervisor Signature Image
if (file_exists($supervisorSignaturePath)) {
    // Position image centered above the name line
    $imageX = $supervisorX + (($supervisorBlockWidth - $signatureImageWidth) / 2); // Center image in its block
    $imageY = $signatureLineY - $signatureImageHeight; // Position image above the line
    $pdf->Image($supervisorSignaturePath, $imageX, $imageY, $signatureImageWidth, $signatureImageHeight);
} else {
    $pdf->SetFont('Arial', 'I', 8);
    $pdf->SetXY($supervisorX, $signatureLineY - $signatureImageHeight + ($signatureImageHeight / 2) - 2); // Center placeholder
    $pdf->Cell($supervisorBlockWidth, 5, ' (Signature missing)', 0, 1, 'C');
}


// --- Company Head Signature Block ---
$pdf->SetFont('Arial', 'B', 12); // Smaller font
$pdf->SetXY($headX, $signatureLineY + $nameTitleSpacing); // Position name below the line
$pdf->Cell($headBlockWidth, 5, $headName, 0, 1, 'C'); // Centered under its image block

$pdf->SetFont('Arial', '', 10); // Smaller font
$pdf->SetX($headX);
$pdf->Cell($headBlockWidth, 5, $headTitle, 0, 1, 'C'); // Centered under its image block

// Add Company Head Signature Image
if (file_exists($headSignaturePath)) {
    // Position image centered above the name line
    $imageX = $headX + (($headBlockWidth - $signatureImageWidth) / 2); // Center image in its block
    $imageY = $signatureLineY - $signatureImageHeight; // Position image above the line
    $pdf->Image($headSignaturePath, $imageX, $imageY, $signatureImageWidth, $signatureImageHeight);
} else {
    $pdf->SetFont('Arial', 'I', 8);
    $pdf->SetXY($headX, $signatureLineY - $signatureImageHeight + ($signatureImageHeight / 2) - 2); // Center placeholder
    $pdf->Cell($headBlockWidth, 5, ' (Signature missing)', 0, 1, 'C');
}


// Output the PDF to the browser for download
$pdf->Output('D', 'Certificate-' . str_replace(' ', '_', $internName) . '.pdf');

$conn->close();
?>