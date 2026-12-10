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
