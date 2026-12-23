// 操作回饋：提示訊息、確認視窗與表單視窗。
import { setUpFieldErrors } from './field-errors.js';
import { escapeHtml } from './utils.js';

const FLASH_KEY = 'parking.flash';
const TOAST_DURATION = 4000;

export function showToast(message, type = 'success') {
  document.querySelector('.toast')?.remove();
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.popover = 'manual'; // 顯示於最上層，不會被視窗遮住
  toast.innerHTML = `<span class="icon icon--${type === 'error' ? 'warning' : 'check'}"></span>${escapeHtml(message)}`;
  document.body.append(toast);
  toast.showPopover?.();
  setTimeout(() => toast.remove(), TOAST_DURATION);
}

/** 換頁後才顯示的提示訊息 */
export function goWithMessage(url, message, type = 'success') {
  sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, type }));
  location.href = url;
}

export function showPendingMessage() {
  const pending = JSON.parse(sessionStorage.getItem(FLASH_KEY));
  sessionStorage.removeItem(FLASH_KEY);
  if (pending) showToast(pending.message, pending.type);
}

/** 取代 confirm()，回傳使用者是否確認 */
export function confirmAction({ title, message, confirmText, tone = 'rejected' }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'dialog';
  dialog.setAttribute('aria-labelledby', 'confirm-title');
  dialog.innerHTML = `
    <form method="dialog">
      <h2 class="dialog__title" id="confirm-title">${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
      <div class="dialog__actions">
        <button class="button button--plain" value="cancel">返回</button>
        <button class="button button--${tone}" value="confirm">${escapeHtml(confirmText)}</button>
      </div>
    </form>`;
  document.body.append(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'confirm');
    });
  });
}

/**
 * 內含 <form>、.error 與 [data-close] 的編輯視窗。
 * onSubmit 收到表單內容，拋出的錯誤會顯示在視窗中。回傳開啟視窗的函式。
 */
export function setUpFormDialog(dialog, onSubmit) {
  const form = dialog.querySelector('form');
  const error = form.querySelector('.error');
  const submit = form.querySelector('[type="submit"]');
  const fieldErrors = setUpFieldErrors(form);
  const fields = () => [...form.elements].filter((field) => field.name);
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.textContent = '';
    if (fieldErrors.validate()) return;
    submit.disabled = true;
    const values = {};
    for (const field of fields()) {
      // 同名的核取方塊（data-multiple）收集為陣列
      if (field.dataset.multiple !== undefined) {
        values[field.name] ??= [];
        if (field.checked) values[field.name].push(field.value);
      } else values[field.name] = field.type === 'checkbox' ? field.checked : field.value.trim();
    }
    try {
      await onSubmit(values);
      dialog.close();
    } catch ({ message }) {
      error.textContent = message;
    } finally {
      submit.disabled = false;
    }
  });

  return (title, values = {}) => {
    form.reset();
    fieldErrors.reset();
    error.textContent = '';
    dialog.querySelector('.dialog__title').textContent = title;
    for (const field of fields()) {
      const value = values[field.name];
      if (value === undefined) continue;
      if (field.dataset.multiple !== undefined) field.checked = value.includes(field.value);
      else if (field.type === 'checkbox') field.checked = value;
      else field.value = value;
    }
    dialog.showModal();
  };
}
