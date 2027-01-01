<template>
  <!-- 尋找可能的合集：只列建議，按「建立」才寫入。蓋在設定頁上；從這裡開展示頁時保持掛載，返回後勾選與位置都還在 -->
  <section class="page book-page">
    <header class="book-head">
      <button class="book-head-btn" :aria-label="t('detail.back')" @click="back">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <h1 class="book-head-id">{{ t('suggest.title') }}</h1>
      <span class="book-head-btn" aria-hidden="true" />
    </header>
    <div class="book-body">
      <div class="book-inner">
        <p class="book-hint">{{ t('suggest.hint') }}</p>
        <p v-if="!list" class="muted">{{ t('suggest.searching') }}</p>
        <p v-else-if="!list.length" class="muted">{{ t('suggest.none') }}</p>
        <article v-for="s in shown" :key="s.keys[0]" class="card suggest-card">
          <p v-if="s.target" class="suggest-target">{{ t('suggest.addTo', { name: s.target.name }) }}</p>
          <input
            v-else
            v-model="s.name"
            class="input"
            maxlength="30"
            :aria-label="t('collection.namePlaceholder')"
            :placeholder="t('collection.namePlaceholder')"
            @input="names.set(s.keys[0], s.name)"
          />
          <p v-if="s.noAuthor" class="suggest-note">{{ t('suggest.noAuthor') }}</p>
          <!-- 每一集一段；同一集有好幾本時框起來，方便比對封面、刪掉多的 -->
          <section v-for="e in episodes(s)" :key="e.episode" class="suggest-ep" :class="{ dup: e.books.length > 1 }">
            <h3>
              {{ e.episode >= COMPILATION ? t('suggest.compilation') : t('suggest.episode', { n: e.episode }) }}
              <span v-if="e.books.length > 1" class="suggest-dup">{{ t('suggest.versions', { n: e.books.length }) }}</span>
            </h3>
            <div v-for="b in e.books" :key="b.gallery_id" v-longpress="() => menu(b.gallery_id)" class="recent-row suggest-row" @click="tapBook(b, 'add')">
              <label class="suggest-check" @click.stop>
                <input
                  type="checkbox"
                  :checked="b.picked"
                  :disabled="b.member"
                  :aria-label="`#${b.gallery_id}`"
                  @change="toggle(b, $event.target.checked)"
                />
              </label>
              <BookRow :book="b" :view="view">
                <div v-if="b.languages.length" class="recent-line muted">{{ b.languages.join('、') }}</div>
                <div v-if="!view.hideFolders" class="recent-line muted">📁 {{ bookFolderLabels(b.folders, t).join('、') }}</div>
                <div v-if="b.member" class="muted small">{{ t('suggest.member') }}</div>
              </BookRow>
              <button class="suggest-more" :aria-label="t('book.menu')" @click.stop="menu(b.gallery_id)">⋮</button>
            </div>
          </section>
          <p v-if="s.error" class="field-error">{{ s.error }}</p>
          <div class="book-actions">
            <button class="btn" :disabled="busy" @click="dismiss(s)">{{ t('suggest.dismiss') }}</button>
            <button class="btn primary" :disabled="busy || !canCreate(s)" @click="create(s)">{{ t(s.target ? 'suggest.add' : 'suggest.create') }}</button>
          </div>
        </article>
        <button v-if="list && list.length > limit" class="btn block" @click="limit += PAGE">{{ t('suggest.more', { n: list.length - limit }) }}</button>
        <button v-if="list && dismissed" class="btn text" :disabled="busy" @click="restore">{{ t('suggest.restore') }}</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  addSuggestedBooks,
  createCollection,
  dataVersion,
  dismissSuggestion,
  findCollectionSuggestions,
  restoreDismissedSuggestions,
} from '../services/library.js'
import { COMPILATION } from '../services/collectionSuggest.js'
import { settings } from '../services/settings.js'
import { t, errText } from '../i18n.js'
import { toast } from '../ui.js'
import { openBookMenu, tapBook } from './bookActions.js'
import { bookFolderLabels } from './folderRows.js'
import { viewOptions } from './viewOptions.js'
import { back } from './nav.js'
import BookRow from './BookRow.vue'

const PAGE = 20 // 建議可能有上百組，分批顯示
const list = ref(null) // null＝還在找
const dismissed = ref(false)
const limit = ref(PAGE)
const busy = ref(false)
const shown = computed(() => (list.value || []).slice(0, limit.value))
/** 媽媽模式：任一頁有隱藏，這裡就隱藏（這頁同時列出兩頁都有的書） */
const view = computed(() => {
  const a = viewOptions(settings, 'library')
  const b = viewOptions(settings, 'add')
  return Object.fromEntries(Object.keys(a).map((k) => [k, a[k] || b[k]]))
})

// 使用者改過的勾選與名稱：資料變動（例如刪掉重複的書）重新尋找後要套回去
const picks = new Map() // 書 id → 是否勾選
const names = new Map() // 建議的 keys[0] → 名稱

function toggle(b, on) {
  b.picked = on
  picks.set(b.gallery_id, on)
}
function episodes(s) {
  const map = new Map()
  for (const b of s.books) map.set(b.episode, [...(map.get(b.episode) || []), b])
  return [...map].map(([episode, books]) => ({ episode, books }))
}
const newOnes = (s) => s.books.filter((b) => b.picked && !b.member).map((b) => b.gallery_id)
const canCreate = (s) => newOnes(s).length >= (s.target ? 1 : 2)

let seq = 0
async function load() {
  const my = ++seq
  try {
    const r = await findCollectionSuggestions()
    if (my !== seq) return
    for (const s of r.list) {
      if (names.has(s.keys[0])) s.name = names.get(s.keys[0])
      for (const b of s.books) if (!b.member && picks.has(b.gallery_id)) b.picked = picks.get(b.gallery_id)
    }
    list.value = r.list
    dismissed.value = r.dismissed
  } catch (err) {
    if (my !== seq) return
    list.value ??= []
    toast(errText(err))
  }
}
onMounted(load)
// 刪書、改分類或背景補資料後更新；背景佇列會連續變動，停下來才找一次
let timer = null
watch(dataVersion, () => {
  clearTimeout(timer)
  timer = setTimeout(load, 300)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  seq++
})

const menu = (id) => openBookMenu(list.value.flatMap((s) => s.books).find((b) => b.gallery_id === id) || { gallery_id: id })

async function act(s, run) {
  busy.value = true
  s.error = ''
  try {
    await run()
    list.value = list.value.filter((x) => x !== s)
  } catch (err) {
    s.error = errText(err)
  } finally {
    busy.value = false
  }
}
const create = (s) =>
  act(s, async () => {
    if (s.target) await addSuggestedBooks(s.target.id, s.books)
    else await createCollection(s.name, newOnes(s))
    toast(t('suggest.done', { name: s.target ? s.target.name : s.name.trim() }))
  })
const dismiss = (s) =>
  act(s, async () => {
    await dismissSuggestion(s.books.map((b) => b.gallery_id))
    dismissed.value = true
  })

async function restore() {
  try {
    await restoreDismissedSuggestions()
  } catch (err) {
    toast(errText(err))
  }
  await load()
}
</script>
