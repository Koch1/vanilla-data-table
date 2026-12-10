# Data table in plain JavaScript

> **Developed by MHKoch**
>
> Email: matheushkoch@gmail.com

A sample ticket list with search, sorting, pagination and buttons to update or close each ticket. It doesn't use jQuery, DataTables or any other library, and all the data is made up.

![Ticket list with search, sortable columns, action buttons and pagination](screenshot.png)

The browser never downloads the whole list. It asks the server for one page at a time, so the screen stays light even with a large number of records.

> **PHP is not required.** It is only used here as a sample server. You can use Python, Node.js, Java, C#, Go or any other language. See [Using another language](#using-another-language).

## Benefits

### Less data

The server sends only the tickets on the current page. These are the sizes measured in this example, with 137 tickets:

| What is sent | Size | Reduction |
|---|---:|---:|
| Whole list | 28.7 KB | - |
| Page with 50 tickets | 10.5 KB | 63% |
| Page with 25 tickets (default) | 5.3 KB | **82%** |
| Search for "jose" (11 tickets) | 2.4 KB | 92% |
| Page with 10 tickets | 2.2 KB | 92% |

The larger the list, the more you save, because the page size stays the same. Estimate for pages of 25 tickets:

| Total tickets | Whole list | One page | Reduction |
|---:|---:|---:|---:|
| 1,000 | 210 KB | 5.3 KB | 97% |
| 10,000 | 2.1 MB | 5.3 KB | 99.7% |
| 100,000 | 21 MB | 5.3 KB | 99.97% |

Sizes are for uncompressed JSON. The trade-off is that every search, sort or page change makes a new request to the server.

### Other benefits

- **Loads faster:** there is less data to download, which helps most on phones and slow connections.
- **Uses less memory:** the browser keeps and draws only the rows on the current page.
- **Draws everything at once:** rows are built in memory and added to the screen together. Using `innerHTML +=` for each row would make the browser rebuild the whole table on every iteration.
- **Changes only what it needs to:** updating a ticket changes a single cell, and closing one removes a single row.
- **Makes fewer search requests:** it waits 250 ms after the last keystroke instead of querying on every letter.
- **Has no dependencies:** HTML, CSS and JavaScript add up to about 17 KB, with no packages to install or update.
- **Works with any server language:** the page only needs to receive JSON in the right format.

## Getting started

Do you have only this README, without the files? Copy them from the [Full code](#full-code) section.

To run the example as it is, you need PHP installed. In this folder, run:

```bash
php -S localhost:8000
```

Then open <http://localhost:8000>. Double-clicking `index.html` won't work, because the page needs a server to answer its requests.

## Files

| File | What it does |
|---|---|
| `index.html` | Page structure: search box, empty table and footer |
| `screenshot.png` | Image used in this README |
| `style.css` | Colors, spacing and mobile layout |
| `script.js` | Sends requests to the server and draws the table from the response |
| `list.php` | Receives the page's parameters, queries the data and returns only the current page of tickets as JSON |
| `data.json` | Plays the role of the database, with 137 made-up tickets. It is never changed |
| `update.php` | Receives a ticket's new status and returns the updated ticket |
| `data.php` | Functions shared by `list.php` and `update.php`, such as reading the tickets |

## About the data

All tickets are fictional and were randomly generated for this example. Any resemblance to real people or support cases is a coincidence.

- **Customers:** made-up names, with surnames such as "Example", "Test" and "Fictional".
- **Ticket numbers:** sequential, with no link to real support cases.
- **Dates, issues, connection and status:** random values.
- **Database:** `mydatabase`, `user` and `password` in the MySQL example are placeholders. Replace them with your own.

There are no real phone numbers, ID documents, addresses or passwords.

## How it works

```text
   Browser (script.js)                   Server (list.php)

1. The user searches, sorts
   or changes page
2. Sends the parameters  ── POST ──>   3. Queries the data
5. Draws the table       <── JSON ──   4. Returns one page
```

For example, with 25 items per page, searching for "jose" and clicking **Customer** makes `script.js` send:

```text
column=customer&direction=asc&length=25&page=1&search=jose
```

`list.php` finds 11 of the 137 tickets and returns only those 11, sorted alphabetically by customer.

### Input: what the page sends

| Parameter | Example | If not sent | What it does |
|---|---|---|---|
| `column` | `customer` | `updatedAt` | Field to sort by |
| `direction` | `asc` | `desc` | `asc` for ascending, `desc` for descending |
| `length` | `25` | `25` | Number of tickets per page, from 1 to 100 |
| `page` | `1` | `1` | Page number, starting at 1 |
| `search` | `jose` | empty | Search text. Empty returns all tickets |

### Output: what the server returns

| Field | Example | What it is |
|---|---|---|
| `recordsTotal` | `137` | Total active tickets, ignoring the search |
| `recordsFiltered` | `11` | Total found by the search, across all pages. The page uses this number to build the pagination |
| `data` | `[...]` | List of tickets on the current page |

```json
{
  "recordsTotal": 137,
  "recordsFiltered": 11,
  "data": [
    {
      "number": "2026000040",
      "customer": "José Grant Demo",
      "createdAt": "2026-03-11 14:24:00",
      "updatedAt": "2026-03-12 22:48:00",
      "issue": "Plan upgrade",
      "connection": "Online",
      "status": "Answered",
      "type": "Sales"
    }
  ]
}
```

This sample shows only one of the 11 tickets in `data`.

### Testing the server without the page

With the server running, run this in another terminal:

```bash
curl http://localhost:8000/list.php -d "column=customer&direction=asc&length=2&page=1&search=jose"
```

## Updating or removing a single row

Each ticket has two buttons:

| Button | What happens on screen |
|---|---|
| **Change status** | Switches between Open and Answered. Only the **Status** cell changes, with a brief highlight |
| **Close** | Only that ticket's row disappears. The next ticket in the list fills the page, and the total is corrected |

`script.js` sends the change to `update.php`:

```text
number=2026000040&status=Answered
```

The screen changes only after the server confirms. If something goes wrong, the row stays as it was and a warning appears.

These are the functions to use in your own code:

| Function | What it does |
|---|---|
| `updateRow(ticket)` | Compares the ticket with its row and updates only the cells that differ |
| `removeRow(number)` | Removes the row and fills the page |
| `refreshTable()` | Redraws the whole page. Used when searching, sorting and changing page |

When the status changes, the row stays in place even if the current sort or search would put it elsewhere. Its position is corrected the next time the list is refreshed.

In this example, changes are kept in the PHP session and `data.json` is left untouched. To bring closed tickets back, close the browser or delete the `datatable_example` cookie.

## Adapting it to your project

### Using your own database

`list.php` has three steps, and only the second one needs to change:

| Step | What it does | Needs changing? |
|---|---|---|
| 1. Input | Reads and validates the parameters | No |
| 2. Query | Fetches the tickets | **Yes** |
| 3. Output | Returns the JSON | No |

In step 2, replace the `readTickets()` call, along with the search and sorting that follow it, with your own query. Store the result in three variables:

| Variable | What to store | Query |
|---|---|---|
| `$recordsTotal` | Total tickets | `SELECT COUNT(*)` without the search |
| `$recordsFiltered` | Total found by the search | `SELECT COUNT(*)` with `WHERE` |
| `$data` | Tickets on the current page | `SELECT` with `WHERE`, `ORDER BY` and `LIMIT` |

The comments in step 2 include a MySQL example. To save changes, see the example in `update.php` too, and check there that the user is logged in and allowed to change the ticket.

> **Security:** pass the search text through a prepared statement (`?`), never straight into the SQL. Also keep the fixed `COLUMNS` list, which blocks unexpected column names when sorting.

### Adding a column

To add a city, for example:

1. In `list.php`, add `'city'` to the `COLUMNS` list.
2. Add the `city` field to every ticket, in `data.json` or in your query.
3. In `script.js`, add the column to the `COLUMNS` list:

```js
{ field: 'city', title: 'City' },
```

To change how the value is displayed, also pass a function in `format`, as the date columns do:

```js
{ field: 'createdAt', title: 'Created', format: formatDate },
```

### Using another language

The HTML, CSS and JavaScript don't depend on PHP. The page sends a `POST` and expects JSON, without knowing which language the server is written in. You can replace the three PHP files with a server in another language by changing just two URLs in `script.js`.

Your server must provide two endpoints:

| Endpoint | Receives | Returns as JSON |
|---|---|---|
| List | `column`, `direction`, `length`, `page`, `search` | `recordsTotal`, `recordsFiltered` and `data` |
| Update | `number`, `status` | The updated ticket, with all its fields |

To make the switch:

1. Create both endpoints in your language, following the [input](#input-what-the-page-sends) and [output](#output-what-the-server-returns) tables.
2. At the top of `script.js`, set the new URLs:

```js
const LIST_URL = '/api/tickets';
const UPDATE_URL = '/api/tickets/update';
```

Three things to watch for in any language:

- **Request format:** parameters arrive as a regular form (`application/x-www-form-urlencoded`), not as JSON.
- **Response code:** return HTTP 200 on success. The page treats any other code as an error.
- **Different origin:** if the page and the server are on different domains or ports, enable CORS on the server.

## Troubleshooting

| Message on screen | What to check |
|---|---|
| "Open this page through a server with PHP" | `index.html` was opened straight from disk. Follow [Getting started](#getting-started) |
| "Could not load the tickets." | Check that the server runs PHP and that `list.php` returns valid JSON, in the browser's Network tab (F12) |
| "No tickets found." | The search had no results. Clear the search box |
| "Could not update the ticket." | Check the `update.php` response in the Network tab (F12) |

## Full code

To run the example using only this README:

1. Create an empty folder.
2. Copy each block below into a file with the name shown.
3. In that folder, run `php -S localhost:8000` and open <http://localhost:8000>.

Click a file name to see its code. The `data.json` here has only 12 tickets, so choose 10 items per page to see the pagination.

<details>
<summary><b>index.html</b>: page structure</summary>

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="author" content="MHKoch, matheushkoch@gmail.com">
    <title>Ticket list</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <main class="panel">
        <h1>Ticket list</h1>

        <div class="controls">
            <label>
                Items per page
                <select id="pageSize">
                    <option value="10">10</option>
                    <option value="25" selected>25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                </select>
            </label>
            <label>
                Search
                <input type="search" id="search" placeholder="Customer, number, issue...">
            </label>
        </div>

        <div id="message" class="message" role="alert" hidden></div>

        <div class="table-scroll">
            <table>
                <thead><tr id="tableHead"></tr></thead>
                <tbody id="tableBody"></tbody>
            </table>
        </div>

        <footer class="footer">
            <div id="summary" aria-live="polite"></div>
            <nav id="pagination" class="pagination" aria-label="Pagination"></nav>
        </footer>
    </main>

    <script src="script.js"></script>
</body>
</html>
```

</details>

<details>
<summary><b>style.css</b>: appearance</summary>

```css
/* Developer: MHKoch <matheushkoch@gmail.com> */

:root {
    --background: #ecf0f5;
    --border: #ddd;
    --text: #333;
    --muted: #666;
    --accent: #2b6f9e;
}

* { box-sizing: border-box; }

body {
    margin: 0;
    padding: 20px;
    background: var(--background);
    color: var(--text);
    font: 14px/1.45 "Helvetica Neue", Helvetica, Arial, sans-serif;
}

.panel {
    padding: 15px;
    background: #fff;
    border-top: 3px solid var(--accent);
    border-radius: 3px;
    box-shadow: 0 1px 1px rgba(0, 0, 0, .1);
}

h1 { margin: 0 0 15px; font-size: 18px; font-weight: 500; }

/* Controls */
.controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 15px;
}

.controls label { display: flex; align-items: center; gap: 8px; }

.controls select,
.controls input {
    min-width: 0;
    padding: 6px 10px;
    border: 1px solid #ccc;
    border-radius: 3px;
    background: #fff;
    color: inherit;
    font: inherit;
}

.controls input { width: 260px; }

/* Table */
.table-scroll { overflow-x: auto; }

table { width: 100%; border-collapse: collapse; }

th, td {
    padding: 8px;
    border: 1px solid var(--border);
    text-align: left;
    white-space: nowrap;
}

th { padding: 0; border-bottom-width: 2px; }

tbody tr:nth-child(odd) { background: #f9f9f9; }
tbody tr:hover { background: #eef5fa; }

.sort {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    padding: 8px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: bold;
    cursor: pointer;
}

.sort:hover { background: #f4f4f4; }

/* The arrow follows aria-sort, which the script updates */
.sort::after { content: "▲"; visibility: hidden; }
th[aria-sort="ascending"] .sort::after { visibility: visible; }
th[aria-sort="descending"] .sort::after { content: "▼"; visibility: visible; }

.notice { padding: 25px; color: var(--muted); text-align: center; white-space: normal; }

/* Badges */
.badge {
    padding: 2px 8px;
    border-radius: 3px;
    background: #e4e7ea;
    font-size: 12px;
    font-weight: bold;
}

.badge-online { background: #d5f0df; color: #17613a; }
.badge-offline { background: #fadcd9; color: #8f2419; }

/* Row actions */
.actions-title { padding: 8px; }

.actions button {
    padding: 3px 8px;
    border: 1px solid #ccc;
    border-radius: 3px;
    background: #fff;
    color: inherit;
    font: inherit;
    font-size: 12px;
    cursor: pointer;
}

.actions button + button { margin-left: 5px; }
.actions button:hover { background: #eee; }
tr[aria-busy="true"] { opacity: .5; }

/* With horizontal scrolling, the buttons stay visible */
@media (min-width: 601px) {
    .actions-title, .actions {
        position: sticky;
        right: 0;
        background: #fff;
        box-shadow: -1px 0 var(--border);
    }
}

/* Briefly highlights the cell that changed */
.changed { animation: highlight 1.5s; }
@keyframes highlight { from { background: #ffe58a; } }

.message {
    margin-bottom: 15px;
    padding: 10px;
    border-radius: 3px;
    background: #fadcd9;
    color: #8f2419;
}

/* Footer */
.footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 15px;
}

.pagination { display: flex; }

.pagination button {
    min-width: 36px;
    margin-left: -1px;
    padding: 6px 12px;
    border: 1px solid var(--border);
    background: #fff;
    color: var(--accent);
    font: inherit;
    cursor: pointer;
}

.pagination button:hover:enabled { background: #eee; }
.pagination button:disabled { color: #999; cursor: not-allowed; }

.pagination button[aria-current="page"] {
    border-color: var(--accent);
    background: var(--accent);
    color: #fff;
}

@media (max-width: 600px) {
    body { padding: 8px; }
    .controls label:last-child, .controls input { flex: 1; }
}
```

</details>

<details>
<summary><b>script.js</b>: sends the requests and builds the table</summary>

```js
/* Developer: MHKoch <matheushkoch@gmail.com> */

'use strict';

const LIST_URL = 'list.php';
const UPDATE_URL = 'update.php';

// Table columns, in display order. `format` is optional and returns either
// text or an HTML element.
const COLUMNS = [
    { field: 'number', title: 'Number' },
    { field: 'customer', title: 'Customer' },
    { field: 'createdAt', title: 'Created', format: formatDate },
    { field: 'updatedAt', title: 'Updated', format: formatDate },
    { field: 'issue', title: 'Issue' },
    { field: 'connection', title: 'Connection', format: createBadge },
    { field: 'status', title: 'Status' },
    { field: 'type', title: 'Type' },
];

const state = {
    column: 'updatedAt',
    direction: 'desc',
    page: 1,
    pageSize: 25,
    search: '',
};

// Number of the most recent request, used to discard late responses
let lastRequest = 0;

const el = (id) => document.getElementById(id);

/* ---------- Data ---------- */

// Sends the parameters by POST and returns the parsed JSON response
function sendPost(url, params) {
    return new Promise((resolve, reject) => {
        var xmlhttp = new XMLHttpRequest();
        xmlhttp.onreadystatechange = function () {
            if (this.readyState !== 4) return;

            if (this.status !== 200) {
                reject(new Error(`HTTP ${this.status}`));
                return;
            }

            try {
                resolve(JSON.parse(this.responseText));
            } catch (error) {
                reject(error);
            }
        };
        xmlhttp.open('POST', url, true);
        xmlhttp.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xmlhttp.send(new URLSearchParams(params).toString());
    });
}

/**
 * Asks the server for the tickets on the current page only.
 *
 * @returns {Promise<{recordsTotal: number, recordsFiltered: number, data: object[]}>}
 */
function fetchTickets({ column, direction, page, pageSize, search }) {
    return sendPost(LIST_URL, { column, direction, length: pageSize, page, search });
}

/** Changes the status on the server and returns the updated ticket. */
function saveStatus(number, status) {
    return sendPost(UPDATE_URL, { number, status });
}

/* ---------- Formatting ---------- */

// "2026-01-31 14:05:00" -> "2026-01-31 14:05"
function formatDate(date) {
    return date.slice(0, 16);
}

// "Online" gets the class "badge-online"
function createBadge(text) {
    const span = document.createElement('span');
    span.className = `badge badge-${text.toLowerCase()}`;
    span.textContent = text;
    return span;
}

/* ---------- Rendering ---------- */

function createHeader() {
    for (const { field, title } of COLUMNS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sort';
        button.textContent = title;
        button.addEventListener('click', () => sortBy(field));

        const th = document.createElement('th');
        th.dataset.field = field;
        th.append(button);
        el('tableHead').append(th);
    }

    const actions = document.createElement('th');
    actions.className = 'actions-title';
    actions.textContent = 'Actions';
    el('tableHead').append(actions);
}

function markSortedColumn() {
    for (const th of el('tableHead').querySelectorAll('[data-field]')) {
        const active = th.dataset.field === state.column;
        const order = state.direction === 'asc' ? 'ascending' : 'descending';
        th.setAttribute('aria-sort', active ? order : 'none');
    }
}

// `append` and `replaceChildren` treat the data as text, so any HTML coming
// from the server is not executed.
function fillCell(cell, { field, format }, ticket) {
    const value = ticket[field];
    cell.replaceChildren(format ? format(value) : value);
}

function createActionButton(text, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.dataset.action = action;
    return button;
}

// The row keeps the ticket number, so it can be found later, and the ticket
// itself, so we can tell what changed.
function createRow(ticket) {
    const row = document.createElement('tr');
    row.dataset.number = ticket.number;
    row.ticket = ticket;

    for (const column of COLUMNS) fillCell(row.insertCell(), column, ticket);

    const actions = row.insertCell();
    actions.className = 'actions';
    actions.append(createActionButton('Change status', 'change'), createActionButton('Close', 'close'));
    return row;
}

// Builds every row off-screen and inserts them all at once, so the browser
// redraws the table a single time.
function showRows(tickets) {
    el('tableBody').replaceChildren(...tickets.map(createRow));
}

function showNotice(text) {
    const tr = document.createElement('tr');
    const td = tr.insertCell();
    td.colSpan = COLUMNS.length + 1; // + actions column
    td.className = 'notice';
    td.textContent = text;
    el('tableBody').replaceChildren(tr);
}

function showMessage(text) {
    el('message').textContent = text;
    el('message').hidden = text === '';
}

function showSummary(total) {
    const first = total === 0 ? 0 : (state.page - 1) * state.pageSize + 1;
    const last = Math.min(state.page * state.pageSize, total);
    el('summary').textContent = `Showing ${first} to ${last} of ${total} record(s)`;
}

function createPageButton(text, page, { label, disabled = false }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.disabled = disabled;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => goToPage(page));
    return button;
}

// Shows up to 5 pages, with the current one in the middle when possible
function showPagination(total) {
    const last = Math.max(1, Math.ceil(total / state.pageSize));
    const start = Math.max(1, Math.min(state.page - 2, last - 4));
    const end = Math.min(last, start + 4);

    const buttons = [createPageButton('«', state.page - 1, {
        label: 'Previous page',
        disabled: state.page === 1,
    })];

    for (let page = start; page <= end; page++) {
        const button = createPageButton(page, page, { label: `Page ${page}` });
        if (page === state.page) button.setAttribute('aria-current', 'page');
        buttons.push(button);
    }

    buttons.push(createPageButton('»', state.page + 1, {
        label: 'Next page',
        disabled: state.page === last,
    }));

    el('pagination').replaceChildren(...buttons);
}

/* ---------- Changing a single row ---------- */

function findRow(number) {
    return el('tableBody').querySelector(`tr[data-number="${CSS.escape(number)}"]`);
}

/** Updates only the cells that changed, without redrawing the rest of the table. */
function updateRow(ticket) {
    const row = findRow(ticket.number);
    if (!row) return; // the ticket is not on the current page

    COLUMNS.forEach((column, index) => {
        if (row.ticket[column.field] === ticket[column.field]) return;

        const cell = row.cells[index];
        fillCell(cell, column, ticket);
        cell.classList.remove('changed');
        void cell.offsetWidth; // restarts the animation if the cell changes again
        cell.classList.add('changed');
    });
    row.ticket = ticket;
}

/** Removes only the ticket's row and fills the page with the next one in the list. */
function removeRow(number) {
    const row = findRow(number);
    if (row) {
        const neighbor = row.nextElementSibling ?? row.previousElementSibling;
        const hadFocus = row.contains(document.activeElement);
        row.remove();
        // Keyboard users stay on the neighboring row
        if (hadFocus) neighbor?.querySelector('[data-action="close"]')?.focus();
    }
    return fillPage();
}

// Fetches the current page and applies only the differences: rows already on
// screen are reused.
async function fillPage() {
    const request = ++lastRequest;
    try {
        const { recordsFiltered: total, data } = await fetchTickets(state);
        if (request !== lastRequest) return;

        // The last row of the last page is gone: go back to a page that still exists
        if (data.length === 0 && state.page > 1) {
            goToPage(Math.max(1, Math.ceil(total / state.pageSize)));
            return;
        }

        const body = el('tableBody');
        data.forEach((ticket, position) => {
            updateRow(ticket);
            const row = findRow(ticket.number) ?? createRow(ticket);
            if (body.children[position] !== row) body.insertBefore(row, body.children[position] ?? null);
        });
        while (body.children.length > data.length) body.lastElementChild.remove();

        if (total === 0) showNotice('No tickets found.');
        showSummary(total);
        showPagination(total);
    } catch (error) {
        if (request !== lastRequest) return;
        console.error(error);
        showMessage('Could not update the list.');
    }
}

async function changeStatus(row, status) {
    if (row.ariaBusy === 'true') return; // prevents double clicks
    row.ariaBusy = 'true';
    showMessage('');

    try {
        const ticket = await saveStatus(row.dataset.number, status);
        if (ticket.status === 'Closed') await removeRow(ticket.number);
        else updateRow(ticket);
    } catch (error) {
        console.error(error);
        showMessage('Could not update the ticket. Please try again.');
    } finally {
        row.ariaBusy = 'false';
    }
}

/* ---------- Actions ---------- */

async function refreshTable() {
    const request = ++lastRequest;
    markSortedColumn();

    try {
        const { recordsFiltered: total, data } = await fetchTickets(state);
        // If another request started while this one was waiting, the newer one wins
        if (request !== lastRequest) return;

        if (total === 0) showNotice('No tickets found.');
        else showRows(data);
        showSummary(total);
        showPagination(total);
    } catch (error) {
        if (request !== lastRequest) return;
        console.error(error);
        showNotice(location.protocol === 'file:'
            ? 'Open this page through a server with PHP (see the README).'
            : 'Could not load the tickets.');
    }
}

function sortBy(field) {
    const reverse = state.column === field && state.direction === 'asc';
    state.column = field;
    state.direction = reverse ? 'desc' : 'asc';
    goToPage(1);
}

function goToPage(page) {
    state.page = page;
    refreshTable();
}

el('pageSize').addEventListener('change', (event) => {
    state.pageSize = Number(event.target.value);
    goToPage(1);
});

// A single listener on the table body handles the buttons of every row
el('tableBody').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const row = button.closest('tr');
    const next = row.ticket.status === 'Open' ? 'Answered' : 'Open';
    changeStatus(row, button.dataset.action === 'close' ? 'Closed' : next);
});

// Waits until the user stops typing before searching
let searchTimer;
el('search').addEventListener('input', (event) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        state.search = event.target.value;
        goToPage(1);
    }, 250);
});

state.pageSize = Number(el('pageSize').value);
state.search = el('search').value;
createHeader();
refreshTable();
```

</details>

<details>
<summary><b>list.php</b>: returns the current page of tickets</summary>

```php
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
```

</details>

<details>
<summary><b>update.php</b>: changes the status of a ticket</summary>

```php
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
```

</details>

<details>
<summary><b>data.php</b>: functions shared by the other two PHP files</summary>

```php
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
```

</details>

<details>
<summary><b>data.json</b>: 12 made-up tickets</summary>

```json
[
  {"number": "2026000001", "customer": "José Johnson Test", "createdAt": "2026-03-02 13:46:00", "updatedAt": "2026-03-05 06:33:00", "issue": "Frequent drops", "connection": "Online", "status": "Open", "type": "Support"},
  {"number": "2026000002", "customer": "Louise Smith Example", "createdAt": "2026-03-02 20:15:00", "updatedAt": "2026-03-04 12:07:00", "issue": "No connection", "connection": "Offline", "status": "Open", "type": "Support"},
  {"number": "2026000003", "customer": "Bruce Smith Test", "createdAt": "2026-03-03 03:38:00", "updatedAt": "2026-03-03 08:29:00", "issue": "Weak Wi-Fi signal", "connection": "Offline", "status": "Open", "type": "Support"},
  {"number": "2026000004", "customer": "Camilla Smith Model", "createdAt": "2026-03-03 07:41:00", "updatedAt": "2026-03-05 02:49:00", "issue": "Plan upgrade", "connection": "Online", "status": "Open", "type": "Sales"},
  {"number": "2026000005", "customer": "Marcia Johnson Test", "createdAt": "2026-03-03 17:26:00", "updatedAt": "2026-03-06 04:07:00", "issue": "Frequent drops", "connection": "Online", "status": "Answered", "type": "Support"},
  {"number": "2026000006", "customer": "Louise Grant Example", "createdAt": "2026-03-04 03:14:00", "updatedAt": "2026-03-06 11:01:00", "issue": "Frequent drops", "connection": "Offline", "status": "Open", "type": "Support"},
  {"number": "2026000007", "customer": "Bruce Grant Sample", "createdAt": "2026-03-04 13:06:00", "updatedAt": "2026-03-04 17:15:00", "issue": "Plan upgrade", "connection": "Online", "status": "Answered", "type": "Sales"},
  {"number": "2026000008", "customer": "Ralph Johnson Test", "createdAt": "2026-03-04 19:31:00", "updatedAt": "2026-03-05 16:03:00", "issue": "Weak Wi-Fi signal", "connection": "Online", "status": "Answered", "type": "Support"},
  {"number": "2026000009", "customer": "James Johnson Example", "createdAt": "2026-03-05 04:43:00", "updatedAt": "2026-03-06 14:35:00", "issue": "Invoice copy", "connection": "Online", "status": "Open", "type": "Billing"},
  {"number": "2026000010", "customer": "Dylan Adams Example", "createdAt": "2026-03-05 07:46:00", "updatedAt": "2026-03-07 11:32:00", "issue": "Invoice copy", "connection": "Online", "status": "Open", "type": "Billing"},
  {"number": "2026000011", "customer": "Oscar Martin Test", "createdAt": "2026-03-05 17:32:00", "updatedAt": "2026-03-07 08:44:00", "issue": "Invoice copy", "connection": "Online", "status": "Answered", "type": "Billing"},
  {"number": "2026000012", "customer": "Dylan Johnson Example", "createdAt": "2026-03-05 18:57:00", "updatedAt": "2026-03-08 04:22:00", "issue": "Slow internet", "connection": "Online", "status": "Answered", "type": "Support"}
]
```

</details>
