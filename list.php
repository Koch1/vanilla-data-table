<?php

/* Developer: MHKoch <matheushkoch@gmail.com> */

/*
 * LIST OF ACTIVE TICKETS (closed tickets are not shown)
 *
 * The page (script.js) calls this file by POST whenever someone searches, sorts
 * or changes page. The response is a JSON with the requested page only.
 *
 * INPUT (POST)
 *
 *   Parameter | Example  | Default   | What it does
 *   ----------|----------|-----------|------------------------------------------
 *   column    | customer | updatedAt | Field to sort by (see COLUMNS)
 *   direction | asc      | desc      | asc = ascending, desc = descending
 *   length    | 25       | 25        | Tickets per page (1 to 100)
 *   page      | 2        | 1         | Page number, starting at 1
 *   search    | jose     | (empty)   | Search text; empty returns all tickets
 *
 * OUTPUT (JSON)
 *
 *   Field           | Example | What it is
 *   ----------------|---------|------------------------------------------------
 *   recordsTotal    | 137     | Total active tickets, ignoring the search
 *   recordsFiltered | 11      | Total found by the search, across all pages.
 *                   |         | The page uses it to build the pagination
 *   data            | [...]   | Only the tickets on the requested page
 *
 *   Each item in "data" is a ticket, with the same field names as COLUMNS:
 *
 *   {
 *     "recordsTotal": 137,
 *     "recordsFiltered": 11,
 *     "data": [
 *       {
 *         "number": "2026000040",
 *         "customer": "José Grant Demo",
 *         "createdAt": "2026-03-11 14:24:00",
 *         "updatedAt": "2026-03-12 22:48:00",
 *         "issue": "Plan upgrade",
 *         "connection": "Online",
 *         "status": "Answered",
 *         "type": "Sales"
 *       }
 *     ]
 *   }
 *
 * USING YOUR OWN DATABASE
 *
 *   Change only STEP 2, below. It must fill three variables:
 *   $recordsTotal, $recordsFiltered and $data.
 */

require __DIR__ . '/data.php';

// Fields that every ticket has and that the page can sort by
const COLUMNS = ['number', 'customer', 'createdAt', 'updatedAt', 'issue', 'connection', 'status', 'type'];
const MAX_PER_PAGE = 100;

// Lowercase and without accents, so "jose" finds "José"
function normalize($text)
{
    static $accents = [
        'á' => 'a', 'à' => 'a', 'ã' => 'a', 'â' => 'a', 'é' => 'e', 'ê' => 'e', 'í' => 'i',
        'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ú' => 'u', 'ü' => 'u', 'ç' => 'c', 'ñ' => 'n',
        'Á' => 'a', 'À' => 'a', 'Ã' => 'a', 'Â' => 'a', 'É' => 'e', 'Ê' => 'e', 'Í' => 'i',
        'Ó' => 'o', 'Ô' => 'o', 'Õ' => 'o', 'Ú' => 'u', 'Ü' => 'u', 'Ç' => 'c', 'Ñ' => 'n',
    ];
    return strtolower(strtr(trim($text), $accents));
}

/* ==========================================================================
 * STEP 1 - INPUT: reads and validates the parameters sent by the page
 * ======================================================================= */

// Accepts only known columns and directions: never pass these values straight into SQL
$column = param('column');
if (!in_array($column, COLUMNS, true)) {
    $column = 'updatedAt';
}
$order = strtolower(param('direction')) === 'asc' ? 1 : -1;
$length = max(1, min(MAX_PER_PAGE, (int) param('length', '25')));
$page = max(1, min(1000000, (int) param('page', '1'))); // the cap avoids overflow when computing the start
$search = normalize(param('search'));

/* ==========================================================================
 * STEP 2 - QUERY: replace this step with your own database query
 *
 * By the end, these three variables must be filled:
 *   $recordsTotal    -> total number of tickets
 *   $recordsFiltered -> number of tickets found by the search
 *   $data            -> array with the tickets on the page
 *
 * Example with MySQL and PDO, searching only by customer and number:
 *
 *   $pdo = new PDO('mysql:host=localhost;dbname=mydatabase;charset=utf8mb4', 'user', 'password');
 *   $start = ($page - 1) * $length;
 *   $sqlOrder = $order === 1 ? 'ASC' : 'DESC';
 *   $term = '%' . param('search') . '%';
 *   $where = "WHERE status <> 'Closed' AND (customer LIKE ? OR number LIKE ?)";
 *
 *   // 1. Overall total
 *   $recordsTotal = (int) $pdo->query("SELECT COUNT(*) FROM tickets WHERE status <> 'Closed'")->fetchColumn();
 *
 *   // 2. Total found by the search
 *   $query = $pdo->prepare("SELECT COUNT(*) FROM tickets $where");
 *   $query->execute([$term, $term]);
 *   $recordsFiltered = (int) $query->fetchColumn();
 *
 *   // 3. Tickets on the page: this is where the query result goes.
 *   //    If a column has another name in the database, use AS: customer_name AS customer
 *   $query = $pdo->prepare(
 *       "SELECT number, customer, createdAt, updatedAt, issue, connection, status, type
 *        FROM tickets $where
 *        ORDER BY $column $sqlOrder
 *        LIMIT $start, $length"
 *   );
 *   $query->execute([$term, $term]);
 *   $data = $query->fetchAll(PDO::FETCH_ASSOC);
 *
 * The search text always goes in the "?", never straight into the SQL. The other
 * variables can go into the SQL because STEP 1 already made them safe.
 * ======================================================================= */

// Here the "database" is a made-up JSON, read by data.php. Keeps only tickets that are not closed
$tickets = array_filter(readTickets(), function ($ticket) {
    return $ticket['status'] !== 'Closed';
});

// Search (in a database: WHERE)
$found = $tickets;
if ($search !== '') {
    $found = array_filter($tickets, function ($ticket) use ($search) {
        foreach (COLUMNS as $field) {
            if (strpos(normalize($ticket[$field]), $search) !== false) {
                return true;
            }
        }
        return false;
    });
}

// Sorting (in a database: ORDER BY)
usort($found, function ($a, $b) use ($column, $order) {
    return $order * strcmp(normalize($a[$column]), normalize($b[$column]));
});

$recordsTotal = count($tickets);
$recordsFiltered = count($found);

// Requested page (in a database: LIMIT). E.g. page 2 with 25 per page starts at the 26th ticket
$start = ($page - 1) * $length;
$data = array_slice($found, $start, $length);

/* ==========================================================================
 * STEP 3 - OUTPUT: returns the JSON to the page (no changes needed)
 * ======================================================================= */

echo json_encode([
    'recordsTotal' => $recordsTotal,
    'recordsFiltered' => $recordsFiltered,
    'data' => $data,
], JSON_UNESCAPED_UNICODE);
