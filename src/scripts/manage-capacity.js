import '../components/app-header.js';
import '../components/app-footer.js';
import { editButtons } from '../components/data-table.js';
import '../components/month-calendar.js';
import '../components/usage-meter.js';
import { listHolidays } from '../mock/calendar.js';
import { getUsage, saveDayLimit } from '../mock/capacity.js';
import { CAMPUSES, deleteParkingLot, listParkingLots, saveParkingLot } from '../mock/parking-lots.js';
import { confirmAction, setUpFormDialog, showToast } from './feedback.js';
import { showPage } from './loading.js';
import { requirePageRole } from './session.js';
import { escapeHtml, formatDate, weekday } from './utils.js';

await requirePageRole('general');
const table = document.querySelector('data-table');
const lotSelect = document.querySelector('#lot');
const calendar = document.querySelector('month-calendar');
const dayForm = document.querySelector('#day-form');
const resetButton = document.querySelector('#reset-day');
let lots = [];
const selectedLot = () => lots.find((lot) => lot.id === Number(lotSelect.value));

table.configure({
  empty: '目前沒有停車場',
  columns: [
    { label: '停車場', cell: ({ name }) => `<span class="table__title">${escapeHtml(name)}</span>` },
    { label: '校區', className: 'col-medium', cell: ({ campus }) => `${campus}校區` },
    { label: '每日上限', className: 'col-medium', cell: ({ limit }) => `${limit} 輛` },
    { label: '操作', className: 'col-actions', cell: ({ name }) => editButtons(name) },
  ],
});

async function refreshLots() {
  lots = await listParkingLots();
  table.rows = lots;
  const selected = lotSelect.value;
  lotSelect.innerHTML = CAMPUSES.map(
    (campus) => `
      <optgroup label="${campus}校區">
        ${lots
          .filter((lot) => lot.campus === campus)
          .map((lot) => `<option value="${lot.id}">${escapeHtml(lot.name)}</option>`)
          .join('')}
      </optgroup>`,
  ).join('');
  if (lots.some((lot) => String(lot.id) === selected)) lotSelect.value = selected;
  document.querySelector('#daily').hidden = !lots.length;
  await refreshUsage();
}

async function showMonth() {
  const { days } = calendar;
  const usages = await Promise.all(days.map((date) => getUsage(selectedLot().id, date)));
  calendar.marks = new Map(
    days.map((date, i) => {
      const { applied, limit } = usages[i];
      return [date, { text: `${applied}/${limit}`, label: `已申請 ${applied} 輛，上限 ${limit} 輛`, full: applied >= limit, empty: !applied }];
    }),
  );
}

async function showDay() {
  const date = calendar.selected;
  const { limit, applied, approved, remaining, overridden } = await getUsage(selectedLot().id, date);
  document.querySelector('#day-title').textContent = `${formatDate(date)}（${weekday(date)}）`;
  document.querySelector('usage-meter').usage = {
    limit,
    applied,
    full: remaining === 0,
    text: `已申請 ${applied} 輛（其中 ${approved} 輛已核准），尚餘 ${remaining} 個車位`,
  };
  dayForm.elements.limit.value = limit;
  resetButton.hidden = !overridden;
}

async function refreshUsage() {
  if (lots.length) await Promise.all([showMonth(), showDay()]);
}

async function changeDayLimit(limit, message) {
  try {
    await saveDayLimit(selectedLot().id, calendar.selected, limit);
    await refreshUsage();
    showToast(message);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

lotSelect.addEventListener('change', refreshUsage);
calendar.addEventListener('month-change', showMonth);
calendar.addEventListener('day-select', showDay);
dayForm.addEventListener('submit', (event) => {
  event.preventDefault();
  changeDayLimit(dayForm.elements.limit.valueAsNumber, '當日上限已儲存');
});
resetButton.addEventListener('click', () => changeDayLimit(null, '已恢復預設上限'));

let editing;
const open = setUpFormDialog(document.querySelector('#lot-dialog'), async (values) => {
  await saveParkingLot({ ...values, limit: Number(values.limit), id: editing?.id });
  await refreshLots();
  showToast('停車場已儲存');
});
document.querySelector('#add').addEventListener('click', () => {
  editing = null;
  open('新增停車場');
});
table.addEventListener('row-action', async ({ detail: { action, item } }) => {
  if (action === 'edit') {
    editing = item;
    open('編輯停車場', item);
    return;
  }
  const confirmed = await confirmAction({ title: '刪除停車場', message: `確定要刪除「${item.name}」嗎？`, confirmText: '刪除' });
  if (!confirmed) return;
  try {
    await deleteParkingLot(item.id);
    await refreshLots();
    showToast('停車場已刪除');
  } catch (error) {
    showToast(error.message, 'error');
  }
});

calendar.holidays = await listHolidays();
await refreshLots();

showPage();
