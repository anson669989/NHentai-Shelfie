// 設定頁「更新書籍資訊」的排版與操作檢查（preview:ui 專用；預覽連不到網站，所以只排入、不會真的更新）：
//   const c = await import('/tests/preview/check-refresh-info.js'); await c.check()
import { audit } from './audit.js'
import { settings } from '/src/services/settings.js'
import { goTab } from '/src/components/nav.js'
import * as lib from '/src/services/library.js'
import { t } from '/src/i18n.js'
import { closeTopDialog, ui } from '/src/ui.js'

const q = (s) => document.querySelector(s)
const button = (text) => [...document.querySelectorAll('.settings-page button')].find((e) => e.textContent.trim() === text)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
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
  for (const lang of ['zh-TW', 'zh-CN', 'en', 'ja']) {
    settings.language = lang
    goTab('settings')
    await wait(60)
    button(t('settings.refreshInfo')).click()
    await until(() => q('.sheet'))
    await wait(40)
    look('.sheet', '選單')
    rows = [...document.querySelectorAll('.sheet-body .sheet-item')].map((e) => e.innerText)
    document.querySelectorAll('.sheet-body .sheet-item')[1].click()
    await until(() => q('.dialog'))
    await wait(40)
    look('.dialog', '確認')
    while (closeTopDialog()) await wait(30)
    if (lib.infoPendingCount.value) problems.push('取消後仍排入了')
    await until(() => !button(t('settings.refreshInfo')).disabled)
    const n = await lib.startRefreshInfo({ type: 'artist' })
    if (!n || lib.infoPendingCount.value !== n) problems.push(`排入的本數不對：${n}／${lib.infoPendingCount.value}`)
    await until(() => button(t('settings.refreshInfoStop')))
    await wait(40)
    look('.settings-page', '更新中')
    button(t('settings.refreshInfoStop')).click()
    await until(() => !button(t('settings.refreshInfoStop')))
    if (lib.infoPendingCount.value) problems.push('停止後仍有剩')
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
    await lib.stopRefreshInfo()
  }
  settings.language = 'zh-TW'
  if (ui.dialogs.length) problems.push('有視窗沒關掉')
  return { size: `${innerWidth}x${innerHeight}`, problems: [...new Set(problems)].slice(0, 12), rows }
}
