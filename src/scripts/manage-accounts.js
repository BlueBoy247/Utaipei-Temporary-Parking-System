import '../components/app-header.js';
import '../components/app-footer.js';
import { editButtons } from '../components/data-table.js';
import { deleteUnit, listAccounts, listUnits, saveAccount, saveUnit } from '../mock/accounts.js';
import { confirmAction, setUpFormDialog, showToast } from './feedback.js';
import { showPage } from './loading.js';
import { requirePageRole } from './session.js';
import { ROLE_TEXT } from './status.js';
import { escapeHtml } from './utils.js';

await requirePageRole('admin');
const accountTable = document.querySelector('#accounts');
const unitTable = document.querySelector('#units');
const accountDialog = document.querySelector('#account-dialog');
const unitDialog = document.querySelector('#unit-dialog');
const search = document.querySelector('#search');
let accounts = [];
let units = [];

const managedUnits = (id) => units.filter((unit) => unit.managerId === id).map((unit) => unit.name);
const nameOf = (id) => accounts.find((account) => account.id === id)?.name ?? '未設定';

accountTable.configure({
  empty: '沒有符合條件的帳號',
  columns: [
    {
      label: '帳號',
      className: 'col-medium',
      cell: ({ id, name }) => `<span class="table__title">${escapeHtml(name)}<span class="table__sub">${escapeHtml(id)}</span></span>`,
    },
    { label: '所屬單位', cell: ({ units: names }) => escapeHtml(names.join('、') || '未設定') },
    {
      label: '權限',
      className: 'col-medium',
      cell: ({ id, role }) => {
        const managed = managedUnits(id);
        const sub = managed.length ? `<span class="table__sub">${escapeHtml(managed.join('、'))}主管</span>` : '';
        return `<span>${ROLE_TEXT[role]}${sub}</span>`;
      },
    },
    {
      label: '狀態',
      className: 'col-short',
      cell: ({ suspended }) =>
        suspended ? '<span class="status status--rejected">已停用</span>' : '<span class="status">使用中</span>',
    },
    {
      label: '操作',
      className: 'col-short',
      cell: ({ name }) => `<button type="button" class="text-button" data-action="edit" aria-label="編輯：${escapeHtml(name)}">編輯</button>`,
    },
  ],
});
unitTable.configure({
  columns: [
    { label: '單位名稱', cell: ({ name }) => `<span class="table__title">${escapeHtml(name)}</span>` },
    { label: '單位主管', className: 'col-medium', cell: ({ managerId }) => escapeHtml(nameOf(managerId)) },
    { label: '上級單位', className: 'col-medium', cell: ({ parent }) => escapeHtml(parent || '無') },
    { label: '操作', className: 'col-actions', cell: ({ name }) => editButtons(name) },
  ],
});

function showAccounts() {
  const keyword = search.value.trim().toLowerCase();
  accountTable.rows = accounts.filter(({ id, name, units: names }) =>
    [id, name, ...names].join(' ').toLowerCase().includes(keyword),
  );
}

async function refresh() {
  [accounts, units] = await Promise.all([listAccounts(), listUnits()]);
  showAccounts();
  unitTable.rows = units;
  accountDialog.querySelector('#unit-options').innerHTML = units
    .map(
      ({ name }) => `
        <label class="check-label">
          <input type="checkbox" class="checkbox" name="units" value="${escapeHtml(name)}" data-multiple>${escapeHtml(name)}
        </label>`,
    )
    .join('');
  unitDialog
    .querySelector('[name="managerId"]')
    .replaceChildren(new Option('未設定', ''), ...accounts.map(({ id, name }) => new Option(`${name}（${id}）`, id)));
  unitDialog
    .querySelector('[name="parent"]')
    .replaceChildren(new Option('無', ''), ...units.map(({ name }) => new Option(name, name)));
}
search.addEventListener('input', showAccounts);
await refresh();

let isNew;
const openAccount = setUpFormDialog(accountDialog, async (values) => {
  await saveAccount({ units: [], ...values }, isNew);
  await refresh();
  showToast('帳號已儲存');
});
const openUnit = setUpFormDialog(unitDialog, async (values) => {
  await saveUnit(values, isNew);
  await refresh();
  showToast('單位已儲存');
});

/** 帳號與單位名稱為識別用，建立後不可修改 */
function edit(dialog, key, open, title, item) {
  isNew = !item;
  dialog.querySelector(`[name="${key}"]`).readOnly = !isNew;
  open(title, item);
}

document.querySelector('#add-account').addEventListener('click', () => edit(accountDialog, 'id', openAccount, '新增帳號'));
document.querySelector('#add-unit').addEventListener('click', () => edit(unitDialog, 'name', openUnit, '新增單位'));
accountTable.addEventListener('row-action', ({ detail: { item } }) =>
  edit(accountDialog, 'id', openAccount, '編輯帳號', item),
);
unitTable.addEventListener('row-action', async ({ detail: { action, item } }) => {
  if (action === 'edit') {
    edit(unitDialog, 'name', openUnit, '編輯單位', item);
    return;
  }
  const confirmed = await confirmAction({ title: '刪除單位', message: `確定要刪除「${item.name}」嗎？`, confirmText: '刪除' });
  if (!confirmed) return;
  try {
    await deleteUnit(item.name);
    await refresh();
    showToast('單位已刪除');
  } catch ({ message }) {
    showToast(message, 'error');
  }
});

showPage();
