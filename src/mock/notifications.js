// 模擬「通知」相關的後端 API。
import { getCurrentUser } from './auth.js';
import { nextId, readDatabase, writeDatabase } from './database.js';

/** 供其他模擬 API 使用：在 database 中加入一則通知（由呼叫端負責儲存） */
export function addNotification(database, { userId, applicationId, event, message }) {
  database.notifications.push({
    id: nextId(database.notifications),
    userId,
    applicationId,
    event,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  });
}

/** 目前使用者的通知，由新到舊 */
export async function listNotifications() {
  const user = await getCurrentUser();
  return readDatabase()
    .notifications.filter((item) => item.userId === user?.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id);
}

export async function markNotificationRead(id) {
  const user = await getCurrentUser();
  const database = readDatabase();
  const notification = database.notifications.find((item) => item.id === id && item.userId === user?.id);
  if (!notification) return;
  notification.read = true;
  writeDatabase(database);
}
