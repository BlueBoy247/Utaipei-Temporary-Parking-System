// 模擬「每日車位」相關的後端 API。上限以停車場為單位，可另外指定單日上限。
import { requireLogin, requireRole } from './auth.js';
import { addLog, readDatabase, writeDatabase } from './database.js';
import { assertLimit, findLot } from './parking-lots.js';

const findDayLimit = ({ dayLimits }, lotId, date) =>
  dayLimits.find((item) => item.lotId === lotId && item.date === date);

/** 進行中與已完成的案件都會占用車位；退件、駁回、取消後釋出 */
export function usageOf(database, lotId, date, exceptId) {
  const active = database.applications.filter(
    (item) =>
      item.state === 'active' && item.lotId === lotId && item.eventDate === date && item.id !== Number(exceptId),
  );
  const count = (items) => items.reduce((total, item) => total + item.guests.length, 0);
  const dayLimit = findDayLimit(database, lotId, date);
  const limit = dayLimit?.limit ?? findLot(database, lotId).limit;
  const applied = count(active);
  return {
    limit,
    applied,
    approved: count(active.filter((item) => item.progress.length >= 3)),
    remaining: Math.max(0, limit - applied),
    overridden: Boolean(dayLimit),
  };
}

/** 單日車位使用情形；exceptId 為修改中的案件，不計入已申請數量 */
export async function getUsage(lotId, date, exceptId) {
  await requireLogin();
  return usageOf(readDatabase(), lotId, date, exceptId);
}

/** limit 為 null 時恢復停車場的預設上限 */
export async function saveDayLimit(lotId, date, limit) {
  const user = await requireRole('general');
  if (limit !== null) assertLimit(limit);
  const database = readDatabase();
  const lot = findLot(database, lotId);
  database.dayLimits = database.dayLimits.filter((item) => item !== findDayLimit(database, lotId, date));
  if (limit !== null) database.dayLimits.push({ lotId, date, limit });
  addLog(database, user.id, '修改單日上限', `${date} ${lot.name}：${limit ?? '恢復預設'}`);
  writeDatabase(database);
}
