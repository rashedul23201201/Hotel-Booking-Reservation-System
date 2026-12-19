let customers = loadData(STORAGE_KEYS.customers);
let editId = null;

const form = document.getElementById("customerForm");
const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const emailInput = document.getElementById("email");
const addressInput = document.getElementById("address");
const nationalIdInput = document.getElementById("nationalId");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");
const formFeedback = document.getElementById("formFeedback");
const tableBody = document.querySelector("#customerTable tbody");
const searchInput = document.getElementById("searchInput");
const recordCount = document.getElementById("recordCount");

function resetForm() {
    editId = null;
    form.reset();
    formTitle.textContent = "Add Customer";
    submitBtn.textContent = "Add Customer";
    cancelBtn.hidden = true;
}

function renderTable(filter = "") {
    customers = loadData(STORAGE_KEYS.customers);
    const query = filter.trim().toLowerCase();
    const filtered = customers.filter(
        (c) =>
            String(c.name).toLowerCase().includes(query) ||
            String(c.email).toLowerCase().includes(query) ||
            String(c.phone).includes(query) ||
            String(c.nationalId).toLowerCase().includes(query)
    );

    tableBody.innerHTML = "";
    recordCount.textContent = `${filtered.length} ${filtered.length === 1 ? "customer" : "customers"}`;

    if (!filtered.length) {
        renderEmptyRow(
            tableBody,
            7,
            customers.length ? "No customers match your search." : "No customers added yet."
        );
        return;
    }

    filtered.forEach((c) => {
        const tr = document.createElement("tr");
        tr.appendChild(createCell(c.id));
        tr.appendChild(createCell(c.name));
        tr.appendChild(createCell(c.phone));
        tr.appendChild(createCell(c.email));
        tr.appendChild(createCell(c.address));
        tr.appendChild(createCell(c.nationalId));
        tr.appendChild(
            createActionsCell(
                () => editCustomer(c.id),
                () => deleteCustomer(c.id)
            )
        );
        tableBody.appendChild(tr);
    });
}

form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearMessage(formFeedback);

    const data = {
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        email: emailInput.value.trim(),
        address: addressInput.value.trim(),
        nationalId: nationalIdInput.value.trim()
    };

    if (!data.name || !data.address || !data.nationalId) {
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

    const duplicateEmail = customers.find(
        (c) => c.id !== editId && String(c.email).toLowerCase() === data.email.toLowerCase()
    );
    if (duplicateEmail) {
        showMessage(formFeedback, `Email "${data.email}" is already registered to ${duplicateEmail.name}.`);
        return;
    }

    const duplicateNid = customers.find(
        (c) => c.id !== editId && String(c.nationalId).toLowerCase() === data.nationalId.toLowerCase()
    );
    if (duplicateNid) {
        showMessage(
            formFeedback,
            `National ID "${data.nationalId}" is already registered to ${duplicateNid.name}.`
        );
        return;
    }

    if (editId !== null) {
        const customer = customers.find((c) => c.id === editId);
        if (!customer) {
            showMessage(formFeedback, "The customer being edited no longer exists.");
            resetForm();
            renderTable(searchInput.value);
            return;
        }
        Object.assign(customer, data);
        saveData(STORAGE_KEYS.customers, customers);
        resetForm();
        showMessage(formFeedback, "Customer updated successfully.", "success");
    } else {
        data.id = getNextId(customers);
        customers.push(data);
        saveData(STORAGE_KEYS.customers, customers);
        resetForm();
        showMessage(formFeedback, `Customer #${data.id} added successfully.`, "success");
    }

    renderTable(searchInput.value);
});

function editCustomer(id) {
    const customer = customers.find((c) => c.id === id);
    if (!customer) return;
    clearMessage(formFeedback);
    editId = id;
    formTitle.textContent = `Edit Customer #${id}`;
    submitBtn.textContent = "Update Customer";
    cancelBtn.hidden = false;
    nameInput.value = customer.name;
    phoneInput.value = customer.phone;
    emailInput.value = customer.email;
    addressInput.value = customer.address;
    nationalIdInput.value = customer.nationalId;
    nameInput.focus();
}

function deleteCustomer(id) {
    const bookings = loadData(STORAGE_KEYS.bookings);
    const linkedBookings = bookings.filter((b) => Number(b.customerId) === Number(id));
    if (linkedBookings.length > 0) {
        showMessage(
            formFeedback,
            `Cannot delete Customer #${id} because ${linkedBookings.length} booking(s) reference this customer. Delete those bookings first.`
        );
        return;
    }

    if (confirm(`Are you sure you want to delete Customer #${id}?`)) {
        customers = customers.filter((c) => c.id !== id);
        saveData(STORAGE_KEYS.customers, customers);
        if (editId === id) {
            resetForm();
        }
        showMessage(formFeedback, `Customer #${id} deleted.`, "success");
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
