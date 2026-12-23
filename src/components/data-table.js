// <data-table label="表格名稱">：管理頁面共用的列表，含分頁。
// 先呼叫 configure({ columns, pageSize, empty })，再設定 rows。
// columns：[{ label, className, cell: (item) => HTML }]；cell 須自行跳脫使用者輸入的內容。
// 儲存格中有 data-action 的按鈕被點擊時，發出 row-action 事件（detail: { action, item }）。
import './page-control.js';
import { escapeHtml } from '../scripts/utils.js';

class DataTable extends HTMLElement {
  #rows = [];

  configure({ columns, pageSize = 10, empty = '目前沒有資料' }) {
    Object.assign(this, { columns, pageSize, empty });
    this.innerHTML = `
      <div class="table-card">
        <table class="table" aria-label="${escapeHtml(this.getAttribute('label') ?? '')}">
          <thead><tr>
            ${columns.map(({ label, className = '' }) => `<th scope="col" class="${className}">${label}</th>`).join('')}
          </tr></thead>
          <tbody></tbody>
        </table>
        <page-control></page-control>
      </div>`;
    this.pager = this.querySelector('page-control');
    this.pager.addEventListener('page-change', (event) => this.render(event.detail));
    this.querySelector('tbody').addEventListener('click', ({ target }) => {
      const button = target.closest('[data-action]');
      if (!button) return;
      const item = this.#rows[Number(button.closest('tr').dataset.index)];
      this.dispatchEvent(new CustomEvent('row-action', { detail: { action: button.dataset.action, item } }));
    });
  }

  /** 更新內容時盡量停留在目前頁數 */
  set rows(rows) {
    this.#rows = rows;
    this.render(this.pager.page ?? 1);
  }

  render(requestedPage) {
    const total = Math.max(1, Math.ceil(this.#rows.length / this.pageSize));
    const page = Math.min(requestedPage, total);
    const start = (page - 1) * this.pageSize;
    this.querySelector('tbody').innerHTML =
      this.#rows
        .slice(start, start + this.pageSize)
        .map(
          (item, i) => `
            <tr data-index="${start + i}">
              ${this.columns.map(({ label, cell }) => `<td data-label="${label}">${cell(item)}</td>`).join('')}
            </tr>`,
        )
        .join('') || `<tr><td class="table__empty" colspan="${this.columns.length}">${this.empty}</td></tr>`;
    this.pager.update(page, total);
    this.pager.hidden = total === 1;
  }
}

customElements.define('data-table', DataTable);

/** 列表中的「編輯／刪除」按鈕，name 用於螢幕閱讀器 */
export const editButtons = (name, deleteText = '刪除') => `
  <span class="table__actions">
    <button type="button" class="text-button" data-action="edit" aria-label="編輯：${escapeHtml(name)}">編輯</button>
    <button type="button" class="text-button text-button--danger" data-action="delete" aria-label="${deleteText}：${escapeHtml(name)}">${deleteText}</button>
  </span>`;
