let bookings = [];
let customers = [];
let rooms = [];
let payments = [];
let editId = null;

const paymentForm = document.getElementById("paymentForm");
const bookingSelect = document.getElementById("bookingId");
const paymentDate = document.getElementById("paymentDate");
const amountInput = document.getElementById("amount");
const methodSelect = document.getElementById("method");
const paymentStatus = document.getElementById("paymentStatus");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");
const formFeedback = document.getElementById("formFeedback");
const paymentSummary = document.getElementById("paymentSummary");
const tableBody = document.querySelector("#paymentTable tbody");
const searchInput = document.getElementById("searchInput");
const recordCount = document.getElementById("recordCount");

function reloadState() {
    bookings = loadData(STORAGE_KEYS.bookings);
    customers = loadData(STORAGE_KEYS.customers);
    rooms = loadData(STORAGE_KEYS.rooms);
    payments = loadData(STORAGE_KEYS.payments);
}

function getBookingLabel(booking) {
    const customerName =
        customers.find((c) => c.id === Number(booking.customerId))?.name ||
        `Customer #${booking.customerId}`;
    const room = rooms.find((r) => r.id === Number(booking.roomId));
    const roomText = room ? room.type : `Room #${booking.roomId}`;
    return `#${booking.id} - ${customerName} (${roomText})`;
}

function populateBookingSelect(preserveSelection = true) {
    const prevValue = preserveSelection ? bookingSelect.value : "";

    bookingSelect.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = bookings.length
        ? "Select Booking"
        : "No bookings yet — add one in Booking page";
    bookingSelect.appendChild(placeholder);

    bookings.forEach((b) => {
        const option = document.createElement("option");
        option.value = String(b.id);
        const due = getBookingDue(b, payments, editId);
        option.textContent = `${getBookingLabel(b)} | Total: ${formatMoney(
            b.totalAmount
        )} | Due: ${formatMoney(due)}`;
        bookingSelect.appendChild(option);
    });

    if (prevValue) bookingSelect.value = prevValue;
}

function updateSummary() {
    const booking = bookings.find((b) => b.id === Number(bookingSelect.value));
    if (!booking) {
        paymentSummary.textContent = "Select a booking to view total, paid, and remaining due.";
        return;
    }

    const total = Number(booking.totalAmount) || 0;
    const paidOther = getBookingPaidTotal(booking.id, payments, editId);
    const dueBeforeThis = Math.max(0, Number((total - paidOther).toFixed(2)));
    paymentSummary.textContent = `Booking Total: ${formatMoney(total)} | Paid: ${formatMoney(
        paidOther
    )} | Remaining Due: ${formatMoney(dueBeforeThis)}`;
}

function resetForm() {
    editId = null;
    paymentForm.reset();
    formTitle.textContent = "Add Payment";
    submitBtn.textContent = "Add Payment";
    cancelBtn.hidden = true;
    populateBookingSelect(false);
    updateSummary();
}

function renderTable(filter = "") {
    reloadState();
    const query = filter.trim().toLowerCase();

    const filtered = payments.filter((p) => {
        const booking = bookings.find((b) => b.id === Number(p.bookingId));
        const bookingText = booking ? getBookingLabel(booking).toLowerCase() : `#${p.bookingId}`;
        return (
            String(p.bookingId).includes(query) ||
            bookingText.includes(query) ||
            String(p.method).toLowerCase().includes(query) ||
            String(p.status).toLowerCase().includes(query)
        );
    });

    tableBody.innerHTML = "";
    recordCount.textContent = `${filtered.length} ${filtered.length === 1 ? "payment" : "payments"}`;

    if (!filtered.length) {
        renderEmptyRow(
            tableBody,
            8,
            payments.length ? "No payments match your search." : "No payments recorded yet."
        );
        return;
    }

    filtered.forEach((p) => {
        const booking = bookings.find((b) => b.id === Number(p.bookingId));
        const bookingLabel = booking ? getBookingLabel(booking) : `Booking #${p.bookingId}`;
        const dueText = booking ? formatMoney(getBookingDue(booking, payments)) : "-";

        const tr = document.createElement("tr");
        tr.appendChild(createCell(p.id));
        tr.appendChild(createCell(bookingLabel));
        tr.appendChild(createCell(p.date));
        tr.appendChild(createCell(formatMoney(p.amount)));
        tr.appendChild(createCell(p.method));
        tr.appendChild(createStatusCell(p.status));
        tr.appendChild(createCell(dueText));
        tr.appendChild(
            createActionsCell(
                () => editPayment(p.id),
                () => deletePayment(p.id)
            )
        );
        tableBody.appendChild(tr);
    });
}

paymentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearMessage(formFeedback);
    reloadState();

    const bookingId = Number(bookingSelect.value);
    const dateVal = paymentDate.value;
    const amountVal = Number(amountInput.value);
    const methodVal = methodSelect.value;
    const statusVal = paymentStatus.value;

    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) {
        showMessage(formFeedback, "Please select an existing booking.");
        return;
    }

    if (!dateVal) {
        showMessage(formFeedback, "Please select a payment date.");
        return;
    }

    if (!Number.isFinite(amountVal) || amountVal <= 0) {
        showMessage(formFeedback, "Payment amount must be greater than 0.");
        return;
    }

    if (statusVal === "Paid") {
        const paidOther = getBookingPaidTotal(bookingId, payments, editId);
        const total = Number(booking.totalAmount) || 0;
        const remaining = Number((total - paidOther).toFixed(2));
        if (amountVal > remaining + 0.001) {
            showMessage(
                formFeedback,
                `Amount (${formatMoney(amountVal)}) exceeds remaining due (${formatMoney(
                    Math.max(0, remaining)
                )}) for Booking #${bookingId}.`
            );
            return;
        }
    }

    const data = {
        bookingId,
        date: dateVal,
        amount: Number(amountVal.toFixed(2)),
        method: methodVal,
        status: statusVal
    };

    if (editId !== null) {
        const payment = payments.find((p) => p.id === editId);
        if (!payment) {
            showMessage(formFeedback, "The payment being edited no longer exists.");
            resetForm();
            renderTable(searchInput.value);
            return;
        }
        Object.assign(payment, data);
        saveData(STORAGE_KEYS.payments, payments);
        resetForm();
        showMessage(formFeedback, "Payment updated successfully.", "success");
    } else {
        data.id = getNextId(payments);
        payments.push(data);
        saveData(STORAGE_KEYS.payments, payments);
        resetForm();
        showMessage(formFeedback, `Payment #${data.id} recorded successfully.`, "success");
    }

    populateBookingSelect(false);
    renderTable(searchInput.value);
});

function editPayment(id) {
    reloadState();
    const payment = payments.find((p) => p.id === id);
    if (!payment) return;
    clearMessage(formFeedback);
    editId = id;
    formTitle.textContent = `Edit Payment #${id}`;
    submitBtn.textContent = "Update Payment";
    cancelBtn.hidden = false;

    populateBookingSelect(false);
    bookingSelect.value = String(payment.bookingId);
    paymentDate.value = payment.date;
    amountInput.value = payment.amount;
    methodSelect.value = payment.method;
    paymentStatus.value = payment.status;
    updateSummary();
    bookingSelect.focus();
}

function deletePayment(id) {
    if (confirm(`Are you sure you want to delete Payment #${id}?`)) {
        payments = payments.filter((p) => p.id !== id);
        saveData(STORAGE_KEYS.payments, payments);
        if (editId === id) {
            resetForm();
        }
        showMessage(formFeedback, `Payment #${id} deleted.`, "success");
        populateBookingSelect(true);
        updateSummary();
        renderTable(searchInput.value);
    }
}

cancelBtn.addEventListener("click", () => {
    clearMessage(formFeedback);
    resetForm();
});

bookingSelect.addEventListener("change", updateSummary);
searchInput.addEventListener("input", (e) => renderTable(e.target.value));

function syncPage() {
    reloadState();
    populateBookingSelect(true);
    updateSummary();
    renderTable(searchInput.value);
}

window.addEventListener("storage", syncPage);
window.addEventListener("focus", syncPage);

reloadState();
populateBookingSelect(false);
updateSummary();
renderTable();
