// 排版檢查（preview:ui 專用，在瀏覽器主控台用）：
//   const { audit } = await import('/tests/preview/audit.js'); audit('.settings-page')
// 回傳問題清單；空陣列＝沒有超出畫面、橫向捲軸、相鄰元素重疊、按鈕文字被裁掉或點不到的情況。
const visible = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'
const nameOf = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className)}「${(e.innerText || '').slice(0, 24)}」`

export function audit(selector) {
  const root = document.querySelector(selector)
  if (!root) return [`找不到 ${selector}`]
  const bad = []
  const box = root.getBoundingClientRect()
  if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) bad.push(`超出畫面：${nameOf(root)}`)
  for (const e of [root, ...root.querySelectorAll('*')]) {
    if (!visible(e) || e.closest('svg')) continue
    const b = e.getBoundingClientRect()
    const cs = getComputedStyle(e)
    if (b.right > innerWidth + 1 || b.left < -1) bad.push(`左右超出：${nameOf(e)}`)
    const wide = e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0
    if (wide && /auto|scroll/.test(cs.overflowX)) bad.push(`橫向捲軸：${nameOf(e)}`)
    if (wide && e.matches('.btn')) bad.push(`按鈕文字放不下：${nameOf(e)}`)
    const kids = [...e.children].filter((k) => visible(k) && !/absolute|fixed/.test(getComputedStyle(k).position) && getComputedStyle(k).display !== 'inline')
    for (let i = 1; i < kids.length; i++) {
      const p = kids[i - 1].getBoundingClientRect()
      const n = kids[i].getBoundingClientRect()
      const x = Math.min(p.right, n.right) - Math.max(p.left, n.left)
      const y = Math.min(p.bottom, n.bottom) - Math.max(p.top, n.top)
      if (x > 1 && y > 1) bad.push(`重疊：${nameOf(kids[i - 1])} ↔ ${nameOf(kids[i])}`)
    }
  }
  for (const b of root.querySelectorAll('button, select, .switch')) {
    if (!visible(b)) continue
    b.scrollIntoView({ block: 'nearest' })
    const c = b.getBoundingClientRect()
    const hit = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2)
    if (!hit || !b.contains(hit)) bad.push(`點不到：${nameOf(b)}，被 ${hit ? nameOf(hit) : '畫面外'} 擋住`)
  }
  return [...new Set(bad)]
}
