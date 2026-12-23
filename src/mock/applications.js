// 模擬「申請」相關的後端 API，包含權限與資料檢查。
import { earliestEventDate, guestErrors } from '../scripts/rules.js';
import { todayIso } from '../scripts/utils.js';
import { requireLogin } from './auth.js';
import { blockedPlates } from './blacklist.js';
import { usageOf } from './capacity.js';
import { addLog, nextId, readDatabase, writeDatabase } from './database.js';
import { respond } from './network.js';
import { addNotification } from './notifications.js';
import { findLot } from './parking-lots.js';
import { findReviewer, selectableUnits } from './units.js';

const STAGES = { 1: 'unit', 2: 'general', 3: 'register', 4: 'done' };
const PASSED_MESSAGE = { unit: '已通過單位審查', general: '已通過總務處核准', register: '已完成車牌建檔' };

const PASSED_ACTION = { unit: '通過單位審查', general: '通過總務處核准', register: '完成車牌建檔' };

const describe = ({ id, eventName }) => `#${id} ${eventName}`;

const statusOf = (application) =>
  application.state === 'active' ? STAGES[application.progress.length] : application.state;

const reviewerOf = (database, { unit }) => findReviewer(database, unit);

/** 單位主管負責單位審查；總務處負責核准與建檔 */
function canReview(database, user, application) {
  const status = statusOf(application);
  if (status === 'unit') return reviewerOf(database, application) === user.id;
  return ['general', 'register'].includes(status) && user.role === 'general';
}

const canView = (database, user, application) =>
  application.applicantId === user.id || user.role === 'general' || reviewerOf(database, application) === user.id;

const canEdit = (user, application) => application.applicantId === user.id && application.state === 'returned';

// 總務處核准後即進入車牌建檔，不再開放自行取消
const canCancel = (user, application) =>
  application.applicantId === user.id && ['unit', 'general', 'returned'].includes(statusOf(application));

function present(database, application, user) {
  const { name, email } = database.users.find((item) => item.id === application.applicantId);
  return {
    ...application,
    lot: findLot(database, application.lotId),
    applicant: { name, email },
    status: statusOf(application),
    permissions: {
      review: canReview(database, user, application),
      edit: canEdit(user, application),
      cancel: canCancel(user, application),
    },
  };
}

function findApplication(database, id) {
  const application = database.applications.find((item) => item.id === Number(id));
  if (!application) throw new Error('找不到此申請');
  return application;
}

function assertReviewable(database, user, application, status) {
  if (statusOf(application) !== status) throw new Error('此案件已被處理，請重新整理頁面');
  if (!canReview(database, user, application)) throw new Error('您沒有處理此案件的權限');
}

/** 送出後才調降上限或列入黑名單的案件，總務處核准時再次檢查 */
function assertApprovable(database, { lotId, eventDate, guests }) {
  const { limit, approved } = usageOf(database, lotId, eventDate);
  if (approved + guests.length > limit) throw new Error(`核准後將超過停車場當日上限 ${limit} 輛，請先調整上限`);
  const blocked = blockedPlates(database, guests.map((guest) => guest.plate), eventDate);
  if (blocked.length) throw new Error(`${blocked.join('、')} 在違規黑名單中，請退件或駁回`);
}

/** 只取用已知欄位，並套用與前端相同的規則。id 為修改中的案件。 */
function sanitize(database, user, { unit, lotId, eventName, eventDate, startTime, endTime, guests }, id) {
  if (!selectableUnits(database, user).includes(unit)) throw new Error('請選擇申請單位');
  if (!findReviewer(database, unit)) throw new Error('此單位沒有可審查的主管，請洽系統管理者');
  const lot = findLot(database, lotId);
  if (!lot) throw new Error('請選擇停車場');
  if (!eventName) throw new Error('請填寫活動名稱');
  if (!eventDate || eventDate < earliestEventDate(database.holidays)) throw new Error('活動日期已超過申請期限');
  if (!startTime || !endTime || endTime <= startTime) throw new Error('活動時間不正確');
  if (!guests.length) throw new Error('請至少填寫一位貴賓');
  const cleanGuests = guests.map((guest, i) => {
    const [message] = Object.values(guestErrors(guest));
    if (message) throw new Error(`第 ${i + 1} 位貴賓：${message}`);
    const { name, phone, plate, startTime: from, endTime: to } = guest;
    return { name, phone, plate, startTime: from, endTime: to };
  });
  const blocked = blockedPlates(database, cleanGuests.map((guest) => guest.plate), eventDate);
  if (blocked.length) throw new Error(`${blocked.join('、')} 因違規紀錄無法申請`);
  const { limit, remaining } = usageOf(database, lot.id, eventDate, id);
  if (cleanGuests.length > remaining) {
    throw new Error(`${lot.name}當日上限 ${limit} 輛，僅剩 ${remaining} 個車位`);
  }
  return { unit, lotId: lot.id, eventName, eventDate, startTime, endTime, guests: cleanGuests };
}

function notifySubmitted(database, application, user) {
  const { id: applicationId, eventName } = application;
  addNotification(database, {
    userId: user.id,
    applicationId,
    event: 'submitted',
    message: `「${eventName}」已送出，待單位審查`,
  });
  const reviewerId = reviewerOf(database, application);
  // 由本人審查時，上面的通知已足夠
  if (reviewerId === user.id) return;
  addNotification(database, {
    userId: reviewerId,
    applicationId,
    event: 'received',
    message: `${user.name}送出「${eventName}」，待您審查`,
  });
}

/** 目前使用者自己的申請紀錄，依活動日期排序 */
export async function listMyApplications() {
  const user = await requireLogin();
  const database = readDatabase();
  return database.applications
    .filter((item) => item.applicantId === user.id)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.id - b.id)
    .map((item) => present(database, item, user));
}

/** 目前使用者可處理的案件，先送出的排在前面 */
export async function listPendingApplications() {
  const user = await requireLogin();
  const database = readDatabase();
  return database.applications
    .filter((item) => canReview(database, user, item))
    .sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt) || a.id - b.id)
    .map((item) => present(database, item, user));
}

/** 找不到或無權檢視時回傳 null */
export async function getApplication(id) {
  const user = await requireLogin();
  const database = readDatabase();
  const application = database.applications.find((item) => item.id === Number(id));
  return application && canView(database, user, application) ? present(database, application, user) : null;
}

/** 已走完所有程序的臨停案件，供每日一覽使用。只包含目前使用者可檢視的案件。 */
export async function listCompletedApplications() {
  const user = await requireLogin();
  const database = readDatabase();
  return database.applications
    .filter((item) => statusOf(item) === 'done' && canView(database, user, item))
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.startTime.localeCompare(b.startTime))
    .map((item) => present(database, item, user));
}

/** 案件中列入違規黑名單的車號，供審核時參考 */
export async function listBlockedGuests(id) {
  const user = await requireLogin();
  const database = readDatabase();
  const application = findApplication(database, id);
  assertReviewable(database, user, application, statusOf(application));
  return blockedPlates(database, application.guests.map((guest) => guest.plate), application.eventDate);
}

export async function createApplication(data) {
  const user = await requireLogin();
  await respond();
  const database = readDatabase();
  const application = {
    id: nextId(database.applications),
    applicantId: user.id,
    submittedAt: new Date().toISOString(),
    ...sanitize(database, user, data),
    state: 'active',
    progress: [todayIso()],
  };
  database.applications.push(application);
  notifySubmitted(database, application, user);
  addLog(database, user.id, '送出申請', describe(application));
  writeDatabase(database);
  return present(database, application, user);
}

/** 退件修正後重新送出，從單位審查重新開始 */
export async function resubmitApplication(id, data) {
  const user = await requireLogin();
  await respond();
  const database = readDatabase();
  const application = findApplication(database, id);
  if (!canEdit(user, application)) throw new Error('此申請目前無法修改');
  Object.assign(application, sanitize(database, user, data, id), {
    submittedAt: new Date().toISOString(),
    state: 'active',
    progress: [todayIso()],
  });
  delete application.closed;
  notifySubmitted(database, application, user);
  addLog(database, user.id, '重新送出申請', describe(application));
  writeDatabase(database);
  return present(database, application, user);
}

export async function cancelApplication(id) {
  const user = await requireLogin();
  await respond();
  const database = readDatabase();
  const application = findApplication(database, id);
  if (!canCancel(user, application)) throw new Error('此申請目前無法取消');
  application.state = 'cancelled';
  application.closed = { date: todayIso() };
  addLog(database, user.id, '取消申請', describe(application));
  writeDatabase(database);
}

/** 記錄單一車輛是否已建檔至車牌辨識系統 */
export async function setGuestRegistered(id, index, registered) {
  const user = await requireLogin();
  const database = readDatabase();
  const application = findApplication(database, id);
  assertReviewable(database, user, application, 'register');
  application.guests[index].registered = registered;
  writeDatabase(database);
}

/** 通過目前關卡。status 為審核者畫面上看到的狀態，避免重複處理。 */
export async function approveApplication(id, status) {
  const user = await requireLogin();
  await respond();
  const database = readDatabase();
  const application = findApplication(database, id);
  assertReviewable(database, user, application, status);
  if (status === 'register' && !application.guests.every((guest) => guest.registered)) {
    throw new Error('尚有車輛未完成建檔');
  }
  if (status === 'general') assertApprovable(database, application);
  application.progress.push(todayIso());
  addLog(database, user.id, PASSED_ACTION[status], describe(application));
  addNotification(database, {
    userId: application.applicantId,
    applicationId: application.id,
    event: 'approved',
    message: `「${application.eventName}」${PASSED_MESSAGE[status]}`,
  });
  writeDatabase(database);
}

/** 退件（state: returned）或駁回（state: rejected） */
export async function declineApplication(id, status, state, reason) {
  const user = await requireLogin();
  await respond();
  if (!['returned', 'rejected'].includes(state)) throw new Error('不支援的操作');
  if (!reason) throw new Error('請填寫理由');
  const database = readDatabase();
  const application = findApplication(database, id);
  assertReviewable(database, user, application, status);
  if (status === 'register') throw new Error('車牌建檔階段無法退件或駁回');
  application.state = state;
  application.closed = { date: todayIso(), reviewer: user.name, reason };
  addLog(database, user.id, state === 'returned' ? '退件' : '駁回', describe(application));
  addNotification(database, {
    userId: application.applicantId,
    applicationId: application.id,
    event: state,
    message:
      state === 'returned'
        ? `「${application.eventName}」已被退件，請修正後重新送出`
        : `「${application.eventName}」已被駁回`,
  });
  writeDatabase(database);
}
