let rooms = loadData(STORAGE_KEYS.rooms);
let editId = null;

const roomForm = document.getElementById("roomForm");
const roomType = document.getElementById("roomType");
const price = document.getElementById("price");
const floor = document.getElementById("floor");
const statusInput = document.getElementById("status");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");
const formFeedback = document.getElementById("formFeedback");
const tableBody = document.querySelector("#roomTable tbody");
const searchInput = document.getElementById("searchInput");
const recordCount = document.getElementById("recordCount");

function resetForm() {
    editId = null;
    roomForm.reset();
    formTitle.textContent = "Add Room";
    submitBtn.textContent = "Add Room";
    cancelBtn.hidden = true;
}

function renderTable(filter = "") {
    rooms = loadData(STORAGE_KEYS.rooms);
    const query = filter.trim().toLowerCase();
    const filtered = rooms.filter(
        (r) =>
            String(r.type).toLowerCase().includes(query) ||
            String(r.floor).includes(query) ||
            String(r.status).toLowerCase().includes(query)
    );

    tableBody.innerHTML = "";
    recordCount.textContent = `${filtered.length} ${filtered.length === 1 ? "room" : "rooms"}`;

    if (!filtered.length) {
        renderEmptyRow(
            tableBody,
            6,
            rooms.length ? "No rooms match your search." : "No rooms added yet."
        );
        return;
    }

    filtered.forEach((r) => {
        const tr = document.createElement("tr");
        tr.appendChild(createCell(r.id));
        tr.appendChild(createCell(r.type));
        tr.appendChild(createCell(formatMoney(r.price)));
        tr.appendChild(createCell(r.floor));
        tr.appendChild(createStatusCell(r.status));
        tr.appendChild(
            createActionsCell(
                () => editRoom(r.id),
                () => deleteRoom(r.id)
            )
        );
        tableBody.appendChild(tr);
    });
}

roomForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearMessage(formFeedback);

    const typeVal = roomType.value.trim();
    const priceVal = Number(price.value);
    const floorVal = Number(floor.value);
    const statusVal = statusInput.value;

    if (!["Single", "Double", "Deluxe"].includes(typeVal)) {
        showMessage(formFeedback, "Please select a valid room type (Single, Double, or Deluxe).");
        return;
    }
    if (!Number.isFinite(priceVal) || priceVal <= 0) {
        showMessage(formFeedback, "Price per night must be greater than 0.");
        return;
    }
    if (!Number.isInteger(floorVal) || floorVal < 0) {
        showMessage(formFeedback, "Floor number must be a non-negative whole number.");
        return;
    }

    const data = {
        type: typeVal,
        price: Number(priceVal.toFixed(2)),
        floor: floorVal,
        status: statusVal
    };

    if (editId !== null) {
        const room = rooms.find((r) => r.id === editId);
        if (!room) {
            showMessage(formFeedback, "The room being edited no longer exists.");
            resetForm();
            renderTable(searchInput.value);
            return;
        }
        Object.assign(room, data);
        saveData(STORAGE_KEYS.rooms, rooms);
        resetForm();
        showMessage(formFeedback, "Room updated successfully.", "success");
    } else {
        data.id = getNextId(rooms);
        rooms.push(data);
        saveData(STORAGE_KEYS.rooms, rooms);
        resetForm();
        showMessage(formFeedback, `Room #${data.id} added successfully.`, "success");
    }

    renderTable(searchInput.value);
});

function editRoom(id) {
    const room = rooms.find((r) => r.id === id);
    if (!room) return;
    clearMessage(formFeedback);
    editId = id;
    formTitle.textContent = `Edit Room #${id}`;
    submitBtn.textContent = "Update Room";
    cancelBtn.hidden = false;
    roomType.value = room.type;
    price.value = room.price;
    floor.value = room.floor;
    statusInput.value = room.status;
    roomType.focus();
}

function deleteRoom(id) {
    const bookings = loadData(STORAGE_KEYS.bookings);
    const linkedBookings = bookings.filter((b) => Number(b.roomId) === Number(id));
    if (linkedBookings.length > 0) {
        showMessage(
            formFeedback,
            `Cannot delete Room #${id} because ${linkedBookings.length} booking(s) reference it. Delete those bookings first.`
        );
        return;
    }

    if (confirm(`Are you sure you want to delete Room #${id}?`)) {
        rooms = rooms.filter((r) => r.id !== id);
        saveData(STORAGE_KEYS.rooms, rooms);
        if (editId === id) {
            resetForm();
        }
        showMessage(formFeedback, `Room #${id} deleted.`, "success");
        renderTable(searchInput.value);
    }
}

cancelBtn.addEventListener("click", () => {
    clearMessage(formFeedback);
    resetForm();
});

searchInput.addEventListener("input", (e) => renderTable(e.target.value));
window.addEventListener("storage", () => renderTable(searchInput.value));

renderTable();
