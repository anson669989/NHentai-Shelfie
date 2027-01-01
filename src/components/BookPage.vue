<template>
  <!-- 書籍展示頁：蓋在原本的分頁上（底下的分頁不卸載，返回時捲動位置還在）。標題列固定，內容捲動 -->
  <section class="page book-page">
    <header class="book-head">
      <button class="book-head-btn" :aria-label="t('detail.back')" @click="picked.length ? clearPicked() : back()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <h1 class="book-head-id">#{{ layer.id }}</h1>
      <button class="book-head-btn" :aria-label="t('book.menu')" @click="openBookMenu(menuBook)">
        <span aria-hidden="true">⋮</span>
      </button>
    </header>

    <div ref="body" class="book-body">
      <div v-if="book" class="book-inner">
        <div class="book-top">
          <div class="book-cover">
            <div v-if="view.hideCover && src" class="cover-mama" />
            <img v-else-if="src && !broken" :src="src" alt="" draggable="false" @error="broken = true" />
            <div v-else class="cover-placeholder" :class="isLoadingStatus(book) ? 'st-loading' : 'st-failed'">
              <span class="ph-text">{{ t(statusKey(book)) }}</span>
            </div>
          </div>
          <div class="book-info">
            <template v-if="!view.hideTitle">
              <h2 class="book-title">{{ titles[0] || t(statusKey(book)) }}</h2>
              <p v-if="titles[1]" class="book-subtitle">{{ titles[1] }}</p>
            </template>
            <p v-if="book.title && showsStatus(book)" class="book-status">{{ t(statusKey(book)) }}</p>
            <p v-if="detail.numPages" class="book-pages">{{ t('detail.pages', { n: detail.numPages }) }}</p>
          </div>
        </div>

        <div class="book-actions">
          <button class="btn primary" @click="openBook(book)">{{ t('detail.openWeb') }}</button>
          <button v-if="layer.random" class="btn" @click="again">🎲 {{ t('random.again') }}</button>
        </div>

        <section v-if="!view.hideFolders" class="book-sec">
          <h3>{{ t('settings.folders') }}</h3>
          <div class="chips">
            <span v-if="!hasUserFolder" class="chip plain">{{ t('folder.uncat') }}</span>
            <span v-for="f in detail.folders" :key="f.id" class="chip folder">
              <span class="chip-text">{{ folderLabel(f, t) }}</span>
              <button class="chip-x" :aria-label="t('book.removeFromFolder', { name: folderLabel(f, t) })" @click="removeFolder(f)">✕</button>
            </span>
            <button class="chip add" @click="openClassifySheet(book.gallery_id)">＋ {{ t('detail.addFolder') }}</button>
          </div>
        </section>

        <!-- 所屬合集：點名稱列出整個合集；第幾集，以及前往上一集／下一集 -->
        <section v-if="detail.collections.length && !view.hideFolders" class="book-sec">
          <h3>{{ t('collection.title') }}</h3>
          <div v-for="c in detail.collections" :key="c.id" class="book-collection">
            <p class="book-collection-name"><button class="name-link" @click="openCollectionView(c.id)">{{ c.name }}</button><span class="muted">　{{ t('collection.position', { i: c.index, n: c.total }) }}</span></p>
            <div class="book-actions">
              <button class="btn" :disabled="!c.prev" @click="switchBook(c.prev)">‹ {{ t('collection.prev') }}</button>
              <button class="btn" :disabled="!c.next" @click="switchBook(c.next)">{{ t('collection.next') }} ›</button>
            </div>
          </div>
        </section>

        <section v-if="book.note && !view.hideNote" class="book-sec">
          <h3>{{ t('book.note') }}</h3>
          <p class="book-note">{{ book.note }}</p>
        </section>

        <!-- 標籤：點＝看 App 內的書；長按＝進入多選，之後點＝加選或取消；原作與語言只顯示 -->
        <template v-if="groups.length">
          <button v-if="view.collapseTags && !tagsShown" class="btn block" @click="tagsShown = true">{{ t('detail.showTags') }}</button>
          <template v-else>
            <p class="book-hint">{{ t('detail.tagHint') }}</p>
            <section v-for="g in groups" :key="g.type" class="book-sec">
              <h3>{{ t('tagType.' + g.type) }}</h3>
              <div class="chips">
                <template v-for="tag in g.tags" :key="tag.id">
                  <button
                    v-if="g.active"
                    v-longpress="(e) => startPick(tag.id, e)"
                    class="chip"
                    :class="{ on: picked.includes(tag.id) }"
                    :aria-pressed="picked.length ? picked.includes(tag.id) : undefined"
                    @click="picked.length ? togglePick(tag.id) : openTagView([tag.id])"
                  >
                    <span class="chip-text"
                      >{{ tag.label || tag.name
                      }}<span v-if="showOriginal && tag.label && tag.label !== tag.name" class="tag-orig">{{ tag.name }}</span></span
                    >
                  </button>
                  <span v-else class="chip plain">
                    <span class="chip-text">{{ tag.name }}</span>
                  </span>
                </template>
              </div>
            </section>
          </template>
        </template>
      </div>
    </div>

    <!-- 多選標籤的動作列：固定在內容下方，不蓋住標籤 -->
    <footer v-if="picked.length" class="tag-bar">
      <div class="tag-bar-head">
        <span class="tag-bar-text">
          <strong>{{ t('collection.picked', { n: picked.length }) }}</strong>
          <span class="muted small">{{ t('detail.searchLang', { lang: t('searchLang.' + (siteLang || 'none')) }) }}</span>
        </span>
        <button class="btn text" @click="clearPicked">{{ t('common.cancel') }}</button>
      </div>
      <div class="book-actions">
        <button class="btn" @click="openTagView([...picked])">{{ t('detail.findInApp') }}</button>
        <button class="btn primary" @click="searchSite">{{ t('detail.searchSite') }}</button>
      </div>
    </footer>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { coverSrc, dataVersion, getBookDetail, openTagSearch, removeBooksFromFolder } from '../services/library.js'
import { FILTER_TAG_TYPES } from '../services/parse.js'
import { searchLanguage } from '../services/tagSearch.js'
import { settings } from '../services/settings.js'
import { t, errText, currentLang } from '../i18n.js'
import { pushBackHandler, toast } from '../ui.js'
import { openBook, openBookMenu, openClassifySheet, openOrCopy } from './bookActions.js'
import { statusKey, isLoadingStatus, showsStatus } from './bookStatus.js'
import { folderLabel } from './folderRows.js'
import { viewOptions } from './viewOptions.js'
import { back, currentBook, drawRandom, openCollectionView, openTagView, switchBook } from './nav.js'

// layer：nav.js 堆疊裡的那一層；App.vue 以 layer.key 當 :key，所以一個元件只對應一本書
const props = defineProps({ layer: { type: Object, required: true } })

const TYPE_ORDER = ['artist', 'group', 'character', 'parody', 'tag', 'category', 'language']

const body = ref(null)
const broken = ref(false)
const tagsShown = ref(props.layer.picked.length > 0) // 媽媽模式：還在多選標籤時不收合
/** 上次載入的內容留在 layer.detail：從標籤結果返回時立刻顯示，捲動位置才接得上 */
const detail = computed(() => props.layer.detail || {})
const book = computed(() => detail.value.book || null)
const menuBook = computed(() => book.value || { gallery_id: props.layer.id })
const src = computed(() => coverSrc(book.value))
const view = computed(() => viewOptions(settings, props.layer.from))
const showOriginal = computed(() => settings.tag_show_original === '1')
const titles = computed(() => [...new Set([book.value.title_en || book.value.title, book.value.title_ja].filter(Boolean))])
const hasUserFolder = computed(() => detail.value.folders.some((f) => f.kind === 'user'))
const groups = computed(() =>
  TYPE_ORDER.map((type) => ({
    type,
    active: FILTER_TAG_TYPES.includes(type),
    tags: (detail.value.tags || []).filter((x) => x.type === type),
  })).filter((g) => g.tags.length),
)

async function load() {
  const { layer } = props
  const d = await getBookDetail(layer.id, currentLang.value)
  // 查詢期間已經離開這頁，或按了「再抽一本」換成別本 → 不處理
  if (currentBook.value?.key !== myKey) return
  if (d) layer.detail = d
  else back() // 書已被刪除
}
const myKey = props.layer.key
const reload = () => load().catch((e) => toast(errText(e)))

onMounted(async () => {
  const top = props.layer.scrollTop
  await reload()
  await nextTick()
  if (top && body.value) body.value.scrollTop = top
})
// 離開時記住捲動位置，從標籤結果返回時接回去（「再抽一本」換了 key，不記）
onBeforeUnmount(() => {
  if (props.layer.key === myKey && body.value) props.layer.scrollTop = body.value.scrollTop
})
watch(() => [dataVersion.value, currentLang.value, settings.tag_translate], reload)
watch(src, () => (broken.value = false)) // 重新下載封面後再試一次

async function removeFolder(f) {
  try {
    await removeBooksFromFolder([props.layer.id], f.id)
  } catch (e) {
    toast(errText(e))
  }
}

// ---- 多選標籤：記在 layer.picked，從「在 App 內找」的結果返回時還在，可以接著增減 ----
const picked = computed(() => props.layer.picked)
const siteLang = computed(() => searchLanguage(settings.tag_search_lang, currentLang.value))
const setPicked = (ids) => (props.layer.picked = ids)
const clearPicked = () => setPicked([])
const togglePick = (id) => setPicked(picked.value.includes(id) ? picked.value.filter((x) => x !== id) : [...picked.value, id])
async function startPick(id, e) {
  const chip = e.target.closest('.chip')
  if (!picked.value.includes(id)) togglePick(id)
  await nextTick()
  chip?.scrollIntoView({ block: 'nearest' }) // 動作列出現後，靠近底部的標籤可能被擠到畫面外
}
const searchSite = () => {
  const tags = picked.value.map((id) => detail.value.tags.find((x) => x.id === id))
  return openOrCopy(() => openTagSearch(tags, siteLang.value))
}
// 返回鍵先離開多選
let offBack = null
const dropBack = () => {
  offBack?.()
  offBack = null
}
watch(
  () => picked.value.length > 0,
  (on) => {
    dropBack()
    if (on) offBack = pushBackHandler(clearPicked)
  },
  { immediate: true },
)
onBeforeUnmount(dropBack)
// 重新載入後已經沒有的標籤從選取拿掉
watch(
  () => detail.value.tags,
  (tags) => {
    if (tags && picked.value.some((id) => !tags.some((x) => x.id === id))) setPicked(picked.value.filter((id) => tags.some((x) => x.id === id)))
  },
)

function again() {
  if (!drawRandom()) toast(t('filter.noResult'))
}
</script>
