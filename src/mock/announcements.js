// 模擬「公告」相關的後端 API。
import { todayIso } from '../scripts/utils.js';
import { requireRole } from './auth.js';
import { addLog, nextId, readDatabase, writeDatabase } from './database.js';

const byNewest = (a, b) => b.pinned - a.pinned || b.startDate.localeCompare(a.startDate) || b.id - a.id;

/** 目前公開中的公告，不需登入 */
export async function listPublishedAnnouncements() {
  const today = todayIso();
  return readDatabase()
    .announcements.filter((item) => item.startDate <= today && (!item.endDate || today <= item.endDate))
    .sort(byNewest);
}

export async function listAnnouncements() {
  await requireRole('general');
  return readDatabase().announcements.sort(byNewest);
}

export async function saveAnnouncement({ id, title, content, startDate, endDate, pinned }) {
  const user = await requireRole('general');
  if (!title || !content || !startDate) throw new Error('請填寫標題、內容與發布日期');
  if (endDate && endDate < startDate) throw new Error('下架日期不可早於發布日期');
  const database = readDatabase();
  const values = { title, content, startDate, endDate: endDate || '', pinned: Boolean(pinned) };
  const existing = database.announcements.find((item) => item.id === id);
  if (existing) Object.assign(existing, values);
  else database.announcements.push({ id: nextId(database.announcements), ...values });
  addLog(database, user.id, existing ? '修改公告' : '新增公告', title);
  writeDatabase(database);
}

export async function deleteAnnouncement(id) {
  const user = await requireRole('general');
  const database = readDatabase();
  const item = database.announcements.find((row) => row.id === id);
  if (!item) return;
  database.announcements = database.announcements.filter((row) => row !== item);
  addLog(database, user.id, '刪除公告', item.title);
  writeDatabase(database);
}
