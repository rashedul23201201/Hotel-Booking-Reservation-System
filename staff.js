let staff = loadData(STORAGE_KEYS.staff);
let editId = null;

const staffForm = document.getElementById("staffForm");
const staffName = document.getElementById("staffName");
const roleInput = document.getElementById("role");
const phoneInput = document.getElementById("phone");
const emailInput = document.getElementById("email");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");
const formFeedback = document.getElementById("formFeedback");
const tableBody = document.querySelector("#staffTable tbody");
const searchInput = document.getElementById("searchInput");
const recordCount = document.getElementById("recordCount");

function resetForm() {
    editId = null;
    staffForm.reset();
    formTitle.textContent = "Add Staff";
    submitBtn.textContent = "Add Staff";
    cancelBtn.hidden = true;
}

function renderTable(filter = "") {
    staff = loadData(STORAGE_KEYS.staff);
    const query = filter.trim().toLowerCase();
    const filtered = staff.filter(
        (s) =>
            String(s.name).toLowerCase().includes(query) ||
            String(s.role).toLowerCase().includes(query) ||
            String(s.email).toLowerCase().includes(query)
    );

    tableBody.innerHTML = "";
    recordCount.textContent = `${filtered.length} staff`;

    if (!filtered.length) {
        renderEmptyRow(
            tableBody,
            6,
            staff.length ? "No staff match your search." : "No staff added yet."
        );
        return;
    }

    filtered.forEach((s) => {
        const tr = document.createElement("tr");
        tr.appendChild(createCell(s.id));
        tr.appendChild(createCell(s.name));
        tr.appendChild(createCell(s.role));
        tr.appendChild(createCell(s.phone));
        tr.appendChild(createCell(s.email));
        tr.appendChild(
            createActionsCell(
                () => editStaff(s.id),
                () => deleteStaff(s.id)
            )
        );
        tableBody.appendChild(tr);
    });
}

staffForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearMessage(formFeedback);

    const data = {
        name: staffName.value.trim(),
        role: roleInput.value.trim(),
        phone: phoneInput.value.trim(),
        email: emailInput.value.trim()
    };

    if (!data.name || !data.role) {
        showMessage(formFeedback, "Please fill in all required fields.");
        return;
    }
    if (!isValidPhone(data.phone)) {
        showMessage(formFeedback, "Phone number must be exactly 11 digits.");
        return;
    }
    if (!isValidEmail(data.email)) {
        showMessage(formFeedback, "Please enter a valid email address.");
        return;
    }

    const duplicateEmail = staff.find(
        (s) => s.id !== editId && String(s.email).toLowerCase() === data.email.toLowerCase()
    );
    if (duplicateEmail) {
        showMessage(formFeedback, `Email "${data.email}" is already assigned to ${duplicateEmail.name}.`);
        return;
    }

    if (editId !== null) {
        const member = staff.find((x) => x.id === editId);
        if (!member) {
            showMessage(formFeedback, "The staff record being edited no longer exists.");
            resetForm();
            renderTable(searchInput.value);
            return;
        }
        Object.assign(member, data);
        saveData(STORAGE_KEYS.staff, staff);
        resetForm();
        showMessage(formFeedback, "Staff updated successfully.", "success");
    } else {
        data.id = getNextId(staff);
        staff.push(data);
        saveData(STORAGE_KEYS.staff, staff);
        resetForm();
        showMessage(formFeedback, `Staff #${data.id} added successfully.`, "success");
    }

    renderTable(searchInput.value);
});

function editStaff(id) {
    const member = staff.find((x) => x.id === id);
    if (!member) return;
    clearMessage(formFeedback);
    editId = id;
    formTitle.textContent = `Edit Staff #${id}`;
    submitBtn.textContent = "Update Staff";
    cancelBtn.hidden = false;
    staffName.value = member.name;
    roleInput.value = member.role;
    phoneInput.value = member.phone;
    emailInput.value = member.email;
    staffName.focus();
}

function deleteStaff(id) {
    const bookings = loadData(STORAGE_KEYS.bookings);
    const linkedBookings = bookings.filter((b) => Number(b.staffId) === Number(id));
    if (linkedBookings.length > 0) {
        showMessage(
            formFeedback,
            `Cannot delete Staff #${id} because ${linkedBookings.length} booking(s) reference this staff member. Delete or reassign those bookings first.`
        );
        return;
    }

    if (confirm(`Are you sure you want to delete Staff #${id}?`)) {
        staff = staff.filter((x) => x.id !== id);
        saveData(STORAGE_KEYS.staff, staff);
        if (editId === id) {
            resetForm();
        }
        showMessage(formFeedback, `Staff #${id} deleted.`, "success");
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
