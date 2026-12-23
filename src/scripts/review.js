import {
  approveApplication,
  declineApplication,
  listBlockedGuests,
  setGuestRegistered,
} from '../mock/applications.js';
import { getUsage } from '../mock/capacity.js';
import '../components/usage-meter.js';
import { loadApplication } from './application-page.js';
import { showLoading, showPage } from './loading.js';
import { goWithMessage, setUpFormDialog, showToast } from './feedback.js';
import { formatDate, siteUrl } from './utils.js';

const application = await loadApplication();

if (application?.permissions.review) {
  const { id, status, lot, eventDate, guests } = application;
  const actions = document.querySelector('#review-actions');
  const approve = actions.querySelector('[data-action="approve"]');
  const backToDashboard = (message) => goWithMessage(siteUrl('dashboard/'), message);

  approve.addEventListener('click', async () => {
    approve.disabled = true;
    const closeLoading = showLoading('處理中…');
    try {
      await approveApplication(id, status);
      backToDashboard(status === 'register' ? '已完成車牌建檔' : '案件已通過');
    } catch (error) {
      closeLoading();
      showToast(error.message, 'error');
      approve.disabled = false;
    }
  });

  setUpDecline();
  await showBlockedGuests();
  if (status === 'general') await showVehicleCount();
  if (status === 'register') setUpRegistration();
  actions.hidden = false;

  /** 退件與駁回：填寫理由後才送出 */
  function setUpDecline() {
    const dialog = document.querySelector('#reason-dialog');
    const reason = dialog.querySelector('textarea');
    const confirmButton = dialog.querySelector('[type="submit"]');
    let state;
    const open = setUpFormDialog(dialog, async (values) => {
      if (!values.reason) throw new Error('請填寫理由');
      const closeLoading = showLoading('處理中…');
      try {
        await declineApplication(id, status, state, values.reason);
      } catch (error) {
        closeLoading();
        throw error;
      }
      backToDashboard(state === 'returned' ? '案件已退件' : '案件已駁回');
    });

    for (const button of actions.querySelectorAll('[data-decline]')) {
      button.addEventListener('click', () => {
        state = button.dataset.decline;
        const label = button.textContent.trim();
        dialog.querySelector('[data-hint]').textContent =
          state === 'returned' ? '申請人可依理由修正後重新送出。' : '駁回後案件將直接結案，申請人無法再修改。';
        confirmButton.textContent = `確認${label}`;
        confirmButton.className = `button button--${state}`;
        open(`${label}理由`);
        reason.focus();
      });
    }
  }

  /** 送出後才被列入黑名單的車輛 */
  async function showBlockedGuests() {
    const plates = await listBlockedGuests(id);
    const section = document.querySelector('#blocked-guests');
    section.querySelector('p').textContent = `${plates.join('、')} 在違規黑名單中。`;
    section.hidden = !plates.length;
  }

  /** 總務處核准時，提供當日同停車場的車輛數供控管 */
  async function showVehicleCount() {
    const { limit, approved } = await getUsage(lot.id, eventDate);
    const total = approved + guests.length;
    const section = document.querySelector('#vehicle-count');
    section.querySelector('usage-meter').usage = {
      limit,
      applied: total,
      full: total > limit,
      text: `${formatDate(eventDate)} ${lot.name}已核准 ${approved} 輛，本案申請 ${guests.length} 輛，上限 ${limit} 輛。`,
    };
    section.hidden = false;
  }

  /** 車牌建檔：全部勾選後才能完成 */
  function setUpRegistration() {
    const table = document.querySelector('guest-table');
    for (const button of actions.querySelectorAll('[data-decline]')) button.hidden = true;
    approve.textContent = '完成建檔';

    const count = document.querySelector('#register-count');
    count.hidden = false;
    const update = () => {
      const registered = guests.filter((guest) => guest.registered).length;
      count.textContent = `已建檔 ${registered}／${guests.length} 輛，全部勾選後即可完成`;
      approve.disabled = registered < guests.length;
    };
    table.registering = true;
    table.guests = guests;
    table.addEventListener('register-change', async ({ detail: { index, checked } }) => {
      try {
        await setGuestRegistered(id, index, checked);
        guests[index].registered = checked;
      } catch (error) {
        goWithMessage(location.href, error.message, 'error');
      }
      update();
    });
    update();
  }
}

showPage();
