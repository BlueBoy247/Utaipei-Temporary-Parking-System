// 模擬「帳號與單位」相關的後端 API。
import { newUser, normalizeAccount, requireLogin, requireRole, roleOf } from './auth.js';
import { addLog, readDatabase, writeDatabase } from './database.js';
import { selectableUnits } from './units.js';

/** 目前使用者申請時可選擇的單位 */
export async function listMyUnits() {
  const user = await requireLogin();
  return selectableUnits(readDatabase(), user);
}

export async function listAccounts() {
  await requireRole('admin');
  return readDatabase().users.map((user) => ({ ...user, role: roleOf(user.id) }));
}

export async function listUnits() {
  await requireRole('admin');
  return readDatabase().units;
}

export async function saveAccount({ id: account, name, email, units, suspended }, isNew) {
  const admin = await requireRole('admin');
  const id = normalizeAccount(account);
  if (!id || !name || !email) throw new Error('請填寫帳號、姓名與 Email');
  if (suspended && id === admin.id) throw new Error('無法停用自己的帳號');
  const database = readDatabase();
  let user = database.users.find((item) => item.id === id);
  if (isNew && user) throw new Error(`帳號 ${id} 已存在`);
  if (!isNew && !user) throw new Error('找不到此帳號');
  if (units.some((name) => !database.units.some((unit) => unit.name === name))) throw new Error('所屬單位不存在');
  if (isNew) {
    user = newUser(id);
    database.users.push(user);
  }
  const statusChanged = !isNew && user.suspended !== Boolean(suspended);
  Object.assign(user, { name, email, units, suspended: Boolean(suspended) });
  addLog(database, admin.id, isNew ? '新增帳號' : '修改帳號', `${name}（${id}）`);
  if (statusChanged) addLog(database, admin.id, suspended ? '停用帳號' : '啟用帳號', `${name}（${id}）`);
  writeDatabase(database);
}

/** 單位名稱會記錄在申請單上，因此建立後不可更名 */
export async function saveUnit({ name, managerId, parent }, isNew) {
  const admin = await requireRole('admin');
  if (!name) throw new Error('請填寫單位名稱');
  const database = readDatabase();
  const { units, users } = database;
  let unit = units.find((item) => item.name === name);
  if (isNew && unit) throw new Error(`「${name}」已存在`);
  if (!isNew && !unit) throw new Error('找不到此單位');
  if (managerId && !users.some((user) => user.id === managerId)) throw new Error('找不到主管帳號');
  for (let current = parent; current; current = units.find((item) => item.name === current)?.parent) {
    if (current === name) throw new Error('上級單位不可設為自己或下級單位');
  }
  if (isNew) {
    unit = { name };
    units.push(unit);
  }
  Object.assign(unit, { managerId, parent });
  addLog(database, admin.id, isNew ? '新增單位' : '修改單位', `${name}，主管：${managerId || '未設定'}`);
  writeDatabase(database);
}

export async function deleteUnit(name) {
  const admin = await requireRole('admin');
  const database = readDatabase();
  if (database.units.some((unit) => unit.parent === name)) throw new Error('仍有下級單位，無法刪除');
  if (database.users.some((user) => user.units.includes(name))) throw new Error('仍有帳號隸屬此單位，無法刪除');
  if (database.applications.some((item) => item.unit === name)) throw new Error('已有此單位的申請紀錄，無法刪除');
  database.units = database.units.filter((unit) => unit.name !== name);
  addLog(database, admin.id, '刪除單位', name);
  writeDatabase(database);
}
