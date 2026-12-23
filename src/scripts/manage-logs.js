import '../components/app-header.js';
import '../components/app-footer.js';
import '../components/data-table.js';
import { listLogs } from '../mock/logs.js';
import { showPage } from './loading.js';
import { requirePageRole } from './session.js';
import { escapeHtml, formatDate, toIsoDate } from './utils.js';

await requirePageRole('admin');
const table = document.querySelector('data-table');
const search = document.querySelector('#search');
const action = document.querySelector('#action');
const date = document.querySelector('#date');

const localDate = (time) => toIsoDate(new Date(time));
const formatTime = (time) =>
  `${formatDate(localDate(time))} ${new Date(time).toLocaleTimeString('zh-TW', { hour12: false, hour: '2-digit', minute: '2-digit' })}`;

table.configure({
  pageSize: 15,
  empty: '沒有符合條件的紀錄',
  columns: [
    { label: '時間', className: 'col-time', cell: ({ time }) => formatTime(time) },
    {
      label: '帳號',
      className: 'col-medium',
      cell: ({ userId, userName }) => `<span>${escapeHtml(userName)}<span class="table__sub">${escapeHtml(userId)}</span></span>`,
    },
    { label: '操作', className: 'col-time', cell: ({ action: name }) => escapeHtml(name) },
    { label: '內容', cell: ({ target }) => escapeHtml(target) },
  ],
});

const logs = await listLogs();
action.replaceChildren(
  new Option('全部操作', ''),
  ...[...new Set(logs.map((log) => log.action))].sort().map((name) => new Option(name, name)),
);

function show() {
  const keyword = search.value.trim().toLowerCase();
  table.rows = logs.filter(
    (log) =>
      (!action.value || log.action === action.value) &&
      (!date.value || localDate(log.time) === date.value) &&
      `${log.userId} ${log.userName} ${log.target}`.toLowerCase().includes(keyword),
  );
}
for (const field of [search, action, date]) field.addEventListener('input', show);
show();

showPage();
