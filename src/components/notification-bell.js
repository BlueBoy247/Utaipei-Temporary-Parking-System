// <notification-bell>：通知鈴鐺與通知清單。點擊通知後標示為已讀，並前往該案件。
import { listNotifications, markNotificationRead } from '../mock/notifications.js';
import { escapeHtml, formatDate, siteUrl, toIsoDate } from '../scripts/utils.js';

class NotificationBell extends HTMLElement {
  async connectedCallback() {
    this.innerHTML = `
      <button type="button" class="bell" aria-expanded="false" aria-controls="notification-list">
        <span class="icon icon--bell"></span><span class="visually-hidden">通知</span>
        <span class="bell__badge" hidden></span>
      </button>
      <div class="popover notifications" id="notification-list">
        <h2 class="notifications__title">通知</h2>
        <ul></ul>
      </div>`;
    this.querySelector('ul').addEventListener('click', async (event) => {
      const link = event.target.closest('a');
      if (!link) return;
      event.preventDefault();
      await markNotificationRead(Number(link.dataset.id));
      location.href = link.href;
    });
    await this.refresh();
  }

  async refresh() {
    const notifications = await listNotifications();
    const unread = notifications.filter((item) => !item.read).length;
    const badge = this.querySelector('.bell__badge');
    badge.hidden = !unread;
    badge.textContent = unread > 99 ? '99+' : unread;
    badge.setAttribute('aria-label', `${unread} 則未讀`);
    this.querySelector('ul').innerHTML = notifications.length
      ? notifications.map((item) => this.itemHtml(item)).join('')
      : '<li class="notifications__empty">目前沒有通知</li>';
  }

  itemHtml({ id, applicationId, event, message, createdAt, read }) {
    const page = event === 'received' ? 'review' : 'view';
    return `
      <li>
        <a class="notifications__item${read ? '' : ' notifications__item--unread'}" data-id="${id}"
          href="${siteUrl(`${page}/?id=${applicationId}`)}">
          <span>${read ? '' : '<span class="visually-hidden">未讀：</span>'}${escapeHtml(message)}</span>
          <time>${formatDate(toIsoDate(new Date(createdAt)))}</time>
        </a>
      </li>`;
  }
}

customElements.define('notification-bell', NotificationBell);
