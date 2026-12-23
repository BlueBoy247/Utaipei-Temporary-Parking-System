import '../components/app-header.js';
import '../components/app-footer.js';
import '../components/announcement-list.js';
import '../components/application-table.js';
import '../components/daily-overview.js';
import { listMyApplications, listPendingApplications } from '../mock/applications.js';
import { showPage } from './loading.js';
import { requireUser } from './session.js';

const user = await requireUser();

// 一般申請人沒有可處理的案件，不顯示此區塊
if (user.isReviewer) {
  const pending = document.querySelector('#pending-applications');
  pending.querySelector('application-table').applications = await listPendingApplications();
  pending.hidden = false;
}
document.querySelector('#my-applications application-table').applications = await listMyApplications();
document.querySelector('#daily-overview').append(document.createElement('daily-overview'));

showPage();
