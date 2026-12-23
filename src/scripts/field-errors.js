// 表單錯誤提示：以欄位下方的文字取代瀏覽器內建的泡泡，說明需要填寫或修正的內容。
import { formatDate } from './utils.js';

const CONTAINER = '.field__value, .form-field, .guest-table td';
const PICK_TYPES = ['select-one', 'date', 'time', 'radio'];

/** 欄位名稱：優先使用 data-label，其次為 aria-label 與 <label> 的文字 */
const labelOf = (field) =>
  field.dataset.label ?? field.getAttribute('aria-label') ?? field.labels?.[0]?.firstChild.textContent.trim() ?? '';

function messageOf(field) {
  const { customError, valueMissing, rangeUnderflow } = field.validity;
  if (customError) return field.validationMessage;
  if (valueMissing) {
    return field.dataset.error ?? `請${PICK_TYPES.includes(field.type) ? '選擇' : '填寫'}${labelOf(field)}`;
  }
  if (rangeUnderflow && field.type === 'date') return `${labelOf(field)}最早為 ${formatDate(field.min)}`;
  return field.validationMessage;
}

/**
 * 送出前只提示填錯的欄位，按下送出後才一併提示尚未填寫的欄位。
 * validate()：檢查整份表單，捲動到第一個錯誤，回傳錯誤數量。
 * refresh()：以程式修改欄位後更新提示。reset()：清除所有提示。
 */
export function setUpFieldErrors(form) {
  let submitted = false;
  let touched = new WeakSet();
  let count = 0;
  form.noValidate = true;

  const shouldShow = (field) => {
    if (field.validity.valid) return false;
    if (submitted) return true;
    return field.type === 'radio' ? field.validity.customError : Boolean(field.value) && touched.has(field);
  };

  function update(container) {
    const fields = [...container.querySelectorAll('input, select, textarea')];
    const invalid = fields.filter(shouldShow);
    let text = container.querySelector(':scope > .field-error');
    for (const field of fields) {
      field.removeAttribute('aria-invalid');
      if (field.getAttribute('aria-describedby') === text?.id) field.removeAttribute('aria-describedby');
    }
    if (!invalid.length) {
      text?.remove();
      return null;
    }
    if (!text) {
      text = document.createElement('span');
      text.className = 'field-error';
      text.id = `field-error-${(count += 1)}-${form.id}`;
      container.insertBefore(text, container.querySelector(':scope > .form-field__hint'));
    }
    text.textContent = messageOf(invalid[0]);
    for (const field of invalid) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', text.id);
    }
    return invalid[0];
  }

  const refresh = () => {
    const containers = [...form.elements].map((field) => field.closest(CONTAINER)).filter(Boolean);
    return [...new Set(containers)].map(update).filter(Boolean);
  };

  form.addEventListener('change', ({ target }) => {
    touched.add(target);
    refresh();
  });
  form.addEventListener('input', ({ target }) => {
    const container = target.closest(CONTAINER);
    if (container?.querySelector(':scope > .field-error')) update(container);
  });

  return {
    refresh,
    validate() {
      submitted = true;
      const [first, ...rest] = refresh();
      if (!first) return 0;
      first.closest(CONTAINER).scrollIntoView({ block: 'center' });
      first.focus({ preventScroll: true });
      return rest.length + 1;
    },
    reset() {
      submitted = false;
      touched = new WeakSet();
      refresh();
    },
  };
}
