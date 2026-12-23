// 模擬「系統日誌」的後端 API。
import { requireRole } from './auth.js';
import { readDatabase } from './database.js';

/** 由新到舊 */
export async function listLogs() {
  await requireRole('admin');
  const { logs, users } = readDatabase();
  return logs
    .map((log) => ({ ...log, userName: users.find((user) => user.id === log.userId)?.name ?? log.userId }))
    .reverse();
}
