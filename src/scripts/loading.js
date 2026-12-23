// 載入狀態。頁面的 <main aria-busy="true"> 會先顯示小車動畫，資料就緒後呼叫 showPage() 顯示內容。
import '../components/loading-car.js';
import { showToast } from './feedback.js';

const main = document.querySelector('main');

export const showPage = () => main.removeAttribute('aria-busy');

// 載入途中發生錯誤時，不讓動畫一直停留在畫面上
for (const type of ['error', 'unhandledrejection']) {
  addEventListener(type, () => {
    if (!main.hasAttribute('aria-busy')) return;
    showPage();
    showToast('資料載入失敗，請重新整理頁面', 'error');
  });
}

/** 送出資料時以動畫覆蓋整個畫面，回傳關閉的函式 */
export function showLoading(text) {
  const overlay = document.createElement('div');
  overlay.className = 'loading-overlay';
  overlay.popover = 'manual'; // 顯示於最上層，不會被視窗遮住
  const car = document.createElement('loading-car');
  car.textContent = text;
  overlay.append(car);
  document.body.append(overlay);
  overlay.showPopover?.();
  return () => overlay.remove();
}
