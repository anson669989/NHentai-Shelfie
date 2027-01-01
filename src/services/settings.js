// settings 表的鍵值存取，並同步到一個 reactive 物件供介面使用。
import { reactive } from 'vue'
import { query, run } from './db.js'
import { planSettingsMigration } from './settingsMigration.js'

export const DEFAULT_ENDPOINTS = Object.freeze({
  endpoint_detail: 'https://nhentai.net/api/v2/galleries/{id}',
  endpoint_cdn: 'https://nhentai.net/api/v2/cdn', // 封面伺服器清單；封面網址＝伺服器 + 詳情回應的 cover.path
  endpoint_page: 'https://nhentai.net/g/{id}/',
})

export const DEFAULTS = Object.freeze({
  theme_color: '#ed2553',
  dark_mode: 'system', // system | light | dark
  language: '', // 空字串＝依系統語言
  grid_columns: '3',
  sort_all: 'added_desc',
  sort_uncat: 'added_desc',
  last_folders: '[]',
  last_export_at: '',
  test_id: '228922',
  fetch_mode: 'auto', // auto | native | webview
  last_fetch_ok: '', // auto 模式記住上次成功的方式：native | webview
  cdn_cache: '', // JSON {src, at, servers}：/api/v2/cdn 的快取（24 小時）
  cdn_last_host: '', // 上次成功下載封面的主機（例 https://t1.nhentai.net），下次優先用
  settings_rev: '0', // 一次性設定遷移的版本（見 migrateSettings）
  dev_mode: '0', // 1 = 顯示開發者選項（關於 → 版本 連點 7 次切換）
  open_mode: 'external', // 開網頁方式：external（系統瀏覽器）| custom_tab（App 內瀏覽器）
  cover_tap: 'detail', // 點封面：detail（App 內的書籍展示頁）| web（直接開網頁）
  tag_search_lang: 'app', // 長按標籤到官網搜尋時附帶的語言：app（跟隨 App 語言）| none | japanese | chinese | english
  show_note: '0', // 1 = 封面下方顯示備註
  recent_limit: '20', // 新增頁「最近加入」筆數：10 | 20 | 30 | 40 | 50
  read_history: '1', // 1 = 按「開啟網頁」時記錄到「最近看過」；0 = 不記錄也不顯示（原有記錄保留）
  recent_tab: 'added', // 新增頁下方的清單：added（最近加入）| read（最近看過）；記住上次的選擇
  mama_mode: '0', // 媽媽模式總開關（只能在設定頁切換）
  mama_scope_library: '1', // 套用到收藏頁封面牆
  mama_scope_add: '1', // 套用到新增頁「最近加入」
  mama_hide_cover: '1', // 隱藏封面（淺灰方塊，不載入圖片）
  mama_hide_title: '0', // 隱藏書名
  mama_hide_note: '0', // 隱藏備註
  folder_filter: '["all"]', // 收藏頁資料夾篩選（多選）：["all"] 或 "uncat"／資料夾 id 的陣列；文字與標籤篩選不保留
  folder_filter_mode: 'any', // 資料夾篩選方式：exclude（排除）| any（包含任一）| all（全部符合）；標籤的篩選方式不保留
  collections_open: '0', // 1 = 資料夾選單裡的「合集」展開；所有選單共用，預設摺疊
  tags_backfilled: '0', // 1 = 舊資料的標籤已從 book_raw 回填完成（schema v3）
  sys_seeded: '0', // 1 = 已做過一次性預設：把「未讀」加進 last_folders（schema v4）
  share_mode: 'open', // 從瀏覽器分享時：open（開 App 選資料夾）| quick（不開 App 直接收藏）
  share_auto_folders: '', // 直接收藏時自動加入的資料夾 id（JSON 陣列）；空字串＝還沒設定＝只有「未讀」，'[]'＝都不加
  bg_sync: '0', // 1 = 背景下載（前景服務＋通知）；不列入 CSV 備份（通知權限是每台手機各自的）
  update_check: '1', // 1 = 每天檢查一次有沒有新版本（只向 GitHub 讀版本號）
  update_latest: '', // 上次查到的最新正式版（例 0.5.10）
  update_checked_at: '0', // 上次成功檢查新版本的時間（毫秒）；滿 24 小時才再檢查
  tag_translate: '0', // 1 = 標籤篩選顯示翻譯（中文／日文，依介面語言；中文、日文共用這一個開關）
  tag_show_original: '0', // 1 = 標籤篩選的翻譯名稱旁附註原文（只在顯示翻譯時有作用）
  tagtr_sha: '', // 中文資料：目前翻譯資料的版本（EhTagTranslation 的 commit sha）
  tagtr_count: '0', // 中文資料：翻譯資料筆數（設定頁顯示用）
  tagtr_updated_at: '0', // 中文資料：翻譯資料上次寫入的時間（毫秒）
  tagtr_checked_at: '0', // 中文資料：上次成功檢查更新的時間（毫秒）；滿 24 小時才再檢查
  tagtr_ja_sha: '', // 日文資料：目前版本＝sources.json 的 datasets.ja.sha256（64 位十六進位）；取不到時為空字串
  tagtr_ja_count: '0', // 日文資料：翻譯資料筆數（設定頁顯示用）
  tagtr_ja_updated_at: '0', // 日文資料：翻譯資料上次寫入的時間（毫秒）
  tagtr_ja_checked_at: '0', // 日文資料：上次成功檢查更新的時間（毫秒）；滿 24 小時才再檢查
  ...DEFAULT_ENDPOINTS,
})

export const settings = reactive({ ...DEFAULTS })

export async function loadSettings() {
  const rows = await query('SELECT key, value FROM settings')
  for (const { key, value } of rows) {
    if (key in DEFAULTS && value != null) settings[key] = value
  }
  return settings
}

export const UPSERT_SETTING_SQL =
  'INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'

export async function setSetting(key, value) {
  const v = value == null ? '' : String(value)
  settings[key] = v
  await run(UPSERT_SETTING_SQL, [key, v])
}

export async function resetEndpoints() {
  for (const [k, v] of Object.entries(DEFAULT_ENDPOINTS)) await setSetting(k, v)
}

/** 啟動時在 loadSettings 之後呼叫一次；規則見 settingsMigration.js（純函式，有單元測試）。 */
export async function migrateSettings() {
  const { set, remove } = planSettingsMigration(settings, DEFAULTS)
  for (const [k, v] of Object.entries(set)) await setSetting(k, v)
  for (const k of remove) await run('DELETE FROM settings WHERE key = ?', [k])
}
