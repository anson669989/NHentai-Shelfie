<template>
  <!-- 尋找可能的合集：只列建議，按「建立」才寫入。蓋在設定頁上，返回鍵退出 -->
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
          <input v-else v-model="s.name" class="input" maxlength="30" :aria-label="t('collection.namePlaceholder')" :placeholder="t('collection.namePlaceholder')" />
          <label v-for="b in s.books" :key="b.gallery_id" class="suggest-book">
            <input v-model="b.picked" type="checkbox" :disabled="b.member" />
            <span class="suggest-text">
              {{ b.title }}
              <small class="muted">#{{ b.gallery_id }}<template v-if="b.member">　{{ t('suggest.member') }}</template></small>
            </span>
          </label>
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
import { computed, onMounted, ref } from 'vue'
import {
  addBooksToFolders,
  createCollection,
  dismissSuggestion,
  findCollectionSuggestions,
  restoreDismissedSuggestions,
} from '../services/library.js'
import { t, errText } from '../i18n.js'
import { toast } from '../ui.js'
import { back } from './nav.js'

const PAGE = 20 // 建議可能有上百組，分批顯示
const list = ref(null) // null＝還在找
const dismissed = ref(0)
const limit = ref(PAGE)
const busy = ref(false)
const shown = computed(() => (list.value || []).slice(0, limit.value))

const newOnes = (s) => s.books.filter((b) => b.picked && !b.member).map((b) => b.gallery_id)
const canCreate = (s) => newOnes(s).length >= (s.target ? 1 : 2)

async function load() {
  list.value = null
  try {
    const r = await findCollectionSuggestions()
    list.value = r.list
    dismissed.value = r.dismissed
  } catch (err) {
    list.value = []
    toast(errText(err))
  }
}
onMounted(load)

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
    if (s.target) await addBooksToFolders(newOnes(s), [s.target.id])
    else await createCollection(s.name, newOnes(s))
    toast(t('suggest.done', { name: s.target ? s.target.name : s.name.trim() }))
  })
const dismiss = (s) =>
  act(s, async () => {
    await dismissSuggestion([...s.keys])
    dismissed.value++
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
