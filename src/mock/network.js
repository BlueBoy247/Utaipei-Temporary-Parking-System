// 模擬網路延遲，讓載入畫面與實際串接後端時相同。設為 0 即可關閉。
const LATENCY = 500;

export const respond = () => new Promise((resolve) => setTimeout(resolve, LATENCY));

let connection;
/** 每個頁面第一次讀取資料時等待一次，之後的讀取不再延遲 */
export const connect = () => (connection ??= respond());
