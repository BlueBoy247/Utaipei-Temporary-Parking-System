// 以 localStorage 模擬資料庫。清除 parking.db 即可還原初始資料。
import { holidays } from './holidays.js';
import * as seed from './seed.js';

const KEY = 'parking.db';
// 資料結構或初始資料改變時加 1，瀏覽器中的舊資料會改用新的初始資料
const VERSION = 4;
const LOG_LIMIT = 1000;

const initialDatabase = () => structuredClone({ ...seed, holidays, logs: [], version: VERSION });

/** 修改回傳的物件後，須呼叫 writeDatabase 才會儲存 */
export function readDatabase() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (stored?.version === VERSION) return stored;
  } catch {
    // 內容毀損時改用初始資料
  }
  return initialDatabase();
}

export function writeDatabase(database) {
  localStorage.setItem(KEY, JSON.stringify(database));
}

export const nextId = (rows) => Math.max(0, ...rows.map((row) => row.id)) + 1;

/** 在 database 中加入一筆系統日誌（由呼叫端負責儲存） */
export function addLog(database, userId, action, target = '') {
  database.logs.push({ id: nextId(database.logs), time: new Date().toISOString(), userId, action, target });
  database.logs = database.logs.slice(-LOG_LIMIT);
}
