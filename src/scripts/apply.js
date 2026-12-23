import '../components/app-header.js';
import '../components/app-footer.js';
import '../components/guest-table.js';
import '../components/picker-field.js';
import { listMyUnits } from '../mock/accounts.js';
import { createApplication, getApplication, resubmitApplication } from '../mock/applications.js';
import { findBlockedPlates } from '../mock/blacklist.js';
import { listHolidays } from '../mock/calendar.js';
import { getUsage } from '../mock/capacity.js';
import { listParkingLots } from '../mock/parking-lots.js';
import { goWithMessage, showToast } from './feedback.js';
import { setUpFieldErrors } from './field-errors.js';
import { showLoading, showPage } from './loading.js';
import { earliestEventDate } from './rules.js';
import { requireUser } from './session.js';
import { escapeHtml, formatDate, formatLongDate, siteUrl, todayIso, weekday } from './utils.js';

const CAMPUS_MAP = { 博愛: 'assets/map-boai.svg', 天母: 'assets/map-tianmu.svg' };

const user = await requireUser();
const parkingLots = await listParkingLots();
const id = new URLSearchParams(location.search).get('id');
const form = document.querySelector('#apply-form');
const guestTable = form.querySelector('guest-table');
const [eventDate, startTime, endTime] = ['eventDate', 'startTime', 'endTime'].map((name) =>
  form.querySelector(`picker-field[name="${name}"]`),
);
const { eventName } = form.elements;
const fieldErrors = setUpFieldErrors(form);

document.querySelector('#applicant-name').textContent = user.name;
document.querySelector('#applicant-email').innerHTML = escapeHtml(user.email).replace('@', '@<wbr>');
document.querySelector('#applied-date').textContent = formatLongDate(todayIso());
const earliest = earliestEventDate(await listHolidays());
eventDate.input.min = earliest;
document.querySelector('#earliest-date').textContent = `${formatDate(earliest)}（${weekday(earliest)}）`;
showUnits(await listMyUnits());

if (id) await loadReturned();
else {
  selectCampus('博愛');
  guestTable.guests = [{}];
}
form.hidden = false;
await checkAvailability();
showPage();

// 填寫到一半時，離開頁面前先提醒
let edited = false;
form.addEventListener('input', () => (edited = true));
guestTable.addEventListener('guests-change', () => (edited = true));
addEventListener('beforeunload', (event) => {
  if (edited) event.preventDefault();
});

/** 隸屬多個單位時以下拉選單選擇 */
function showUnits(units) {
  document.querySelector('#unit-field').innerHTML =
    units.length === 1
      ? `<input type="hidden" name="unit" value="${escapeHtml(units[0])}">${escapeHtml(units[0])}`
      : `<span class="select">
          <select id="unit" name="unit" required>
            <option value="">請選擇申請單位（由該單位主管審查）</option>
            ${units.map((unit) => `<option>${escapeHtml(unit)}</option>`).join('')}
          </select>
          <span class="icon icon--down"></span>
        </span>`;
}

/** 列出目前校區的停車場；只有一座時直接選取 */
function showLots(selectedId) {
  const lots = parkingLots.filter((lot) => lot.campus === form.elements.campus.value);
  document.querySelector('#lots').innerHTML =
    lots
      .map(
        ({ id: lotId, name }) => `
          <label class="lot">
            <input type="radio" name="lotId" value="${lotId}" data-label="停車場" required
              ${lots.length === 1 || lotId === selectedId ? 'checked' : ''}>
            <span class="lot__name">${escapeHtml(name)}</span>
            <span class="lot__count"></span>
          </label>`,
      )
      .join('') || '<p>此校區目前沒有開放的停車場</p>';
}

const selectedLot = () => form.querySelector('[name="lotId"]:checked');

/** 檢查各停車場當日的剩餘車位與違規車號 */
async function checkAvailability() {
  const guests = guestTable.guests;
  const date = eventDate.value;
  guestTable.blocked = await findBlockedPlates(guests.map((guest) => guest.plate).filter(Boolean), date);

  document.querySelector('#lots-hint').textContent = date
    ? `${formatDate(date)}（${weekday(date)}）剩餘車位`
    : '選擇活動日期後顯示剩餘車位';
  for (const input of form.querySelectorAll('[name="lotId"]')) {
    const lot = parkingLots.find((item) => item.id === Number(input.value));
    const count = input.closest('.lot').querySelector('.lot__count');
    if (!date) {
      count.textContent = `每日上限 ${lot.limit} 輛`;
      input.setCustomValidity('');
      continue;
    }
    const { limit, remaining } = await getUsage(lot.id, date, id);
    count.textContent = remaining ? `尚餘 ${remaining}／${limit} 位` : '已額滿';
    count.classList.toggle('lot__count--full', guests.length > remaining);
    const problem = `${lot.name}當日僅剩 ${remaining} 個車位，本次申請 ${guests.length} 輛。請改選停車場、日期或減少貴賓`;
    input.setCustomValidity(input.checked && guests.length > remaining ? problem : '');
  }
  fieldErrors.refresh();
}

/** 退件後修改：帶入原本的內容 */
async function loadReturned() {
  const application = await getApplication(id);
  if (!application?.permissions.edit) {
    goWithMessage(siteUrl('dashboard/'), '此申請目前無法修改', 'error');
    return new Promise(() => {});
  }
  document.title = document.title.replace('新增申請', '修改申請');
  document.querySelector('.page-title').textContent = '修改申請';
  form.querySelector('[type="submit"]').textContent = '重新送出';
  document.querySelector('#decline-reason p').textContent = application.closed.reason;
  document.querySelector('#decline-reason').hidden = false;

  form.elements.unit.value = application.unit;
  selectCampus(application.lot.campus, application.lotId);
  eventName.value = application.eventName;
  eventDate.value = application.eventDate;
  startTime.value = application.startTime;
  endTime.value = application.endTime;
  guestTable.guests = application.guests;
  updateTimes();
}

/** 切換校區時，一併更新地圖、停車場與說明 */
function selectCampus(campus, lotId) {
  form.elements.campus.value = campus;
  const map = document.querySelector('#campus-map');
  map.src = siteUrl(CAMPUS_MAP[campus]);
  map.alt = `${campus}校區地圖`;
  for (const note of form.querySelectorAll('[data-campus]')) note.hidden = note.dataset.campus !== campus;
  showLots(lotId);
}
form.addEventListener('change', ({ target }) => {
  if (target.name === 'campus') selectCampus(target.value);
  if (['campus', 'lotId'].includes(target.name)) checkAvailability();
});
eventDate.addEventListener('input', checkAvailability);
guestTable.addEventListener('guests-change', checkAvailability);

function updateTimes() {
  const invalid = startTime.value && endTime.value && endTime.value <= startTime.value;
  endTime.input.setCustomValidity(invalid ? '結束時間必須晚於開始時間' : '');
  // 貴賓的入校時間預設與活動時間相同
  guestTable.defaultTimes = { startTime: startTime.value, endTime: endTime.value };
}
startTime.addEventListener('input', updateTimes);
endTime.addEventListener('input', updateTimes);

eventName.addEventListener('change', () => {
  eventName.value = eventName.value.trim();
});

// 表單檢查通過後，先確認注意事項再送出
const dialog = document.querySelector('#consent-dialog');
const consentForm = dialog.querySelector('form');
const consentErrors = setUpFieldErrors(consentForm);
dialog.querySelector('ol').innerHTML = form.querySelector('.notice ol').innerHTML;
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await checkAvailability();
  const errors = fieldErrors.validate();
  if (errors) {
    showToast(`還有 ${errors} 個欄位需要填寫或修正`, 'error');
    return;
  }
  consentForm.reset();
  consentErrors.reset();
  dialog.showModal();
});

consentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (consentErrors.validate()) return;
  const submit = consentForm.querySelector('[type="submit"]');
  submit.disabled = true;
  const closeLoading = showLoading('申請送出中…');
  const data = {
    unit: form.elements.unit.value,
    lotId: Number(selectedLot().value),
    eventName: eventName.value.trim(),
    eventDate: eventDate.value,
    startTime: startTime.value,
    endTime: endTime.value,
    guests: guestTable.guests,
  };
  try {
    await (id ? resubmitApplication(id, data) : createApplication(data));
    edited = false;
    goWithMessage(siteUrl('dashboard/'), id ? '申請已重新送出' : '申請已送出');
  } catch (error) {
    closeLoading();
    dialog.close();
    showToast(`送出失敗：${error.message}`, 'error');
    submit.disabled = false;
  }
});
