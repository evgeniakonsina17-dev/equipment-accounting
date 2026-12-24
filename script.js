let equipment = [];
let toList = [];
let currentUser = null;
let editingId = null;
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

// ===== ВХОД =====
$('loginBtn').addEventListener('click', () => {
  const login = $('loginInput').value.trim();
  const password = $('passwordInput').value;
  const users = { admin: 'admin123', rabotnik: '123', guest: 'guest123' };

  if (users[login] && users[login] === password) {
    // Переходы на отдельные страницы
    if (login === 'rabotnik') { location.href = 'rabotnik.html'; return; }
    if (login === 'guest') { location.href = 'guest.html'; return; }

    // Админ — остаётся на основной форме
    $('loginScreen').classList.add('hidden');
    $('appScreen').classList.remove('hidden');
    currentUser = login;
    $('userLabel').textContent = login;
  } else {
    $('loginError').textContent = 'Неверный логин или пароль';
  }
});

$('cancelLoginBtn').addEventListener('click', () => {
  $('loginInput').value = ''; $('passwordInput').value = ''; $('loginError').textContent = '';
});

$('logoutBtn').addEventListener('click', () => {
  $('appScreen').classList.add('hidden');
  $('loginScreen').classList.remove('hidden');
  $('loginInput').value = ''; $('passwordInput').value = ''; $('loginError').textContent = '';
  currentUser = null;
});

// ===== ВКЛАДКИ =====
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

// ===== ОБОРУДОВАНИЕ =====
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
          <button class="btn btn-small btn-edit" onclick="editItem(${r.id})">✎</button>
          <button class="btn btn-small btn-danger" onclick="deleteItem(${r.id})">✕</button>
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

// ===== ДОБАВЛЕНИЕ / РЕДАКТИРОВАНИЕ (АДМИН) =====
$('addBtn').addEventListener('click', () => openModal(null));
$('cancelBtn').addEventListener('click', () => $('modal').classList.add('hidden'));
$('saveBtn').addEventListener('click', () => {
  const name = $('f_name').value.trim();
  if (!name) { $('formError').textContent = 'Введите наименование'; return; }
  const item = {
    id: editingId || (equipment.length ? Math.max(...equipment.map(e => e.id)) + 1 : 1),
    name, type: $('f_type').value, date: $('f_date').value,
    dept: $('f_dept').value, resp: $('f_resp').value.trim(),
    status: $('f_status').value, nextto: $('f_nextto').value
  };
  if (editingId) equipment[equipment.findIndex(e => e.id === editingId)] = item;
  else equipment.push(item);
  saveData(); $('modal').classList.add('hidden'); renderEquipment();
});

function openModal(item) {
  editingId = item ? item.id : null;
  $('modalTitle').textContent = item ? 'Редактировать' : 'Добавить оборудование';
  $('f_name').value = item ? item.name : '';
  $('f_type').value = item ? item.type : 'Трансформатор';
  $('f_date').value = item ? item.date : '';
  $('f_dept').value = item ? item.dept : 'Ленинградский РЭС';
  $('f_resp').value = item ? item.resp : '';
  $('f_status').value = item ? item.status : 'В работе';
  $('f_nextto').value = item ? item.nextto : '';
  $('formError').textContent = '';
  $('modal').classList.remove('hidden');
}

window.editItem = function(id) { const it = equipment.find(e => e.id === id); if (it) openModal(it); };
window.deleteItem = function(id) {
  if (!confirm('Удалить запись?')) return;
  equipment = equipment.filter(e => e.id !== id);
  saveData(); renderEquipment();
};

// ===== ТО =====
function loadTO() {
  const tbody = $('toTable').querySelector('tbody');
  tbody.innerHTML = toList.map(r => `
    <tr>
      <td>${r.id}</td><td>${r.eqName}</td><td>${r.date}</td>
      <td>${r.work}</td><td>${r.exec}</td><td>${r.cost}</td>
      <td><button class="btn btn-small btn-danger" onclick="deleteTO(${r.id})">✕</button></td>
    </tr>
  `).join('');
  $('to_equip').innerHTML = equipment.map(e => `<option value="${e.id}">${e.name}</option>`).join('');
}

window.deleteTO = function(id) {
  if (!confirm('Удалить запись из журнала ТО?')) return;
  toList = toList.filter(r => r.id !== id);
  saveData(); loadTO();
};

$('addTOBtn').addEventListener('click', () => $('toModal').classList.remove('hidden'));
$('cancelTOBtn').addEventListener('click', () => $('toModal').classList.add('hidden'));
$('saveTOBtn').addEventListener('click', () => {
  const eqId = Number($('to_equip').value);
  const eq = equipment.find(e => e.id === eqId);
  const item = {
    id: toList.length ? Math.max(...toList.map(t => t.id)) + 1 : 1,
    eqName: eq ? eq.name : '—',
    date: $('to_date').value,
    work: $('to_work').value,
    exec: $('to_exec').value,
    cost: Number($('to_cost').value) || 0
  };
  toList.push(item);
  saveData(); $('toModal').classList.add('hidden'); loadTO();
});

// ===== ОТЧЁТЫ =====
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

// ===== СТАРТ =====
loadData();
renderEquipment();