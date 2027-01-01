// 分頁與「蓋在分頁上的畫面」的堆疊（介面層）。App.vue 依這裡的狀態顯示畫面。
// 堆疊由下到上，每一層是：
// - book：書籍展示頁 { id, from: 'library'|'add', random, scrollTop, detail, picked: 多選的標籤 id }
// - suggest：「尋找可能的合集」（從設定頁開）
// - tag：在收藏頁只看某個標籤或合集的暫時篩選 { before: 進來之前的篩選與捲動位置 }
// 返回鍵一次退一層；退掉 tag 層時恢復它之前的篩選。暫時篩選不寫進設定。
import { computed, reactive } from 'vue'
import { pushBackHandler } from '../ui.js'

export const nav = reactive({ tab: 'folders', stack: [] })
const top = () => nav.stack[nav.stack.length - 1] || null
/** 目前顯示的展示頁那一層；沒有為 null */
export const currentBook = computed(() => (top()?.type === 'book' ? top() : null))

/** 「尋找可能的合集」開著（上面可能蓋著展示頁）：保持掛載，返回時勾選與捲動位置還在 */
export const suggesting = computed(() => nav.stack.some((l) => l.type === 'suggest'))
/** 要不要顯示：上面有標籤結果時先藏起來 */
export const suggestVisible = computed(() => nav.stack.filter((l) => l.type !== 'book').pop()?.type === 'suggest')

let seq = 0
// 收藏頁提供的操作：{ snapshot(), showTags(ids), showFolder(key), restore(snapshot), pickRandom() }
let library = null
export function registerLibrary(api) {
  library = api
}

function push(layer) {
  nav.stack.push({ ...layer, key: ++seq, tab: nav.tab, off: pushBackHandler(back) })
}

export function openBookView(id, { from = 'library', random = false } = {}) {
  push({ type: 'book', id: Number(id), from, random, scrollTop: 0, detail: null, picked: [] })
}

/** 上一集／下一集：替換目前的展示頁（不疊上去，返回一次就回到原本的畫面） */
export function switchBook(id) {
  Object.assign(top(), { id, key: ++seq, scrollTop: 0, detail: null, picked: [] })
}

export function openSuggestions() {
  push({ type: 'suggest' })
}

function openFiltered(show) {
  push({ type: 'tag', before: library.snapshot() })
  nav.tab = 'folders'
  show()
}
/** 收藏頁只列出同時有這些標籤的書（清掉其他篩選） */
export const openTagView = (tagIds) => openFiltered(() => library.showTags(tagIds))
/** 收藏頁只列出這個合集（'c:ID'）的書（清掉其他篩選） */
export const openCollectionView = (key) => openFiltered(() => library.showFolder(key))

/** 退一層 */
export function back() {
  const layer = nav.stack.pop()
  if (!layer) return
  layer.off()
  if (layer.type === 'tag') {
    nav.tab = layer.tab
    library.restore(layer.before)
  }
}

function dropAll() {
  const layers = nav.stack
  nav.stack = []
  for (const l of layers) l.off()
  return layers
}

/** 底部導覽列與「分享進來」：關掉蓋在上面的畫面再切換；在標籤結果上開的展示頁，點「資料夾」只退回標籤結果 */
export function goTab(tab) {
  if (tab === 'folders' && nav.stack.some((l) => l.type === 'tag')) {
    while (top().type !== 'tag') back()
    return
  }
  const tag = dropAll().find((l) => l.type === 'tag')
  if (tag) library.restore(tag.before)
  nav.tab = tab
}

/** 使用者在標籤結果裡自己改了篩選 → 變成正式的篩選，不再恢復舊的。回傳原本是不是暫時篩選 */
export function keepTagView() {
  if (!nav.stack.some((l) => l.type === 'tag')) return false
  dropAll()
  return true
}

/** 從收藏頁目前的列表抽一本；已經在隨機抽到的書上時替換它（不疊上去）。沒有書時回傳 false */
export function drawRandom() {
  const id = library.pickRandom()
  if (id == null) return false
  const t = top()
  if (t?.random) switchBook(id)
  else openBookView(id, { random: true })
  return true
}
