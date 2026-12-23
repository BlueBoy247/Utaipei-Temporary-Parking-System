// 模擬登入驗證與權限。登入狀態存於 localStorage 的 parking.session。
import { addLog, readDatabase, writeDatabase } from './database.js';
import { connect, respond } from './network.js';

const KEY = 'parking.session';

/** 角色由帳號決定：admin 為系統管理者、general 為總務處人員，其餘皆為一般使用者 */
export const roleOf = (account) => (['admin', 'general'].includes(account) ? account : 'user');

export const normalizeAccount = (account) => account.normalize('NFKC').trim().toLowerCase();

export function newUser(account) {
  return {
    id: account,
    name: account,
    email: account.includes('@') ? account : `${account}@go.utaipei.edu.tw`,
    units: [],
    avatar: 'assets/avatar-default.svg',
    suspended: false,
  };
}

function toPublic(database, user) {
  const role = roleOf(user.id);
  return {
    ...user,
    role,
    // 單位主管或總務處人員才有待處理案件
    isReviewer: role === 'general' || database.units.some((unit) => unit.managerId === user.id),
  };
}

/** 未登入或帳號已停用時回傳 null */
export async function getCurrentUser() {
  const database = readDatabase();
  const user = database.users.find((item) => item.id === localStorage.getItem(KEY));
  return user && !user.suspended ? toPublic(database, user) : null;
}

/** 示範專用：登入頁的快速登入清單，包含各單位主管、總務處人員與系統管理者 */
export async function listDemoAccounts() {
  const { units, users } = readDatabase();
  const labels = new Map();
  for (const { name, managerId } of units) {
    if (roleOf(managerId) !== 'user') continue;
    labels.set(managerId, labels.has(managerId) ? `${labels.get(managerId)}、${name}` : name);
  }
  return [
    ...[...labels].map(([id, names]) => ({ id, label: `${names}主管` })),
    { id: 'general', label: '總務處人員' },
    { id: 'admin', label: '系統管理者' },
  ].filter(({ id }) => users.some((user) => user.id === id && !user.suspended));
}

/** 示範系統：任意帳號與密碼皆可登入，第一次登入時自動建立帳號 */
export async function login(account, password) {
  const id = normalizeAccount(account);
  if (!id || !password) throw new Error('請輸入帳號與密碼');
  await respond();
  const database = readDatabase();
  let user = database.users.find((item) => item.id === id);
  if (user?.suspended) {
    addLog(database, id, '登入失敗', '帳號已停用');
    writeDatabase(database);
    throw new Error('此帳號已停用，請洽系統管理者');
  }
  if (!user) {
    user = newUser(id);
    database.users.push(user);
  }
  addLog(database, id, '登入');
  writeDatabase(database);
  localStorage.setItem(KEY, id);
  return toPublic(database, user);
}

export async function logout() {
  const user = await getCurrentUser();
  localStorage.removeItem(KEY);
  if (!user) return;
  const database = readDatabase();
  addLog(database, user.id, '登出');
  writeDatabase(database);
}

export async function requireLogin() {
  await connect();
  const user = await getCurrentUser();
  if (!user) throw new Error('請先登入');
  return user;
}

export async function requireRole(role) {
  const user = await requireLogin();
  if (user.role !== role) throw new Error('您沒有執行此操作的權限');
  return user;
}
