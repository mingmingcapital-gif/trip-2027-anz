const FORBIDDEN_KEY = /passport|e-?mail|phone|mobile|seat|pnr|recordlocator|bookingref|password|secret|api[-_]?key|credential/i;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const BANNED_TEXT = /護照號碼|護照號|訂位代號|座位號|座位區|排號|Seat\s?\d/i;

export function findPrivacyIssues(value, path = '$') {
  const hits = [];
  const walk = (node, here) => {
    if (node == null) return;
    if (typeof node === 'string') {
      if (EMAIL.test(node) || BANNED_TEXT.test(node)) hits.push(here);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, index) => walk(item, `${here}[${index}]`));
      return;
    }
    if (typeof node === 'object') {
      for (const [key, child] of Object.entries(node)) {
        if (FORBIDDEN_KEY.test(key)) hits.push(`${here}.${key}`);
        walk(child, `${here}.${key}`);
      }
    }
  };
  walk(value, path);
  return hits;
}

export function assertImportSafe(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('這份 JSON 不是行程檔。');
  }
  if (data.version !== 1) throw new Error('這份 JSON 不是本站第 1 版行程。');
  if (!Array.isArray(data.activities)) throw new Error('缺少 activities。');
  const issues = findPrivacyIssues(data);
  if (issues.length) {
    throw new Error('這份檔案含有不適合放進公開行程的欄位，已拒絕匯入。');
  }
}
