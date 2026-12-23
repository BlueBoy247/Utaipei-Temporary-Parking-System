// <daily-overview>：每日臨停一覽。月曆顯示每日車輛數，右側列出當日已走完所有程序的貴賓名單。
import './month-calendar.js';
import { listCompletedApplications } from '../mock/applications.js';
import { listHolidays } from '../mock/calendar.js';
import { escapeHtml, formatDate, siteUrl, todayIso, weekday } from '../scripts/utils.js';

class DailyOverview extends HTMLElement {
  async connectedCallback() {
    this.innerHTML = `
      <div class="overview">
        <div class="overview__calendar"><month-calendar></month-calendar></div>
        <div class="overview__list" aria-live="polite"></div>
      </div>`;
    const calendar = this.querySelector('month-calendar');
    this.querySelector('.overview__list').addEventListener('click', ({ target }) => {
      const button = target.closest('[data-upcoming]');
      if (button) calendar.select(button.dataset.upcoming);
    });
    calendar.addEventListener('day-select', ({ detail }) => this.show(detail));

    [this.applications, this.holidays] = await Promise.all([listCompletedApplications(), listHolidays()]);
    const counts = new Map();
    this.counts = counts;
    for (const { eventDate, guests } of this.applications) {
      counts.set(eventDate, (counts.get(eventDate) ?? 0) + guests.length);
    }
    calendar.holidays = this.holidays;
    calendar.marks = new Map([...counts].map(([date, n]) => [date, { text: `${n} 輛`, label: `臨停 ${n} 輛` }]));
    this.show(calendar.selected);
  }

  show(date) {
    const items = this.applications.filter((item) => item.eventDate === date);
    const total = items.reduce((sum, item) => sum + item.guests.length, 0);
    const holiday = this.holidays.find((item) => item.date === date)?.name;
    const notes = [holiday, total && `共 ${total} 輛`].filter(Boolean).join('，');
    this.querySelector('.overview__list').innerHTML = `
      <h3 class="overview__date">${formatDate(date)}（${weekday(date)}）<span>${escapeHtml(notes)}</span></h3>
      ${items.map((item) => this.caseHtml(item)).join('') || this.emptyHtml()}`;
  }

  /** 當日沒有車輛時，列出近期有臨停的日期 */
  emptyHtml() {
    const upcoming = [...this.counts].filter(([date]) => date >= todayIso()).slice(0, 5);
    return `
      <p class="overview__empty">當日沒有已完成申請的臨停車輛</p>
      ${upcoming.length ? '<h4 class="overview__heading">近期臨停</h4>' : ''}
      <ul class="overview__upcoming">
        ${upcoming
          .map(([date, n]) => `<li><button type="button" data-upcoming="${date}"><span>${formatDate(date)}（${weekday(date)}）</span><span>${n} 輛</span></button></li>`)
          .join('')}
      </ul>`;
  }

  caseHtml({ id, lot, eventName, unit, guests }) {
    return `
      <section class="overview__case">
        <h4><a href="${siteUrl(`view/?id=${id}`)}">${escapeHtml(eventName)}</a><span class="table__sub">${escapeHtml(`${lot.campus}校區${lot.name}，${unit}`)}</span></h4>
        <ul class="overview__guests">
          ${guests
            .map(
              ({ name, plate, startTime, endTime }) => `
                <li><span>${escapeHtml(name)}</span><span>${escapeHtml(plate)}</span><span>${startTime} 至 ${endTime}</span></li>`,
            )
            .join('')}
        </ul>
      </section>`;
  }
}

customElements.define('daily-overview', DailyOverview);
