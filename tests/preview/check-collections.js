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
import { query } from '/src/services/db.js'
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
const sqlSetting = async () => (await query("SELECT value FROM settings WHERE key = 'collections_open'"))[0]?.value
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
      for (const fold of ['0', '1']) {
        settings.collections_open = fold // 合集摺疊／展開
        await sheet(() => q('.folder-select').click(), '資料夾篩選' + fold)
        await closeAll()
        await sheet(() => openFolderManager(), '管理資料夾' + fold)
        await closeAll()
        await sheet(() => openClassifySheet(1200), '分類' + fold)
        await closeAll()
        const rows = buildFolderRows(await lib.listFolderItems(), t, { collections: await lib.listCollections() })
        await sheet(() => pickFoldersDialog(t('select.classify'), rows), '批次分類' + fold)
        await closeAll()
        goTab('add')
        await until(() => q('.folder-pick .select-like')?.offsetParent)
        await sheet(() => q('.folder-pick .select-like').click(), '新增頁資料夾' + fold)
        await closeAll()
        goTab('folders')
        await wait(40)
      }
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
  Object.assign(settings, { language: 'zh-TW', dark_mode: 'light', collections_open: '0' })
  return { size: `${innerWidth}x${innerHeight}`, checks, count: problems.length, problems: problems.slice(0, 10) }
}

export async function flow() {
  const problems = []
  const expect = (ok, name) => ok || problems.push(name)
  goTab('folders')
  await until(() => q('.cover-cell'))
  const cover = (i) => qa('.cover-cell .cover-id')[i].textContent.trim()
  const row = (text) => qa('.sheet .sheet-item').find((e) => e.textContent.includes(text))
  // 0. 合集預設摺疊；在一個選單展開，其他選單跟著展開；摺疊時顯示已選幾個
  settings.collections_open = '0'
  q('.folder-select').click()
  await until(() => q('.sheet-fold'))
  expect(!row('合集二'), '合集沒有預設摺疊')
  expect(row('新增合集'), '資料夾頁不能新增合集')
  q('.sheet-fold').click()
  await until(() => row('合集二'))
  await closeAll()
  openClassifySheet(1)
  await until(() => q('.sheet-fold'))
  expect(row('合集二'), '其他選單沒有跟著展開')
  q('.sheet-fold').click()
  await until(() => !row('合集二'))
  expect(q('.sheet-fold-picked'), '摺疊時沒有顯示已選的合集')
  await closeAll()
  expect((await sqlSetting()) === '0', '摺疊狀態沒有存起來')
  // 新增頁：建立合集後自動勾選，加入的書進到合集
  goTab('add')
  await until(() => q('.folder-pick .select-like')?.offsetParent)
  q('.folder-pick .select-like').click()
  await until(() => row('新增合集'))
  row('新增合集').click()
  await until(() => q('.dialog input'))
  q('.dialog input').value = '測試合集'
  q('.dialog input').dispatchEvent(new Event('input'))
  q('.dialog .btn.primary').click()
  await until(() => q('.sheet-fold-picked'))
  await closeAll()
  expect(q('.folder-select-name').textContent.includes('測試合集') || qa('.folder-select-name').some((e) => e.textContent.includes('測試合集')), '新增頁沒有顯示選到的合集')
  q('.id-input').value = '777001'
  q('.id-input').dispatchEvent(new Event('input'))
  await wait(60)
  q('.id-row .btn.primary').click()
  await until(() => q('.recent-row')?.textContent.includes('777001'))
  expect(q('.recent-row').textContent.includes('測試合集'), '最近加入沒有顯示合集')
  const made0 = (await lib.listCollections()).at(-1)
  expect(made0.name === '測試合集' && made0.n === 1, '新增頁加入的書沒有進合集')
  await lib.deleteBooks([777001])
  await lib.deleteCollection(made0.id)
  goTab('folders')
  await wait(100)
  settings.collections_open = '1'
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
  // 點合集名稱 → 只列出那個合集（不寫進設定）；全選可分類；返回回到同一本。在新增頁剛建立的合集也要找得到
  const savedFilter = settings.folder_filter
  goTab('add')
  await wait(60)
  const made5 = await lib.createCollection('剛建立', [5, 3])
  openBookView(5, { from: 'add' })
  const findLink = () => qa('.name-link').find((e) => e.textContent === '剛建立')
  await until(findLink)
  const ls = getComputedStyle(findLink())
  const ps = getComputedStyle(findLink().parentElement)
  expect(ls.fontSize === ps.fontSize && ls.fontFamily === ps.fontFamily && ls.color === ps.color && ls.textDecorationLine === 'underline', '合集名稱的字體或底線不對')
  findLink().click()
  await until(() => !q('.book-page') && qa('.cover-cell').length === 2)
  expect(nav.tab === 'folders' && cover(0) === '#5' && cover(1) === '#3', '沒有依集數列出合集')
  expect(q('.folder-select .folder-select-name').textContent === '剛建立', '資料夾篩選沒有顯示合集名稱')
  expect(settings.folder_filter === savedFilter, '跳到合集時寫進了設定')
  q('.cover-cell .cover-id').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  await until(() => q('.select-bar'))
  q('.cover-cell .cover-id').dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  qa('.select-bar .btn').at(-1).click()
  await until(() => q('.select-count').textContent.includes('2'))
  expect(!q('.select-action').disabled, '全選後不能分類')
  // 移除未讀：看合集時四顆按鈕都要點得到
  const actions = () => qa('.select-action').map((e) => e.textContent.trim())
  expect(actions().length === 4 && actions()[1].includes('移除未讀'), '多選沒有「移除未讀」')
  for (const lang of ['en', 'ja', 'zh-CN', 'zh-TW']) {
    settings.language = lang
    await wait(60)
    problems.push(...audit('.select-actions').map((x) => `${innerWidth} ${lang} 多選列 ${x}`))
  }
  const { unread } = await lib.getSystemFolderIds()
  await lib.addBooksToFolders([5, 3], [unread])
  await wait(300)
  qa('.select-action')[1].click()
  await until(() => !q('.select-bar'))
  expect(!(await lib.getBookFolders(5)).some((x) => x.kind === 'unread'), '沒有移出未讀')
  expect(qa('.cover-cell').length === 2, '移除未讀後合集裡的書不見了')
  await wait(60)
  runBackHandler()
  await until(() => q('.book-head-id')?.textContent === '#5')
  expect(nav.tab === 'add', '返回後沒有回到原本的頁面')
  goTab('folders')
  await lib.deleteCollection(made5)
  await wait(500)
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
  expect(!q('.book-title') && Math.abs(scroller.scrollTop - 150) < 1 && !third.checked, '返回後位置或勾選跑掉')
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
  await until(() => q('.tag-bar'))
  expect(getComputedStyle(q('.book-title')).userSelect === 'none', '長按後手指沒放開時仍可選字')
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
