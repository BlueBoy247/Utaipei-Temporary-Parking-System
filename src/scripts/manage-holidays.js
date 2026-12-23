import '../components/app-header.js';
import '../components/app-footer.js';
import { editButtons } from '../components/data-table.js';
import { deleteHoliday, importHolidays, listHolidays, saveHoliday } from '../mock/calendar.js';
import { readTextFile } from './csv.js';
import { confirmAction, setUpFormDialog, showToast } from './feedback.js';
import { parseHolidays } from './holiday-import.js';
import { showPage } from './loading.js';
import { requirePageRole } from './session.js';
import { escapeHtml, formatDate, todayIso, weekday } from './utils.js';

await requirePageRole('admin');
const table = document.querySelector('data-table');
const yearSelect = document.querySelector('#year');
const importInput = document.querySelector('#import');

table.configure({
  pageSize: 15,
  empty: '此年度尚未設定，請匯入年度資料',
  columns: [
    { label: '日期', className: 'col-time', cell: ({ date }) => `${formatDate(date)}（${weekday(date)}）` },
    { label: '名稱', cell: ({ name }) => `<span class="table__title">${escapeHtml(name)}</span>` },
    {
      label: '類型',
      className: 'col-status',
      cell: ({ type }) =>
        type === 'holiday' ? '<span class="status">放假日</span>' : '<span class="status status--returned">補行上班日</span>',
    },
    { label: '操作', className: 'col-actions', cell: ({ date, name }) => editButtons(`${formatDate(date)} ${name}`) },
  ],
});

let holidays = [];
const show = () => (table.rows = holidays.filter((item) => item.date.startsWith(yearSelect.value)));

/** 年度選單固定包含今年與明年，方便發現尚未匯入的年度 */
async function refresh(selected = yearSelect.value) {
  holidays = await listHolidays();
  const thisYear = Number(todayIso().slice(0, 4));
  const years = new Set([String(thisYear), String(thisYear + 1), ...holidays.map((item) => item.date.slice(0, 4))]);
  yearSelect.replaceChildren(...[...years].sort().map((year) => new Option(`${year} 年`, year)));
  yearSelect.value = selected || String(thisYear);
  show();
}
yearSelect.addEventListener('change', show);
await refresh();

let editing;
const open = setUpFormDialog(document.querySelector('#holiday-dialog'), async (values) => {
  await saveHoliday(values, editing?.date);
  await refresh(values.date.slice(0, 4));
  showToast('行事曆已儲存');
});
document.querySelector('#add').addEventListener('click', () => {
  editing = null;
  open('新增日期', { type: 'holiday' });
});
table.addEventListener('row-action', async ({ detail: { action, item } }) => {
  if (action === 'edit') {
    editing = item;
    open('編輯日期', item);
    return;
  }
  const confirmed = await confirmAction({
    title: '刪除日期',
    message: `確定要刪除 ${formatDate(item.date)} ${item.name} 嗎？`,
    confirmText: '刪除',
  });
  if (!confirmed) return;
  await deleteHoliday(item.date);
  await refresh();
  showToast('日期已刪除');
});

importInput.addEventListener('change', async () => {
  const [file] = importInput.files;
  if (!file) return;
  try {
    const data = parseHolidays(await readTextFile(file));
    const confirmed = await confirmAction({
      title: '匯入年度資料',
      message: `將以 ${data.days.length} 筆資料取代 ${data.years.join('、')} 年的現有設定。`,
      confirmText: '匯入',
      tone: 'primary',
    });
    if (!confirmed) return;
    await importHolidays(data);
    await refresh(data.years.at(-1));
    showToast('行事曆已匯入');
  } catch ({ message }) {
    showToast(`匯入失敗：${message}`, 'error');
  } finally {
    importInput.value = '';
  }
});

showPage();
