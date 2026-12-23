import '../components/app-header.js';
import '../components/app-footer.js';
import { editButtons } from '../components/data-table.js';
import { deleteBlacklistItem, listBlacklist, saveBlacklistItem } from '../mock/blacklist.js';
import { confirmAction, setUpFormDialog, showToast } from './feedback.js';
import { showPage } from './loading.js';
import { requirePageRole } from './session.js';
import { escapeHtml, formatDate, todayIso } from './utils.js';

await requirePageRole('general');
const table = document.querySelector('data-table');
const search = document.querySelector('#search');

table.configure({
  empty: '沒有符合條件的車輛',
  columns: [
    { label: '車號', className: 'col-date', cell: ({ plate }) => `<span class="table__title">${escapeHtml(plate)}</span>` },
    { label: '違規原因', cell: ({ reason }) => escapeHtml(reason) },
    { label: '違規日期', className: 'col-date', cell: ({ createdDate }) => formatDate(createdDate) },
    { label: '限制至', className: 'col-date', cell: ({ endDate }) => (endDate ? formatDate(endDate) : '無期限') },
    {
      label: '狀態',
      className: 'col-status',
      cell: ({ endDate }) =>
        endDate && endDate < todayIso()
          ? '<span class="status status--cancelled">已到期</span>'
          : '<span class="status status--rejected">限制中</span>',
    },
    { label: '操作', className: 'col-actions', cell: ({ plate }) => editButtons(plate, '移除') },
  ],
});

let items = [];
function show() {
  const keyword = search.value.trim().toUpperCase();
  table.rows = items.filter((item) => `${item.plate} ${item.reason}`.toUpperCase().includes(keyword));
}
async function refresh() {
  items = await listBlacklist();
  show();
}
search.addEventListener('input', show);
await refresh();

let editing;
const open = setUpFormDialog(document.querySelector('#blacklist-dialog'), async (values) => {
  await saveBlacklistItem({ ...values, id: editing?.id });
  await refresh();
  showToast('黑名單已儲存');
});
document.querySelector('#add').addEventListener('click', () => {
  editing = null;
  open('新增違規車輛', { createdDate: todayIso() });
});
table.addEventListener('row-action', async ({ detail: { action, item } }) => {
  if (action === 'edit') {
    editing = item;
    open('編輯違規車輛', item);
    return;
  }
  const confirmed = await confirmAction({
    title: '移除黑名單',
    message: `確定要移除 ${item.plate} 嗎？移除後該車輛可再次申請。`,
    confirmText: '移除',
  });
  if (!confirmed) return;
  await deleteBlacklistItem(item.id);
  await refresh();
  showToast('已移除黑名單');
});

showPage();
