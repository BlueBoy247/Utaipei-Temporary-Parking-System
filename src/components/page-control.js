// <page-control>：分頁控制。以 update(page, total) 更新，切換時發出 page-change 事件。

class PageControl extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <nav class="page-control" aria-label="分頁">
        <button type="button" class="page-control__button" data-step="-1">上一頁</button>
        <span class="page-control__status">
          第
          <span class="select select--small">
            <select aria-label="跳至頁數"></select>
            <span class="icon icon--down"></span>
          </span>
          / <span data-total></span> 頁
        </span>
        <button type="button" class="page-control__button" data-step="1">下一頁</button>
      </nav>`;
    this.select = this.querySelector('select');
    this.select.addEventListener('change', () => this.go(Number(this.select.value)));
    for (const button of this.querySelectorAll('[data-step]')) {
      button.addEventListener('click', () => this.go(this.page + Number(button.dataset.step)));
    }
  }

  update(page, total) {
    this.page = page;
    this.select.replaceChildren(
      ...Array.from({ length: total }, (_, i) => new Option(i + 1, i + 1, false, i + 1 === page)),
    );
    this.querySelector('[data-total]').textContent = total;
    this.querySelector('[data-step="-1"]').disabled = page <= 1;
    this.querySelector('[data-step="1"]').disabled = page >= total;
  }

  go(page) {
    this.dispatchEvent(new CustomEvent('page-change', { detail: page }));
  }
}

customElements.define('page-control', PageControl);
