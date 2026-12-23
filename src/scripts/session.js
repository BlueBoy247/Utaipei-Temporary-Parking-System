// 需登入頁面的入口檢查
import { getCurrentUser } from '../mock/auth.js';
import { goWithMessage } from './feedback.js';
import { siteUrl } from './utils.js';

// 由瀏覽器「上一頁」還原的頁面重新載入，避免登出後仍看得到舊內容
addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});

/** 未登入時導向登入頁，登入後再回到原本的頁面 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (user) return user;
  const next = location.href.slice(siteUrl().length);
  location.replace(siteUrl(`login/?next=${encodeURIComponent(next)}`));
  return new Promise(() => {}); // 等待跳轉，不再執行後續程式
}

/** 管理頁面：角色不符時回到申請總覽 */
export async function requirePageRole(role) {
  const user = await requireUser();
  if (user.role === role) return user;
  goWithMessage(siteUrl('dashboard/'), '您沒有檢視此頁面的權限', 'error');
  return new Promise(() => {});
}

/** 登入後的去向；只接受站內網址，避免被導向外部網站 */
export function destinationAfterLogin() {
  const next = new URLSearchParams(location.search).get('next');
  if (next) {
    const url = new URL(next, siteUrl());
    if (url.href.startsWith(siteUrl())) return url.href;
  }
  return siteUrl('dashboard/');
}
