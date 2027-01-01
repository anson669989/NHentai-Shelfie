<template>
  <section class="page settings-page">
    <div class="settings-inner">
      <!-- 使用說明：放在最上方，點了開啟條列式的說明 -->
      <div class="card help-card">
        <button class="row help-entry" type="button" @click="openHelp">
          <span class="help-entry-icon" aria-hidden="true">📖</span>
          <span class="row-text">
            <span>{{ t('settings.help') }}</span>
            <span class="muted small">{{ t('settings.helpHint') }}</span>
          </span>
          <span class="help-entry-caret muted" aria-hidden="true">›</span>
        </button>
      </div>

      <!-- 有新版本才出現 -->
      <div v-if="newVersion" class="card update-card">
        <div class="row">
          <div class="row-text">
            <span>{{ t('update.available', { v: newVersion }) }}</span>
            <span class="muted small">{{ t('update.current', { v: updateState.current }) }}</span>
          </div>
          <button class="btn primary" @click="openOrCopy(openReleasePage)">{{ t('update.get') }}</button>
        </div>
      </div>

      <!-- 外觀與語言 -->
      <h2>{{ t('settings.appearance') }}</h2>
      <div class="card">
        <div class="row col">
          <span>{{ t('settings.themeColor') }}</span>
          <div class="swatches">
            <button
              v-for="c in THEME_COLORS"
              :key="c"
              class="swatch"
              :class="{ on: settings.theme_color === c }"
              :style="{ background: c }"
              :aria-label="c"
              @click="setSetting('theme_color', c)"
            />
          </div>
        </div>
        <div class="row col">
          <span>{{ t('settings.darkMode') }}</span>
          <div class="segmented">
            <button
              v-for="m in ['system', 'light', 'dark']"
              :key="m"
              :class="{ on: settings.dark_mode === m }"
              @click="setSetting('dark_mode', m)"
            >
              {{ t('settings.dark.' + m) }}
            </button>
          </div>
        </div>
        <div class="row">
          <span>{{ t('settings.gridColumns') }}</span>
          <div class="segmented compact">
            <button
              v-for="n in [2, 3, 4, 5]"
              :key="n"
              :class="{ on: Number(settings.grid_columns) === n }"
              @click="setSetting('grid_columns', n)"
            >
              {{ n }}
            </button>
          </div>
        </div>
        <div class="row">
          <span>{{ t('settings.showNote') }}</span>
          <ToggleSwitch :checked="on('show_note')" @change="flip('show_note', $event)" />
        </div>
        <div class="row col">
          <span>{{ t('settings.recentLimit') }}</span>
          <div class="segmented">
            <button
              v-for="n in RECENT_LIMITS"
              :key="n"
              :class="{ on: normalizeRecentLimit(settings.recent_limit) === n }"
              @click="setSetting('recent_limit', n)"
            >
              {{ n }}
            </button>
          </div>
        </div>
        <div class="row col">
          <span>{{ t('settings.language') }}</span>
          <select class="select" :value="settings.language" @change="setSetting('language', $event.target.value)">
            <option value="">{{ t('settings.language.auto') }}</option>
            <option v-for="l in LANGUAGES" :key="l.code" :value="l.code">{{ l.label }}</option>
          </select>
        </div>
      </div>

      <!-- 開啟網頁方式：預設外部瀏覽器（從網頁分享回 App 時原網頁不會消失） -->
      <h2>{{ t('settings.web') }}</h2>
      <div class="card">
        <div class="row col">
          <span>{{ t('settings.openMode') }}</span>
          <div class="segmented">
            <button
              v-for="m in ['external', 'custom_tab']"
              :key="m"
              :class="{ on: (settings.open_mode === 'custom_tab' ? 'custom_tab' : 'external') === m }"
              @click="setSetting('open_mode', m)"
            >
              {{ t('settings.openMode.' + m) }}
            </button>
          </div>
          <span class="muted small">{{ t('settings.openModeHint') }}</span>
        </div>
        <!-- 點封面／最近加入：進展示頁或直接開網頁 -->
        <div class="row col">
          <span>{{ t('settings.coverTap') }}</span>
          <div class="segmented">
            <button
              v-for="m in ['detail', 'web']"
              :key="m"
              :class="{ on: (settings.cover_tap === 'web' ? 'web' : 'detail') === m }"
              @click="setSetting('cover_tap', m)"
            >
              {{ t('settings.coverTap.' + m) }}
            </button>
          </div>
          <span class="muted small">{{ t('settings.coverTapHint') }}</span>
        </div>
        <div class="row">
          <div class="row-text">
            <span>{{ t('settings.readHistory') }}</span>
            <span class="muted small">{{ t('settings.readHistoryHint') }}</span>
          </div>
          <ToggleSwitch :checked="on('read_history')" @change="flip('read_history', $event)" />
        </div>
      </div>

      <!-- 分享：從瀏覽器分享時，開 App 選資料夾，或不離開瀏覽器直接收藏 -->
      <h2>{{ t('settings.share') }}</h2>
      <div class="card">
        <div class="row col">
          <span>{{ t('settings.shareMode') }}</span>
          <div class="segmented">
            <button
              v-for="m in ['open', 'quick']"
              :key="m"
              :class="{ on: shareMode === m }"
              @click="chooseShareMode(m)"
            >
              {{ t('settings.shareMode.' + m) }}
            </button>
          </div>
          <span class="muted small">{{ t('settings.shareModeHint') }}</span>
        </div>
        <div v-if="shareMode === 'quick'" class="row col">
          <span class="muted small">{{ t('settings.shareAutoFolders') }}</span>
          <button class="select-like" @click="pickShareFolders">
            <span class="folder-select-name">{{ shareSummary }}</span>
            <span class="caret">▾</span>
          </button>
        </div>
      </div>

      <!-- 資料夾：排序、改名、刪除與分隔線（收藏頁的資料夾篩選選單也能做，兩邊同步） -->
      <h2>{{ t('settings.foldersCollections') }}</h2>
      <div class="card">
        <div class="row">
          <button class="btn block" @click="openFolderManager">{{ t('folder.manage') }}</button>
        </div>
        <div class="row col">
          <button class="btn block" :disabled="busy" @click="clearEmptyFolders()">{{ t('settings.clearEmpty') }}</button>
          <span class="muted small">{{ t('settings.clearEmptyHint') }}</span>
        </div>
        <div class="row col">
          <button class="btn block" @click="openSuggestions">{{ t('suggest.title') }}</button>
          <span class="muted small">{{ t('suggest.settingsHint') }}</span>
        </div>
      </div>

      <!-- 標籤：翻譯與官網搜尋。翻譯只影響收藏頁標籤篩選的顯示；資料來自 GitHub（中文：EhTagTranslation；日文：EhPanda Tag Database），
           只下載目前介面語言那一份，每天最多更新一次；英文介面沒有翻譯 -->
      <h2>{{ t('settings.tags') }}</h2>
      <div class="card">
        <div class="row">
          <div class="row-text">
            <span>{{ t('settings.tagTranslateSwitch') }}</span>
            <span class="muted small">{{ t('settings.tagTranslateHint') }}</span>
          </div>
          <ToggleSwitch :checked="on('tag_translate')" @change="flipTagTranslate($event)" />
        </div>
        <!-- 附註原文：翻譯名稱旁以灰色小字顯示原文；沒開「顯示翻譯」時沒有作用，所以變淡、不能切換 -->
        <div class="row" :class="{ off: !on('tag_translate') }">
          <div class="row-text">
            <span>{{ t('settings.tagShowOriginal') }}</span>
            <span class="muted small">{{ t('settings.tagShowOriginalHint') }}</span>
          </div>
          <ToggleSwitch :checked="on('tag_show_original')" :disabled="!on('tag_translate')" @change="flip('tag_show_original', $event)" />
        </div>
        <div class="row col">
          <span v-if="!tagTrDataset" class="muted small">{{ t('settings.tagTrNoLang') }}</span>
          <span v-else-if="tagTranslationState.running" class="muted small">{{ t('settings.tagTrUpdating') }}</span>
          <span v-else-if="tagTrError" class="field-error">{{ errText(tagTrError) }}</span>
          <span v-else class="muted small">{{ tagTrStatus }}</span>
          <div class="btn-row">
            <button class="btn" :disabled="!tagTrDataset || tagTranslationState.running" @click="updateTagTr">
              {{ t('settings.tagTrUpdateNow') }}
            </button>
          </div>
          <span class="muted small">{{ t('settings.tagTrCredit') }}</span>
          <span class="muted small">{{ t('settings.tagTrCreditJa') }}</span>
        </div>
        <!-- 長按標籤到官網搜尋時附帶的語言 -->
        <div class="row col">
          <span>{{ t('settings.searchLang') }}</span>
          <select class="select" :value="settings.tag_search_lang" @change="setSetting('tag_search_lang', $event.target.value)">
            <option v-for="l in SEARCH_LANGS" :key="l" :value="l">
              {{ l === 'app' ? t('searchLang.app', { lang: t('searchLang.' + searchLanguage('app', currentLang)) }) : t('searchLang.' + l) }}
            </option>
          </select>
          <span class="muted small">{{ t('settings.searchLangHint') }}</span>
        </div>
      </div>

      <!-- 媽媽模式：只能在這裡切換 -->
      <h2>{{ t('settings.mama') }}</h2>
      <div class="card">
        <div class="row">
          <div class="row-text">
            <span>{{ t('settings.mama') }}</span>
            <span class="muted small">{{ t('settings.mamaHint') }}</span>
          </div>
          <ToggleSwitch :checked="on('mama_mode')" @change="flip('mama_mode', $event)" />
        </div>
        <!-- 詳細設定：預設收合，點了才展開（減少佔用畫面） -->
        <button class="row detail-toggle" type="button" :aria-expanded="mamaDetailOpen" @click="mamaDetailOpen = !mamaDetailOpen">
          <span>{{ t('settings.mamaDetail') }}</span>
          <span class="caret muted">{{ mamaDetailOpen ? '▾' : '▸' }}</span>
        </button>
        <fieldset v-if="mamaDetailOpen" class="mama-detail" :disabled="!on('mama_mode')">
          <div class="group-title">{{ t('settings.mamaScope') }}</div>
          <div v-for="k in ['library', 'add']" :key="k" class="row sub">
            <span>{{ t('settings.mamaScope.' + k) }}</span>
            <ToggleSwitch :checked="on('mama_scope_' + k)" @change="flip('mama_scope_' + k, $event)" />
          </div>
          <div class="group-title">{{ t('settings.mamaHide') }}</div>
          <div v-for="k in ['cover', 'title', 'note']" :key="k" class="row sub">
            <span>{{ t('settings.mamaHide.' + k) }}</span>
            <ToggleSwitch :checked="on('mama_hide_' + k)" @change="flip('mama_hide_' + k, $event)" />
          </div>
        </fieldset>
      </div>

      <!-- 備份與 CSV -->
      <h2>{{ t('settings.backup') }}</h2>
      <div class="card">
        <div class="row col">
          <div class="btn-row">
            <button class="btn primary" :disabled="busy" @click="doExport">{{ t('settings.export') }}</button>
            <button class="btn" :disabled="busy" @click="fileInput.click()">{{ t('settings.import') }}</button>
            <input ref="fileInput" type="file" accept=".csv,text/csv,text/comma-separated-values" hidden @change="doImport" />
          </div>
          <span class="muted small">{{ lastExportText }}</span>
          <span v-if="exportOverdue" class="notice warn small">{{ t('settings.exportReminder') }}</span>
        </div>
        <!-- 整理用 CSV：附書名與標籤，交給外部工具重新分類後，再用上面的「匯入 CSV」更新資料夾 -->
        <div class="row col">
          <button class="btn block" :disabled="busy" @click="doExportOrganize">{{ t('settings.exportOrganize') }}</button>
          <span class="muted small">{{ t('settings.exportOrganizeHint') }}</span>
        </div>
        <!-- 匯入 CSV 更新過資料夾才出現 -->
        <div v-if="undoInfo" class="row col">
          <button class="btn block" :disabled="busy" @click="undoFolders">{{ t('settings.undoFolders') }}</button>
          <span class="muted small">{{ undoText }}</span>
        </div>
      </div>

      <!-- 下載與儲存空間 -->
      <h2>{{ t('settings.download') }}</h2>
      <div class="card">
        <!-- 背景下載（預設關閉）：需要通知權限；權限被收回時開關保持原樣，只在下方顯示紅字 -->
        <div class="row">
          <div class="row-text">
            <span>{{ t('settings.bgSync') }}</span>
            <span class="muted small">{{ t('settings.bgSyncHint') }}</span>
            <span v-if="bgSyncNoPerm" class="field-error">{{ t('settings.bgSyncNoPerm') }}</span>
          </div>
          <ToggleSwitch :checked="on('bg_sync')" :disabled="bgSyncBusy" @change="flipBgSync($event)" />
        </div>
        <div v-if="pendingCount > 0 || queueRunning" class="row">
          <span>{{ t('settings.pending', { n: pendingCount }) }}</span>
          <button class="btn" :disabled="queueRunning" @click="resumeQueue">
            {{ queueRunning ? t('settings.queueRunning') : t('settings.resumeQueue') }}
          </button>
        </div>
        <div class="row">
          <button class="btn text" :disabled="busy || queueRunning" @click="refetchMissing">
            {{ t('settings.refetchMissing') }}
          </button>
        </div>
        <!-- 更新書籍資訊：全部，或只更新缺少某類標籤的書；進行中可以停止 -->
        <div class="row col">
          <button class="btn text start" :disabled="busy" @click="refreshInfo">{{ t('settings.refreshInfo') }}</button>
          <span class="muted small">{{ t('settings.refreshInfoHint') }}</span>
        </div>
        <div v-if="infoPendingCount > 0" class="row">
          <span>{{ t('settings.refreshInfoLeft', { n: infoPendingCount }) }}</span>
          <button class="btn" :disabled="busy" @click="stopInfo">{{ t('settings.refreshInfoStop') }}</button>
        </div>
        <div class="row">
          <button class="btn text" :disabled="testing" @click="doTest">
            {{ testing ? t('settings.testing') : t('settings.testConnection') }}
          </button>
        </div>
        <div class="row">
          <button class="btn text" @click="calcSize">{{ sizeText || t('settings.calcSize') }}</button>
        </div>
        <!-- 封面快取：只清暫存資料夾（preview/、refetch/、test/、export/），收藏的封面不刪 -->
        <div class="row col">
          <span v-if="tempText" class="muted small">{{ tempText }}</span>
          <button class="btn text" :disabled="clearing" @click="clearCache">{{ t('settings.clearCache') }}</button>
        </div>
      </div>

      <!-- 進階：僅開發者模式（關於 → 版本 連點 7 次）顯示 -->
      <h2 v-if="devMode">{{ t('settings.advanced') }}</h2>
      <div v-if="devMode" class="card">
        <div class="row col">
          <span class="muted small">{{ logText }}</span>
        </div>
        <div class="row col">
          <span>{{ t('settings.fetchMode') }}</span>
          <div class="segmented">
            <button
              v-for="m in ['auto', 'native', 'webview']"
              :key="m"
              :class="{ on: settings.fetch_mode === m }"
              @click="setSetting('fetch_mode', m)"
            >
              {{ t('settings.fetchMode.' + m) }}
            </button>
          </div>
          <span class="muted small">{{ t('settings.lastFetchVia', { via: settings.last_fetch_ok || '—' }) }}</span>
        </div>
        <div class="row">
          <button class="btn text" :disabled="testing" @click="doResetVerification">
            {{ t('settings.resetVerification') }}
          </button>
        </div>
        <details class="row col">
          <summary>{{ t('settings.endpoints') }}</summary>
          <p class="notice warn small">{{ t('settings.endpointWarning') }}</p>
          <label class="small">{{ t('settings.endpointDetail') }}</label>
          <input v-model="ep.endpoint_detail" class="input mono" spellcheck="false" autocapitalize="off" />
          <label class="small">{{ t('settings.endpointCdn') }}</label>
          <input v-model="ep.endpoint_cdn" class="input mono" spellcheck="false" autocapitalize="off" />
          <label class="small">{{ t('settings.endpointPage') }}</label>
          <input v-model="ep.endpoint_page" class="input mono" spellcheck="false" autocapitalize="off" />
          <div class="btn-row">
            <button class="btn primary" @click="saveEndpoints">{{ t('settings.save') }}</button>
            <button class="btn text" @click="restoreEndpoints">{{ t('settings.restoreDefault') }}</button>
          </div>
        </details>
      </div>

      <!-- 關於 -->
      <h2>{{ t('settings.about') }}</h2>
      <div class="card">
        <div class="row version-row" @click="onVersionTap">
          <span>{{ t('settings.version') }}</span>
          <span class="muted">{{ version }}</span>
        </div>
        <!-- 新版本提醒：每天最多向 GitHub 讀一次版本號 -->
        <div class="row">
          <div class="row-text">
            <span>{{ t('settings.updateCheck') }}</span>
            <span class="muted small">{{ t('settings.updateCheckHint') }}</span>
          </div>
          <ToggleSwitch :checked="on('update_check')" @change="flip('update_check', $event)" />
        </div>
        <div class="row">
          <button class="btn text" :disabled="updateState.running" @click="doCheckUpdate">
            {{ t(updateState.running ? 'update.checking' : 'update.checkNow') }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App as CapApp } from '@capacitor/app'
import { SEARCH_LANGS, searchLanguage } from '../services/tagSearch.js'
import { settings, setSetting, resetEndpoints, DEFAULT_ENDPOINTS } from '../services/settings.js'
import {
  exportCsv,
  exportOrganizeCsv,
  listEmptyFolders,
  deleteEmptyFolders,
  folderUndoInfo,
  undoFolderUpdate,
  previewCsvImport,
  commitCsvImport,
  pendingCount,
  queueRunning,
  runQueue,
  markMissingCoversPending,
  infoPendingCount,
  refreshInfoCounts,
  stopRefreshInfo,
  coversSize,
  tempCacheSize,
  clearTempCache,
  testConnection,
  fetchLogSummary,
  verifyChallenge,
  resetVerification,
  listPlaces,
  getSystemFolderIds,
  setShareMode,
  setShareAutoFolders,
  setTagTranslate,
  updateTagTranslations,
  tagTranslationState,
  dataVersion,
  bgSyncState,
  bgSyncPermission,
  requestBgSyncPermission,
  setBgSyncEnabled,
  updateState,
  newVersion,
  checkUpdate,
  openReleasePage,
} from '../services/library.js'
import { isNewerVersion, parseVersion } from '../services/appUpdate.js'
import { estimateSyncMinutes } from '../services/bgSync.js'
import { resolveAutoFolders } from '../services/quickShare.js'
import { tagDataset, tagtrKeys } from '../services/tagTranslation.js'
import { hasLayoutMeta } from '../services/csv.js'
import { bookFolderLabels } from './folderRows.js'
import { liveFolderSheet, openOrCopy } from './bookActions.js'
import { openSuggestions } from './nav.js'
import ToggleSwitch from './ToggleSwitch.vue'
import { validateEndpointTemplate, RECENT_LIMITS, normalizeRecentLimit } from '../services/parse.js'
import { AppError, E, toAppError } from '../services/errors.js'
import { t, errText, LANGUAGES, currentLang } from '../i18n.js'
import { confirmRefreshInfo } from './refreshInfo.js'
import { actionSheet, alertDialog, confirmDialog, helpDialog, toast, formatBytes } from '../ui.js'
import { openFolderManager } from './folderManager.js'
import { parseHelp } from './helpText.js'

const props = defineProps({ active: Boolean })
/** 媽媽模式「詳細設定」是否展開（不記住，每次進設定頁都收合） */
const mamaDetailOpen = ref(false)

const THEME_COLORS = ['#ed2553', '#e91e63', '#7c4dff', '#3f51b5', '#039be5', '#009688', '#43a047', '#ff9800', '#607d8b']

const fileInput = ref(null)
const busy = ref(false)
const testing = ref(false)
const sizeText = ref('')
const tempText = ref('')
const clearing = ref(false)
const logText = ref('')
const undoInfo = ref(null) // 可還原的資料夾更新 { at, count }；沒有為 null
const version = ref('')
const ep = reactive({ ...DEFAULT_ENDPOINTS })
const devMode = computed(() => settings.dev_mode === '1')
/** 開關型設定：'1' / '0' */
const on = (key) => settings[key] === '1'
const flip = (key, ev) => setSetting(key, ev.target.checked ? '1' : '0')
/** 使用說明：locales 的 help（純文字）解析成主題＋條列後顯示 */
const openHelp = () => helpDialog(t('settings.help'), parseHelp(t('help')))

const lastExportText = computed(() => {
  const s = Number(settings.last_export_at)
  if (!s) return t('settings.neverExported')
  return t('settings.lastExport', { date: new Date(s * 1000).toLocaleString(currentLang.value) })
})
const exportOverdue = computed(() => {
  const s = Number(settings.last_export_at)
  return !s || Date.now() / 1000 - s > 30 * 86400
})

// ---- 標籤翻譯（狀態列只顯示目前介面語言那一份資料：中文 tagtr_*、日文 tagtr_ja_*；英文沒有） ----
const tagTrDataset = computed(() => tagDataset(currentLang.value))
/** 只顯示屬於目前語言那一份資料的錯誤（例：日文更新失敗，切到中文介面時不顯示） */
const tagTrError = computed(() =>
  tagTranslationState.error && tagTranslationState.dataset === tagTrDataset.value ? tagTranslationState.error : null,
)
const tagTrStatus = computed(() => {
  const keys = tagtrKeys(tagTrDataset.value)
  if (!keys) return t('settings.tagTrNoLang')
  const n = Number(settings[keys.count])
  if (!(n > 0)) return t('settings.tagTrNone')
  const at = Number(settings[keys.updatedAt])
  return t('settings.tagTrStatus', { count: n, date: at ? new Date(at).toLocaleString(currentLang.value) : '-' })
})
async function flipTagTranslate(ev) {
  try {
    await setTagTranslate(ev.target.checked)
  } catch (err) {
    toast(errText(err))
  }
}
function updateTagTr() {
  updateTagTranslations({ force: true }).catch(() => {}) // 失敗訊息顯示在狀態列（tagTranslationState.error）
}

// ---- 背景下載（bg_sync）：打開時先確認通知權限，沒有就請求；仍沒有就彈回並說明 ----
const bgSyncBusy = ref(false)
/** 開關開著但通知權限已在系統設定被收回：不改設定、不主動跳視窗，只顯示紅字 */
const bgSyncNoPerm = computed(() => on('bg_sync') && bgSyncState.checked && !bgSyncState.permission)
/** 背景下載實際有作用（開關開著且有通知權限）：匯入提醒依此擇一 */
const bgSyncActive = computed(() => on('bg_sync') && bgSyncState.permission)
async function flipBgSync(ev) {
  const el = ev.target
  const want = el.checked
  bgSyncBusy.value = true
  try {
    if (!want) {
      await setBgSyncEnabled(false)
      return
    }
    let granted = await bgSyncPermission()
    if (!granted) granted = await requestBgSyncPermission()
    if (!granted) {
      el.checked = false
      await alertDialog(t('settings.bgSyncDenied'))
      return
    }
    await setBgSyncEnabled(true)
  } catch (err) {
    el.checked = on('bg_sync')
    toast(errText(toAppError(err)))
  } finally {
    bgSyncBusy.value = false
  }
}

// ---- 分享：直接收藏時自動加入的資料夾 ----
const shareMode = computed(() => (settings.share_mode === 'quick' ? 'quick' : 'open'))
const shareFolderIds = ref([])
const allFolders = ref([])
/** 目前生效的自動加入資料夾 id（設定為空字串＝還沒設定＝只有「未讀」） */
async function currentShareIds() {
  allFolders.value = await listPlaces()
  const { unread } = await getSystemFolderIds()
  return resolveAutoFolders(settings.share_auto_folders, allFolders.value, unread)
}
async function refreshShareIds() {
  try {
    shareFolderIds.value = await currentShareIds()
  } catch (err) {
    console.warn('share folders', err)
  }
}
/** 摘要：沒勾任何使用者資料夾就以「未分類」開頭（與新增頁、最近加入的寫法相同） */
const shareSummary = computed(() => {
  const picked = allFolders.value
    .filter((f) => shareFolderIds.value.includes(f.id))
    .map((f) => ({ kind: f.kind, name: f.name }))
  return bookFolderLabels(picked, t).join(currentLang.value === 'en' ? ', ' : '、')
})
async function chooseShareMode(m) {
  try {
    await setShareMode(m)
  } catch (err) {
    toast(errText(err))
  }
}
async function applyShareIds(ids) {
  await setShareAutoFolders(ids)
  shareFolderIds.value = await currentShareIds()
  return shareFolderIds.value
}
async function pickShareFolders() {
  await liveFolderSheet(t('settings.shareAutoFolders'), {
    getSelected: currentShareIds,
    toggle: async (id) => {
      const cur = await currentShareIds()
      return applyShareIds(cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id])
    },
    onCreated: async (id) => applyShareIds([...(await currentShareIds()), id]),
  })
}
watch(
  () => [props.active, dataVersion.value, settings.share_auto_folders],
  ([active]) => {
    if (active) refreshShareIds() // 不在設定頁時不查（背景佇列每補一本，dataVersion 都會變）
  },
  { immediate: true },
)

watch(
  () => props.active,
  async (active) => {
    if (!active) return
    for (const k of Object.keys(DEFAULT_ENDPOINTS)) ep[k] = settings[k]
    refreshLog()
    refreshTempSize()
    refreshUndo()
    if (!version.value) {
      try {
        const info = await CapApp.getInfo()
        version.value = `${info.version} (${info.build})`
      } catch {
        version.value = 'web'
      }
    }
  },
  { immediate: true },
)

async function refreshLog() {
  const s = await fetchLogSummary()
  logText.value = s.total
    ? t('settings.fetchLog', { total: s.total, rate: `${Math.round((s.ok / s.total) * 100)}%` }) +
      (Object.keys(s.byCode).length
        ? ' · ' + Object.entries(s.byCode).map(([k, v]) => `${k}×${v}`).join(', ')
        : '')
    : t('settings.fetchLogEmpty')
}

/** 匯出後開分享面板；使用者取消分享時不顯示錯誤 */
async function runExport(fn) {
  busy.value = true
  try {
    await fn()
  } catch (err) {
    if (!/cancel/i.test(String(err?.message || err))) toast(errText(toAppError(err)), 3500)
  } finally {
    busy.value = false
  }
}
const doExport = () => runExport(exportCsv)
const doExportOrganize = () => runExport(exportOrganizeCsv)

// ---- 空資料夾與還原 ----
/** 名稱清單：最多列 20 個，其餘以數字表示 */
const nameList = (names) =>
  names.slice(0, 20).map((n) => `・${n}`).join('\n') + (names.length > 20 ? `\n${t('import.more', { n: names.length - 20 })}` : '')

/** done：匯入更新完成後自動詢問用，完成訊息和詢問放在同一個視窗（提示會蓋住視窗的按鈕） */
async function clearEmptyFolders(done = '') {
  try {
    const list = await listEmptyFolders()
    if (!list.length) {
      toast(done || t('settings.noEmpty'), done ? 3500 : undefined)
      return
    }
    const msg = paragraphs(done, t('settings.clearEmptyConfirm', { n: list.length }), nameList(list.map((f) => (f.kind === 'collection' ? t('collection.named', { name: f.name }) : f.name))))
    if (!(await confirmDialog(msg, { okText: t('common.delete'), danger: true }))) return
    await deleteEmptyFolders(list.map((f) => f.id))
    toast(t('settings.clearEmptyDone', { n: list.length }))
  } catch (err) {
    toast(errText(toAppError(err)))
  }
}

const undoText = computed(() =>
  undoInfo.value
    ? t('settings.undoFoldersHint', {
        n: undoInfo.value.count,
        date: new Date(undoInfo.value.at * 1000).toLocaleString(currentLang.value),
      })
    : '',
)
async function refreshUndo() {
  undoInfo.value = await folderUndoInfo()
}
async function undoFolders() {
  if (!(await confirmDialog(t('settings.undoFoldersConfirm', { n: undoInfo.value.count })))) return
  busy.value = true
  try {
    toast(t('settings.undoFoldersDone', { n: await undoFolderUpdate() }))
  } catch (err) {
    toast(errText(toAppError(err)))
  } finally {
    busy.value = false
    refreshUndo()
  }
}

// ---- 匯入的預覽文字 ----
/** 有新書時說明「書名與封面怎麼補上」：預估分鐘數（含原本還沒抓完的）＋要開著 App 或已開背景下載 */
const syncNote = (n) =>
  n
    ? `${t('import.syncEta', { min: estimateSyncMinutes(n + pendingCount.value) })}\n` +
      t(bgSyncActive.value ? 'import.syncHintOn' : 'import.syncHintOff')
    : ''
const reasonNote = (skipped) =>
  skipped.length
    ? `${t('import.reasons')}\n` +
      skipped.slice(0, 20).map((s) => '・' + t('import.reason.' + s.reason, { line: s.line })).join('\n') +
      (skipped.length > 20 ? '\n…' : '')
    : ''
const paragraphs = (...parts) => parts.filter(Boolean).join('\n\n')

function addMessage(res, withLayout) {
  // 已收藏的書若是因為資料夾有問題才沒列入更新，顯示真正的原因
  const why = new Map(res.updateBlocked ? [] : res.updateSkipped.map((s) => [s.line, s]))
  const layoutKey = Object.keys(res.meta.settings).length ? 'import.layout' : 'import.layoutOnly'
  return paragraphs(
    t('import.preview', { ok: res.ok.length, skip: res.skipped.length }) + (withLayout ? `\n${t(layoutKey)}` : ''),
    res.updateBlocked && t('import.blocked.' + res.updateBlocked),
    res.update.length && !res.changes.length && !res.updateBlocked && t('import.noChange'),
    syncNote(res.ok.length),
    reasonNote(res.skipped.map((s) => why.get(s.line) || s)),
  )
}

function updateMessage(res) {
  const uncat = res.changes.filter((c) => !c.folders.length).length
  const lines = [
    t('import.updateBooks', { n: res.changes.length }),
    uncat && t('import.updateUncat', { n: uncat }),
    res.ok.length && t('import.updateNew', { n: res.ok.length }),
  ]
  // 已收藏的書在更新模式不算跳過；資料夾不能更新的另外列原因
  const skipped = [...res.skipped.filter((s) => s.reason !== 'duplicate'), ...res.updateSkipped].sort((a, b) => a.line - b.line)
  return paragraphs(
    lines.filter(Boolean).join('\n'),
    res.newFolders.length && `${t('import.updateFolders', { n: res.newFolders.length })}\n${nameList(res.newFolders)}`,
    t('import.updateKeep'),
    syncNote(res.ok.length),
    reasonNote(skipped),
  )
}

async function doImport(ev) {
  const file = ev.target.files?.[0]
  ev.target.value = ''
  if (!file) return
  busy.value = true
  try {
    const res = await previewCsvImport(file)
    // CSV v2 的中繼列（資料夾順序、分隔線、分享設定）：有的話預覽多一句說明，沒有新書也能按「匯入」還原
    const withLayout = hasLayoutMeta(res.meta)
    let update = false
    if (res.changes.length) {
      // 有已收藏、資料夾和檔案不同的書：先問要不要更新；只有「更新」一種選擇時直接進預覽
      update = true
      if (res.ok.length || withLayout) {
        const mode = await actionSheet(
          t('import.modeTitle'),
          [
            { label: t(res.ok.length ? 'import.modeUpdate' : 'import.modeUpdateOnly'), value: 'update' },
            { label: t(res.ok.length ? 'import.modeAdd' : 'import.modeLayout'), value: 'add' },
          ],
          { lines: [t('import.modeHint', { n: res.changes.length, ok: res.ok.length })] },
        )
        if (!mode) return
        update = mode === 'update'
      }
    }
    const msg = update ? updateMessage(res) : addMessage(res, withLayout)
    if (!res.ok.length && !withLayout && !update) {
      await alertDialog(msg)
      return
    }
    const ok = await confirmDialog(msg, { okText: t(update ? 'import.confirmUpdate' : 'import.confirm') })
    if (!ok) return
    const { updated } = await commitCsvImport(res.ok, res.meta, update ? res.update : null)
    if (update) {
      await refreshUndo()
      await clearEmptyFolders(t('import.updated', { n: updated, ok: res.ok.length }))
      return
    }
    // 沒有新書、只還原版面與設定時，不顯示「已匯入 0 筆」
    toast(res.ok.length ? t('import.done', { n: res.ok.length }) : t('settings.saved'), 3500)
  } catch (err) {
    toast(errText(toAppError(err)), 3500)
  } finally {
    busy.value = false
  }
}

function resumeQueue() {
  runQueue().catch((e) => toast(errText(toAppError(e))))
}

async function refetchMissing() {
  const n = await markMissingCoversPending()
  toast(t('settings.refetchMarked', { n }))
  if (n) resumeQueue()
}

/** 可以挑「缺少」的標籤；角色與原作很多書本來就沒有，不列。全部都有的類型也不列出 */
const INFO_TYPES = ['artist', 'group', 'tag', 'language']
async function refreshInfo() {
  busy.value = true
  try {
    const { all, missing } = await refreshInfoCounts()
    if (!all) return toast(t('settings.refreshInfoNone'))
    const types = INFO_TYPES.filter((x) => missing[x] > 0)
    const pick = await actionSheet(
      t('settings.refreshInfo'),
      [
        { label: t('settings.refreshInfoAll', { n: all }), value: 'all' },
        ...types.map((x) => ({ label: t('settings.refreshInfoMissing', { type: t('tagType.' + x), n: missing[x] }), value: x })),
      ],
      { tall: true },
    )
    if (!pick) return
    const n = pick === 'all' ? all : missing[pick]
    await confirmRefreshInfo(n, pick === 'all' ? {} : { type: pick })
  } catch (err) {
    toast(errText(toAppError(err)))
  } finally {
    busy.value = false
  }
}
async function stopInfo() {
  try {
    await stopRefreshInfo()
    toast(t('settings.refreshInfoStopped'))
  } catch (err) {
    toast(errText(toAppError(err)))
  }
}

async function calcSize() {
  const s = await coversSize()
  sizeText.value = t('settings.coversSize', { count: s.count, size: formatBytes(s.bytes) })
}

async function refreshTempSize() {
  try {
    const s = await tempCacheSize()
    tempText.value = t('settings.tempSize', { count: s.count, size: formatBytes(s.bytes) })
  } catch {
    tempText.value = ''
  }
}

async function clearCache() {
  if (clearing.value) return
  clearing.value = true
  try {
    await clearTempCache()
    toast(t('settings.cleared'))
  } catch (err) {
    toast(errText(toAppError(err)))
  } finally {
    clearing.value = false
    await refreshTempSize()
  }
}

async function doTest() {
  testing.value = true
  try {
    let r = await testConnection()
    if (r.detail === E.CHALLENGE) {
      // 需要手動通過 Cloudflare 驗證：通過後自動重測一次
      const go = await confirmDialog(errText(new AppError(E.CHALLENGE)), { okText: t('challenge.verify') })
      if (!go) return
      const passed = await verifyChallenge({ title: t('challenge.title'), closeLabel: t('common.close') })
      if (!passed) {
        toast(t('challenge.notPassed'))
        return
      }
      r = await testConnection()
    }
    const fmt = (v) => (v === 'ok' ? '✓ OK' : `✗ ${errText(new AppError(v))}`)
    await alertDialog(t('settings.testResult', { detail: fmt(r.detail), cover: r.detail === 'ok' ? fmt(r.cover) : '—' }), {
      title: t('settings.testConnection'),
      // 診斷只在開發者模式顯示（任務 003）
      diagnostics: devMode.value ? `NH Shelfie ${version.value}\n${r.diagnostics}` : undefined,
    })
  } catch (err) {
    toast(errText(toAppError(err)))
  } finally {
    testing.value = false
    refreshLog()
  }
}

async function doResetVerification() {
  try {
    await resetVerification()
    toast(t('settings.verificationReset'))
  } catch (err) {
    toast(errText(toAppError(err)))
  }
}

/** 立即檢查：有新版就問要不要下載；測試版沒有可比較的版本號，只顯示最新正式版 */
async function doCheckUpdate() {
  try {
    const v = await checkUpdate()
    if (!parseVersion(updateState.current)) toast(t('update.latest', { v }), 3500)
    else if (!isNewerVersion(v, updateState.current)) toast(t('update.upToDate'))
    else if (await confirmDialog(t('update.available', { v }), { okText: t('update.get') })) await openOrCopy(openReleasePage)
  } catch (err) {
    toast(errText(toAppError(err)))
  }
}

// 關於 → 版本：1.5 秒內連點 7 次切換開發者模式
let tapCount = 0
let lastTapAt = 0
async function onVersionTap() {
  const now = Date.now()
  tapCount = now - lastTapAt < 1500 ? tapCount + 1 : 1
  lastTapAt = now
  if (tapCount < 7) return
  tapCount = 0
  const on = !devMode.value
  await setSetting('dev_mode', on ? '1' : '0')
  toast(t(on ? 'settings.devModeOn' : 'settings.devModeOff'))
}

async function saveEndpoints() {
  const checks = [
    ['endpoint_detail', ['id']],
    ['endpoint_cdn', []],
    ['endpoint_page', ['id']],
  ]
  for (const [k, req] of checks) {
    if (!validateEndpointTemplate(ep[k], req)) {
      toast(errText(new AppError(E.ENDPOINT_INVALID)), 3000)
      return
    }
  }
  const changedToForeign = checks.some(([k]) => {
    try {
      const host = new URL(ep[k].replace(/\{(\w+)\}/g, '0')).hostname
      return !(host === 'nhentai.net' || host.endsWith('.nhentai.net'))
    } catch {
      return true
    }
  })
  if (changedToForeign) {
    const ok = await confirmDialog(t('settings.endpointWarning'), { danger: true })
    if (!ok) return
  }
  for (const [k] of checks) await setSetting(k, ep[k].trim())
  toast(t('settings.saved'))
}

async function restoreEndpoints() {
  await resetEndpoints()
  for (const k of Object.keys(DEFAULT_ENDPOINTS)) ep[k] = settings[k]
  toast(t('settings.saved'))
}
</script>
