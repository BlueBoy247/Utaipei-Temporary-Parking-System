// 單位與單位主管的查詢，供其他模擬 API 使用。

/**
 * 負責審查某單位案件的主管帳號；主管以自己的單位申請時，由本人審查。
 * 主管未設定或已停用時，改由上級單位的主管審查；找不到時回傳 null。
 */
export function findReviewer(database, unitName) {
  const visited = new Set();
  let unit = database.units.find((item) => item.name === unitName);
  while (unit && !visited.has(unit.name)) {
    visited.add(unit.name);
    const { managerId, parent } = unit;
    const manager = database.users.find((user) => user.id === managerId);
    if (manager && !manager.suspended) return managerId;
    unit = database.units.find((item) => item.name === parent);
  }
  return null;
}

/** 可作為申請單位的清單；尚未設定所屬單位的帳號可自行選擇 */
export const selectableUnits = (database, user) =>
  user.units.length ? user.units : database.units.map((unit) => unit.name);
