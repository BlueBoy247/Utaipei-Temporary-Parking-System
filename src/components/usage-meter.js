// <usage-meter>：車位使用量。設定 usage 屬性為 { limit, applied, text, full } 以顯示。
import { escapeHtml } from '../scripts/utils.js';

class UsageMeter extends HTMLElement {
  set usage({ limit, applied, text, full }) {
    const percent = limit ? Math.min(100, Math.round((applied / limit) * 100)) : 100;
    this.innerHTML = `
      <div class="usage${full ? ' usage--full' : ''}">
        <span class="usage__text">${escapeHtml(text)}</span>
        <span class="usage__bar" aria-hidden="true"><span style="width: ${percent}%"></span></span>
      </div>`;
  }
}

customElements.define('usage-meter', UsageMeter);
