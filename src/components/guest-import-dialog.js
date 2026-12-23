// <guest-import-dialog>：批次匯入貴賓。呼叫 open() 開啟，確認後發出 import 事件。
import { readTextFile } from '../scripts/csv.js';
import { parseGuests, TEMPLATE } from '../scripts/guest-import.js';

class GuestImportDialog extends HTMLElement {
  connectedCallback() {
    // 此元件位於申請表單內，因此不使用巢狀的 <form>
    this.innerHTML = `
      <dialog class="dialog dialog--wide" aria-labelledby="import-title">
        <h2 class="dialog__title" id="import-title">批次匯入貴賓</h2>
        <p>從 Excel 複製後貼在下方，或選擇 CSV 檔。欄位順序為：姓名、手機、車號、入校開始時間、入校結束時間；時間留空時使用活動時間。</p>
        <textarea class="textarea" rows="7" aria-label="貴賓名單" placeholder="王小明	0912-345-678	ABC-1235	09:00	12:00"></textarea>
        <div class="dialog__tools">
          <label class="outline-button">選擇 CSV 檔<input type="file" class="visually-hidden" accept=".csv,.tsv,.txt,text/csv"></label>
          <button type="button" class="text-button" data-template>下載範本</button>
          <span role="status" data-status></span>
        </div>
        <div class="dialog__actions">
          <button type="button" class="button button--plain" data-close>取消</button>
          <button type="button" class="button button--primary" data-confirm>匯入</button>
        </div>
      </dialog>`;
    this.dialog = this.querySelector('dialog');
    this.textarea = this.querySelector('textarea');
    const file = this.querySelector('[type="file"]');

    this.textarea.addEventListener('input', (event) => {
      event.stopPropagation();
      this.update();
    });
    file.addEventListener('change', async () => {
      if (!file.files.length) return;
      this.textarea.value = (await readTextFile(file.files[0])).replace(/^\uFEFF/, '');
      file.value = '';
      this.update();
    });
    this.querySelector('[data-template]').addEventListener('click', () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv' }));
      link.download = '貴賓名單範本.csv';
      link.click();
      URL.revokeObjectURL(link.href);
    });
    this.querySelector('[data-close]').addEventListener('click', () => this.dialog.close());
    this.querySelector('[data-confirm]').addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('import', { detail: parseGuests(this.textarea.value) }));
      this.dialog.close();
    });
  }

  open() {
    this.textarea.value = '';
    this.update();
    this.dialog.showModal();
  }

  update() {
    const { length } = parseGuests(this.textarea.value);
    this.querySelector('[data-status]').textContent = length ? `將匯入 ${length} 位貴賓` : '';
    this.querySelector('[data-confirm]').disabled = !length;
  }
}

customElements.define('guest-import-dialog', GuestImportDialog);
