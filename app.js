const YEAR = 2026;

const STATUS_OPTIONS = [
"Pune",
"Pushim Javor",
"Pushim Vjetor",
"Pushim me kompenzim",
"Pushim Mjeksor",
"Dite e lire",
"Plan Operativ"
];

const MONTHS = [
"Janar", "Shkurt", "Mars", "Prill", "Maj", "Qershor",
"Korrik", "Gusht", "Shtator", "Tetor", "Nentor", "Dhjetor"
];

const STORAGE_KEY = `evidenca_${YEAR}_v2`;

const monthSelect = document.getElementById("monthSelect");
const tbody = document.querySelector("#logTable tbody");

const totals = {
cases: document.getElementById("t_cases"),
notes: document.getElementById("t_notes"),
reports: document.getElementById("t_reports"),
tickets: document.getElementById("t_tickets"),
intel: document.getElementById("t_intel")
};

function pad(n){ return String(n).padStart(2, "0"); }

function formatEUDate(d){
const dd = pad(d.getDate());
const mm = pad(d.getMonth()+1);
const yyyy = d.getFullYear();
return `${dd}.${mm}.${yyyy}`;
}

function monthIndexFromDateStr(dateStr){
// dateStr = DD.MM.YYYY
const mm = Number(dateStr.split(".")[1]);
return mm - 1;
}

function getAllDaysOfYear(year){
const out = [];
let d = new Date(year, 0, 1);
while (d.getFullYear() === year){
out.push(new Date(d));
d.setDate(d.getDate() + 1);
}
return out;
}

function isWeekend(d){
const day = d.getDay(); // 0 Sun, 6 Sat
return day === 0 || day === 6;
}

function buildDefaultData(){
const days = getAllDaysOfYear(YEAR);
return days.map(dt => {
const date = formatEUDate(dt);
const mi = dt.getMonth();
const status = isWeekend(dt) ? "Pushim Javor" : "Pune";
return {
id: `${YEAR}-${pad(mi+1)}-${pad(dt.getDate())}`,
month: MONTHS[mi],
date,
status,
njesia: "",
pozita: "",
cases: 0,
notes: 0,
reports: 0,
tickets: 0,
intel: 0
};
});
}

function loadData(){
const raw = localStorage.getItem(STORAGE_KEY);
if (!raw) return buildDefaultData();
try{
const parsed = JSON.parse(raw);
if (!Array.isArray(parsed) || parsed.length < 360) return buildDefaultData();
return parsed;
}catch{
return buildDefaultData();
}
}

function saveData(data){
localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

let DATA = loadData();

function fillMonthSelect(){
monthSelect.innerHTML = "";
MONTHS.forEach((m, idx) => {
const opt = document.createElement("option");
opt.value = String(idx);
opt.textContent = m;
monthSelect.appendChild(opt);
});
monthSelect.value = "0";
}

function statusSelect(value){
const sel = document.createElement("select");
sel.className = "cell-select";
STATUS_OPTIONS.forEach(s => {
const o = document.createElement("option");
o.value = s;
o.textContent = s;
sel.appendChild(o);
});
sel.value = value;
return sel;
}

function textInput(value, placeholder=""){
const inp = document.createElement("input");
inp.type = "text";
inp.value = value || "";
inp.placeholder = placeholder;
return inp;
}

function numInput(value){
const inp = document.createElement("input");
inp.type = "number";
inp.min = "0";
inp.step = "1";
inp.value = Number(value || 0);
return inp;
}

function render(){
const mi = Number(monthSelect.value);
const monthName = MONTHS[mi];

const rows = DATA.filter(r => r.month === monthName);

tbody.innerHTML = "";
rows.forEach(r => {
const tr = document.createElement("tr");
tr.classList.add(`status-${r.status.replaceAll(" ", "\\ ")}`);

// Muaji
const tdMonth = document.createElement("td");
tdMonth.textContent = r.month;

// Data
const tdDate = document.createElement("td");
tdDate.textContent = r.date;

// Status
const tdStatus = document.createElement("td");
const sel = statusSelect(r.status);
sel.addEventListener("change", () => {
r.status = sel.value;
saveData(DATA);
render();
});
tdStatus.appendChild(sel);

// Njësia
const tdNjesia = document.createElement("td");
const inNjesia = textInput(r.njesia, "p.sh. Njësia...");
inNjesia.addEventListener("input", () => {
r.njesia = inNjesia.value;
saveData(DATA);
});
tdNjesia.appendChild(inNjesia);

// Pozita
const tdPozita = document.createElement("td");
const inPozita = textInput(r.pozita, "p.sh. Shef ndërrimi...");
inPozita.addEventListener("input", () => {
r.pozita = inPozita.value;
saveData(DATA);
});
tdPozita.appendChild(inPozita);

// Numrat
const makeNumCell = (key) => {
const td = document.createElement("td");
const inp = numInput(r[key]);
inp.addEventListener("input", () => {
r[key] = Number(inp.value || 0);
saveData(DATA);
updateTotals();
});
td.appendChild(inp);
return td;
};

tr.appendChild(tdMonth);
tr.appendChild(tdDate);
tr.appendChild(tdStatus);
tr.appendChild(tdNjesia);
tr.appendChild(tdPozita);
tr.appendChild(makeNumCell("cases"));
tr.appendChild(makeNumCell("notes"));
tr.appendChild(makeNumCell("reports"));
tr.appendChild(makeNumCell("tickets"));
tr.appendChild(makeNumCell("intel"));

tbody.appendChild(tr);
});

updateTotals();
}

function updateTotals(){
const mi = Number(monthSelect.value);
const monthName = MONTHS[mi];
const rows = DATA.filter(r => r.month === monthName);

const sum = (k) => rows.reduce((acc, r) => acc + Number(r[k] || 0), 0);

totals.cases.textContent = sum("cases");
totals.notes.textContent = sum("notes");
totals.reports.textContent = sum("reports");
totals.tickets.textContent = sum("tickets");
totals.intel.textContent = sum("intel");
}

function resetSelectedMonth(){
const mi = Number(monthSelect.value);
const monthName = MONTHS[mi];
// i kthen vetëm për atë muaj në default (status default + 0 numra)
const defaults = buildDefaultData().filter(r => r.month === monthName);

DATA = DATA.map(r => {
if (r.month !== monthName) return r;
const def = defaults.find(d => d.id === r.id);
return def ? { ...def } : r;
});

saveData(DATA);
render();
}

function exportCSV(){
const mi = Number(monthSelect.value);
const monthName = MONTHS[mi];
const rows = DATA.filter(r => r.month === monthName);

const headers = ["Muaji","Data","Status","Njesia","Pozita","Raste","Shenime zyrtare","Raporte polici","Tiketa trafiku","Info inteligjente"];
const csvRows = [headers.join(",")];

rows.forEach(r => {
const line = [
r.month,
r.date,
r.status,
(r.njesia || "").replaceAll(",", " "),
(r.pozita || "").replaceAll(",", " "),
r.cases, r.notes, r.reports, r.tickets, r.intel
].join(",");
csvRows.push(line);
});

const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8" });
const url = URL.createObjectURL(blob);

const a = document.createElement("a");
a.href = url;
a.download = `Evidenca_${YEAR}_${monthName}.csv`;
document.body.appendChild(a);
a.click();
a.remove();
URL.revokeObjectURL(url);
}

document.getElementById("resetMonthBtn").addEventListener("click", resetSelectedMonth);
document.getElementById("exportBtn").addEventListener("click", exportCSV);

monthSelect.addEventListener("change", render);

fillMonthSelect();
render();

// PWA service worker
if ("serviceWorker" in navigator) {
navigator.serviceWorker.register("./service-worker.js");
}