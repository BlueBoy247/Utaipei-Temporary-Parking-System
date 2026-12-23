// <guest-table [editable]>：貴賓名單，設定 guests 屬性以顯示。
// editable：可編輯、新增、刪除、批次匯入與批次設定時間。
// blocked 屬性：列入違規黑名單的車號，會標示為錯誤。名單變動時發出 guests-change 事件。
// registering 屬性：顯示建檔勾選框，變更時發出 register-change 事件。
import './guest-import-dialog.js';
import './picker-field.js';
import { showToast } from '../scripts/feedback.js';
import { formatPhone, guestErrors, normalizePlate } from '../scripts/rules.js';
import { escapeHtml } from '../scripts/utils.js';

const TEXT_FIELDS = [
  { key: 'name', label: '貴賓姓名', type: 'text' },
  { key: 'phone', label: '貴賓手機號碼', type: 'tel' },
  { key: 'plate', label: '貴賓車輛車號', type: 'text' },
];
const KEYS = ['name', 'phone', 'plate', 'startTime', 'endTime'];

class GuestTable extends HTMLElement {
  registering = false;
  #blocked = [];
  #defaultTimes = {};

  get editable() {
    return this.hasAttribute('editable');
  }

  get guests() {
    return [...this.body.rows].map((row) => this.readRow(row));
  }

  set guests(guests) {
    this.render();
    guests.forEach((guest) => this.addRow(guest));
  }

  /** 預設的入校時間；尚未填寫或仍為舊預設值的貴賓會一併更新 */
  set defaultTimes(times) {
    const previous = this.#defaultTimes;
    this.#defaultTimes = times;
    this.applyTimes(times, (value, key) => !value || value === previous[key]);
  }

  set blocked(plates) {
    this.#blocked = plates;
    for (const row of this.body.rows) this.validateRow(row);
  }

  notifyChange() {
    this.dispatchEvent(new CustomEvent('guests-change'));
  }

  render() {
    const actionLabel = this.registering ? '建檔' : '操作';
    const labels = ['序號', ...TEXT_FIELDS.map((field) => field.label), '入校起迄時間'];
    const hasAction = this.editable || this.registering;
    this.innerHTML = `
      <div class="card guest-card">
        ${this.editable ? this.toolbarHtml() : ''}
        <table class="table guest-table" aria-label="貴賓名單">
          <thead><tr>
            ${labels.map((label) => `<th scope="col">${label}</th>`).join('')}
            ${hasAction ? `<th scope="col">${actionLabel}</th>` : ''}
          </tr></thead>
          <tbody></tbody>
        </table>
        ${this.editable ? '<button type="button" class="guest-card__add">＋ 新增一位貴賓</button>' : ''}
      </div>
      ${this.editable ? '<guest-import-dialog></guest-import-dialog>' : ''}`;
    this.body = this.querySelector('tbody');
    if (this.editable) this.setUpEditing();
    if (this.registering) {
      this.body.addEventListener('change', ({ target }) => {
        const detail = { index: target.closest('tr').sectionRowIndex, checked: target.checked };
        this.dispatchEvent(new CustomEvent('register-change', { detail }));
      });
    }
  }

  toolbarHtml() {
    return `
      <div class="guest-toolbar" role="group" aria-label="批次設定">
        <span class="guest-toolbar__label">批次設定時間</span>
        <span class="time-range">
          <picker-field type="time" label="批次入校開始時間" data-batch="startTime" optional></picker-field>
          至
          <picker-field type="time" label="批次入校結束時間" data-batch="endTime" optional></picker-field>
        </span>
        <button type="button" class="outline-button" data-apply-times>套用至全部</button>
        <button type="button" class="outline-button guest-toolbar__import" data-import>批次匯入</button>
      </div>`;
  }

  setUpEditing() {
    this.querySelector('.guest-card__add').addEventListener('click', () => {
      this.addRow(this.#defaultTimes);
      this.body.lastElementChild.querySelector('input').focus();
      this.notifyChange();
    });

    this.body.addEventListener('click', (event) => {
      const button = event.target.closest('[data-delete]');
      if (!button) return;
      button.closest('tr').remove();
      // 至少保留一列供填寫
      if (!this.body.rows.length) this.addRow(this.#defaultTimes);
      this.renumber();
      this.querySelector('.guest-card__add').focus();
      this.notifyChange();
    });

    // 手機在游標位於最後時即時補 dash，避免編輯中間的數字時游標跳動
    this.body.addEventListener('input', ({ target }) => {
      if (target.dataset.key === 'phone' && target.selectionEnd === target.value.length) {
        target.value = formatPhone(target.value);
      }
      this.validateRow(target.closest('tr'));
    });
    this.body.addEventListener('change', ({ target }) => {
      if (target.dataset.key === 'name') target.value = target.value.trim();
      if (target.dataset.key === 'phone') target.value = formatPhone(target.value);
      if (target.dataset.key === 'plate') target.value = normalizePlate(target.value);
      this.validateRow(target.closest('tr'));
      this.notifyChange();
    });

    this.querySelector('[data-apply-times]').addEventListener('click', () => {
      const [startTime, endTime] = ['startTime', 'endTime'].map(
        (key) => this.querySelector(`[data-batch="${key}"]`).value,
      );
      if (!startTime || !endTime || endTime <= startTime) {
        showToast('請選擇開始與結束時間，且結束時間必須晚於開始時間', 'error');
        return;
      }
      this.applyTimes({ startTime, endTime });
    });

    const dialog = this.querySelector('guest-import-dialog');
    this.querySelector('[data-import]').addEventListener('click', () => dialog.open());
    dialog.addEventListener('import', ({ detail }) => this.importGuests(detail));
  }

  importGuests(guests) {
    for (const row of [...this.body.rows]) {
      const { name, phone, plate } = this.readRow(row);
      if (!name && !phone && !plate) row.remove();
    }
    const { startTime, endTime } = this.#defaultTimes;
    guests.forEach((guest) =>
      this.addRow({ ...guest, startTime: guest.startTime || startTime, endTime: guest.endTime || endTime }),
    );
    this.notifyChange();
  }

  applyTimes(times, shouldApply = () => true) {
    for (const row of this.body?.rows ?? []) {
      for (const key of ['startTime', 'endTime']) {
        const field = row.querySelector(`[data-key="${key}"]`);
        if (times[key] && shouldApply(field.value, key)) field.value = times[key];
      }
      this.validateRow(row);
    }
  }

  readRow(row) {
    return Object.fromEntries(KEYS.map((key) => [key, row.querySelector(`[data-key="${key}"]`).value.trim()]));
  }

  validateRow(row) {
    const errors = guestErrors(this.readRow(row), this.#blocked);
    for (const key of KEYS) {
      const field = row.querySelector(`[data-key="${key}"]`);
      (field.input ?? field).setCustomValidity(errors[key] ?? '');
    }
    const plate = row.querySelector('[data-key="plate"]');
    plate.classList.toggle('guest-table__input--blocked', this.#blocked.includes(plate.value));
  }

  addRow(guest = {}) {
    this.body.insertAdjacentHTML('beforeend', this.editable ? this.editableRowHtml(guest) : this.rowHtml(guest));
    if (this.editable) {
      const row = this.body.lastElementChild;
      row.querySelector('[data-key="startTime"]').value = guest.startTime ?? '';
      row.querySelector('[data-key="endTime"]').value = guest.endTime ?? '';
      this.validateRow(row);
    }
    this.renumber();
  }

  rowHtml(guest) {
    return `
      <tr>
        <td data-label="序號"></td>
        ${TEXT_FIELDS.map(({ key, label }) => `<td data-label="${label}">${escapeHtml(guest[key])}</td>`).join('')}
        <td data-label="入校起迄時間">${escapeHtml(guest.startTime)} 至 ${escapeHtml(guest.endTime)}</td>
        ${
          this.registering
            ? `<td data-label="建檔"><label class="guest-table__register"><input type="checkbox" class="checkbox" aria-label="${escapeHtml(guest.plate)} 已建檔" ${guest.registered ? 'checked' : ''}></label></td>`
            : ''
        }
      </tr>`;
  }

  editableRowHtml(guest) {
    return `
      <tr>
        <td data-label="序號"></td>
        ${TEXT_FIELDS.map(
          ({ key, label, type }) => `
            <td data-label="${label}">
              <input class="guest-table__input" type="${type}" data-key="${key}" value="${escapeHtml(guest[key] ?? '')}"
                aria-label="${label}" placeholder=" " autocomplete="off" required>
            </td>`,
        ).join('')}
        <td data-label="入校起迄時間">
          <span class="time-range">
            <picker-field type="time" label="入校開始時間" data-key="startTime"></picker-field>
            至
            <picker-field type="time" label="入校結束時間" data-key="endTime"></picker-field>
          </span>
        </td>
        <td data-label="操作"><button type="button" class="text-button text-button--danger" data-delete>刪除</button></td>
      </tr>`;
  }

  renumber() {
    [...this.body.rows].forEach((row, i) => {
      row.cells[0].textContent = i + 1;
      row.querySelector('[data-delete]')?.setAttribute('aria-label', `刪除第 ${i + 1} 位貴賓`);
    });
  }
}

customElements.define('guest-table', GuestTable);
