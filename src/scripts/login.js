import '../components/app-header.js';
import '../components/app-footer.js';
import { getCurrentUser, listDemoAccounts, login } from '../mock/auth.js';
import { setUpFieldErrors } from './field-errors.js';
import { showLoading } from './loading.js';
import { destinationAfterLogin } from './session.js';
import { escapeHtml } from './utils.js';

if (await getCurrentUser()) location.replace(destinationAfterLogin());

const form = document.querySelector('#login-form');
const error = document.querySelector('#login-error');
const fieldErrors = setUpFieldErrors(form);

async function logIn(account, password) {
  error.textContent = '';
  const closeLoading = showLoading('登入中…');
  try {
    await login(account, password);
    location.replace(destinationAfterLogin());
  } catch ({ message }) {
    closeLoading();
    error.textContent = message;
    form.elements.password.select();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  error.textContent = '';
  if (fieldErrors.validate()) return;
  logIn(form.elements.account.value.trim(), form.elements.password.value);
});

// 示範專用：點選即登入
const demoAccounts = document.querySelector('#demo-accounts');
demoAccounts.innerHTML = (await listDemoAccounts())
  .map(
    ({ id, label }) =>
      `<li><button type="button" data-account="${escapeHtml(id)}">${escapeHtml(label)}<small>${escapeHtml(id)}</small></button></li>`,
  )
  .join('');
demoAccounts.addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (button) logIn(button.dataset.account, 'demo');
});
