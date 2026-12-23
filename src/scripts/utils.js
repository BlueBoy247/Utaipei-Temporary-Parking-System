// 網站根目錄，讓元件在任何一層頁面、部署在任何子路徑下都能取得正確網址。
const ROOT = new URL('../', import.meta.url);

export const siteUrl = (path = '') => new URL(path, ROOT).href;

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** 將使用者輸入的內容插入 HTML 前，務必先跳脫 */
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** 2026-10-08 → 2026/10/08 */
export const formatDate = (iso) => iso.replaceAll('-', '/');

/** 2026-10-08 → 2026 年 10 月 08 日 */
export function formatLongDate(iso) {
  const [year, month, day] = iso.split('-');
  return `${year} 年 ${month} 月 ${day} 日`;
}

export function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export const todayIso = () => toIsoDate(new Date());

/** 2026-10-08 → 四 */
export function weekday(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return '日一二三四五六'[new Date(year, month - 1, day).getDay()];
}
