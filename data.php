<?php

/* Developer: MHKoch <matheushkoch@gmail.com> */

/*
 * Functions used by list.php and update.php.
 *
 * The tickets come from data.json. Changes are kept in each visitor's session,
 * so the file never changes and everything resets when the browser is closed.
 * With a database, the session is not needed.
 */

// Own name, so it does not mix with another system's session on the same address
session_name('datatable_example');
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Strict']);

header('Content-Type: application/json; charset=utf-8');

// Text parameter sent by POST; ignores unexpected values, such as arrays
function param($name, $default = '')
{
    $value = $_POST[$name] ?? $default;
    return is_string($value) ? $value : $default;
}

function respondError($code, $message)
{
    http_response_code($code);
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

// All tickets, including the changes made by the visitor
function readTickets()
{
    $content = @file_get_contents(__DIR__ . '/data.json');
    $tickets = $content === false ? null : json_decode($content, true);
    if (!is_array($tickets)) {
        respondError(500, 'Could not read the data.');
    }

    $statuses = $_SESSION['statuses'] ?? [];
    foreach ($tickets as &$ticket) {
        $ticket['status'] = $statuses[$ticket['number']] ?? $ticket['status'];
    }
    return $tickets;
}

function saveStatus($number, $status)
{
    $_SESSION['statuses'][$number] = $status;
}
