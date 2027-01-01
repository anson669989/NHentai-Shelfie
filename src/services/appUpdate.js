// 新版本提醒的純函式（無 I/O，有單元測試）。

/** '0.5.10'／'v0.5.10' → [0, 5, 10]；測試版（0.4.0-dev.12）、網頁預覽與其他格式 → null（不提醒） */
export function parseVersion(v) {
  const m = /^v?(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/.exec(String(v ?? '').trim())
  return m ? m.slice(1).map(Number) : null
}

/** latest 是否比 current 新；任一個不是正式版號 → false */
export function isNewerVersion(latest, current) {
  const a = parseVersion(latest)
  const b = parseVersion(current)
  if (!a || !b) return false
  const i = a.findIndex((n, k) => n !== b[k])
  return i >= 0 && a[i] > b[i]
}

/** GitHub releases/latest 的回應文字 → 版本（不含 v）；看不懂就回傳 '' */
export function parseLatestRelease(text) {
  try {
    const v = parseVersion(JSON.parse(text)?.tag_name)
    return v ? v.join('.') : ''
  } catch {
    return ''
  }
}
