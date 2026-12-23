// <application-table mode="view|review" label="標題">：申請列表，可依狀態篩選。設定 applications 屬性以顯示。
// 元素內原有的內容（例如新增按鈕）會放在標題旁。
import './page-control.js';
import { REVIEW_ACTION, STATUS_TEXT, STEPS } from '../scripts/status.js';
import { escapeHtml, formatDate, siteUrl } from '../scripts/utils.js';

const PAGE_SIZE = 4;
// 結案的案件不會出現在待處理清單，因此只列出可能的狀態
const REVIEW_FILTERS = ['unit', 'general', 'register'];
const VIEW_FILTERS = [...REVIEW_FILTERS, 'returned', 'done', 'rejected', 'cancelled'];

class ApplicationTable extends HTMLElement {
  #applications = [];
  #visible = [];

  connectedCallback() {
    const statusLabel = this.isReview ? '處理狀態' : '申請狀態';
    this.columns = ['停車校區', '活動名稱', '活動日期', '貴賓人數', statusLabel, '操作'];
    const label = escapeHtml(this.getAttribute('label') ?? '');
    const extras = [...this.children];
    this.innerHTML = `
      <div class="section-head">
        <h2 class="section-title">${label}</h2>
        <span class="select">
          <select aria-label="依狀態篩選${label}"></select>
          <span class="icon icon--down"></span>
        </span>
      </div>
      <div class="table-card">
        <table class="table application-table" aria-label="${label}">
          <thead><tr>${this.columns.map((name) => `<th scope="col">${name}</th>`).join('')}</tr></thead>
          <tbody></tbody>
        </table>
        <page-control></page-control>
      </div>`;
    this.querySelector('.section-title').after(...extras);
    this.filterSelect = this.querySelector('.section-head select');
    this.filterSelect.addEventListener('change', () => this.filter(this.filterSelect.value));
    this.pager = this.querySelector('page-control');
    this.pager.addEventListener('page-change', (event) => this.render(event.detail));
  }

  get isReview() {
    return this.getAttribute('mode') === 'review';
  }

  set applications(value) {
    this.#applications = value;
    this.renderOptions();
    this.filter('');
  }

  /** 篩選選項附上案件數，不必逐一切換就能得知各狀態的數量 */
  renderOptions() {
    const options = ['', ...(this.isReview ? REVIEW_FILTERS : VIEW_FILTERS)].map((status) => {
      const count = this.#applications.filter((item) => !status || item.status === status).length;
      return new Option(`${STATUS_TEXT[status] ?? '全部'}（${count}）`, status);
    });
    this.filterSelect.replaceChildren(...options);
    this.querySelector('.section-head .select').hidden = !this.#applications.length;
  }

  /** status 為空字串時顯示全部 */
  filter(status) {
    this.#visible = this.#applications.filter((item) => !status || item.status === status);
    this.render(1);
  }

  render(page) {
    const total = Math.max(1, Math.ceil(this.#visible.length / PAGE_SIZE));
    const start = (page - 1) * PAGE_SIZE;
    this.querySelector('tbody').innerHTML =
      this.#visible
        .slice(start, start + PAGE_SIZE)
        .map((item) => this.row(item))
        .join('') || `<tr><td class="table__empty" colspan="6">${this.emptyText}</td></tr>`;
    this.pager.update(page, total);
    this.pager.hidden = total === 1;
  }

  get emptyText() {
    if (this.#applications.length) return '沒有符合條件的案件';
    return this.isReview ? '目前沒有待處理的案件' : '尚無申請紀錄，點選「＋新增」即可送出第一筆申請';
  }

  /** 以四段短線呈現四個關卡的進度 */
  stepsHtml({ progress, status }) {
    const steps = STEPS.map((_, i) => `<i class="${i < progress.length ? 'mini-steps__done' : ''}"></i>`).join('');
    return `<span class="mini-steps mini-steps--${status}" aria-hidden="true">${steps}</span>`;
  }

  row(item) {
    const action = this.isReview ? REVIEW_ACTION[item.status] : '查看';
    const href = siteUrl(`${this.isReview ? 'review' : 'view'}/?id=${item.id}`);
    const cells = [
      item.eventName,
      formatDate(item.eventDate),
      item.guests.length,
    ];
    return `
      <tr>
        <td data-label="停車校區">${item.lot.campus}<span class="table__sub">${escapeHtml(item.lot.name)}</span></td>
        ${cells.map((cell, i) => `<td data-label="${this.columns[i + 1]}">${escapeHtml(cell)}</td>`).join('')}
        <td data-label="${this.columns[4]}"><span class="status status--${item.status}">${STATUS_TEXT[item.status]}</span>${this.stepsHtml(item)}</td>
        <td data-label="操作"><a href="${href}" aria-label="${action}：${escapeHtml(item.eventName)}">${action}</a></td>
      </tr>`;
  }
}

customElements.define('application-table', ApplicationTable);
