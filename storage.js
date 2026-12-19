// Shared localStorage helpers and safe DOM utilities for BlueWave Hotel

const STORAGE_KEYS = {
    rooms: "bluewave_rooms",
    customers: "bluewave_customers",
    staff: "bluewave_staff",
    bookings: "bluewave_bookings",
    payments: "bluewave_payments"
};

function loadData(key) {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveData(key, items) {
    localStorage.setItem(key, JSON.stringify(items));
}

function getNextId(items) {
    if (!items.length) return 1;
    return Math.max(...items.map((item) => Number(item.id) || 0)) + 1;
}

function calculateNights(checkIn, checkOut) {
    if (!checkIn || !checkOut) return 0;
    const [y1, m1, d1] = checkIn.split("-").map(Number);
    const [y2, m2, d2] = checkOut.split("-").map(Number);
    if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
    const start = Date.UTC(y1, m1 - 1, d1);
    const end = Date.UTC(y2, m2 - 1, d2);
    return Math.round((end - start) / 86400000);
}

function datesOverlap(startA, endA, startB, endB) {
    return startA < endB && startB < endA;
}

function formatMoney(amount) {
    return Number(amount || 0).toFixed(2);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
    return /^[0-9]{11}$/.test(phone);
}

function getBookingPaidTotal(bookingId, payments, excludePaymentId = null) {
    return payments
        .filter(
            (p) =>
                Number(p.bookingId) === Number(bookingId) &&
                p.status === "Paid" &&
                (excludePaymentId === null || Number(p.id) !== Number(excludePaymentId))
        )
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
}

function getBookingDue(booking, payments, excludePaymentId = null) {
    const total = Number(booking.totalAmount) || 0;
    const paid = getBookingPaidTotal(booking.id, payments, excludePaymentId);
    return Math.max(0, Number((total - paid).toFixed(2)));
}

function createCell(text) {
    const td = document.createElement("td");
    td.textContent = text;
    return td;
}

function createStatusCell(status) {
    const td = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `status-badge status-${String(status || "").toLowerCase()}`;
    badge.textContent = status;
    td.appendChild(badge);
    return td;
}

function createActionsCell(onEdit, onDelete) {
    const td = document.createElement("td");

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "action-btn edit";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", onEdit);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "action-btn delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", onDelete);

    td.appendChild(editBtn);
    td.appendChild(deleteBtn);
    return td;
}

function renderEmptyRow(tableBody, colSpan, message) {
    const tr = document.createElement("tr");
    tr.className = "empty-row";
    const td = document.createElement("td");
    td.colSpan = colSpan;
    td.textContent = message;
    tr.appendChild(td);
    tableBody.appendChild(tr);
}

function showMessage(el, text, type = "error") {
    if (!el) return;
    el.textContent = text;
    el.className = `form-feedback show ${type}`;
}

function clearMessage(el) {
    if (!el) return;
    el.textContent = "";
    el.className = "form-feedback";
}
