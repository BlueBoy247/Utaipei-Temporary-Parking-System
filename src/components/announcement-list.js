// <announcement-list [compact]>：公開中的公告，點擊後以視窗顯示內容。
// compact：只以一列顯示。有多則置頂公告時輪播，否則顯示最優先的一則，沒有公告時不顯示。
import { listPublishedAnnouncements } from '../mock/announcements.js';
import { escapeHtml, formatDate } from '../scripts/utils.js';

const ROTATE_INTERVAL = 3000;

class AnnouncementList extends HTMLElement {
  async connectedCallback() {
    const items = await listPublishedAnnouncements();
    this.innerHTML = `
      ${this.hasAttribute('compact') ? this.barHtml(items) : this.listHtml(items)}
      <dialog class="dialog" aria-labelledby="announcement-title">
        <h2 class="dialog__title" id="announcement-title"></h2>
        <p class="dialog__meta"></p>
        <p class="dialog__text"></p>
        <div class="dialog__actions"><button type="button" class="button button--primary" data-close>關閉</button></div>
      </dialog>`;
    const dialog = this.querySelector('dialog');
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    for (const button of this.querySelectorAll('[data-id]')) {
      button.addEventListener('click', () => {
        const { title, content, startDate } = items.find((item) => item.id === Number(button.dataset.id));
        dialog.querySelector('.dialog__title').textContent = title;
        dialog.querySelector('.dialog__meta').textContent = `發布日期：${formatDate(startDate)}`;
        dialog.querySelector('.dialog__text').textContent = content;
        dialog.showModal();
      });
    }
    const bar = this.querySelector('.announcement-bar');
    if (bar?.querySelectorAll('button').length > 1) this.rotate(bar, dialog);
  }

  barHtml(items) {
    if (!items.length) return '';
    const pinned = items.filter((item) => item.pinned);
    return `
      <div class="announcement-bar">
        <span class="icon icon--announcement"></span>
        ${(pinned.length ? pinned : items.slice(0, 1))
          .map(
            ({ id, title, startDate }, index) => `
              <button type="button" data-id="${id}" ${index ? '' : 'class="is-current"'}>
                <span class="visually-hidden">公告：</span>
                <span class="announcement-bar__title">${escapeHtml(title)}</span>
                <time>${formatDate(startDate)}</time>
              </button>`,
          )
          .join('')}
      </div>`;
  }

  /** 每則停留 3 秒。滑鼠移入、鍵盤聚焦、開啟公告視窗或切換到其他分頁時暫停，恢復後重新計時 */
  rotate(bar, dialog) {
    const buttons = [...bar.querySelectorAll('button')];
    let current = 0;
    let hovered = false;
    let timer;
    const schedule = () => {
      clearTimeout(timer);
      if (hovered || dialog.open || document.hidden || bar.querySelector(':focus-visible')) return;
      timer = setTimeout(() => {
        buttons[current].classList.remove('is-current');
        current = (current + 1) % buttons.length;
        buttons[current].classList.add('is-current');
        schedule();
      }, ROTATE_INTERVAL);
    };
    // 觸控裝置沒有「移出」，因此只處理滑鼠
    const onHover = ({ type, pointerType }) => {
      if (pointerType !== 'mouse') return;
      hovered = type === 'pointerenter';
      schedule();
    };
    bar.addEventListener('pointerenter', onHover);
    bar.addEventListener('pointerleave', onHover);
    bar.addEventListener('focusin', schedule);
    bar.addEventListener('focusout', schedule);
    bar.addEventListener('click', schedule);
    dialog.addEventListener('close', schedule);
    document.addEventListener('visibilitychange', schedule);
    schedule();
  }

  listHtml(items) {
    if (!items.length) return '<p class="announcement-list__empty">目前沒有公告</p>';
    return `
      <ul class="announcement-list">
        ${items
          .map(
            ({ id, title, startDate, pinned }) => `
              <li><button type="button" data-id="${id}">
                <time>${formatDate(startDate)}</time>
                <span class="announcement-list__title">${pinned ? '<strong>［置頂］</strong>' : ''}${escapeHtml(title)}</span>
              </button></li>`,
          )
          .join('')}
      </ul>`;
  }
}

customElements.define('announcement-list', AnnouncementList);
