// 模擬「違規黑名單」相關的後端 API。
import { isValidPlate, normalizePlate } from '../scripts/rules.js';
import { requireLogin, requireRole } from './auth.js';
import { addLog, nextId, readDatabase, writeDatabase } from './database.js';

const simplify = (plate) => normalizePlate(plate).replaceAll('-', '');

/** 活動日期當天仍在限制期間內的車號；endDate 為空字串代表無期限 */
export function blockedPlates(database, plates, eventDate) {
  return plates.filter((plate) =>
    database.blacklist.some(
      (item) => simplify(item.plate) === simplify(plate) && (!item.endDate || !eventDate || eventDate <= item.endDate),
    ),
  );
}

/** 申請時檢查車號，只回傳受限的車號，不提供違規原因 */
export async function findBlockedPlates(plates, eventDate) {
  await requireLogin();
  return blockedPlates(readDatabase(), plates, eventDate);
}

export async function listBlacklist() {
  await requireRole('general');
  return readDatabase().blacklist.sort((a, b) => b.createdDate.localeCompare(a.createdDate) || b.id - a.id);
}

export async function saveBlacklistItem({ id, plate: input, reason, createdDate, endDate }) {
  const user = await requireRole('general');
  const plate = normalizePlate(input);
  if (!isValidPlate(plate)) throw new Error('車號格式不正確，例如 ABC-1235、AB-1234');
  if (!reason || !createdDate) throw new Error('請填寫違規日期與原因');
  if (endDate && endDate < createdDate) throw new Error('限制期限不可早於違規日期');
  const database = readDatabase();
  if (database.blacklist.some((item) => item.id !== id && simplify(item.plate) === simplify(plate))) {
    throw new Error(`${plate} 已在黑名單中`);
  }
  const values = { plate, reason, createdDate, endDate: endDate || '' };
  const existing = database.blacklist.find((item) => item.id === id);
  if (existing) Object.assign(existing, values);
  else database.blacklist.push({ id: nextId(database.blacklist), ...values });
  addLog(database, user.id, existing ? '修改黑名單' : '新增黑名單', plate);
  writeDatabase(database);
}

export async function deleteBlacklistItem(id) {
  const user = await requireRole('general');
  const database = readDatabase();
  const item = database.blacklist.find((row) => row.id === id);
  if (!item) return;
  database.blacklist = database.blacklist.filter((row) => row !== item);
  addLog(database, user.id, '移除黑名單', item.plate);
  writeDatabase(database);
}
