<template>
  <!-- 設定頁「更新書籍資料」：預設收合；勾選要補的項目，一個按鈕開始。進度與停止在上方的佇列列 -->
  <button class="row detail-toggle" type="button" :aria-expanded="open" @click="toggleOpen">
    <span>{{ t('settings.refreshInfo') }}</span>
    <span class="caret muted">{{ open ? '▾' : '▸' }}</span>
  </button>
  <div v-if="open && data" class="refresh-panel">
    <!-- 上次結果的欄名，和下面各項右邊的數字對齊 -->
    <p v-if="hasLast" class="muted refresh-head">{{ t('settings.refreshInfoLast') }}</p>
    <label v-for="o in options" :key="o" class="check-row" :class="{ off: disabled(o) }">
      <input type="checkbox" :checked="isOn(o)" :disabled="disabled(o)" @change="toggle(o)" />
      <span>{{ label(o) }}</span>
      <!-- 上次更新的本數/補到（全部：有變動）的本數 -->
      <span v-if="data.last[o]" class="muted refresh-last">{{ data.last[o].n }}/{{ data.last[o].changed }}</span>
    </label>
    <p v-if="!options.length" class="muted small refresh-none">{{ t('settings.refreshInfoNone') }}</p>
    <div v-else class="row">
      <button class="btn primary block" :disabled="running || busy || !plan.length" @click="start">
        {{ running ? t('settings.queueRunning') : plan.length ? t('settings.refreshInfoRun', { n: plan.length, min: minutes }) : t('settings.refreshInfoPick') }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { dataVersion, infoPendingCount, pendingCount, refreshOverview, startRefresh } from '../services/library.js'
import { REFRESH_OPTIONS, countRefresh, estimateRefreshMinutes, planRefresh } from '../services/refreshPlan.js'
import { t, errText } from '../i18n.js'
import { toast } from '../ui.js'
import { confirmRefreshInfo } from './refreshInfo.js'

const props = defineProps({ active: Boolean })
const open = ref(false) // 不記住，每次進設定頁都收合
const data = shallowRef(null) // refreshOverview 的結果
const picked = ref([])
const busy = ref(false)
const running = computed(() => infoPendingCount.value > 0)
const counts = computed(() => countRefresh(data.value.books))
/** 沒有缺的項目不列出；有上次結果的留著，才看得到補到幾本 */
const options = computed(() => REFRESH_OPTIONS.filter((o) => counts.value[o] > 0 || data.value.last[o]))
const hasLast = computed(() => options.value.some((o) => data.value.last[o]))
const all = computed(() => picked.value.includes('all'))
const disabled = (o) => running.value || !counts.value[o] || (all.value && o !== 'all')
const isOn = (o) => counts.value[o] > 0 && (all.value || picked.value.includes(o))
const active = computed(() => options.value.filter((o) => isOn(o) && (!all.value || o === 'all')))
const plan = computed(() => planRefresh(data.value.books, active.value))
const minutes = computed(() => estimateRefreshMinutes(plan.value, pendingCount.value))

/** 英文放在 No 後面要小寫 */
const typeName = (o) => t(o === 'cover' ? 'settings.refreshInfoCover' : 'tagType.' + o).toLowerCase()
function label(o) {
  const n = counts.value[o]
  if (o === 'all') return t('settings.refreshInfoAll', { n })
  return t('settings.refreshInfoMissing', { type: typeName(o), n })
}
function toggle(o) {
  picked.value = picked.value.includes(o) ? picked.value.filter((x) => x !== o) : [...picked.value, o]
}

let seq = 0
async function load() {
  const my = ++seq
  try {
    const r = await refreshOverview()
    if (my === seq) data.value = r
  } catch (err) {
    if (my === seq) toast(errText(err))
  }
}
async function toggleOpen() {
  if (open.value) {
    open.value = false
    return
  }
  await load()
  if (!data.value) return
  picked.value = counts.value.cover ? ['cover'] : []
  open.value = true
}
watch(
  () => props.active,
  (on) => {
    if (!on) open.value = false
  },
)
// 更新途中每補一本 dataVersion 都會變：做完或停下來才重新計算
let timer = null
watch([dataVersion, running], () => {
  clearTimeout(timer)
  if (open.value && !running.value) timer = setTimeout(load, 300)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  seq++
})

async function start() {
  busy.value = true
  try {
    const target = { options: active.value }
    // 只有「全部書籍」要先確認（可能跑很久），其他項目的本數和時間已經寫在按鈕上
    if (all.value) await confirmRefreshInfo(plan.value.length, target)
    else toast(t('settings.refetchMarked', { n: await startRefresh(target) }))
  } catch (err) {
    toast(errText(err))
  } finally {
    busy.value = false
  }
}
</script>
