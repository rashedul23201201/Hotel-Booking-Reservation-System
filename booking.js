let customers = [];
let rooms = [];
let staff = [];
let bookings = [];
let editId = null;

const customerSelect = document.getElementById("customerSelect");
const roomSelect = document.getElementById("roomSelect");
const staffSelect = document.getElementById("staffSelect");
const checkInInput = document.getElementById("checkIn");
const checkOutInput = document.getElementById("checkOut");
const statusSelect = document.getElementById("status");
const bookingForm = document.getElementById("bookingForm");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");
const formFeedback = document.getElementById("formFeedback");
const bookingSummary = document.getElementById("bookingSummary");
const tableBody = document.querySelector("#bookingTable tbody");
const searchInput = document.getElementById("searchInput");
const recordCount = document.getElementById("recordCount");

function reloadState() {
    customers = loadData(STORAGE_KEYS.customers);
    rooms = loadData(STORAGE_KEYS.rooms);
    staff = loadData(STORAGE_KEYS.staff);
    bookings = loadData(STORAGE_KEYS.bookings);
}

function populateSelects(preserveSelection = true) {
    const prevCustomer = preserveSelection ? customerSelect.value : "";
    const prevRoom = preserveSelection ? roomSelect.value : "";
    const prevStaff = preserveSelection ? staffSelect.value : "";

    customerSelect.innerHTML = "";
    const customerPlaceholder = document.createElement("option");
    customerPlaceholder.value = "";
    customerPlaceholder.textContent = customers.length
        ? "Select Customer"
        : "No customers yet — add one in Customers page";
    customerSelect.appendChild(customerPlaceholder);
    customers.forEach((c) => {
        const option = document.createElement("option");
        option.value = String(c.id);
        option.textContent = `#${c.id} - ${c.name}`;
        customerSelect.appendChild(option);
    });

    roomSelect.innerHTML = "";
    const roomPlaceholder = document.createElement("option");
    roomPlaceholder.value = "";
    roomPlaceholder.textContent = rooms.length
        ? "Select Room"
        : "No rooms yet — add one in Rooms page";
    roomSelect.appendChild(roomPlaceholder);
    rooms.forEach((r) => {
        const option = document.createElement("option");
        option.value = String(r.id);
        const isMaintenance = r.status === "Maintenance";
        option.textContent = `#${r.id} - ${r.type} (Floor ${r.floor}, ${formatMoney(r.price)}/night)${
            isMaintenance ? " [Maintenance]" : ""
        }`;
        if (isMaintenance) {
            option.disabled = true;
        }
        roomSelect.appendChild(option);
    });

    staffSelect.innerHTML = "";
    const staffPlaceholder = document.createElement("option");
    staffPlaceholder.value = "";
    staffPlaceholder.textContent = staff.length
        ? "Select Staff"
        : "No staff yet — add one in Staff page";
    staffSelect.appendChild(staffPlaceholder);
    staff.forEach((s) => {
        const option = document.createElement("option");
        option.value = String(s.id);
        option.textContent = `#${s.id} - ${s.name} (${s.role})`;
        staffSelect.appendChild(option);
    });

    if (prevCustomer) customerSelect.value = prevCustomer;
    if (prevRoom) roomSelect.value = prevRoom;
    if (prevStaff) staffSelect.value = prevStaff;
}

function updateSummary() {
    const room = rooms.find((r) => r.id === Number(roomSelect.value));
    const nights = calculateNights(checkInInput.value, checkOutInput.value);

    if (checkInInput.value && checkOutInput.value && nights <= 0) {
        bookingSummary.textContent = "Check-out date must be after check-in date.";
        return;
    }

    if (!room || nights <= 0) {
        bookingSummary.textContent = "Select a room and valid dates to calculate the total amount.";
        return;
    }

    const total = Number((nights * Number(room.price)).toFixed(2));
    bookingSummary.textContent = `${nights} ${nights === 1 ? "night" : "nights"} × ${formatMoney(
        room.price
    )} = Total Amount: ${formatMoney(total)}`;
}

function resetForm() {
    editId = null;
    bookingForm.reset();
    formTitle.textContent = "Add Booking";
    submitBtn.textContent = "Add Booking";
    cancelBtn.hidden = true;
    populateSelects(false);
    updateSummary();
}

function renderTable(filter = "") {
    reloadState();
    const query = filter.trim().toLowerCase();

    const filtered = bookings.filter((b) => {
        const customerName = customers.find((c) => c.id === Number(b.customerId))?.name || "";
        const room = rooms.find((r) => r.id === Number(b.roomId));
        const roomLabel = room ? `${room.type} #${room.id}` : "";
        return (
            String(b.id).includes(query) ||
            customerName.toLowerCase().includes(query) ||
            roomLabel.toLowerCase().includes(query) ||
            String(b.status).toLowerCase().includes(query)
        );
    });

    tableBody.innerHTML = "";
    recordCount.textContent = `${filtered.length} ${filtered.length === 1 ? "booking" : "bookings"}`;

    if (!filtered.length) {
        renderEmptyRow(
            tableBody,
            9,
            bookings.length ? "No bookings match your search." : "No bookings added yet."
        );
        return;
    }

    filtered.forEach((b) => {
        const customerName =
            customers.find((c) => c.id === Number(b.customerId))?.name || `Customer #${b.customerId}`;
        const room = rooms.find((r) => r.id === Number(b.roomId));
        const roomLabel = room ? `#${room.id} ${room.type}` : `Room #${b.roomId}`;
        const staffName =
            staff.find((s) => s.id === Number(b.staffId))?.name || `Staff #${b.staffId}`;

        const tr = document.createElement("tr");
        tr.appendChild(createCell(b.id));
        tr.appendChild(createCell(customerName));
        tr.appendChild(createCell(roomLabel));
        tr.appendChild(createCell(staffName));
        tr.appendChild(createCell(b.checkIn));
        tr.appendChild(createCell(b.checkOut));
        tr.appendChild(createCell(formatMoney(b.totalAmount)));
        tr.appendChild(createStatusCell(b.status));
        tr.appendChild(
            createActionsCell(
                () => editBooking(b.id),
                () => deleteBooking(b.id)
            )
        );
        tableBody.appendChild(tr);
    });
}

bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearMessage(formFeedback);
    reloadState();

    const customerId = Number(customerSelect.value);
    const roomId = Number(roomSelect.value);
    const staffId = Number(staffSelect.value);
    const checkIn = checkInInput.value;
    const checkOut = checkOutInput.value;
    const status = statusSelect.value;

    const customer = customers.find((c) => c.id === customerId);
    const room = rooms.find((r) => r.id === roomId);
    const member = staff.find((s) => s.id === staffId);

    if (!customer || !room || !member) {
        showMessage(
            formFeedback,
            "Please select valid Customer, Room, and Staff records before saving."
        );
        return;
    }

    if (room.status === "Maintenance") {
        showMessage(
            formFeedback,
            `Room #${room.id} (${room.type}) is currently under Maintenance and cannot be booked.`
        );
        return;
    }

    const nights = calculateNights(checkIn, checkOut);
    if (nights <= 0) {
        showMessage(formFeedback, "Check-out date must be after check-in date.");
        return;
    }

    if (status === "Confirmed") {
        const conflict = bookings.find(
            (b) =>
                b.id !== editId &&
                Number(b.roomId) === roomId &&
                b.status === "Confirmed" &&
                datesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)
        );
        if (conflict) {
            showMessage(
                formFeedback,
                `Room #${roomId} already has Confirmed Booking #${conflict.id} (${conflict.checkIn} to ${conflict.checkOut}) overlapping these dates.`
            );
            return;
        }
    }

    const totalAmount = Number((nights * Number(room.price)).toFixed(2));
    const data = {
        customerId,
        roomId,
        staffId,
        checkIn,
        checkOut,
        totalAmount,
        status
    };

    if (editId !== null) {
        const booking = bookings.find((b) => b.id === editId);
        if (!booking) {
            showMessage(formFeedback, "The booking being edited no longer exists.");
            resetForm();
            renderTable(searchInput.value);
            return;
        }
        Object.assign(booking, data);
        saveData(STORAGE_KEYS.bookings, bookings);
        resetForm();
        showMessage(formFeedback, `Booking updated (Total: ${formatMoney(totalAmount)}).`, "success");
    } else {
        data.id = getNextId(bookings);
        bookings.push(data);
        saveData(STORAGE_KEYS.bookings, bookings);
        resetForm();
        showMessage(
            formFeedback,
            `Booking #${data.id} created (Total: ${formatMoney(totalAmount)}).`,
            "success"
        );
    }

    renderTable(searchInput.value);
});

function editBooking(id) {
    reloadState();
    const booking = bookings.find((b) => b.id === id);
    if (!booking) return;
    clearMessage(formFeedback);
    editId = id;
    formTitle.textContent = `Edit Booking #${id}`;
    submitBtn.textContent = "Update Booking";
    cancelBtn.hidden = false;

    populateSelects(false);
    // Allow keeping the currently assigned room even if it was later marked Maintenance
    const existingRoomOption = Array.from(roomSelect.options).find(
        (opt) => Number(opt.value) === Number(booking.roomId)
    );
    if (existingRoomOption) existingRoomOption.disabled = false;

    customerSelect.value = String(booking.customerId);
    roomSelect.value = String(booking.roomId);
    staffSelect.value = String(booking.staffId);
    checkInInput.value = booking.checkIn;
    checkOutInput.value = booking.checkOut;
    statusSelect.value = booking.status;
    updateSummary();
    customerSelect.focus();
}

function deleteBooking(id) {
    const payments = loadData(STORAGE_KEYS.payments);
    const linkedPayments = payments.filter((p) => Number(p.bookingId) === Number(id));
    if (linkedPayments.length > 0) {
        showMessage(
            formFeedback,
            `Cannot delete Booking #${id} because ${linkedPayments.length} payment(s) are linked to it. Delete those payments first.`
        );
        return;
    }

    if (confirm(`Are you sure you want to delete Booking #${id}?`)) {
        bookings = bookings.filter((b) => b.id !== id);
        saveData(STORAGE_KEYS.bookings, bookings);
        if (editId === id) {
            resetForm();
        }
        showMessage(formFeedback, `Booking #${id} deleted.`, "success");
        renderTable(searchInput.value);
    }
}

cancelBtn.addEventListener("click", () => {
    clearMessage(formFeedback);
    resetForm();
});

[roomSelect, checkInInput, checkOutInput].forEach((el) =>
    el.addEventListener("change", updateSummary)
);

searchInput.addEventListener("input", (e) => renderTable(e.target.value));

function syncPage() {
    reloadState();
    populateSelects(true);
    updateSummary();
    renderTable(searchInput.value);
}

window.addEventListener("storage", syncPage);
window.addEventListener("focus", syncPage);

reloadState();
populateSelects(false);
updateSummary();
renderTable();
