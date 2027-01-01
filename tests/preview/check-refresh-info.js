// 設定頁「更新書籍資料」的排版與操作檢查（preview:ui 專用；預覽連不到網站，所以只排入、不會真的更新）：
//   const c = await import('/tests/preview/check-refresh-info.js'); await c.check()
import { audit } from './audit.js'
import { settings } from '/src/services/settings.js'
import { goTab } from '/src/components/nav.js'
import * as lib from '/src/services/library.js'
import { t } from '/src/i18n.js'
import { run } from '/src/services/db.js'
import { closeTopDialog, ui } from '/src/ui.js'

const q = (s) => document.querySelector(s)
const button = (text) => [...document.querySelectorAll('.settings-page button')].find((e) => e.textContent.trim() === text)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
/** 文字本身的範圍（不含留白） */
function textBox(e) {
  const r = document.createRange()
  r.selectNodeContents(e)
  return r.getBoundingClientRect()
}
async function until(f) {
  for (let i = 0; i < 200; i++) {
    if (f()) return
    await wait(20)
  }
  throw new Error('等不到：' + f)
}

export async function check() {
  const problems = []
  const look = (sel, name) => problems.push(...audit(sel).map((x) => `${settings.language} ${name} ${x}`))
  let rows
  // 上次的結果：用最長的數字檢查會不會換行
  for (const o of ['cover', 'artist', 'group', 'tag', 'language', 'all']) await run('INSERT OR REPLACE INTO refresh_stats(option, n, changed) VALUES (?, 1282, 1282)', [o])
  const oneLine = (sel, name) => {
    for (const e of document.querySelectorAll(sel)) if (textBox(e).height > 1.9 * parseFloat(getComputedStyle(e).fontSize)) problems.push(`${settings.language} ${name}換行：${e.innerText}`)
  }
  for (const lang of ['zh-TW', 'zh-CN', 'en', 'ja']) {
    settings.language = lang
    goTab('settings')
    await wait(60)
    const head = [...document.querySelectorAll('.detail-toggle')].find((e) => e.innerText.includes(t('settings.refreshInfo')))
    head.click()
    await until(() => q('.refresh-panel'))
    await wait(40)
    look('.settings-page', '展開')
    oneLine('.refresh-panel .check-row span, .refresh-head', '選項')
    const rights = [q('.refresh-head'), ...document.querySelectorAll('.refresh-last')].map((e) => textBox(e).right)
    if (Math.max(...rights) - Math.min(...rights) > 1) problems.push(`${lang} 上次的數字沒有靠右對齊`)
    if (q('.refresh-panel .btn').getBoundingClientRect().height > 48) problems.push(`${lang} 按鈕換行`)
    rows = [...document.querySelectorAll('.refresh-panel .check-row, .refresh-panel .btn')].map((e) => e.innerText.replace(/\n/g, ' | '))
    if (rows.length !== 7) problems.push('選項沒有固定列出 6 個：' + rows.length)
    const boxes = () => [...document.querySelectorAll('.refresh-panel input')]
    boxes().at(-1).click() // 全部 → 其他變灰
    await wait(40)
    if (boxes().slice(0, -1).some((b) => !b.disabled)) problems.push('勾全部後其他項目沒有變灰')
    q('.refresh-panel .btn').click()
    await until(() => q('.dialog'))
    look('.dialog', '確認')
    while (closeTopDialog()) await wait(30)
    if (lib.infoPendingCount.value) problems.push('取消後仍排入了')
    await until(() => !boxes().at(-1).disabled)
    boxes().at(-1).click()
    await wait(40)
    if (boxes()[0].checked) boxes()[0].click() // 取消預設的「缺封面」
    await wait(40)
    if (!q('.refresh-panel .btn').disabled) problems.push('沒勾選時按鈕仍可按')
    if (!boxes()[4].disabled) problems.push('0 本的項目仍可勾') // 假資料都有語言
    boxes()[1].click() // 缺作者
    await wait(40)
    q('.refresh-panel .btn').click()
    await until(() => button(t('settings.refreshInfoStop')))
    await wait(60)
    if (lib.infoPendingCount.value !== 3) problems.push('排入的本數不對：' + lib.infoPendingCount.value)
    look('.settings-page', '更新中')
    const row = button(t('settings.refreshInfoStop')).closest('.row')
    if (row.getBoundingClientRect().height > 72) problems.push(`${lang} 進度列換行`)
    button(t('settings.refreshInfoStop')).click()
    await until(() => !button(t('settings.refreshInfoStop')))
    if (lib.infoPendingCount.value) problems.push('停止後仍有剩')
    await run("INSERT OR REPLACE INTO refresh_stats(option, n, changed) VALUES ('artist', 1282, 1282)")
    head.click()
    await wait(40)
    if (q('.refresh-panel')) problems.push('沒有收合')
    const left = (await lib.refreshOverview()).books.length
    if (left !== 1282) problems.push('停止後有書沒恢復原狀：' + left)
  }
  // 收藏頁多選：上方列的重新載入圖示
  for (const lang of ['zh-TW', 'zh-CN', 'en', 'ja']) {
    settings.language = lang
    goTab('folders')
    await until(() => q('.cover-cell'))
    q('.cover-cell').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await until(() => q('.select-bar'))
    q('.cover-cell').dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    q('.cover-cell').click() // 放開手指後瀏覽器會補一次點擊，長按會吞掉它
    await wait(450)
    q('.select-bar > .btn:last-child').click() // 全選：數字最長的情況
    await wait(40)
    look('.select-bar', '多選')
    const lines = [...document.querySelectorAll('.select-bar, .select-bar > *')].map((e) => e.getBoundingClientRect().height)
    if (Math.max(...lines) > 64) problems.push(`${lang} 多選列變成兩行`)
    q('.select-bar > .btn:last-child').click() // 全不選 → 圖示不能按
    await wait(40)
    if (!q('.select-count button').disabled) problems.push('沒選書時圖示仍可按')
    document.querySelectorAll('.cover-cell')[0].querySelector('.cover-box').click()
    await wait(40)
    q('.select-count button').click()
    await until(() => q('.dialog'))
    look('.dialog', '多選確認')
    q('.dialog .btn.primary').click()
    await until(() => !q('.select-bar') && lib.infoPendingCount.value + lib.pendingCount.value > 0)
    if (lib.pendingCount.value !== 1) problems.push('多選排入的本數不對：' + lib.pendingCount.value)
    await lib.stopRefresh()
  }
  settings.language = 'zh-TW'
  if (ui.dialogs.length) problems.push('有視窗沒關掉')
  return { size: `${innerWidth}x${innerHeight}`, problems: [...new Set(problems)].slice(0, 12), rows }
}
