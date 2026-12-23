// 模擬「停車場」相關的後端 API。每座停車場各有預設的每日車位上限。
import { requireRole } from './auth.js';
import { addLog, nextId, readDatabase, writeDatabase } from './database.js';

export const CAMPUSES = ['博愛', '天母'];

export const findLot = (database, id) => database.parkingLots.find((lot) => lot.id === Number(id));

export function assertLimit(limit) {
  if (!Number.isInteger(limit) || limit < 0 || limit > 999) throw new Error('上限須為 0 到 999 的整數');
}

/** 所有停車場，依校區排列；不需登入，對外首頁也會使用 */
export async function listParkingLots() {
  return readDatabase().parkingLots.sort(
    (a, b) => CAMPUSES.indexOf(a.campus) - CAMPUSES.indexOf(b.campus) || a.id - b.id,
  );
}

export async function saveParkingLot({ id, campus, name, limit }) {
  const user = await requireRole('general');
  if (!CAMPUSES.includes(campus)) throw new Error('請選擇校區');
  if (!name) throw new Error('請填寫停車場名稱');
  assertLimit(limit);
  const database = readDatabase();
  if (database.parkingLots.some((lot) => lot.id !== id && lot.campus === campus && lot.name === name)) {
    throw new Error(`${campus}校區已有「${name}」`);
  }
  const existing = findLot(database, id);
  if (existing && existing.campus !== campus && isUsed(database, id)) {
    throw new Error('此停車場已有申請紀錄，無法變更校區');
  }
  if (existing) Object.assign(existing, { campus, name, limit });
  else database.parkingLots.push({ id: nextId(database.parkingLots), campus, name, limit });
  addLog(database, user.id, existing ? '修改停車場' : '新增停車場', `${campus}校區${name}：每日 ${limit} 輛`);
  writeDatabase(database);
}

/** 已有申請紀錄的停車場不可刪除，避免舊案件失去停車地點 */
export async function deleteParkingLot(id) {
  const user = await requireRole('general');
  const database = readDatabase();
  const lot = findLot(database, id);
  if (!lot) return;
  if (isUsed(database, id)) throw new Error('此停車場已有申請紀錄，無法刪除。若要停止使用，請將每日上限設為 0');
  database.parkingLots = database.parkingLots.filter((row) => row !== lot);
  database.dayLimits = database.dayLimits.filter((item) => item.lotId !== lot.id);
  addLog(database, user.id, '刪除停車場', `${lot.campus}校區${lot.name}`);
  writeDatabase(database);
}

const isUsed = (database, id) => database.applications.some((item) => item.lotId === id);
