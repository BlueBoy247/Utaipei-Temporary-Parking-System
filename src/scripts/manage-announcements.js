import '../components/app-header.js';
import '../components/app-footer.js';
import { editButtons } from '../components/data-table.js';
import { deleteAnnouncement, listAnnouncements, saveAnnouncement } from '../mock/announcements.js';
import { confirmAction, setUpFormDialog, showToast } from './feedback.js';
import { showPage } from './loading.js';
import { requirePageRole } from './session.js';
import { escapeHtml, formatDate, todayIso } from './utils.js';

await requirePageRole('general');
const table = document.querySelector('data-table');

function stateHtml({ startDate, endDate }) {
  const today = todayIso();
  if (today < startDate) return '<span class="status">尚未發布</span>';
  if (endDate && endDate < today) return '<span class="status status--cancelled">已下架</span>';
  return '<span class="status status--done">公開中</span>';
}

table.configure({
  empty: '目前沒有公告',
  columns: [
    { label: '標題', cell: ({ title, pinned }) => `<span class="table__title">${escapeHtml(title)}${pinned ? '<span class="table__sub">置頂</span>' : ''}</span>` },
    { label: '發布日期', className: 'col-date', cell: ({ startDate }) => formatDate(startDate) },
    { label: '下架日期', className: 'col-date', cell: ({ endDate }) => (endDate ? formatDate(endDate) : '不下架') },
    { label: '狀態', className: 'col-status', cell: stateHtml },
    { label: '操作', className: 'col-actions', cell: ({ title }) => editButtons(title) },
  ],
});
const refresh = async () => (table.rows = await listAnnouncements());
await refresh();

let editing;
const open = setUpFormDialog(document.querySelector('#announcement-dialog'), async (values) => {
  await saveAnnouncement({ ...values, id: editing?.id });
  await refresh();
  showToast('公告已儲存');
});
document.querySelector('#add').addEventListener('click', () => {
  editing = null;
  open('新增公告', { startDate: todayIso() });
});
table.addEventListener('row-action', async ({ detail: { action, item } }) => {
  if (action === 'edit') {
    editing = item;
    open('編輯公告', item);
    return;
  }
  const confirmed = await confirmAction({ title: '刪除公告', message: `確定要刪除「${item.title}」嗎？`, confirmText: '刪除' });
  if (!confirmed) return;
  await deleteAnnouncement(item.id);
  await refresh();
  showToast('公告已刪除');
});

showPage();
