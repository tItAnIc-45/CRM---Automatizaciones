type ModuleName =
  | "Dashboard"
  | "Clientes"
  | "Oportunidades"
  | "Productos"
  | "Licencias"
  | "Reportes";

type RecordType = "Oportunidad" | "Renovación" | "Cliente" | "Reporte";
type RecordStatus = "En negociación" | "Activa" | "Ganada" | "Pendiente";

interface CrmRecord {
  id: number;
  cliente: string;
  producto: string;
  tipo: RecordType;
  estado: RecordStatus;
  vencimiento: string;
  montoUsd: number;
  modulo: Exclude<ModuleName, "Dashboard">;
}

const INITIAL_RECORDS: CrmRecord[] = [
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

let records: CrmRecord[] = [...INITIAL_RECORDS];
let activeModule: ModuleName = "Dashboard";
let filterText = "";
let statusFilterValue = "ALL";
let toastTimer: number | undefined;

function getElement<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Elemento requerido no encontrado: #${id}`);
  }
  return el as T;
}

const sidebar = getElement<HTMLElement>("sidebar");
const backdrop = getElement<HTMLElement>("backdrop");
const btnToggleMenu = getElement<HTMLButtonElement>("btnToggleMenu");
const navItems = Array.from(document.querySelectorAll<HTMLButtonElement>(".nav-item"));
const pageTitle = getElement<HTMLElement>("pageTitle");
const tableTitle = getElement<HTMLElement>("tableTitle");
const recordsBody = getElement<HTMLTableSectionElement>("recordsBody");
const searchInput = getElement<HTMLInputElement>("searchInput");
const tableFilter = getElement<HTMLInputElement>("tableFilter");
const statusFilter = getElement<HTMLSelectElement>("statusFilter");
const toast = getElement<HTMLElement>("toast");

const modalBackdrop = getElement<HTMLDivElement>("modalBackdrop");
const btnOpenModal = getElement<HTMLButtonElement>("btnOpenModal");
const btnCloseModal = getElement<HTMLButtonElement>("btnCloseModal");
const btnCancelModal = getElement<HTMLButtonElement>("btnCancelModal");
const recordForm = getElement<HTMLFormElement>("recordForm");

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")} USD`;
}

function formatIsoDateToEs(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

function getStatusClass(status: RecordStatus): string {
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

function showToast(message: string): void {
  toast.textContent = message;
  toast.classList.add("show");
  if (toastTimer !== undefined) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function setSidebarOpen(open: boolean): void {
  sidebar.classList.toggle("open", open);
  backdrop.classList.toggle("show", open);
}

function getFilteredRecords(): CrmRecord[] {
  const query = filterText.trim().toLowerCase();
  return records.filter((row) => {
    const matchesModule = activeModule === "Dashboard" || row.modulo === activeModule;
    const matchesStatus = statusFilterValue === "ALL" || row.estado === statusFilterValue;
    const matchesQuery =
      !query ||
      row.cliente.toLowerCase().includes(query) ||
      row.producto.toLowerCase().includes(query) ||
      row.tipo.toLowerCase().includes(query) ||
      row.estado.toLowerCase().includes(query);
    return matchesModule && matchesStatus && matchesQuery;
  });
}

function renderTable(): void {
  const filtered = getFilteredRecords();
  if (filtered.length === 0) {
    recordsBody.innerHTML =
      '<tr><td colspan="6">No hay registros para el filtro actual.</td></tr>';
    return;
  }

  recordsBody.innerHTML = filtered
    .map(
      (r) => `
      <tr>
        <td><strong>${escapeHtml(r.cliente)}</strong></td>
        <td>${escapeHtml(r.producto)}</td>
        <td>${escapeHtml(r.tipo)}</td>
        <td><span class="status-pill ${getStatusClass(r.estado)}">${escapeHtml(r.estado)}</span></td>
        <td>${escapeHtml(r.vencimiento)}</td>
        <td>${escapeHtml(formatUsd(r.montoUsd))}</td>
      </tr>
    `
    )
    .join("");
}

function setModule(moduleName: ModuleName): void {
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

function openModal(): void {
  modalBackdrop.hidden = false;
  getElement<HTMLInputElement>("inputCliente").focus();
}

function closeModal(): void {
  modalBackdrop.hidden = true;
  recordForm.reset();
}

function exportCsv(): void {
  const filtered = getFilteredRecords();
  const headers = ["Cliente", "Producto", "Tipo", "Estado", "Vencimiento", "Monto USD"];
  const rows = filtered.map((r) =>
    [r.cliente, r.producto, r.tipo, r.estado, r.vencimiento, String(r.montoUsd)]
      .map((cell) => `"${cell.replaceAll('"', '""')}"`)
      .join(",")
  );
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
    const mod = btn.dataset.module as ModuleName | undefined;
    if (mod) setModule(mod);
  });
});

btnToggleMenu.addEventListener("click", () => {
  setSidebarOpen(!sidebar.classList.contains("open"));
});

backdrop.addEventListener("click", () => setSidebarOpen(false));

const syncFilter = (value: string): void => {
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

  const cliente = getElement<HTMLInputElement>("inputCliente").value.trim();
  const producto = getElement<HTMLInputElement>("inputProducto").value.trim();
  const tipo = getElement<HTMLSelectElement>("inputTipo").value as RecordType;
  const estado = getElement<HTMLSelectElement>("inputEstado").value as RecordStatus;
  const vencimientoRaw = getElement<HTMLInputElement>("inputVencimiento").value;
  const montoRaw = Number(getElement<HTMLInputElement>("inputMonto").value);
  const modulo = getElement<HTMLSelectElement>("inputModulo").value as Exclude<
    ModuleName,
    "Dashboard"
  >;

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

getElement<HTMLButtonElement>("btnExport").addEventListener("click", exportCsv);
getElement<HTMLButtonElement>("btnConfig").addEventListener("click", () => {
  showToast("Configuración: entorno de desarrollo (v1.0.4-dev).");
});

renderTable();