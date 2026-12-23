// 解析政府行政機關辦公日曆表（JSON 或 CSV）。
// 資料來源：https://data.ntpc.gov.tw/datasets/308dcd75-6434-45bc-a95f-584da4fed251
import { parseCells } from './csv.js';

/** 一般的週六、週日由程式判斷，只保留放假日與補行上班日 */
function toDay({ date, name, isholiday, holidaycategory, description }) {
  const digits = String(date ?? '').replace(/\D/g, '');
  if (digits.length !== 8 || holidaycategory === '星期六、星期日') return null;
  // 軍人節僅軍人放假
  if (name === '軍人節') return null;
  return {
    date: `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`,
    type: isholiday === '是' ? 'holiday' : 'workday',
    name: name || (/^[^，。]{1,12}(?:補假|放假|上班)$/.test(description ?? '') ? description : holidaycategory) || '放假日',
  };
}

function toRecords(text) {
  const source = text.replace(/^\uFEFF/, '').trim();
  if (source.startsWith('[')) return JSON.parse(source);
  const [header = [], ...rows] = parseCells(source);
  const keys = header.map((title) => title.toLowerCase());
  return rows.map((row) => Object.fromEntries(keys.map((key, i) => [key, row[i]])));
}

/** 回傳 { years, days }；內容不符格式時拋出錯誤 */
export function parseHolidays(text) {
  let records;
  try {
    records = toRecords(text);
  } catch {
    throw new Error('無法讀取檔案內容');
  }
  const valid = records.filter((item) => /^\d{8}$/.test(item?.date) && item.isholiday);
  if (!valid.length) throw new Error('檔案中沒有 date 與 isholiday 欄位');
  return {
    years: [...new Set(valid.map((item) => item.date.slice(0, 4)))].sort(),
    days: valid.map(toDay).filter(Boolean),
  };
}
