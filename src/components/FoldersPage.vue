<template>
  <section class="page folders-page">
    <!-- 多選模式的上方列 -->
    <header v-if="selecting" class="folder-bar select-bar">
      <button class="btn text" @click="exitSelect">{{ t('common.cancel') }}</button>
      <!-- 重新載入圖示：更新選取書籍的書名與標籤，不重抓已有的封面 -->
      <span class="select-count">
        {{ t('select.count', { n: selected.size }) }}
        <button
          class="sheet-head-btn"
          :disabled="!selected.size"
          :aria-label="t('settings.refreshInfo')"
          :title="t('settings.refreshInfo')"
          @click="batchRefresh"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 12a8 8 0 1 1-2.34-5.66" />
            <path d="M20 4v5h-5" />
          </svg>
        </button>
      </span>
      <button class="btn text" @click="selectAll">
        {{ allSelected ? t('select.none') : t('select.all') }}
      </button>
    </header>
    <header v-else class="folder-bar filter-bar">
      <!-- 第一列：標籤／作者／社團（可打字）｜排序 -->
      <div class="filter-row">
        <TagFilter
          ref="tagFilter"
          :model-value="tagIds"
          :mode="tagMode"
          @update:model-value="setTags"
          @update:mode="setTagMode"
          :options="tagOptions"
          :show-original="settings.tag_show_original === '1'"
        />
        <select class="sort-select" :value="sortMode" :disabled="sortMode === 'position'" @change="changeSort($event.target.value)">
          <option v-if="sortMode === 'position'" value="position">{{ t('sort.position') }}</option>
          <option v-for="m in SORT_MODES" :key="m" :value="m">{{ t('sort.' + m) }}</option>
        </select>
      </div>
      <!-- 第二列：作品名稱／備註／ID｜資料夾篩選（多選） -->
      <div class="filter-row">
        <div class="tag-input-wrap">
          <input
            v-model="textInput"
            class="input text-search"
            type="search"
            enterkeyhint="search"
            autocomplete="off"
            :aria-label="t('filter.textPlaceholder')"
            :placeholder="t('filter.textPlaceholder')"
            @input="onTextInput"
            @keydown.enter.prevent="$event.target.blur()"
          />
          <button v-if="textInput" class="input-clear" type="button" :aria-label="t('filter.clear')" @click="clearText(), onTextInput()">
            ✕
          </button>
        </div>
        <button class="select-like folder-select" :aria-label="t('filter.folderTitle')" @click="openPicker">
          <span class="folder-select-name">{{ pickerLabel }}</span>
          <small v-if="folderCount != null" class="muted">({{ folderCount }})</small>
          <span class="caret">▾</span>
        </button>
      </div>
    </header>

    <!-- 本數、清除篩選與隨機：固定一列，不浮在封面上 -->
    <div v-if="!selecting" class="filter-result">
      <span class="filter-count">{{ t(filtering ? 'filter.found' : 'filter.total', { n: books.length }) }}</span>
      <button v-if="filtering" class="btn text" @click="clearAllFilters">{{ t('filter.clearAll') }}</button>
      <button class="btn random-btn" :disabled="!books.length" @click="drawRandom">🎲 {{ t('random.pick') }}</button>
    </div>

    <QueueBanner />

    <div v-if="loaded && !books.length" class="empty">
      <p v-if="filtering">{{ t('filter.noResult') }}</p>
      <template v-else>
        <p>{{ t('folder.empty') }}</p>
        <p class="muted">{{ t('folder.emptyHint') }}</p>
      </template>
    </div>
    <CoverGrid
      v-else
      ref="grid"
      :books="books"
      :columns="Number(settings.grid_columns) || 3"
      :selecting="selecting"
      :selected-ids="selected"
      v-bind="view"
      @open="(b) => tapBook(b, 'library')"
      @longpress="startSelect"
      @toggle="toggle"
      @menu="bookMenu"
    />

    <!-- 多選模式的下方動作列 -->
    <footer v-if="selecting" class="select-actions">
      <button class="select-action" :disabled="!selected.size" @click="batchClassify">
        <span class="sa-icon" aria-hidden="true">📁</span>{{ t('select.classify') }}
      </button>
      <!-- 正在看「未讀」時，右邊的「從此資料夾移除」就是同一件事，不重複顯示 -->
      <button v-if="currentFolder?.kind !== 'unread'" class="select-action" :disabled="!selected.size" @click="batchRemoveUnread">
        <span class="sa-icon" aria-hidden="true">📖</span>{{ t('select.removeUnread') }}
      </button>
      <button v-if="currentFolder" class="select-action" :disabled="!selected.size" @click="batchRemove">
        <span class="sa-icon" aria-hidden="true">➖</span>{{ t(currentFolder.kind === 'collection' ? 'collection.removeHere' : 'select.removeFromFolder') }}
      </button>
      <button class="select-action danger" :disabled="!selected.size" @click="batchDelete">
        <span class="sa-icon" aria-hidden="true">🗑</span>{{ t('select.delete') }}
      </button>
    </footer>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import CoverGrid from './CoverGrid.vue'
import QueueBanner from './QueueBanner.vue'
import TagFilter from './TagFilter.vue'
import {
  dataVersion,
  listBooks,
  listTagOptions,
  listFolders,
  listFolderItems,
  listPlaces,
  listCollections,
  folderCounts,
  sortModeOf,
  setSortMode,
  SORT_MODES,
  reorderFolderItems,
  addBooksToFolders,
  removeBooksFromFolder,
  deleteBooks,
  removeFromUnread,
} from '../services/library.js'
import { settings, setSetting } from '../services/settings.js'
import {
  normalizeFolderFilter,
  toggleFolderFilter,
  sortKeyOf,
  hasActiveFilter,
  normalizeSearchText,
  isAllFolders,
  normalizeFilterMode,
  DEFAULT_TAG_MODE,
  DEFAULT_FOLDER_MODE,
} from '../services/filter.js'
import { t, errText, currentLang } from '../i18n.js'
import { actionSheet, confirmDialog, toast, pushBackHandler } from '../ui.js'
import { tapBook, openBookMenu, pickFoldersDialog, promptNewFolder } from './bookActions.js'
import { viewOptions } from './viewOptions.js'
import { folderLabel, buildFolderRows } from './folderRows.js'
import { nav, registerLibrary, keepTagView, drawRandom } from './nav.js'
import { pickRandomId } from './randomBook.js'
import { promptNewCollection } from './collectionManager.js'
import { confirmRefreshInfo } from './refreshInfo.js'
import { openFolderManager, openItemMenu } from './folderManager.js'

const props = defineProps({ active: Boolean })

const folders = ref([]) // 資料夾＋合集（合集的 id 是 'c:ID'、kind 為 'collection'）
const books = shallowRef([]) // 整批取代、不改內容：上千本不必逐本做成響應式物件
// 篩選：資料夾（多選，記在設定）、標籤（多選）、文字；文字與標籤每次開 App 清空。
// 多選的邏輯由各自的「篩選方式」決定（排除／包含任一／全部符合）：資料夾預設「包含任一」、和勾選一起記在設定；
// 標籤預設「全部符合」、和勾選一樣每次開 App 回到預設
const folderFilter = ref(normalizeFolderFilter(settings.folder_filter))
const folderMode = ref(normalizeFilterMode(settings.folder_filter_mode, DEFAULT_FOLDER_MODE))
const tagIds = ref([])
const tagMode = ref(DEFAULT_TAG_MODE)
const tagOptions = shallowRef([])
const textInput = ref('')
const searchText = ref('') // 停止輸入約 300 ms 後才更新
const tagFilter = ref(null)
const sortMode = ref('added_desc')
const counts = ref({ all: 0, uncat: 0, byFolder: {} })
const loaded = ref(false)
const grid = ref(null)

// ---- 多選模式 ----
const selecting = ref(false)
const selected = ref(new Set())
let removeBack = null

const countOf = (key) =>
  key === 'all' ? counts.value.all : key === 'uncat' ? counts.value.uncat : counts.value.byFolder[key] || 0
/**
 * 只篩選一個資料夾時才有（⋮ 與多選批次的「從此資料夾移除」）；含系統資料夾「未讀」「典藏」。
 * 「全部」「未分類」、多選，或篩選方式是「排除」（列出的書都不在這個資料夾裡）為 null
 */
const currentFolder = computed(() => {
  const f = folderFilter.value
  if (folderMode.value === 'exclude') return null
  return f.length === 1 ? folders.value.find((x) => x.id === f[0]) || null : null
})
const nameOf = (key) =>
  key === 'all'
    ? t('folder.all')
    : key === 'uncat'
      ? t('folder.uncat')
      : folderLabel(folders.value.find((f) => f.id === key), t)
/** 資料夾篩選方式不是預設（包含任一）且有勾選時，按鈕文字前面標出來，例如「排除：未讀」 */
const folderModeShown = computed(() => !isAllFolders(folderFilter.value) && folderMode.value !== DEFAULT_FOLDER_MODE)
const pickerLabel = computed(() => {
  const text =
    folderFilter.value.length === 1 ? nameOf(folderFilter.value[0]) : t('filter.foldersN', { n: folderFilter.value.length })
  return folderModeShown.value ? t('filter.modePrefix', { mode: t('filter.mode.' + folderMode.value), text }) : text
})
/** 按鈕上的本數：只選一個才顯示；「排除」時那個數字不是列表的本數，所以不顯示 */
const folderCount = computed(() =>
  folderFilter.value.length === 1 && !(folderModeShown.value && folderMode.value === 'exclude')
    ? countOf(folderFilter.value[0])
    : null,
)
const filter = computed(() => ({
  folders: folderFilter.value,
  folderMode: folderMode.value,
  tagIds: tagIds.value,
  tagMode: tagMode.value,
  text: searchText.value,
}))
const filtering = computed(() => hasActiveFilter(filter.value))
/** 顯示備註與媽媽模式（收藏頁） */
const view = computed(() => viewOptions(settings, 'library'))
const allSelected = computed(() => books.value.length > 0 && selected.value.size === books.value.length)

// 連續觸發時只採用最後一次的結果（書的列表與其他資料各記各的：只換篩選條件時不重查後者）
let booksSeq = 0
let reloadSeq = 0
/** 依目前的篩選條件重新查詢書的列表 */
async function loadBooks() {
  const seq = ++booksSeq
  const mode = sortModeOf(sortKeyOf(folderFilter.value, folderMode.value), folders.value)
  const list = await listBooks(filter.value, mode)
  if (seq !== booksSeq) return
  sortMode.value = mode
  books.value = list
  loaded.value = true
  if (selecting.value) {
    // 已不在列表中的書（被刪除、被移出）從選取中拿掉
    const ids = new Set(list.map((b) => b.gallery_id))
    selected.value = new Set([...selected.value].filter((id) => ids.has(id)))
  }
}

/** 資料有變動：資料夾、標籤選項、本數與書的列表全部重新查詢 */
async function reload() {
  const seq = ++reloadSeq
  const [folderRows, collections, options, countList] = await Promise.all([
    listFolders(),
    listCollections(),
    listTagOptions(currentLang.value),
    folderCounts(),
  ])
  if (seq !== reloadSeq) return
  const folderList = [...folderRows, ...collections]
  folders.value = folderList
  tagOptions.value = options
  counts.value = countList
  // 勾選的資料夾被刪除 → 從篩選拿掉（全都沒了就回到「全部」）
  const ff = normalizeFolderFilter(folderFilter.value, folderList.map((f) => f.id))
  if (JSON.stringify(ff) !== JSON.stringify(folderFilter.value)) {
    await setFolderFilter(ff, false)
    grid.value?.scrollToTop?.()
  }
  // 標籤已經沒有書了 → 從篩選拿掉（從展示頁點進來的暫時篩選保留，顯示 0 本，不要變成全部）
  if (tagIds.value.length && !inTagView()) {
    const known = new Set(options.map((o) => o.id))
    if (tagIds.value.some((id) => !known.has(id))) tagIds.value = tagIds.value.filter((id) => known.has(id))
  }
  await loadBooks()
}

// 篩選條件改變 → 重新查詢列表並捲回頂端
async function applyFilter() {
  try {
    await loadBooks()
    grid.value?.scrollToTop?.()
  } catch (e) {
    toast(errText(e))
  }
}
// ---- 使用者改篩選條件。從展示頁點標籤或合集進來的是暫時篩選，一改就變成正式的（nav.js 的 keepTagView） ----
const inTagView = () => nav.stack.some((l) => l.type === 'tag')
async function userChanged() {
  if (keepTagView()) await saveFolderFilter() // 暫時篩選期間設定裡仍是舊的，這裡才寫入目前的
}
/** 只有資料夾篩選與它的篩選方式在重開 App 後保留 */
async function saveFolderFilter() {
  await setSetting('folder_filter', JSON.stringify(folderFilter.value))
  await setSetting('folder_filter_mode', folderMode.value)
}

async function setTags(ids) {
  tagIds.value = ids
  await userChanged()
  await applyFilter()
}
async function setTagMode(mode) {
  tagMode.value = mode
  await userChanged()
  if (tagIds.value.length) await applyFilter() // 沒勾標籤時換篩選方式不影響結果
}

let textTimer = null
function onTextInput() {
  clearTimeout(textTimer)
  textTimer = setTimeout(async () => {
    const text = normalizeSearchText(textInput.value)
    if (text === searchText.value) return
    searchText.value = text
    await userChanged()
    await applyFilter()
  }, textInput.value ? 300 : 0)
}
function clearText() {
  clearTimeout(textTimer)
  textInput.value = ''
}

async function setFolderFilter(value, apply = true) {
  folderFilter.value = normalizeFolderFilter(value)
  keepTagView()
  await saveFolderFilter()
  if (apply) await applyFilter()
}

/** 換資料夾的篩選方式（記在設定）；回傳實際套用的值給選單顯示 */
async function setFolderMode(mode) {
  folderMode.value = normalizeFilterMode(mode, DEFAULT_FOLDER_MODE)
  keepTagView()
  await saveFolderFilter()
  if (!isAllFolders(folderFilter.value)) await applyFilter() // 「全部」時換篩選方式不影響結果
  return folderMode.value
}

/** 一次換掉所有篩選條件（不寫設定）並重新查詢 */
async function applyState(s) {
  clearTimeout(textTimer)
  tagFilter.value?.hide()
  exitSelect()
  folderFilter.value = normalizeFolderFilter(s.folders, folders.value.map((f) => f.id)) // 期間被刪除的資料夾拿掉
  folderMode.value = s.folderMode
  tagIds.value = s.tagIds
  tagMode.value = s.tagMode
  textInput.value = searchText.value = s.text
  try {
    await loadBooks()
    await nextTick() // 從「沒有結果」變成有書時，封面牆要等重畫才存在
    grid.value?.restoreScroll?.(s.scroll)
  } catch (e) {
    toast(errText(e))
  }
}
const NO_FILTER = { folders: ['all'], folderMode: DEFAULT_FOLDER_MODE, tagIds: [], tagMode: DEFAULT_TAG_MODE, text: '', scroll: 0 }
let lastRandom = null
registerLibrary({
  snapshot: () => ({
    folders: folderFilter.value,
    folderMode: folderMode.value,
    tagIds: tagIds.value,
    tagMode: tagMode.value,
    text: normalizeSearchText(textInput.value),
    scroll: grid.value?.getScroll?.() || 0,
  }),
  showTags: (ids) => applyState({ ...NO_FILTER, tagIds: ids }),
  showFolder: async (key) => {
    try {
      folders.value = await listPlaces() // 在別頁剛建立的合集，這裡的清單可能還沒有
    } catch (e) {
      toast(errText(e))
    }
    await applyState({ ...NO_FILTER, folders: [key] })
  },
  restore: applyState,
  pickRandom: () => (lastRandom = pickRandomId(books.value, lastRandom)),
})

/** 「清除全部篩選」：勾選、文字都清掉，兩個篩選方式也回到預設 */
async function clearAllFilters() {
  keepTagView()
  try {
    await applyState(NO_FILTER)
    await saveFolderFilter()
  } catch (e) {
    toast(errText(e))
  }
}

watch(
  () => [props.active, dataVersion.value, currentLang.value, settings.tag_translate],
  ([active]) => {
    if (active) reload().catch((e) => toast(errText(e)))
    else {
      exitSelect()
      tagFilter.value?.hide() // 切到別頁時收合標籤清單
    }
  },
  { immediate: true },
)

function startSelect(book) {
  if (!selecting.value) {
    selecting.value = true
    selected.value = new Set()
    removeBack = pushBackHandler(exitSelect) // 返回鍵先退出多選模式
  }
  toggle(book, true)
}

function toggle(book, forceOn = false) {
  const s = new Set(selected.value)
  if (s.has(book.gallery_id) && !forceOn) s.delete(book.gallery_id)
  else s.add(book.gallery_id)
  selected.value = s
}

function selectAll() {
  selected.value = allSelected.value ? new Set() : new Set(books.value.map((b) => b.gallery_id))
}

function exitSelect() {
  selecting.value = false
  selected.value = new Set()
  removeBack?.()
  removeBack = null
}

async function batchClassify() {
  const ids = [...selected.value]
  let items = []
  let collections = []
  try {
    ;[items, collections] = await Promise.all([listFolderItems(), listCollections()])
  } catch (err) {
    toast(errText(err))
    return
  }
  // 排除目前所在的資料夾或合集；含未讀、典藏與分隔線（順序和管理資料夾一致）
  const here = currentFolder.value?.id
  const others = items.filter((x) => !(x.type === 'folder' && x.id === here))
  collections = collections.filter((c) => c.id !== here)
  const picked = await pickFoldersDialog(t('select.classifyTitle', { n: ids.length }), buildFolderRows(others, t, { collections }))
  if (!picked?.length) return
  try {
    await addBooksToFolders(ids, picked)
    toast(t('select.classified', { n: ids.length, f: picked.length }))
    exitSelect()
  } catch (err) {
    toast(errText(err))
  }
}

async function batchRemove() {
  const ids = [...selected.value]
  const f = currentFolder.value
  if (!f) return
  try {
    await removeBooksFromFolder(ids, f.id)
    toast(t('select.removed', { n: ids.length }))
    exitSelect()
  } catch (err) {
    toast(errText(err))
  }
}

async function batchRefresh() {
  const ids = [...selected.value]
  try {
    if (await confirmRefreshInfo(ids.length, { ids })) exitSelect()
  } catch (err) {
    toast(errText(err))
  }
}

async function batchRemoveUnread() {
  try {
    const n = await removeFromUnread([...selected.value])
    toast(n ? t('select.unreadRemoved', { n }) : t('select.noUnread'))
    if (n) exitSelect()
  } catch (err) {
    toast(errText(err))
  }
}

async function batchDelete() {
  const ids = [...selected.value]
  const ok = await confirmDialog(t('select.deleteConfirm', { n: ids.length }), {
    okText: t('common.delete'),
    danger: true,
  })
  if (!ok) return
  try {
    await deleteBooks(ids)
    toast(t('select.deleted', { n: ids.length }))
    exitSelect()
  } catch (err) {
    toast(errText(err))
  }
}

// ---- 資料夾篩選（多選）：勾選即時套用、選單不關；標題旁的「篩選方式」可選排除／包含任一／全部符合；
// 右上角「全部清除」回到「全部」（篩選方式不變） ----
// 使用者資料夾與分隔線可在這裡直接拖曳排序（≡）、改名或刪除（⋯）；結果和「管理資料夾」同步
function openPicker() {
  return folderPicker({ top: 0 })
}
/** scroll：捲動位置記憶；管理資料夾、改名、刪除後重開時傳同一個，停在原本的位置 */
async function folderPicker(scroll) {
  const row = (key, label) => ({ label: `${label} (${countOf(key)})`, value: key, check: true })
  let items = []
  let collections = []
  try {
    ;[items, collections] = await Promise.all([listFolderItems(), listCollections()])
  } catch (e) {
    toast(errText(e))
    return
  }
  // 最上方固定四列：全部、未分類、未讀、典藏（沒有 ≡／⋯），之後自動接一條分隔線與可拖曳的使用者資料夾、分隔線
  const action = await actionSheet(
    t('filter.folderTitle'),
    [
      row('all', t('folder.all')),
      row('uncat', t('folder.uncat')),
      ...buildFolderRows(items, t, { counts: counts.value, sortable: true, collections }),
      { divider: true },
      { label: '＋ ' + t('folder.new'), value: '__new' },
      { label: '＋ ' + t('collection.new'), value: '__col' },
      { label: '⚙ ' + t('folder.manage'), value: '__manage' },
    ],
    {
      tall: true,
      scroll,
      // 按住 ≡ 拖曳排序，放開才寫入；資料夾列的 value 是數字 id，分隔線是 's:ID'
      onReorder: (values) => reorderFolderItems(values.map((v) => (typeof v === 'number' ? 'f:' + v : v))),
      multi: {
        selected: folderFilter.value.slice(),
        toggle: async (key) => {
          await setFolderFilter(toggleFolderFilter(folderFilter.value, key))
          return folderFilter.value.slice()
        },
        clear: async () => {
          await setFolderFilter(['all'])
          return folderFilter.value.slice()
        },
        mode: { value: folderMode.value, default: DEFAULT_FOLDER_MODE, set: setFolderMode },
      },
    },
  )
  if (action === '__new') return showNew(promptNewFolder)
  if (action === '__col') return showNew(promptNewCollection)
  if (action === '__manage') {
    await openFolderManager()
    await reload().catch((e) => toast(errText(e)))
    return folderPicker(scroll)
  }
  if (action && typeof action === 'object' && 'more' in action) {
    const key = typeof action.more === 'number' ? 'f:' + action.more : action.more
    if (await openItemMenu(items, collections, key)) {
      await reload().catch((e) => toast(errText(e))) // 先更新清單與本數，再重開選單，方便連續操作
      folderPicker(scroll)
    }
  }
}

async function changeSort(mode) {
  await setSortMode(sortKeyOf(folderFilter.value, folderMode.value), mode) // 多選資料夾時改的是「全部」的排序
  await reload()
}

/** 新增資料夾或合集後切換過去 */
async function showNew(prompt) {
  const added = await prompt()
  if (added) await setFolderFilter([added.id])
}

// ---- 單本（選單與開網頁與新增頁共用 bookActions.js） ----
function bookMenu(book) {
  return openBookMenu(book, { currentFolder: currentFolder.value })
}
</script>
