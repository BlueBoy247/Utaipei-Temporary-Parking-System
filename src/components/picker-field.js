// <picker-field type="date|time" name="..." label="..." [optional]>
// 原生日期／時間欄位的顯示格式會隨瀏覽器語系改變，因此將原生欄位設為透明，
// 疊在依設計稿格式呈現的文字上；選擇器、鍵盤操作與表單驗證皆維持原生行為。
import { escapeHtml, formatDate, weekday } from '../scripts/utils.js';

class PickerField extends HTMLElement {
  connectedCallback() {
    if (this.input) return;
    const type = this.getAttribute('type');
    const name = this.getAttribute('name');
    this.innerHTML = `
      <span class="picker" data-type="${type}">
        <span class="picker__text" aria-hidden="true"></span>
        <input class="picker__input" type="${type}" ${name ? `name="${escapeHtml(name)}"` : ''}
          aria-label="${escapeHtml(this.getAttribute('label'))}" ${this.hasAttribute('optional') ? '' : 'required'}>
      </span>`;
    this.input = this.querySelector('input');
    this.input.addEventListener('input', () => this.render());
    this.input.addEventListener('click', () => {
      try {
        this.input.showPicker();
      } catch {
        // 不支援 showPicker 的瀏覽器沿用原生行為
      }
    });
    this.render();
  }

  get value() {
    return this.input.value;
  }

  set value(value) {
    this.input.value = value;
    this.render();
  }

  render() {
    const { type, value } = this.input;
    const text = this.querySelector('.picker__text');
    if (type === 'date') text.textContent = value ? `${formatDate(value)}（${weekday(value)}）` : '選擇日期';
    else text.textContent = value || '--:--';
    text.classList.toggle('picker__text--empty', !value);
  }
}

customElements.define('picker-field', PickerField);
