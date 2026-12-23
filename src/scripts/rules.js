// 申請規則：前端表單與模擬後端共用，確保兩邊的檢查一致。
import { toIsoDate, weekday } from './utils.js';

const DEADLINE_WORKDAYS = 2;

// 車牌規則參考 https://hackmd.io/@CynthiaChuang/Taiwan-License-Plate-Rules-for-LPR
// 兩碼區：全英文，或英數混用（混用時不使用 I、O、1、0）
const PAIR = '(?:[A-Z]{2}|[A-HJ-NP-Z][2-9]|[2-9][A-HJ-NP-Z])';
// 租賃車的兩碼區為相同數字，且不使用 00 與 11
const RENTAL = '(?:22|33|44|55|66|77|88|99)';
// 三碼區：至少含一個英文字母
const TRIPLE = '(?=\\d{0,2}[A-Z])[A-Z\\d]{3}';
const PLATE_PATTERNS = [
  `(?:${PAIR}|${RENTAL})-\\d{4}`,
  `\\d{4}-(?:${PAIR}|${RENTAL})`,
  `${PAIR}-\\d{2,3}`,
  `\\d{2,3}-${PAIR}`,
  `${TRIPLE}-\\d{3}`,
  `\\d{3}-${TRIPLE}`,
  '[A-HJ-NP-Z]{3}-[0-35-9]{4}', // 第八代：不使用 I、O、4
].map((pattern) => new RegExp(`^${pattern}$`));

/** 轉為半形大寫；英文與數字各自成段時（如 ABC1235）自動補上 dash */
export function normalizePlate(value) {
  const plate = value.normalize('NFKC').toUpperCase().replace(/\s/g, '').replace(/[‐-―−]/g, '-');
  return plate.replace(/^([A-Z]{2,3})(\d{2,4})$|^(\d{2,4})([A-Z]{2,3})$/, (_, a, b, c, d) => (a ? `${a}-${b}` : `${c}-${d}`));
}

export const isValidPlate = (plate) => PLATE_PATTERNS.some((pattern) => pattern.test(plate));

/** 只留下數字並補上 dash：0912345678 → 0912-345-678 */
export function formatPhone(value) {
  const digits = value.normalize('NFKC').replace(/\D/g, '').slice(0, 10);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)].filter(Boolean).join('-');
}

export const isValidPhone = (phone) => /^09\d{2}-\d{3}-\d{3}$/.test(phone);

/** holidays 為行事曆中的放假日與補行上班日，其餘日期以週六、週日為例假日 */
export function isWorkday(iso, holidays) {
  const special = holidays.find((item) => item.date === iso);
  if (special) return special.type === 'workday';
  return !'六日'.includes(weekday(iso));
}

/** 最早可申請的活動日期：申請當天起算，與活動日之間須有 2 個工作日 */
export function earliestEventDate(holidays, from = new Date()) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let workdays = 0;
  while (workdays < DEADLINE_WORKDAYS) {
    if (isWorkday(toIsoDate(date), holidays)) workdays += 1;
    date.setDate(date.getDate() + 1);
  }
  return toIsoDate(date);
}

/** 檢查單一貴賓，回傳 { 欄位: 錯誤訊息 }。blocked 為列入違規黑名單的車號。 */
export function guestErrors(guest, blocked = []) {
  const errors = {};
  if (!guest.name) errors.name = '請填寫貴賓姓名';
  if (!guest.phone) errors.phone = '請填寫手機號碼';
  else if (!isValidPhone(guest.phone)) errors.phone = '手機號碼須為 09 開頭的 10 碼數字';
  if (!guest.plate) errors.plate = '請填寫車號';
  else if (!isValidPlate(guest.plate)) errors.plate = '車號格式不正確，例如 ABC-1235、AB-1234';
  else if (blocked.includes(guest.plate)) errors.plate = '此車號有違規紀錄，無法申請';
  if (!guest.startTime) errors.startTime = '請選擇入校開始時間';
  if (!guest.endTime) errors.endTime = '請選擇入校結束時間';
  else if (guest.startTime && guest.endTime <= guest.startTime) errors.endTime = '結束時間必須晚於開始時間';
  return errors;
}
