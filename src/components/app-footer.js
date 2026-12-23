// <app-footer>：頁尾
import { siteUrl } from '../scripts/utils.js';

class AppFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <footer class="app-footer">
        <div class="app-footer__inner">
          <a class="app-footer__logo" href="https://www.utaipei.edu.tw/" target="_blank" rel="noopener">
            <img src="${siteUrl('assets/logo-footer.png')}" alt="臺北市立大學">
          </a>
          <address class="app-footer__contact">
            <p><strong>總務處事務組</strong></p>
            <p>地址：100234 臺北市中正區愛國西路一號</p>
            <p>電話：02-2311-3040 分機1321~1326</p>
          </address>
        </div>
      </footer>`;
  }
}

customElements.define('app-footer', AppFooter);
