// 案件狀態的顯示文字。狀態代碼由 mock/applications.js 提供。
export const STATUS_TEXT = {
  unit: '待單位審查',
  general: '待總務核准',
  register: '待車牌建檔',
  done: '申請已完成',
  rejected: '申請已駁回',
  returned: '退件待修正',
  cancelled: '申請已取消',
};

export const ROLE_TEXT = { user: '一般使用者', general: '總務處人員', admin: '系統管理者' };

export const REVIEW_ACTION = { unit: '前往審查', general: '前往核定', register: '前往確認' };

export const STEPS = ['申請送出', '單位審查', '總務處核准', '車牌建檔'];
