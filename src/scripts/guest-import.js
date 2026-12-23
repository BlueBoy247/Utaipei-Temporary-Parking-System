// 解析從 Excel 貼上（以 Tab 分隔）或 CSV 檔的貴賓名單。
import { parseCells } from './csv.js';
import { formatPhone, normalizePlate } from './rules.js';

const COLUMNS = {
  name: /姓名/,
  phone: /手機|電話/,
  plate: /車號|車牌/,
  startTime: /開始|起/,
  endTime: /結束|迄|訖/,
};
const DEFAULT_ORDER = Object.keys(COLUMNS);

export const TEMPLATE = '\uFEFF貴賓姓名,貴賓手機號碼,貴賓車輛車號,入校開始時間,入校結束時間\r\n';

/** Excel 會移除手機號碼開頭的 0 */
const parsePhone = (value) => formatPhone(/^9\d{8}$/.test(value) ? `0${value}` : value);

/** 接受 9:00、09:00:00、下午 1:30、1:30 PM */
function parseTime(value) {
  const match = value.normalize('NFKC').match(/(\d{1,2}):(\d{2})/);
  if (!match) return '';
  let hour = Number(match[1]);
  if (/下午|PM/i.test(value) && hour < 12) hour += 12;
  if (/上午|AM/i.test(value) && hour === 12) hour = 0;
  return hour < 24 && match[2] < 60 ? `${String(hour).padStart(2, '0')}:${match[2]}` : '';
}

/** 有標題列時依標題對應欄位；沒有時依「姓名、手機、車號、開始、結束」的順序 */
export function parseGuests(text) {
  const rows = parseCells(text);
  if (!rows.length) return [];
  const hasHeader = COLUMNS.plate.test(rows[0].join()) && COLUMNS.name.test(rows[0].join());
  const indexOf = Object.fromEntries(
    DEFAULT_ORDER.map((key, i) => [key, hasHeader ? rows[0].findIndex((title) => COLUMNS[key].test(title)) : i]),
  );
  return rows.slice(hasHeader ? 1 : 0).map((row) => {
    const get = (key) => row[indexOf[key]] ?? '';
    return {
      name: get('name'),
      phone: parsePhone(get('phone')),
      plate: normalizePlate(get('plate')),
      startTime: parseTime(get('startTime')),
      endTime: parseTime(get('endTime')),
    };
  });
}
