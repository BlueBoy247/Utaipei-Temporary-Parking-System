// 模擬資料庫的初始資料。

// 角色由帳號決定（見 auth.js）；任意密碼皆可登入。
const DEFAULT_AVATAR = 'assets/avatar-default.svg';
const account = (id, name, units, email = `${id}@example.com`, avatar = DEFAULT_AVATAR) => ({
  id,
  name,
  email,
  units,
  avatar,
  suspended: false,
});

export const users = [
  account('u11316042', '張育綸', ['資訊科學系', '計算機與網路中心'], 'u11316042@go.utaipei.edu.tw', 'assets/avatar.png'),
  account('cwlee', '李佳衞', ['資訊科學系', '計算機與網路中心'], 'cwlee@utaipei.edu.tw'),
  account('general', '總務人員', ['總務處事務組']),
  account('admin', '系統管理者', ['計算機與網路中心']),
  account('science', '理學院主管', ['理學院']),
  account('affairs', '總務處主管', ['總務處']),
  account('yhchen', '陳彥宏', ['資訊科學系']),
  account('president', '校長室主管', ['校長室']),
];

// 案件由申請單位的主管審查；主管未設定或停用時，由上級單位的主管審查。
export const units = [
  { name: '校長室', managerId: 'president', parent: '' },
  { name: '理學院', managerId: 'science', parent: '校長室' },
  { name: '資訊科學系', managerId: 'yhchen', parent: '理學院' },
  { name: '總務處', managerId: 'affairs', parent: '校長室' },
  { name: '總務處事務組', managerId: 'general', parent: '總務處' },
  { name: '計算機與網路中心', managerId: 'cwlee', parent: '校長室' },
];

// limit 為預設的每日車位上限（示範數值），由總務處人員在「停車場管理」調整。
export const parkingLots = [
  { id: 1, campus: '博愛', name: '勤樸樓停車場', limit: 30 },
  { id: 2, campus: '博愛', name: '公誠樓停車場', limit: 30 },
  { id: 3, campus: '博愛', name: '圖書館停車場', limit: 30 },
  { id: 4, campus: '天母', name: '俥亭停車', limit: 30 },
];

// 單日上限：{ lotId, date, limit }
export const dayLimits = [];

export const blacklist = [
  { id: 1, plate: 'TST-9999', reason: '範例：未停放於停車格內，妨礙通行', createdDate: '2026-10-01', endDate: '' },
];

export const announcements = [
  {
    id: 1,
    title: '申請期限為活動 2 日前（扣除例假日）',
    content: '臨時停車申請須於活動 2 日前提出，並扣除週六、週日與國定假日。請儘早送出申請，以免影響貴賓入校。',
    startDate: '2026-10-01',
    endDate: '',
    pinned: true,
  },
  {
    id: 2,
    title: '填寫貴賓車號時請再次確認',
    content: '本校停車場採用車牌辨識系統，車號若填寫錯誤，車輛將無法順利進出。\n名單較多時，可在申請頁使用「批次匯入」，從 Excel 複製貼上。',
    startDate: '2026-10-01',
    endDate: '',
    pinned: false,
  },
  {
    id: 3,
    title: '博愛校區停車場開放時間為上午 6 時至晚上 12 時',
    content: '博愛校區停車場的停放時間為上午 6 時至晚上 12 時。農曆春節假期，勤樸樓停車場停止開放。\n其他規定請見首頁「停車資訊」。',
    startDate: '2026-09-30',
    endDate: '',
    pinned: true,
  },
];

// 設計稿只給了人數、沒有名單的申請，以明顯的假資料補足。
// 第八代車牌不使用數字 4，因此跳過含 4 的編號。
function placeholderGuests(count, startTime, endTime) {
  const numbers = Array.from({ length: 40 }, (_, i) => String(i + 1).padStart(2, '0')).filter((no) => !no.includes('4'));
  return numbers.slice(0, count).map((no, i) => ({
    name: `範例貴賓 ${i + 1}`,
    phone: `0900-000-0${no}`,
    plate: `TST-00${no}`,
    startTime,
    endTime,
  }));
}

const withTime = (guests, startTime, endTime) => guests.map((guest) => ({ ...guest, startTime, endTime }));

// progress 依序為：申請送出、單位審查、總務處核准、車牌建檔的完成日期。
// state：active（進行中或已完成）、returned（退件）、rejected（駁回）、cancelled（取消）
export const applications = [
  {
    id: 1,
    applicantId: 'u11316042',
    unit: '資訊科學系',
    submittedAt: '2026-10-01T09:00:00',
    lotId: 1,
    eventName: '動態網頁設計期中作業報告',
    eventDate: '2026-10-08',
    startTime: '09:00',
    endTime: '12:00',
    guests: withTime([
      { name: '李佳衞', phone: '0912-345-678', plate: 'CW-505' },
      { name: '陳艷紅', phone: '0963-852-741', plate: 'YH-F00' },
      { name: '邱鷹號', phone: '0456-123-789', plate: '3040-UT' },
    ], '09:00', '12:00'),
    state: 'active',
    progress: ['2026-10-01', '2026-10-05', '2026-10-06', '2026-10-06'],
  },
  {
    id: 2,
    applicantId: 'cwlee',
    unit: '資訊科學系',
    submittedAt: '2026-10-08T09:00:00',
    lotId: 2,
    eventName: '歡慶雙十',
    eventDate: '2026-10-10',
    startTime: '10:10',
    endTime: '22:10',
    guests: withTime([
      { name: '盧東華', phone: '0912-345-678', plate: 'DH-511' },
      { name: '黃志鵬', phone: '0963-852-741', plate: 'CPH-0000' },
      { name: '劉姵彤', phone: '0456-123-789', plate: 'CS-8362' },
    ], '10:10', '22:10'),
    state: 'active',
    progress: ['2026-10-08'],
  },
  {
    id: 3,
    applicantId: 'u11316042',
    unit: '資訊科學系',
    submittedAt: '2026-10-08T10:00:00',
    lotId: 4,
    eventName: '臺北市立大學校慶運動會',
    eventDate: '2026-12-05',
    startTime: '08:00',
    endTime: '17:00',
    guests: placeholderGuests(20, '08:00', '17:00'),
    state: 'active',
    progress: ['2026-10-08', '2026-10-12', '2026-10-13'],
  },
  {
    id: 4,
    applicantId: 'u11316042',
    unit: '資訊科學系',
    submittedAt: '2026-10-08T11:00:00',
    lotId: 1,
    eventName: '動態網頁設計期末成果發表（一）',
    eventDate: '2026-12-17',
    startTime: '09:00',
    endTime: '12:00',
    guests: placeholderGuests(5, '09:00', '12:00'),
    state: 'active',
    progress: ['2026-10-08', '2026-10-12'],
  },
  {
    id: 5,
    applicantId: 'u11316042',
    unit: '資訊科學系',
    submittedAt: '2026-10-08T12:00:00',
    lotId: 4,
    eventName: '動態網頁設計期末成果發表（二）',
    eventDate: '2026-12-24',
    startTime: '09:00',
    endTime: '12:00',
    guests: placeholderGuests(7, '09:00', '12:00'),
    state: 'active',
    progress: ['2026-10-08'],
  },
  // 以下三筆不在設計稿中，用來展示退件、駁回與「每日臨停一覽」。
  {
    id: 6,
    applicantId: 'u11316042',
    unit: '資訊科學系',
    submittedAt: '2026-10-08T13:00:00',
    lotId: 3,
    eventName: '範例活動（退件）',
    eventDate: '2027-01-08',
    startTime: '09:00',
    endTime: '12:00',
    guests: placeholderGuests(2, '09:00', '12:00'),
    state: 'returned',
    progress: ['2026-10-08'],
    closed: { date: '2026-10-12', reviewer: '陳彥宏', reason: '請補充活動名稱的完整說明。' },
  },
  {
    id: 7,
    applicantId: 'u11316042',
    unit: '資訊科學系',
    submittedAt: '2026-10-08T14:00:00',
    lotId: 4,
    eventName: '範例活動（駁回）',
    eventDate: '2027-01-15',
    startTime: '09:00',
    endTime: '12:00',
    guests: placeholderGuests(2, '09:00', '12:00'),
    state: 'rejected',
    progress: ['2026-10-08', '2026-10-12'],
    closed: { date: '2026-10-13', reviewer: '總務人員', reason: '當日校區停車場不開放。' },
  },
  {
    id: 8,
    applicantId: 'u11316042',
    unit: '資訊科學系',
    submittedAt: '2026-12-14T09:00:00',
    lotId: 1,
    eventName: '範例活動（已完成）',
    eventDate: '2026-12-28',
    startTime: '13:00',
    endTime: '17:00',
    guests: placeholderGuests(4, '13:00', '17:00').map((guest) => ({ ...guest, registered: true })),
    state: 'active',
    progress: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-16'],
  },
];

export const notifications = [
  { id: 1, userId: 'u11316042', applicationId: 1, event: 'approved', message: '「動態網頁設計期中作業報告」已完成車牌建檔', createdAt: '2026-10-06T15:00:00', read: true },
  { id: 2, userId: 'yhchen', applicationId: 5, event: 'received', message: '張育綸送出「動態網頁設計期末成果發表（二）」，待您審查', createdAt: '2026-10-08T12:00:00', read: false },
  { id: 3, userId: 'u11316042', applicationId: 6, event: 'returned', message: '「範例活動（退件）」已被退件，請修正後重新送出', createdAt: '2026-10-12T10:00:00', read: false },
  { id: 4, userId: 'u11316042', applicationId: 7, event: 'rejected', message: '「範例活動（駁回）」已被駁回', createdAt: '2026-10-13T10:00:00', read: false },
];
