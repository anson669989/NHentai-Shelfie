// 合集的檢查（preview:ui 專用，在瀏覽器主控台用；依 seed.js 的假資料，flow 會改動資料）：
//   const c = await import('/tests/preview/check-collections.js'); await c.layout(); await c.flow()
import { audit } from './audit.js'
import { settings } from '/src/services/settings.js'
import { goTab, openBookView, openSuggestions, nav } from '/src/components/nav.js'
import { openFolderManager } from '/src/components/folderManager.js'
import { openClassifySheet, pickFoldersDialog } from '/src/components/bookActions.js'
import { openCollectionMenu } from '/src/components/collectionManager.js'
import { buildFolderRows } from '/src/components/folderRows.js'
import * as lib from '/src/services/library.js'
import { t } from '/src/i18n.js'
import { runBackHandler, closeTopDialog, ui } from '/src/ui.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const q = (s) => document.querySelector(s)
const qa = (s) => [...document.querySelectorAll(s)]
async function until(f) {
  for (let i = 0; i < 200; i++) {
    if (f()) return
    await wait(20)
  }
  throw new Error('等不到：' + f)
}
const closeAll = async () => {
  while (closeTopDialog()) await wait(30)
}
const firstCollection = async () => (await lib.listCollections())[0]

export async function layout() {
  const problems = []
  let checks = 0
  for (const dark of ['light', 'dark']) {
    for (const lang of ['zh-TW', 'zh-CN', 'en', 'ja']) {
      Object.assign(settings, { dark_mode: dark, language: lang })
      goTab('folders')
      await wait(60)
      const check = (sel, name) => {
        checks++
        problems.push(...audit(sel).map((x) => `${lang} ${dark} ${name} ${x}`))
      }
      const sheet = async (open, name) => {
        open()
        await until(() => q('.sheet, .dialog'))
        await wait(40)
        check(q('.sheet') ? '.sheet' : '.dialog', name)
      }
      await sheet(() => q('.folder-select').click(), '資料夾篩選')
      await closeAll()
      await sheet(() => openFolderManager(), '管理資料夾')
      await closeAll()
      await sheet(() => openClassifySheet(1200), '分類')
      await closeAll()
      const rows = buildFolderRows(await lib.listFolderItems(), t, { collections: await lib.listCollections() })
      await sheet(() => pickFoldersDialog(t('select.classify'), rows), '批次分類')
      await closeAll()
      const c = await firstCollection()
      await sheet(() => openCollectionMenu(c), '合集選單')
      q('.sheet .sheet-item').click()
      await until(() => q('.sheet-body.numbered'))
      await wait(40)
      check('.sheet', '調整集數')
      await closeAll()
      openBookView(1200)
      await until(() => q('.book-inner'))
      await wait(20)
      check('.book-page', '展示頁')
      goTab('settings')
      await wait(40)
      check('.settings-page', '設定')
      openSuggestions()
      await until(() => q('.suggest-card'))
      check('.book-page', '合集建議')
      goTab('folders')
    }
  }
  Object.assign(settings, { language: 'zh-TW', dark_mode: 'light' })
  return { size: `${innerWidth}x${innerHeight}`, checks, count: problems.length, problems: problems.slice(0, 10) }
}

export async function flow() {
  const problems = []
  const expect = (ok, name) => ok || problems.push(name)
  goTab('folders')
  await until(() => q('.cover-cell'))
  const cover = (i) => qa('.cover-cell .cover-id')[i].textContent.trim()
  const row = (text) => qa('.sheet .sheet-item').find((e) => e.textContent.includes(text))
  // 1. 只選「合集二」：依集數、排序停用
  q('.folder-select').click()
  await until(() => row('合集二'))
  row('合集二').click()
  await until(() => q('.sort-select').disabled)
  await closeAll()
  await wait(60)
  expect(cover(0) === '#1' && cover(1) === '#2', '沒有依集數排列：' + cover(0))
  expect(q('.sort-select').selectedOptions[0].textContent === '集數', '排序沒有顯示集數')
  // 2. 展示頁上一集／下一集：替換、不疊層
  openBookView(1)
  await until(() => q('.book-collection'))
  const [prev, next] = qa('.book-collection .btn')
  expect(prev.disabled && !next.disabled, '第一集的上一集沒有停用')
  next.click()
  await until(() => q('.book-collection') && q('.book-head-id').textContent === '#2')
  expect(nav.stack.length === 1, '下一集疊了上去')
  runBackHandler()
  await wait(60)
  // 3. 按住 ≡ 把第一本拖到第三本之後（按住 0.15 秒以上才會開始拖）
  const c = (await lib.listCollections())[1]
  openCollectionMenu(c)
  await until(() => q('.sheet'))
  q('.sheet .sheet-item').click()
  await until(() => q('.sheet-body.numbered'))
  await wait(60)
  const handle = q('.sheet .drag-handle')
  const from = handle.getBoundingClientRect()
  const target = qa('.sheet .sheet-row')[2].getBoundingClientRect()
  const fire = (type, y) =>
    handle.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, buttons: 1, clientX: from.left + 10, clientY: y }))
  fire('pointerdown', from.top + 28)
  await wait(250)
  for (let y = from.top + 28; y <= target.top + 38; y += 10) fire('pointermove', y)
  fire('pointerup', target.top + 38)
  await wait(300)
  const order = (await lib.listCollectionBooks(c.id)).slice(0, 3).map((x) => x.gallery_id).join()
  expect(order === '2,3,1', '拖曳後順序不對：' + order)
  await closeAll()
  await wait(100)
  expect(cover(0) === '#2' && cover(2) === '#1', '拖曳後列表沒有更新')
  q('.filter-result .btn.text').click()
  await wait(150)
  // 4. 建議：建立一組、略過一組
  const before = (await lib.listCollections()).length
  goTab('settings')
  openSuggestions()
  await until(() => q('.suggest-card'))
  const names = qa('.suggest-card .input').map((e) => e.value)
  const picked = qa('.suggest-card')[0].querySelectorAll('input[type=checkbox]:checked').length
  expect(picked === 3, '同一集的不同版本沒有只勾一本：' + picked)
  expect((await lib.listCollections()).length === before, '沒按建立就寫入了')
  // 同一集有兩本：框起來；點一本看展示頁再返回，勾選還在；刪掉多的那本後框消失、仍可建立
  const dup = q('.suggest-ep.dup')
  expect(dup?.querySelectorAll('.suggest-row').length === 2, '重複的集數沒有框起來')
  await until(() => q('.suggest-row img')?.naturalWidth > 0) // 封面有顯示
  const third = qa('.suggest-card')[0].querySelectorAll('input[type=checkbox]')[3]
  third.click()
  const scroller = qa('.book-body')[0]
  scroller.scrollTop = 150
  dup.querySelectorAll('.suggest-row')[1].click()
  await until(() => q('.book-title'))
  const spareId = Number(qa('.book-head-id').at(-1).textContent.slice(1))
  runBackHandler()
  await wait(60)
  expect(!q('.book-title') && scroller.scrollTop === 150 && !third.checked, '返回後位置或勾選跑掉')
  third.click()
  dup.querySelectorAll('.suggest-more')[1].click()
  await until(() => q('.sheet .sheet-item.danger'))
  q('.sheet .sheet-item.danger').click()
  await until(() => q('.dialog .btn.danger'))
  q('.dialog .btn.danger').click()
  await until(() => !qa('.suggest-card')[0].querySelector('.suggest-ep.dup'))
  expect(!(await lib.getBook(spareId)), '重複的書沒有刪掉')
  expect(qa('.suggest-card')[0].querySelectorAll('input[type=checkbox]:checked').length === 3, '刪掉重複的書後勾選不對')
  q('.suggest-card .btn.primary').click()
  await until(() => q('.suggest-card .input').value !== names[0])
  q('.suggest-card .btn').click()
  await until(() => q('.suggest-card .input').value !== names[1])
  runBackHandler()
  await until(() => !q('.suggest-card'))
  openSuggestions()
  await until(() => q('.suggest-card'))
  const again = qa('.suggest-card .input').map((e) => e.value)
  expect(!again.includes(names[0]) && !again.includes(names[1]), '建立或略過的又出現了')
  const made = (await lib.listCollections()).at(-1)
  expect(made.name === names[0] && made.n === 3, '建立的合集不對：' + JSON.stringify(made))
  goTab('folders')
  // 5. 長按：選字在放開手指前停用，之後恢復
  openBookView(1)
  await until(() => q('.book-hint + .book-sec'))
  const chip = qa('button.chip').find((e) => !e.classList.contains('add'))
  chip.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  await until(() => q('.dialog'))
  expect(getComputedStyle(q('.dialog .pre')).userSelect === 'none', '長按跳出視窗時仍可選字')
  chip.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  await wait(500)
  expect(!document.documentElement.classList.contains('no-select'), '放開後沒有恢復選字')
  await closeAll()
  const h3 = getComputedStyle(q('.book-sec h3'))
  const chipStyle = getComputedStyle(q('.chip'))
  expect(h3.fontSize === chipStyle.fontSize && Number(h3.fontWeight) >= 700, '展示頁標題的大小或粗細不對')
  goTab('folders')
  expect(!ui.dialogs.length && !nav.stack.length, '有畫面沒關掉')
  return { problems, names: names.slice(0, 3) }
}
