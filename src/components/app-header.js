// <app-header>：導覽列。依登入狀態與角色顯示導覽連結；空間不足時連結收進使用者選單。
import './notification-bell.js';
import { getCurrentUser, logout } from '../mock/auth.js';
import { showPendingMessage } from '../scripts/feedback.js';
import { ROLE_TEXT } from '../scripts/status.js';
import { escapeHtml, siteUrl } from '../scripts/utils.js';

const COMMON_LINKS = [
  ['dashboard/', '申請總覽'],
  ['apply/', '新增申請'],
];
const ROLE_LINKS = {
  general: [
    ['manage/capacity/', '停車場管理'],
    ['manage/blacklist/', '違規黑名單'],
    ['manage/announcements/', '公告管理'],
  ],
  admin: [
    ['manage/accounts/', '帳號與單位'],
    ['manage/holidays/', '行事曆管理'],
    ['manage/logs/', '系統日誌'],
  ],
};
const GUEST_LINKS = [
  ['#announcements', '最新公告'],
  ['#flow', '申請流程'],
  ['#parking', '停車資訊'],
  ['#notice', '注意事項'],
];

class AppHeader extends HTMLElement {
  async connectedCallback() {
    const user = await getCurrentUser();
    const isOn = (path) => location.href.split(/[?#]/)[0].startsWith(siteUrl(path));
    const links = user ? [...COMMON_LINKS, ...(ROLE_LINKS[user.role] ?? [])] : isOn('login/') ? [] : GUEST_LINKS;
    const linksHtml = links
      .map(([path, label]) => {
        const current = !path.startsWith('#') && isOn(path);
        return `<a href="${siteUrl(path)}"${current ? ' aria-current="page"' : ''}>${label}</a>`;
      })
      .join('');

    this.innerHTML = `
      <header class="app-header">
        <a class="app-header__brand" href="${siteUrl(user ? 'dashboard/' : '')}">
          <img src="${siteUrl('assets/icon-light.png')}" alt="">
          <span>臺北市立大學<br>臨時停車申請系統</span>
        </a>
        <nav class="app-header__nav" aria-label="主選單">${linksHtml}</nav>
        <div class="app-header__end">
          ${user ? this.profileHtml(user, linksHtml) : ''}
          ${user || isOn('login/') ? '' : `<a class="app-header__login" href="${siteUrl('login/')}">登入</a>`}
        </div>
      </header>`;
    if (user) this.setUpMenus();
    showPendingMessage();
  }

  profileHtml(user, linksHtml) {
    return `
      <notification-bell></notification-bell>
      <div class="app-header__profile">
        <button type="button" class="app-header__toggle" aria-expanded="false" aria-controls="user-menu">
          <img class="app-header__avatar" src="${siteUrl(user.avatar)}" alt="">
          <span class="app-header__name">${escapeHtml(user.name)}</span>
          <span class="icon icon--down"></span>
        </button>
        <div class="popover app-header__menu" id="user-menu">
          <p class="app-header__account">${escapeHtml(user.name)}<span>${ROLE_TEXT[user.role]}</span></p>
          ${linksHtml}
          <button type="button" class="app-header__logout">登出系統</button>
        </div>
      </div>`;
  }

  setUpMenus() {
    // 同一時間只開啟一個選單；點擊外部或按 Esc 關閉
    const setOpen = (target) => {
      for (const button of this.querySelectorAll('[aria-expanded]')) {
        button.setAttribute('aria-expanded', String(button === target));
      }
    };
    document.addEventListener('click', (event) => {
      const button = this.contains(event.target) && event.target.closest('[aria-expanded]');
      if (button) setOpen(button.getAttribute('aria-expanded') === 'true' ? null : button);
      else if (!event.target.closest('.popover')) setOpen(null);
    });
    this.addEventListener('keydown', (event) => {
      const opened = this.querySelector('[aria-expanded="true"]');
      if (event.key !== 'Escape' || !opened) return;
      setOpen(null);
      opened.focus();
    });
    this.querySelector('.app-header__logout').addEventListener('click', async () => {
      await logout();
      location.href = siteUrl('login/');
    });
  }
}

customElements.define('app-header', AppHeader);
