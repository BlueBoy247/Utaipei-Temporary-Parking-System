// 模擬「行事曆」相關的後端 API：放假日與補行上班日，用於計算申請期限。
import { requireRole } from './auth.js';
import { addLog, readDatabase, writeDatabase } from './database.js';
import { connect } from './network.js';

const byDate = (a, b) => a.date.localeCompare(b.date);

/** [{ date, type: 'holiday' | 'workday', name }]，不需登入 */
export async function listHolidays() {
  await connect();
  return readDatabase().holidays.sort(byDate);
}

/** originalDate 為修改前的日期，新增時不需提供 */
export async function saveHoliday({ date, type, name }, originalDate) {
  const user = await requireRole('admin');
  if (!date || !name || !['holiday', 'workday'].includes(type)) throw new Error('請填寫日期、類型與名稱');
  const database = readDatabase();
  if (date !== originalDate && database.holidays.some((item) => item.date === date)) {
    throw new Error(`${date} 已有設定`);
  }
  database.holidays = database.holidays.filter((item) => item.date !== originalDate);
  database.holidays.push({ date, type, name });
  addLog(database, user.id, originalDate ? '修改行事曆' : '新增行事曆', `${date} ${name}`);
  writeDatabase(database);
}

export async function deleteHoliday(date) {
  const user = await requireRole('admin');
  const database = readDatabase();
  const item = database.holidays.find((row) => row.date === date);
  if (!item) return;
  database.holidays = database.holidays.filter((row) => row !== item);
  addLog(database, user.id, '刪除行事曆', `${date} ${item.name}`);
  writeDatabase(database);
}

/** 匯入的年度會整年取代 */
export async function importHolidays({ years, days }) {
  const user = await requireRole('admin');
  const database = readDatabase();
  database.holidays = [...database.holidays.filter((item) => !years.includes(item.date.slice(0, 4))), ...days];
  addLog(database, user.id, '匯入行事曆', `${years.join('、')} 年，共 ${days.length} 筆`);
  writeDatabase(database);
}
