// <loading-car>說明文字</loading-car>：載入中的小車動畫。
// 動畫是 assets/loading-car.svg，由樣式表顯示，因此在程式載入完成前就看得到。
class LoadingCar extends HTMLElement {
  connectedCallback() {
    this.setAttribute('role', 'status');
    this.textContent ||= '載入中…';
  }
}

customElements.define('loading-car', LoadingCar);
