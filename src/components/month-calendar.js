// <month-calendar>：月曆。
// holidays：行事曆資料；marks：Map(日期 → { text, label, full, empty })，顯示於日期下方。
// 切換月份時發出 month-change（detail: 'YYYY-MM'），點選日期時發出 day-select（detail: 日期）。
import { isWorkday } from '../scripts/rules.js';
import { escapeHtml, todayIso, toIsoDate } from '../scripts/utils.js';

class MonthCalendar extends HTMLElement {
  #holidays = [];
  #marks = new Map();
  selected = todayIso();
  month = todayIso().slice(0, 7);

  connectedCallback() {
    this.innerHTML = `
      <div class="calendar__head">
        <h3 class="calendar__title" aria-live="polite"></h3>
        <button type="button" class="outline-button" data-today>今天</button>
        <button type="button" class="calendar__step" data-step="-1" aria-label="上個月"><span class="icon icon--left"></span></button>
        <button type="button" class="calendar__step" data-step="1" aria-label="下個月"><span class="icon icon--right"></span></button>
      </div>
      <table class="calendar__grid">
        <thead><tr>${[...'日一二三四五六'].map((day) => `<th scope="col">${day}</th>`).join('')}</tr></thead>
        <tbody></tbody>
      </table>`;
    this.addEventListener('click', ({ target }) => {
      const day = target.closest('[data-date]');
      const step = target.closest('[data-step]');
      if (day) this.select(day.dataset.date);
      else if (step) this.move(Number(step.dataset.step));
      else if (target.closest('[data-today]')) this.select(todayIso());
    });
    this.render();
  }

  set holidays(value) {
    this.#holidays = value;
    this.render();
  }

  set marks(value) {
    this.#marks = value;
    this.render();
  }

  move(step) {
    const [year, month] = this.month.split('-').map(Number);
    this.month = toIsoDate(new Date(year, month - 1 + step, 1)).slice(0, 7);
    this.render();
    this.dispatchEvent(new CustomEvent('month-change', { detail: this.month }));
  }

  select(date) {
    const monthChanged = !date.startsWith(this.month);
    this.selected = date;
    this.month = date.slice(0, 7);
    this.render();
    if (monthChanged) this.dispatchEvent(new CustomEvent('month-change', { detail: this.month }));
    this.dispatchEvent(new CustomEvent('day-select', { detail: date }));
  }

  /** 目前月份的所有日期 */
  get days() {
    const [year, month] = this.month.split('-').map(Number);
    const count = new Date(year, month, 0).getDate();
    return Array.from({ length: count }, (_, i) => `${this.month}-${String(i + 1).padStart(2, '0')}`);
  }

  render() {
    const focused = this.contains(document.activeElement) && document.activeElement.dataset.date;
    const [year, month] = this.month.split('-').map(Number);
    const cells = [...Array(new Date(year, month - 1, 1).getDay()).fill(''), ...this.days];
    while (cells.length % 7) cells.push('');
    const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
    this.querySelector('.calendar__title').textContent = `${year} 年 ${month} 月`;
    this.querySelector('tbody').innerHTML = weeks
      .map((week) => `<tr>${week.map((date) => `<td>${date && this.dayHtml(date)}</td>`).join('')}</tr>`)
      .join('');
    if (focused) this.querySelector(`[data-date="${focused}"]`)?.focus();
  }

  dayHtml(date) {
    const day = Number(date.slice(8));
    const holiday = this.#holidays.find((item) => item.date === date);
    const mark = this.#marks.get(date);
    const label = [`${Number(date.slice(5, 7))} 月 ${day} 日`, holiday?.name, mark?.label].filter(Boolean).join('，');
    return `
      <button type="button" class="calendar__day${isWorkday(date, this.#holidays) ? '' : ' calendar__day--off'}"
        data-date="${date}" aria-label="${escapeHtml(label)}" title="${escapeHtml(holiday?.name ?? '')}"
        aria-pressed="${date === this.selected}"${date === todayIso() ? ' aria-current="date"' : ''}>
        ${day}<span class="calendar__mark${mark?.full ? ' calendar__mark--full' : mark?.empty ? ' calendar__mark--empty' : ''}">${escapeHtml(mark?.text ?? '')}</span>
      </button>`;
  }
}

customElements.define('month-calendar', MonthCalendar);
