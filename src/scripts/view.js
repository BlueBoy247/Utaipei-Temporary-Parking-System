import { cancelApplication } from '../mock/applications.js';
import { loadApplication } from './application-page.js';
import { showLoading, showPage } from './loading.js';
import { confirmAction, goWithMessage, showToast } from './feedback.js';
import { siteUrl } from './utils.js';

const application = await loadApplication();
const { edit, cancel } = application?.permissions ?? {};

if (edit || cancel) {
  const editLink = document.querySelector('#edit-link');
  editLink.hidden = !edit;
  editLink.href = siteUrl(`apply/?id=${application.id}`);

  const cancelButton = document.querySelector('#cancel-button');
  cancelButton.hidden = !cancel;
  cancelButton.addEventListener('click', async () => {
    const confirmed = await confirmAction({
      title: '取消申請',
      message: `確定要取消「${application.eventName}」的申請嗎？取消後無法復原。`,
      confirmText: '確認取消',
    });
    if (!confirmed) return;
    const closeLoading = showLoading('處理中…');
    try {
      await cancelApplication(application.id);
      goWithMessage(siteUrl('dashboard/'), '申請已取消');
    } catch (error) {
      closeLoading();
      showToast(error.message, 'error');
    }
  });
  document.querySelector('#view-actions').hidden = false;
}

showPage();
