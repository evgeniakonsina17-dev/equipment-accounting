let equipment = [];
let toList = [];
let sortField = 'id';
let sortAsc = true;

const $ = id => document.getElementById(id);

const defaultEquipment = [
  { id: 1, name: 'Трансформатор ТМ-400', type: 'Трансформатор', date: '2018-05-12', dept: 'Ленинградский РЭС', resp: 'Иванов И.И.', status: 'В работе', nextto: '2026-03-15' },
  { id: 2, name: 'Счётчик Меркурий 230', type: 'Счётчик', date: '2020-09-01', dept: 'Ленинградский РЭС', resp: 'Петров П.П.', status: 'В работе', nextto: '2026-09-01' },
  { id: 3, name: 'ЛЭП-0,4 кВ участок 12', type: 'Линия электропередачи', date: '2015-03-20', dept: 'Кореновский РЭС', resp: 'Сидоров С.С.', status: 'На ТО', nextto: '2026-01-10' },
  { id: 4, name: 'Трансформатор ТМ-630', type: 'Трансформатор', date: '2017-11-05', dept: 'Кореновский РЭС', resp: 'Иванов И.И.', status: 'В работе', nextto: '2026-11-05' },
  { id: 5, name: 'Распределительный пункт РП-3', type: 'Распределительный пункт', date: '2014-07-18', dept: 'Павловский РЭС', resp: 'Кузнецов К.К.', status: 'В работе', nextto: '2026-07-18' }
];

const defaultTO = [
  { id: 1, eqName: 'Трансформатор ТМ-400', date: '2025-11-10', work: 'Плановый осмотр', exec: 'Иванов И.И.', cost: 15000 },
  { id: 2, eqName: 'Счётчик Меркурий 230', date: '2025-11-15', work: 'Замена счетчика', exec: 'Петров П.П.', cost: 4500 },
  { id: 3, eqName: 'ЛЭП-0,4 кВ участок 12', date: '2025-12-01', work: 'Обслуживание ЛЭП', exec: 'Сидоров С.С.', cost: 32000 }
];

function loadData() {
  equipment = JSON.parse(localStorage.getItem('equipment') || 'null') || defaultEquipment;
  toList = JSON.parse(localStorage.getItem('toList') || 'null') || defaultTO;
}
function saveData() {
  localStorage.setItem('equipment', JSON.stringify(equipment));
  localStorage.setItem('toList', JSON.stringify(toList));
}

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    tab.classList.add('active');
    $('tab-' + tab.dataset.tab).classList.remove('hidden');
    if (tab.dataset.tab === 'stats') loadStats();
    if (tab.dataset.tab === 'to') loadTO();
  });
});

function renderEquipment() {
  const q = $('searchInput').value.toLowerCase();
  const type = $('filterType').value;
  const status = $('filterStatus').value;

  let rows = equipment.filter(r => {
    const matchName = (r.name || '').toLowerCase().includes(q);
    const matchType = !type || r.type === type;
    const matchStatus = !status || r.status === status;
    return matchName && matchType && matchStatus;
  });

  rows.sort((a, b) => {
    let va = a[sortField], vb = b[sortField];
    if (typeof va === 'string') { va = va.toLowerCase(); vb = (vb || '').toLowerCase(); }
    if (va < vb) return sortAsc ? -1 : 1;
    if (va > vb) return sortAsc ? 1 : -1;
    return 0;
  });

  const tbody = $('equipmentTable').querySelector('tbody');
  const today = new Date();

  tbody.innerHTML = rows.map(r => {
    const overdue = r.nextto && new Date(r.nextto) < today && r.status !== 'Списано';
    return `
      <tr class="${overdue ? 'overdue' : ''}">
        <td>${r.id}</td><td>${r.name}</td><td>${r.type}</td>
        <td>${r.date}</td><td>${r.dept}</td><td>${r.resp}</td>
        <td>${statusBadge(r.status)}</td>
        <td>${r.nextto || ''} ${overdue ? '<span class="badge badge-overdue">Просрочено</span>' : ''}</td>
        <td>
          <button class="btn btn-small btn-primary" onclick="openStatusModal(${r.id})">Сменить статус</button>
        </td>
      </tr>
    `;
  }).join('');
  $('countLabel').textContent = `Всего записей: ${rows.length}`;
}

function statusBadge(s) {
  if (s === 'В работе') return '<span class="badge badge-work">В работе</span>';
  if (s === 'На ТО') return '<span class="badge badge-to">На ТО</span>';
  return '<span class="badge badge-off">Списано</span>';
}

document.querySelectorAll('#equipmentTable th[data-sort]').forEach(th => {
  th.addEventListener('click', () => {
    const f = th.dataset.sort;
    if (sortField === f) sortAsc = !sortAsc; else { sortField = f; sortAsc = true; }
    renderEquipment();
  });
});

$('searchInput').addEventListener('input', renderEquipment);
$('filterType').addEventListener('change', renderEquipment);
$('filterStatus').addEventListener('change', renderEquipment);
$('resetFilters').addEventListener('click', () => {
  $('searchInput').value = ''; $('filterType').value = ''; $('filterStatus').value = '';
  renderEquipment();
});

window.openStatusModal = function(id) {
  const it = equipment.find(e => e.id === id); if (!it) return;
  $('statusEqId').value = id;
  $('statusEqName').textContent = 'Оборудование: ' + it.name;
  $('newStatusSelect').value = it.status;
  $('statusModal').classList.remove('hidden');
};
$('cancelStatusBtn').addEventListener('click', () => $('statusModal').classList.add('hidden'));
$('saveStatusBtn').addEventListener('click', () => {
  const id = Number($('statusEqId').value);
  const it = equipment.find(e => e.id === id);
  if (it) { it.status = $('newStatusSelect').value; saveData(); renderEquipment(); }
  $('statusModal').classList.add('hidden');
});

function loadTO() {
  const tbody = $('toTable').querySelector('tbody');
  tbody.innerHTML = toList.map(r => `
    <tr>
      <td>${r.id}</td><td>${r.eqName}</td><td>${r.date}</td>
      <td>${r.work}</td><td>${r.exec}</td><td>${r.cost}</td>
    </tr>
  `).join('');
}

function loadStats() {
  const total = equipment.length;
  const work = equipment.filter(r => r.status === 'В работе').length;
  const to = equipment.filter(r => r.status === 'На ТО').length;
  const off = equipment.filter(r => r.status === 'Списано').length;
  const totalCost = toList.reduce((s, t) => s + (Number(t.cost) || 0), 0);

  $('statsGrid').innerHTML = `
    <div class="stat-card"><div class="value">${total}</div><div class="label">Всего оборудования</div></div>
    <div class="stat-card"><div class="value">${work}</div><div class="label">В работе</div></div>
    <div class="stat-card"><div class="value">${to}</div><div class="label">На ТО</div></div>
    <div class="stat-card"><div class="value">${off}</div><div class="label">Списано</div></div>
    <div class="stat-card" style="grid-column:1/-1;"><div class="value" style="color:#d946ef;">${totalCost} ₽</div><div class="label">Общая стоимость всех ремонтов</div></div>
  `;
}

loadData();
renderEquipment();