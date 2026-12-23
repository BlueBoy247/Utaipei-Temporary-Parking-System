// <application-info>：申請的基本資訊（唯讀），設定 application 屬性以顯示。
import { escapeHtml, formatLongDate, weekday } from '../scripts/utils.js';

class ApplicationInfo extends HTMLElement {
  set application(item) {
    const fields = [
      ['申請人姓名', item.applicant.name],
      ['申請單位', item.unit],
      ['申請人Email', item.applicant.email],
      ['申請日期', formatLongDate(item.progress[0])],
      ['停車校區', `${item.lot.campus}校區，${item.lot.name}`],
      ['活動時間', `${formatLongDate(item.eventDate)}（${weekday(item.eventDate)}）  ${item.startTime} 至 ${item.endTime}`],
      ['活動名稱', item.eventName],
    ];
    this.innerHTML = `
      <dl class="card info-grid">
        ${fields
          .map(
            ([label, value]) => `
              <div class="field${label === '活動名稱' ? ' field--wide' : ''}">
                <dt class="field__label">${label}</dt>
                <dd class="field__value">${escapeHtml(value)}</dd>
              </div>`,
          )
          .join('')}
      </dl>`;
  }
}

customElements.define('application-info', ApplicationInfo);
