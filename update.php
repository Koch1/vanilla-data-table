<?php

/* Developer: MHKoch <matheushkoch@gmail.com> */

/*
 * CHANGES THE STATUS OF A TICKET
 *
 * INPUT (POST)
 *   number | 2026000040 | Ticket to be changed
 *   status | Answered   | Open, Answered or Closed
 *
 * OUTPUT (JSON)
 *   The updated ticket, with the same fields as the list. The page uses it to
 *   change only that ticket's row.
 *
 *   On error: { "error": "message" }, with HTTP code 400, 404 or 500.
 */

require __DIR__ . '/data.php';

const STATUSES = ['Open', 'Answered', 'Closed'];

$number = param('number');
$status = param('status');

if (!in_array($status, STATUSES, true)) {
    respondError(400, 'Invalid status.');
}

$tickets = readTickets();
$position = array_search($number, array_column($tickets, 'number'), true);
if ($position === false) {
    respondError(404, 'Ticket not found.');
}

/*
 * With MySQL and PDO, saving would be:
 *
 *   $query = $pdo->prepare('UPDATE tickets SET status = ? WHERE number = ?');
 *   $query->execute([$status, $number]);
 *
 * In a real system, first check that the user is logged in and allowed to
 * change the ticket.
 */
saveStatus($number, $status);

$tickets[$position]['status'] = $status;
echo json_encode($tickets[$position], JSON_UNESCAPED_UNICODE);
