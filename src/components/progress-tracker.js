// <progress-tracker>：申請進度。設定 application 屬性以顯示。
// 完成的關卡打勾；取消、退件、駁回則在對應的關卡打叉。
import { STEPS } from '../scripts/status.js';
import { formatDate, siteUrl } from '../scripts/utils.js';

const CLOSED_TEXT = { returned: '退件', rejected: '駁回' };
const ICON_TEXT = { done: '已完成', pending: '未完成', returned: '退件', rejected: '駁回', cancelled: '已取消' };

function describeStep({ state, progress, closed }, name, i) {
  if (state === 'cancelled' && i === 0) return { icon: state, label: '申請取消', date: closed.date };
  if (state in CLOSED_TEXT && i === progress.length) {
    return { icon: state, label: `${name.replace('核准', '')}${CLOSED_TEXT[state]}`, date: closed.date };
  }
  const current = state === 'active' && i === progress.length;
  return { icon: progress[i] ? 'done' : 'pending', label: name, date: progress[i], current };
}

class ProgressTracker extends HTMLElement {
  set application(application) {
    this.innerHTML = `
      <section class="card progress-card">
        <h2 class="progress-card__title">申請進度</h2>
        <ol class="progress-steps">
          ${STEPS.map((name, i) => {
            const { icon, label, date, current } = describeStep(application, name, i);
            return `
              <li class="progress-steps__item progress-steps__item--${icon}"${current ? ' aria-current="step"' : ''}>
                <span class="progress-steps__label">${label}</span>
                <img src="${siteUrl(`assets/step-${icon}.svg`)}" width="34" height="34" alt="${ICON_TEXT[icon]}">
                <span class="progress-steps__date">${date ? formatDate(date) : current ? '辦理中' : ''}</span>
              </li>`;
          }).join('')}
        </ol>
      </section>`;
  }
}

customElements.define('progress-tracker', ProgressTracker);
