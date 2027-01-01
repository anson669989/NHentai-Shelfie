// 書籍展示頁的檢查（preview:ui 專用，在瀏覽器主控台用；依 seed.js 的假資料）：
//   const c = await import('/tests/preview/check-book-page.js'); await c.layout(); await c.flow()
// layout：四種語言 × 深淺色的排版；flow：標籤、返回、隨機、媽媽模式的實際操作。problems 為空＝通過。
import { audit } from './audit.js'
import { settings, setSetting } from '/src/services/settings.js'
import { goTab, back, nav } from '/src/components/nav.js'
import { runBackHandler } from '/src/ui.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const q = (s) => document.querySelector(s)
const qa = (s) => [...document.querySelectorAll(s)]
async function until(f) {
  for (let i = 0; i < 150; i++) {
    if (f()) return
    await wait(20)
  }
  throw new Error('等不到：' + f)
}
async function longPress(el) {
  el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  await wait(540)
  el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  el.click() // 長按後的 click 要被吞掉
}
const grid = () => q('.cover-cell').closest('.page')
const scroller = () => {
  let e = q('.cover-cell')
  while (e && !/auto|scroll/.test(getComputedStyle(e).overflowY)) e = e.parentElement
  return e
}
const openCover = async (i) => {
  qa('.cover-cell .cover-box')[i].click()
  await until(() => q('.book-inner'))
  await wait(40)
}

export async function layout() {
  const problems = []
  let checks = 0
  const { openBookView } = await import('/src/components/nav.js')
  for (const dark of ['light', 'dark']) {
    for (const lang of ['zh-TW', 'zh-CN', 'en', 'ja']) {
      Object.assign(settings, { dark_mode: dark, language: lang })
      goTab('folders')
      await wait(60)
      const check = (sel, name) => {
        checks++
        problems.push(...audit(sel).map((x) => `${lang} ${dark} ${name} ${x}`))
      }
      check('.filter-result', '本數列')
      for (const id of [1200, 1199, 1198]) {
        openBookView(id, { random: id === 1200 })
        await until(() => q('.book-inner'))
        await wait(20)
        check('.book-page', '展示頁 ' + id)
        if (id === 1200) {
          await longPress(q('button.chip:not(.add)'))
          await until(() => q('.tag-bar'))
          check('.book-page', '多選標籤')
          check('.tag-bar', '多選標籤的動作列')
          q('.tag-bar .btn.text').click()
          await until(() => !q('.tag-bar'))
        }
        goTab('folders')
        await wait(20)
      }
      goTab('settings')
      await wait(60)
      check('.settings-page', '設定')
    }
  }
  Object.assign(settings, { language: 'zh-TW', dark_mode: 'light' })
  goTab('folders')
  return { size: `${innerWidth}x${innerHeight}`, checks, count: problems.length, problems: problems.slice(0, 10) }
}

export async function flow() {
  const problems = []
  const expect = (ok, name) => ok || problems.push(name)
  goTab('folders')
  await until(() => q('.cover-cell'))
  const count = () => q('.filter-count').textContent
  const input = q('.page input[type=text], .page input:not([type])')
  const savedFilter = settings.folder_filter
  // 1. 捲動後開書、點標籤、再開一本、再點標籤，一路返回
  scroller().scrollTop = 1500
  await wait(100)
  const top = scroller().scrollTop
  const all = count()
  await openCover(4)
  const first = q('.book-head-id').textContent
  q('.book-body').scrollTop = 120
  await wait(50)
  const bookTop = q('.book-body').scrollTop
  const tagBtn = () => q('.book-sec button.chip:not(.add)')
  tagBtn().click()
  const num = (x) => x.replace(/\D/g, '')
  await until(() => !q('.book-page') && num(count()) !== num(all)) // 文字會先變成「找到」，數字要等查詢完成
  const tagCount = count()
  expect(settings.folder_filter === savedFilter, '暫時篩選寫進了設定')
  await wait(60)
  await openCover(0)
  tagBtn().click()
  await until(() => !q('.book-page'))
  await wait(100)
  expect(nav.stack.length === 4, '堆疊層數不是 4：' + nav.stack.length)
  runBackHandler()
  await until(() => q('.book-inner'))
  runBackHandler()
  await wait(150)
  expect(count() === tagCount, '第二層返回後不是第一個標籤的結果')
  runBackHandler()
  await until(() => q('.book-inner'))
  await wait(100)
  expect(q('.book-head-id').textContent === first, '沒有回到原本那本')
  expect(Math.abs(q('.book-body').scrollTop - bookTop) < 2, '展示頁捲動位置跑掉')
  runBackHandler()
  await wait(200)
  expect(!q('.book-page') && nav.stack.length === 0, '展示頁沒有關閉')
  expect(count() === all, '本數沒有恢復')
  expect(Math.abs(scroller().scrollTop - top) < 2, `捲動位置沒有恢復：${top} → ${scroller().scrollTop}`)
  expect(runBackHandler() === false, '還有沒清掉的返回處理')
  // 1b. 長按多選標籤：加選、取消；在 App 內找＝同時符合；返回後選取還在；返回鍵先離開多選
  await openCover(4)
  const chips = () => qa('.book-sec button.chip:not(.add)')
  await longPress(chips()[0])
  await until(() => q('.tag-bar'))
  expect(q('.book-page') && qa('.chip.on').length === 1, '長按沒有進入多選')
  chips()[1].click()
  await wait(40)
  expect(qa('.chip.on').length === 2 && q('.tag-bar strong').textContent.includes('2'), '沒有加選第二個標籤')
  q('.tag-bar .btn:not(.text):not(.primary)').click()
  await until(() => !q('.book-page') && num(count()) !== num(all))
  await wait(100)
  const both = Number(num(count()))
  expect(both >= 1 && both <= Number(num(tagCount)), '兩個標籤的結果不是同時符合：' + both)
  runBackHandler()
  await until(() => q('.tag-bar'))
  expect(qa('.chip.on').length === 2, '返回後選取不見了')
  runBackHandler()
  await wait(60)
  expect(q('.book-page') && !q('.tag-bar'), '返回鍵沒有先離開多選')
  await longPress(chips()[0])
  await wait(40)
  chips()[0].click()
  await wait(40)
  expect(!q('.tag-bar'), '全部取消後沒有離開多選')
  runBackHandler()
  await wait(200)
  expect(!q('.book-page') && nav.stack.length === 0 && runBackHandler() === false, '多選後返回處理沒清乾淨')
  // 2. 標籤結果中自己改條件 → 變成正式篩選
  await openCover(0)
  tagBtn().click()
  await until(() => !q('.book-page'))
  const text = qa('.page input').find((e) => e.offsetParent && !e.closest('.tag-filter')) || input
  text.value = 'Sample'
  text.dispatchEvent(new Event('input', { bubbles: true }))
  await wait(500)
  expect(nav.stack.length === 0, '改了條件後仍是暫時篩選')
  qa('.filter-result .btn').find((b) => b.classList.contains('text'))?.click()
  await wait(200)
  expect(count() === all, '清除全部篩選後本數不對')
  // 3. 隨機與再抽一本：不疊層、不重複
  q('.random-btn').click()
  await until(() => q('.book-inner'))
  for (let i = 0; i < 5; i++) {
    const before = q('.book-head-id').textContent
    qa('.book-actions .btn')[1].click()
    await until(() => q('.book-inner') && q('.book-head-id').textContent !== before)
  }
  expect(nav.stack.length === 1, '再抽一本疊了上去')
  back()
  // 4. 媽媽模式：不露出封面，標籤先收合
  await setSetting('mama_mode', '1')
  await openCover(0)
  expect(!q('.book-cover img'), '媽媽模式露出封面')
  expect(!q('.book-hint'), '媽媽模式沒有收合標籤')
  await setSetting('mama_mode', '0')
  goTab('add')
  await wait(50)
  expect(!q('.book-page') && nav.tab === 'add', '點導覽列沒有關閉展示頁')
  goTab('folders')
  return { problems, all, tagCount, page: !!grid() }
}
