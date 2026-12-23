"use strict";
const INITIAL_RECORDS = [
    {
        id: 1,
        cliente: "Constructora Delta S.A.",
        producto: "CRM Enterprise",
        tipo: "Oportunidad",
        estado: "En negociación",
        vencimiento: "24/01/2027",
        montoUsd: 5400,
        modulo: "Oportunidades",
    },
    {
        id: 2,
        cliente: "TechSolutions Ltda.",
        producto: "Licencia Cloud 100",
        tipo: "Renovación",
        estado: "Activa",
        vencimiento: "15/02/2027",
        montoUsd: 2200,
        modulo: "Licencias",
    },
    {
        id: 3,
        cliente: "Inversiones R&M",
        producto: "Módulo Automatización",
        tipo: "Oportunidad",
        estado: "Ganada",
        vencimiento: "08/01/2027",
        montoUsd: 3800,
        modulo: "Oportunidades",
    },
    {
        id: 4,
        cliente: "Grupo Logístico Sur",
        producto: "Licencia Pro 50",
        tipo: "Renovación",
        estado: "Pendiente",
        vencimiento: "12/01/2027",
        montoUsd: 1500,
        modulo: "Licencias",
    },
    {
        id: 5,
        cliente: "Clínica San Martín",
        producto: "Suite Multicanal",
        tipo: "Cliente",
        estado: "Activa",
        vencimiento: "30/06/2027",
        montoUsd: 4100,
        modulo: "Clientes",
    },
    {
        id: 6,
        cliente: "Catálogo Base CRM7",
        producto: "Plan Automatizaciones Pro",
        tipo: "Cliente",
        estado: "Activa",
        vencimiento: "31/12/2027",
        montoUsd: 2900,
        modulo: "Productos",
    },
    {
        id: 7,
        cliente: "Resumen Mensual Q1",
        producto: "Reporte Renovaciones",
        tipo: "Reporte",
        estado: "Ganada",
        vencimiento: "31/03/2027",
        montoUsd: 16500,
        modulo: "Reportes",
    },
];
let records = [...INITIAL_RECORDS];
let activeModule = "Dashboard";
let filterText = "";
let statusFilterValue = "ALL";
let toastTimer;
function getElement(id) {
    const el = document.getElementById(id);
    if (!el) {
        throw new Error(`Elemento requerido no encontrado: #${id}`);
    }
    return el;
}
const sidebar = getElement("sidebar");
const backdrop = getElement("backdrop");
const btnToggleMenu = getElement("btnToggleMenu");
const navItems = Array.from(document.querySelectorAll(".nav-item"));
const pageTitle = getElement("pageTitle");
const tableTitle = getElement("tableTitle");
const recordsBody = getElement("recordsBody");
const searchInput = getElement("searchInput");
const tableFilter = getElement("tableFilter");
const statusFilter = getElement("statusFilter");
const toast = getElement("toast");
const modalBackdrop = getElement("modalBackdrop");
const btnOpenModal = getElement("btnOpenModal");
const btnCloseModal = getElement("btnCloseModal");
const btnCancelModal = getElement("btnCancelModal");
const recordForm = getElement("recordForm");
function escapeHtml(value) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
function formatUsd(amount) {
    return `$${amount.toLocaleString("en-US")} USD`;
}
function formatIsoDateToEs(isoDate) {
    const parts = isoDate.split("-");
    if (parts.length !== 3)
        return isoDate;
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
}
function getStatusClass(status) {
    switch (status) {
        case "En negociación":
            return "negotiation";
        case "Activa":
            return "active";
        case "Ganada":
            return "won";
        case "Pendiente":
            return "pending";
    }
}
function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    if (toastTimer !== undefined) {
        window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}
function setSidebarOpen(open) {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("show", open);
}
function getFilteredRecords() {
    const query = filterText.trim().toLowerCase();
    return records.filter((row) => {
        const matchesModule = activeModule === "Dashboard" || row.modulo === activeModule;
        const matchesStatus = statusFilterValue === "ALL" || row.estado === statusFilterValue;
        const matchesQuery = !query ||
            row.cliente.toLowerCase().includes(query) ||
            row.producto.toLowerCase().includes(query) ||
            row.tipo.toLowerCase().includes(query) ||
            row.estado.toLowerCase().includes(query);
        return matchesModule && matchesStatus && matchesQuery;
    });
}
function renderTable() {
    const filtered = getFilteredRecords();
    if (filtered.length === 0) {
        recordsBody.innerHTML =
            '<tr><td colspan="6">No hay registros para el filtro actual.</td></tr>';
        return;
    }
    recordsBody.innerHTML = filtered
        .map((r) => `
      <tr>
        <td><strong>${escapeHtml(r.cliente)}</strong></td>
        <td>${escapeHtml(r.producto)}</td>
        <td>${escapeHtml(r.tipo)}</td>
        <td><span class="status-pill ${getStatusClass(r.estado)}">${escapeHtml(r.estado)}</span></td>
        <td>${escapeHtml(r.vencimiento)}</td>
        <td>${escapeHtml(formatUsd(r.montoUsd))}</td>
      </tr>
    `)
        .join("");
}
function setModule(moduleName) {
    activeModule = moduleName;
    navItems.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.module === moduleName);
    });
    pageTitle.textContent =
        moduleName === "Dashboard"
            ? "Panel Administrativo — Automatizaciones"
            : `Módulo de ${moduleName}`;
    tableTitle.textContent =
        moduleName === "Dashboard"
            ? "Últimas Oportunidades y Renovaciones"
            : `Registros de ${moduleName}`;
    setSidebarOpen(false);
    renderTable();
}
function openModal() {
    modalBackdrop.hidden = false;
    getElement("inputCliente").focus();
}
function closeModal() {
    modalBackdrop.hidden = true;
    recordForm.reset();
}
function exportCsv() {
    const filtered = getFilteredRecords();
    const headers = ["Cliente", "Producto", "Tipo", "Estado", "Vencimiento", "Monto USD"];
    const rows = filtered.map((r) => [r.cliente, r.producto, r.tipo, r.estado, r.vencimiento, String(r.montoUsd)]
        .map((cell) => `"${cell.replaceAll('"', '""')}"`)
        .join(","));
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `crm7canales-${activeModule.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exportados ${filtered.length} registros a CSV.`);
}
navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
        const mod = btn.dataset.module;
        if (mod)
            setModule(mod);
    });
});
btnToggleMenu.addEventListener("click", () => {
    setSidebarOpen(!sidebar.classList.contains("open"));
});
backdrop.addEventListener("click", () => setSidebarOpen(false));
const syncFilter = (value) => {
    filterText = value;
    searchInput.value = value;
    tableFilter.value = value;
    renderTable();
};
searchInput.addEventListener("input", () => syncFilter(searchInput.value));
tableFilter.addEventListener("input", () => syncFilter(tableFilter.value));
statusFilter.addEventListener("change", () => {
    statusFilterValue = statusFilter.value;
    renderTable();
});
btnOpenModal.addEventListener("click", openModal);
btnCloseModal.addEventListener("click", closeModal);
btnCancelModal.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (event) => {
    if (event.target === modalBackdrop) {
        closeModal();
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeModal();
        setSidebarOpen(false);
    }
});
recordForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const cliente = getElement("inputCliente").value.trim();
    const producto = getElement("inputProducto").value.trim();
    const tipo = getElement("inputTipo").value;
    const estado = getElement("inputEstado").value;
    const vencimientoRaw = getElement("inputVencimiento").value;
    const montoRaw = Number(getElement("inputMonto").value);
    const modulo = getElement("inputModulo").value;
    if (!cliente || !producto || !vencimientoRaw || Number.isNaN(montoRaw) || montoRaw < 0) {
        showToast("Completa todos los campos válidos.");
        return;
    }
    const nextId = records.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    records = [
        {
            id: nextId,
            cliente,
            producto,
            tipo,
            estado,
            vencimiento: formatIsoDateToEs(vencimientoRaw),
            montoUsd: montoRaw,
            modulo,
        },
        ...records,
    ];
    closeModal();
    renderTable();
    showToast(`Registro añadido para ${cliente}.`);
});
getElement("btnExport").addEventListener("click", exportCsv);
getElement("btnConfig").addEventListener("click", () => {
    showToast("Configuración: entorno de desarrollo (v1.0.4-dev).");
});
renderTable();
