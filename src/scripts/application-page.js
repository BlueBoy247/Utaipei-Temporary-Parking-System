// 「查看申請」與「審核申請」共用：依網址的 ?id= 載入案件並填入畫面。
import '../components/app-header.js';
import '../components/app-footer.js';
import '../components/application-info.js';
import '../components/guest-table.js';
import '../components/progress-tracker.js';
import { getApplication } from '../mock/applications.js';
import { requireUser } from './session.js';
import { STATUS_TEXT } from './status.js';
import { formatDate } from './utils.js';

export async function loadApplication() {
  await requireUser();
  const application = await getApplication(new URLSearchParams(location.search).get('id'));
  if (!application) {
    document.querySelector('#status').hidden = true;
    document.querySelector('#not-found').hidden = false;
    return null;
  }
  document.querySelector('application-info').application = application;
  document.querySelector('guest-table').guests = application.guests;
  document.querySelector('progress-tracker').application = application;

  document.querySelector('#status').className = `status status--${application.status}`;
  document.querySelector('#status').textContent = STATUS_TEXT[application.status];

  if (application.closed?.reason) {
    const { reason, reviewer, date } = application.closed;
    const section = document.querySelector('#decline-reason');
    section.classList.add(`message-card--${application.status}`);
    section.querySelector('h2').textContent = application.status === 'returned' ? '退件理由' : '駁回理由';
    section.querySelector('[data-reason]').textContent = reason;
    section.querySelector('[data-reviewer]').textContent = `${reviewer}　${formatDate(date)}`;
    section.hidden = false;
  }
  document.querySelector('#application').hidden = false;
  return application;
}
