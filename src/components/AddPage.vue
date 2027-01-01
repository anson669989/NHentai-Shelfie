<template>
  <section class="page add-page">
    <!-- 頂部固定：ID 輸入＋加入＋資料夾（加入只做本機動作，不等網路） -->
    <div class="add-top">
      <div class="add-inner">
        <form class="id-row" @submit.prevent="submit">
          <input
            ref="inputEl"
            v-model="raw"
            class="input id-input"
            type="text"
            inputmode="numeric"
            enterkeyhint="done"
            autocomplete="off"
            :placeholder="t('add.placeholder')"
            @input="checkDuplicate"
            @paste="onPaste"
          />
          <button type="submit" class="btn primary" :disabled="!parsedId || saving">
            {{ t('add.submit') }}
          </button>
        </form>
        <p v-if="raw && !parsedId" class="field-error">{{ t('err.INVALID_ID') }}</p>
        <div class="folder-pick">
          <div class="folder-pick-row">
            <button class="select-like" :aria-label="t('add.folders')" @click="pickFolders">
              <span class="muted small">{{ t('add.folders') }}：</span>
              <span class="folder-select-name">{{ selectedNames || t('add.noFolder') }}</span>
              <span class="caret">▾</span>
            </button>
            <!-- 回到預設（未分類＋未讀） -->
            <button class="btn icon reset-btn" :aria-label="t('add.resetFolders')" :title="t('add.resetFolders')" @click="resetFolders">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 12a8 8 0 1 1-2.34-5.66" />
                <path d="M20 4v5h-5" />
              </svg>
            </button>
          </div>
        </div>
        <!-- 已收藏提示（只查本機） -->
        <div v-if="dup" class="notice warn small">
          <strong>{{ t('add.duplicate', { id: dup.book.gallery_id }) }}</strong>
          <span v-if="dup.book.title"> · {{ dup.book.title }}</span>
          <div>{{ t('add.inFolders', { names: folderNames(dup.folders) }) }}</div>
        </div>
      </div>
    </div>

    <QueueBanner show-progress />

    <!-- 最近加入（背景查到書名、封面後自動更新）｜最近看過（按「開啟網頁」的書）；記住上次選的那一邊 -->
    <div ref="bodyEl" class="add-body">
      <div class="add-inner">
        <div class="recent-head">
          <h3 v-if="!historyOn" class="recent-title">{{ t('add.recent') }}</h3>
          <div v-else class="recent-tabs" role="tablist">
            <button
              v-for="k in ['added', 'read']"
              :key="k"
              type="button"
              role="tab"
              class="recent-tab"
              :class="{ on: tab === k }"
              :aria-selected="tab === k"
              @click="chooseTab(k)"
            >
              {{ t(k === 'read' ? 'add.read' : 'add.recent') }}
            </button>
          </div>
          <button v-if="tab === 'read' && recent.length" type="button" class="recent-clear" @click="clearRead">{{ t('read.clear') }}</button>
        </div>
        <p v-if="!recent.length" class="add-empty muted">{{ loaded ? t(tab === 'read' ? 'read.empty' : 'add.hint') : '' }}</p>
        <!-- 點整條進展示頁（或依設定開網頁）；長按開「⋮」單本選單（與資料夾頁同一個） -->
        <ul v-else class="recent-list">
          <li
            v-for="b in recent"
            :key="b.gallery_id"
            v-longpress="() => openBookMenu(b)"
            class="recent-row"
            @click="tapBook(b, 'add')"
          >
            <BookRow :book="b" :view="view">
              <div v-if="tab === 'read'" class="recent-line muted">🕘 {{ readTime(b.read_at) }}</div>
              <div v-if="!view.hideFolders" class="recent-line muted">📁 {{ folderNames(b.folders) }}</div>
              <div v-if="view.showNote" class="recent-line muted">{{ view.hideNote ? '' : b.note || '' }}</div>
            </BookRow>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import QueueBanner from './QueueBanner.vue'
import BookRow from './BookRow.vue'
import {
  getBook,
  getBookPlaces,
  quickAdd,
  listPlaces,
  listRecentBooks,
  listReadBooks,
  clearReadHistory,
  readVersion,
  dataVersion,
  sharedInput,
} from '../services/library.js'
import { parseGalleryId } from '../services/parse.js'
import { settings, setSetting } from '../services/settings.js'
import { t, errText, currentLang } from '../i18n.js'
import { confirmDialog, toast } from '../ui.js'
import { tapBook, openBookMenu, liveFolderSheet } from './bookActions.js'
import { viewOptions } from './viewOptions.js'
import { bookFolderLabels } from './folderRows.js'

const props = defineProps({ active: Boolean })

const inputEl = ref(null)
const raw = ref('')
const saving = ref(false)
const dup = ref(null)
const folders = ref([]) // 資料夾＋合集
const selected = ref([])
const recent = shallowRef([]) // 目前那一邊的清單
const loaded = ref(false)
const bodyEl = ref(null)
const historyOn = computed(() => settings.read_history === '1')
const tab = computed(() => (historyOn.value && settings.recent_tab === 'read' ? 'read' : 'added'))

/** 顯示備註與媽媽模式（最近加入） */
const view = computed(() => viewOptions(settings, 'add'))
const parsedId = computed(() => parseGalleryId(raw.value))
/** 資料夾顯示文字：未分類（沒有使用者資料夾時）→ 未讀 → 典藏 → 使用者資料夾 → 合集 */
const folderNames = (list) => bookFolderLabels(list, t).join('、')
const selectedNames = computed(() => folderNames(folders.value.filter((f) => selected.value.includes(f.id))))

async function loadFolders() {
  folders.value = await listPlaces()
  let last = []
  try {
    last = JSON.parse(settings.last_folders || '[]')
  } catch {
    last = []
  }
  // 記住上次選的資料夾（過濾掉已刪除的）
  if (!selected.value.length) selected.value = last.filter((id) => folders.value.some((f) => f.id === id))
  else selected.value = selected.value.filter((id) => folders.value.some((f) => f.id === id))
}

let loadSeq = 0
async function loadRecent() {
  const seq = ++loadSeq
  const list = await (tab.value === 'read' ? listReadBooks : listRecentBooks)(settings.recent_limit)
  if (seq !== loadSeq) return // 已經切到另一邊，舊的結果不要
  recent.value = list
  loaded.value = true
}

/** 切換最近加入／最近看過；先清空，避免在新標題下看到另一邊的書 */
function chooseTab(k) {
  if (tab.value === k) return
  recent.value = []
  loaded.value = false
  if (bodyEl.value) bodyEl.value.scrollTop = 0
  setSetting('recent_tab', k).catch((err) => toast(errText(err)))
}
const readTime = (ms) => new Date(ms).toLocaleString(currentLang.value, { dateStyle: 'medium', timeStyle: 'short' })
async function clearRead() {
  if (!(await confirmDialog(t('read.clearConfirm'), { okText: t('read.clear'), danger: true }))) return
  try {
    await clearReadHistory()
  } catch (err) {
    toast(errText(err))
  }
}
watch(
  () => [tab.value, readVersion.value],
  () => {
    if (props.active) loadRecent().catch(() => {})
  },
)

watch(
  () => [props.active, dataVersion.value, settings.recent_limit],
  ([active]) => {
    if (!active) return
    loadFolders().catch(() => {})
    loadRecent().catch(() => {})
    if (parsedId.value) checkDuplicate()
  },
  { immediate: true },
)

// 從瀏覽器分享進來：填入 ID，資料夾維持上次的選擇，按一下「加入」即可
watch(sharedInput, async (v) => {
  if (!v) return
  if (!v.id) {
    toast(t('share.noId'))
    return
  }
  raw.value = String(v.id)
  await loadFolders()
  await checkDuplicate()
})

/** 輸入時只做本機重複檢查，不上網 */
async function checkDuplicate() {
  const id = parsedId.value
  if (!id) {
    dup.value = null
    return
  }
  const book = await getBook(id)
  if (parsedId.value !== id) return
  dup.value = book ? { book, folders: await getBookPlaces(id) } : null
}

function onPaste() {
  // 貼上網址或 #123456：等 v-model 更新後只留數字
  setTimeout(() => {
    const id = parsedId.value
    if (id) {
      raw.value = String(id)
      checkDuplicate()
    }
  }, 0)
}

/** 套用新的資料夾選擇：立刻記住（重開 App 仍在）並重新檢查已收藏提示 */
async function applySelected(ids) {
  selected.value = ids
  await setSetting('last_folders', JSON.stringify(ids))
  checkDuplicate()
  return ids
}

/** 選資料夾：改了就存（含未讀、典藏與分隔線，順序和管理資料夾一致） */
async function pickFolders() {
  await liveFolderSheet(t('add.folders'), {
    getSelected: () => selected.value,
    toggle: (id) =>
      applySelected(selected.value.includes(id) ? selected.value.filter((v) => v !== id) : [...selected.value, id]),
    onCreated: async (id) => {
      folders.value = await listPlaces()
      if (!selected.value.includes(id)) await applySelected([...selected.value, id]) // 建立後自動勾選
    },
  })
}

/** 灰色重新載入鈕：資料夾回到預設＝只有「未讀」（沒有自建資料夾所以也是「未分類」） */
async function resetFolders() {
  try {
    if (!folders.value.length) folders.value = await listPlaces()
    const unread = folders.value.find((f) => f.kind === 'unread')
    await applySelected(unread ? [unread.id] : [])
  } catch (err) {
    toast(errText(err))
  }
}

/** 「先存、後查」：只做本機動作，三種情況都立刻清空輸入框 */
async function submit() {
  const id = parsedId.value
  if (!id || saving.value) return
  const keepFocus = document.activeElement === inputEl.value
  saving.value = true
  try {
    const r = await quickAdd(id, selected.value)
    if (r.kind === 'new') toast(t('add.added', { id }))
    // 重複收藏的提示比較長：放在畫面上半部、加寬、多留一點時間
    else if (r.kind === 'already')
      toast(t('add.alreadyHere', { id, names: folderNames(r.originalFolders) }), { top: true, ms: 3500 })
    else toast(t('add.addedExisting', { id, names: folderNames(r.originalFolders) }), { top: true, ms: 3500 })
    raw.value = ''
    dup.value = null
    await setSetting('last_folders', JSON.stringify(selected.value))
    await nextTick()
    if (keepFocus) inputEl.value?.focus() // 方便連續輸入
  } catch (err) {
    toast(errText(err))
  } finally {
    saving.value = false
  }
}
</script>
