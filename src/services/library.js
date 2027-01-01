// 服務層：介面只和這裡講話；這裡是唯一碰資料庫、檔案與網路（經 nhSource）的地方。
import { computed, reactive, ref, watch } from 'vue'
import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { initDb, query, run, transaction } from './db.js'
import { AppError, E, toAppError } from './errors.js'
import {
  classifyDownloadError,
  extractGalleryId,
  normalizeFolderName,
  normalizeNote,
  normalizeRecentLimit,
  normalizeSeparatorName,
  parseGallery,
  parseSearchFieldsRaw,
  FILTER_TAG_TYPES,
} from './parse.js'
import { buildFilterWhere, UNCAT_SQL, collectionIdOf, collectionKey, folderKey } from './filter.js'
import { insertByEpisode, suggestCollections } from './collectionSuggest.js'
import { mergeFolderItems, isSystemKind, planReorder, parseItemKey } from './folderOrder.js'
import { planAdd } from './addPlan.js'
import { REFRESH_TAG_TYPES, infoChanges, planRefresh } from './refreshPlan.js'
import { planQuickShareDrain, resolveAutoFolders, shareHosts } from './quickShare.js'
import { buildCsv, buildOrganizeCsv, validateCsv, planLayoutImport, hasEscapedNames, BACKUP_PREFS, CSV_MAX_BYTES, CSV_SORT_MODES, SYSTEM_CODES } from './csv.js'
import {
  parseTagDb,
  toTranslationRows,
  translationStatements,
  jaTranslationStatements,
  isUpdateDue,
  translationSource,
  tagDataset,
  tagtrKeys,
  isSha,
  isSha256,
  MIN_TAGDB_ROWS,
} from './tagTranslation.js'
import { fetchTagDbVersion, downloadTagDb, fetchLatestVersion, openReleasePage } from './tagDbSource.js'
import { isNewerVersion, parseVersion } from './appUpdate.js'
import { loadCnToTw } from './zhConvert.js'
import { loadSettings, migrateSettings, setSetting, settings, UPSERT_SETTING_SQL } from './settings.js'
import { planBgSync, fillCount } from './bgSync.js'
import {
  RAW_FORMAT,
  appVersion,
  fetchDetail,
  downloadCover,
  setFetchLogger,
  setSettingWriter,
  galleryPageUrl,
  tagSearchUrl,
  showChallenge,
  clearSession,
  getLastDetailTrace,
  getLastCoverTrace,
  takeSharedText,
  onShareReceived,
  openInBrowser,
  setQuickShareConfig,
  peekQuickShares,
  ackQuickShares,
  onQuickShareReceived,
  getNotificationPermission,
  requestNotificationPermission,
  startBgSync,
  updateBgSync,
  stopBgSync,
  clearBgSyncNotice as clearBgSyncNoticeNative,
  onBgSyncStopped,
} from './nhSource.js'

const COVERS_DIR = 'covers'
// 快取目錄裡的暫存資料夾（啟動時與「清除封面快取」清掉；收藏封面不在這裡）
const TEMP_DIRS = ['preview', 'refetch', 'test', 'export', 'tagdb']
// 內建資料夾的四語名稱（比對前已轉小寫）；只在新建／改名時檢查，既有的同名資料夾不受影響
const RESERVED_NAMES = new Set([
  '全部', '未分類', '未分类', 'all', 'uncategorized', 'すべて',
  '未讀', '未读', 'unread', '未読', '典藏', 'favorites', 'お気に入り',
])

/** 資料有變動時遞增，介面以 watch 重新查詢 */
export const dataVersion = ref(0)
export const pendingCount = ref(0)
/** 其中屬於「更新書籍資料」（refresh_items）的本數 */
export const infoPendingCount = ref(0)
export const queueRunning = ref(false)
/**
 * 背景佇列狀態（介面顯示提示用）：
 * apiWaitUntil／imgWaitUntil：因 429 暫停到何時（毫秒）；netWaitUntil：網路失敗，稍後自動重試；
 * challenge：需要使用者完成網站驗證；error：需要使用者處理的錯誤碼（寫檔失敗、空間不足…）
 */
export const queueState = reactive({ apiWaitUntil: 0, imgWaitUntil: 0, netWaitUntil: 0, challenge: false, error: null })
/** 從瀏覽器分享進來的內容：{ id: number|null, at }；id 為 null 代表內容裡找不到 ID */
export const sharedInput = ref(null)
const bump = () => dataVersion.value++

let dataBaseSrc = ''
/** 啟動時的孤兒封面清理：不擋啟動，但封面工作者要等它做完（見 coverLoop） */
let orphanCleanup = Promise.resolve()

// ================= 初始化 =================
export async function initLibrary() {
  await initDb()
  await loadSettings()
  await migrateSettings()
  await seedSystemDefaults().catch((e) => console.warn('seed defaults failed', e))
  setFetchLogger(writeFetchLog)
  setSettingWriter(setSetting)

  await Filesystem.mkdir({ path: COVERS_DIR, directory: Directory.Data, recursive: true }).catch(() => {})
  await Filesystem.writeFile({
    path: `${COVERS_DIR}/.nomedia`,
    data: '',
    directory: Directory.Data,
    encoding: Encoding.UTF8,
  }).catch(() => {})

  dataBaseSrc = Capacitor.convertFileSrc((await Filesystem.getUri({ path: '', directory: Directory.Data })).uri)

  await clearTempCache()
  orphanCleanup = cleanupOrphanCovers().catch((e) => console.warn('orphan cleanup failed', e))
  await refreshPendingCount()
  // 背景下載：註冊服務停下的事件、查一次通知權限（都不擋啟動）
  onBgSyncStopped(handleBgSyncStopped).catch(() => {})
  refreshBgSyncPermission()
    .catch(() => {})
    .finally(() => syncBgService())
  backfillTags().catch((e) => console.warn('tag backfill failed', e)) // 不擋啟動，前景分批做
  maybeUpdateTagTranslations() // 不擋啟動；開關開啟且滿 24 小時才會連線
  appVersion().then((v) => {
    updateState.current = v
    maybeCheckUpdate()
  })
}

// ================= 新版本提醒 =================
/** current：這支手機上的版本；running：正在檢查 */
export const updateState = reactive({ current: '', running: false })
/** 有新版本可以下載時為版本號（例 '0.5.11'），否則為空字串；關掉檢查就不提醒 */
export const newVersion = computed(() =>
  settings.update_check === '1' && isNewerVersion(settings.update_latest, updateState.current) ? settings.update_latest : '',
)
let updateFailedAt = 0

/** 查一次最新版本並記住；回傳版本號。查不到丟 UPDATE_FAILED */
export async function checkUpdate() {
  updateState.running = true
  try {
    const latest = await fetchLatestVersion()
    if (!latest) {
      updateFailedAt = Date.now()
      throw new AppError(E.UPDATE_FAILED)
    }
    updateFailedAt = 0
    await setSetting('update_latest', latest)
    await setSetting('update_checked_at', String(Date.now()))
    return latest
  } finally {
    updateState.running = false
  }
}

/** 啟動與回到前景時：每天最多查一次，失敗後 1 小時內不重試；測試版不查。不 await、不顯示錯誤 */
export function maybeCheckUpdate() {
  if (updateState.running || !parseVersion(updateState.current)) return
  const due = isUpdateDue({
    enabled: settings.update_check === '1',
    now: Date.now(),
    checkedAt: Number(settings.update_checked_at) || 0,
    lastFailedAt: updateFailedAt,
    hasData: true,
  })
  if (due) checkUpdate().catch(() => {})
}

/**
 * 一次性預設值（schema v4）：新加入的書預設放進「未讀」——把未讀資料夾加進新增頁「上次選的資料夾」。
 * 只做一次（sys_seeded），之後使用者取消勾選會被記住；現有的書不會被標成未讀。
 */
async function seedSystemDefaults() {
  if (settings.sys_seeded === '1') return
  const { unread } = await getSystemFolderIds()
  if (unread) {
    let last = []
    try {
      last = JSON.parse(settings.last_folders || '[]')
    } catch {
      last = []
    }
    if (!Array.isArray(last)) last = []
    if (!last.map(Number).includes(unread)) await setSetting('last_folders', JSON.stringify([...last, unread]))
  }
  await setSetting('sys_seeded', '1')
}

function joinSrc(base, path) {
  return base.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '')
}
export function coverSrc(book) {
  if (!book?.cover_path) return ''
  return joinSrc(dataBaseSrc, book.cover_path) + `?v=${book.cover_rev || 0}`
}

/** 清空暫存資料夾（啟動時、設定頁「清除封面快取」）；收藏封面不刪 */
export async function clearTempCache() {
  await Promise.all(
    TEMP_DIRS.map((path) => Filesystem.rmdir({ path, directory: Directory.Cache, recursive: true }).catch(() => {})),
  )
}

/** 資料夾裡的檔案；資料夾不存在或讀不到時為空陣列 */
async function listFiles(path, directory) {
  const { files } = await Filesystem.readdir({ path, directory }).catch(() => ({ files: [] }))
  return files.map((f) => (typeof f === 'string' ? { name: f } : f)).filter((f) => f.type !== 'directory')
}
const fileNameOf = (path) => path.split('/').pop()

/** 啟動時刪除沒有對應紀錄的孤兒封面檔（儲存中 App 被關閉時會發生） */
async function cleanupOrphanCovers() {
  const files = await listFiles(COVERS_DIR, Directory.Data)
  const rows = await query('SELECT cover_path FROM books WHERE cover_path IS NOT NULL')
  const keep = new Set(rows.map((r) => fileNameOf(r.cover_path)))
  for (const { name } of files) {
    if (name !== '.nomedia' && !keep.has(name)) await deleteCoverFile(`${COVERS_DIR}/${name}`)
  }
}

// ================= 抓取紀錄 =================
async function writeFetchLog(e) {
  await run('INSERT INTO fetch_log(at, gallery_id, kind, http_status, error_code) VALUES (?,?,?,?,?)', [
    e.at,
    e.gallery_id ?? null,
    e.kind ?? null,
    e.http_status ?? null,
    e.error_code ?? null,
  ])
  await run(
    'DELETE FROM fetch_log WHERE id <= (SELECT id FROM fetch_log ORDER BY id DESC LIMIT 1 OFFSET 500)',
  )
}

export async function fetchLogSummary() {
  const rows = await query('SELECT error_code FROM fetch_log ORDER BY id DESC LIMIT 50')
  const ok = rows.filter((r) => !r.error_code).length
  const byCode = {}
  for (const r of rows) if (r.error_code) byCode[r.error_code] = (byCode[r.error_code] || 0) + 1
  return { total: rows.length, ok, byCode }
}

// ================= 書籍 =================
export async function getBook(id) {
  const rows = await query(
    'SELECT gallery_id, media_id, title, title_ja, cover_path, cover_ext, cover_rev, note, fetch_status, added_at FROM books WHERE gallery_id = ?',
    [id],
  )
  return rows[0] || null
}

/** 一本書所在的資料夾（含系統資料夾）：[{id, name, kind}]；顯示名稱一律經 folderLabel */
export async function getBookFolders(id) {
  return query(
    'SELECT f.id, f.name, f.kind FROM folders f JOIN book_folders bf ON bf.folder_id = f.id WHERE bf.gallery_id = ? ORDER BY f.sort_order, f.id',
    [id],
  )
}

const SORT_SQL = {
  added_desc: 'b.added_at DESC, COALESCE(b.queue_seq, 0) DESC, b.gallery_id DESC',
  added_asc: 'b.added_at ASC, COALESCE(b.queue_seq, 0) ASC, b.gallery_id ASC',
  id_desc: 'b.gallery_id DESC',
  id_asc: 'b.gallery_id ASC',
  title: "CASE WHEN b.title = '' THEN 1 ELSE 0 END, b.title COLLATE NOCASE ASC, b.gallery_id ASC",
}
export const SORT_MODES = Object.keys(SORT_SQL)

const LIST_COLS = 'b.gallery_id, b.title, b.note, b.cover_path, b.cover_rev, b.fetch_status'

/**
 * 收藏頁列表：只取顯示欄位（不 SELECT book_raw）。
 * 條件：標籤（且）且 資料夾（或）且 文字（書名英／日、備註、ID），見 filter.js 的 buildFilterWhere。
 * sortMode 為 'position'（只選一個合集）時依集數排序。
 * @param {{folders?:('all'|'uncat'|number|string)[], tagIds?:number[], text?:string}} filter
 */
export async function listBooks(filter, sortMode) {
  const { where, values } = buildFilterWhere(filter || {})
  const collection = sortMode === 'position' && collectionIdOf(filter?.folders?.[0])
  const order = collection
    ? '(SELECT position FROM collection_books WHERE collection_id = ? AND gallery_id = b.gallery_id), b.gallery_id'
    : SORT_SQL[sortMode] || SORT_SQL.added_desc
  if (collection) values.push(collection)
  return query(`SELECT ${LIST_COLS} FROM books b ${where ? 'WHERE ' + where : ''} ORDER BY ${order}`, values)
}

/**
 * 標籤選項的快取 { key, rows（Promise） }：要彙總整張 book_tags，是最重的查詢；封面、備註、資料夾的變動都不影響它。
 * 凡是寫入或刪除 book_tags／翻譯資料，交易成功後都要呼叫 tagsChanged()。
 */
let tagOptions = null
function tagsChanged() {
  tagOptions = null
}

/**
 * 標籤篩選的選項：只列 tag／artist／group 且本數 > 0 的。[{id, type, name, label, n}]
 * label：標籤翻譯開啟且 lang 有對應的翻譯資料（zh-TW／zh-CN → tag_translations，ja → tag_translations_ja）時，
 * LEFT JOIN 取得的翻譯（沒有翻譯為 null）；其他情況一律 null。
 * 表名與欄位名只來自寫死的對照表（translationSource），不會把參數拼進 SQL。
 */
export function listTagOptions(lang) {
  const src = settings.tag_translate === '1' ? translationSource(lang) : null
  const key = src ? `${src.table}.${src.column}` : ''
  if (tagOptions?.key === key) return tagOptions.rows
  const marks = FILTER_TAG_TYPES.map(() => '?').join(',')
  const rows = query(
    `SELECT t.id, t.type, t.name, ${src ? `tr.${src.column}` : 'NULL'} AS label, COUNT(*) AS n
     FROM tags t JOIN book_tags bt ON bt.tag_id = t.id
     ${src ? `LEFT JOIN ${src.table} tr ON tr.type = t.type AND tr.name = t.name` : ''}
     WHERE t.type IN (${marks}) GROUP BY t.id`,
    [...FILTER_TAG_TYPES],
  )
  const entry = { key, rows }
  tagOptions = entry
  rows.catch(() => {
    if (tagOptions === entry) tagOptions = null // 失敗不留快取
  })
  return rows
}
// ================= 標籤翻譯（中文：EhTagTranslation；日文：EhPanda Tag Database） =================
// 兩份資料各自整批取代、各記各的設定鍵（tagtrKeys），只處理「目前介面語言」那一份（tagDataset）。
// 服務層不 import i18n：介面語言由 App.vue 經 setTagLang 傳進來；還沒設定過語言時所有更新函式都不做事。
/**
 * 設定頁顯示用：running＝更新中；error＝最近一次更新失敗的錯誤（AppError），成功後清除；
 * dataset＝最近一次執行的是哪一份（'zh'／'ja'／null），設定頁用它判斷錯誤是不是屬於目前語言。
 */
export const tagTranslationState = reactive({ running: false, error: null, dataset: null })
const tagTrLastFailedAt = { zh: 0, ja: 0 } // 失敗後 1 小時內不重試，兩份資料各記各的
const tagTrPromises = {} // dataset → 執行中（或排隊中）的 Promise：同一份重複呼叫共用
let tagTrChain = Promise.resolve() // 不同份資料不同時跑：一條 Promise 鏈依序執行
let tagLang = ''

/** 介面語言（由 App.vue 在 initLibrary 之後與切換語言時呼叫）；記住後依新語言檢查一次是否需要更新（不 await） */
export function setTagLang(lang) {
  tagLang = typeof lang === 'string' ? lang : ''
  maybeUpdateTagTranslations()
}

/**
 * 檢查並更新「目前介面語言那一份」標籤翻譯資料。英文介面或還沒設定語言 → 直接回傳 { changed: false }，不連線。
 * 同一份資料重複呼叫共用同一個 Promise；不同份資料排在前一個結束之後跑。
 * 流程：比對版本（沒變就只更新檢查時間）→ 下載 → 解析 → 筆數檢查 →（中文：簡轉繁）→ 一個交易整批取代並寫入該份的四個設定。
 * 任一步失敗：保留舊資料，錯誤放進 tagTranslationState.error 並丟出。
 * @param {{force?: boolean}} [opts] force：略過「版本沒變就不下載」
 */
export function updateTagTranslations({ force = false } = {}) {
  const dataset = tagDataset(tagLang)
  if (!dataset) return Promise.resolve({ changed: false })
  if (tagTrPromises[dataset]) return tagTrPromises[dataset]
  const p = tagTrChain
    .catch(() => {})
    .then(() => doUpdateTagTranslations(dataset, force))
    .finally(() => {
      if (tagTrPromises[dataset] === p) delete tagTrPromises[dataset]
    })
  tagTrPromises[dataset] = p
  tagTrChain = p.catch(() => {})
  return p
}

async function doUpdateTagTranslations(dataset, force) {
  const keys = tagtrKeys(dataset)
  tagTranslationState.running = true
  tagTranslationState.error = null
  tagTranslationState.dataset = dataset
  try {
    const hasData = Number(settings[keys.count]) > 0
    const remote = await fetchTagDbVersion(dataset)
    const known = dataset === 'zh' ? isSha(remote) : isSha256(remote)
    if (!force && hasData && known && remote === settings[keys.sha]) {
      await setSetting(keys.checkedAt, String(Date.now()))
      return { changed: false }
    }
    const parsed = parseTagDb(parseTagDbText(await downloadTagDb(dataset)))
    if (parsed.rows.length < MIN_TAGDB_ROWS) {
      throw new AppError(E.TAGDB_FAILED, { cause: `too few rows: ${parsed.rows.length}` })
    }
    let set
    let sha
    if (dataset === 'zh') {
      const cnToTw = await loadCnToTw()
      set = translationStatements(toTranslationRows(parsed.rows, cnToTw))
      sha = parsed.sha || remote
    } else {
      set = jaTranslationStatements(parsed.rows) // 日文名稱原樣存，不載入 opencc-js
      sha = known ? remote : '' // 取不到版本：存空字串，下次檢查會再下載一次（正常）
    }
    const now = String(Date.now())
    const values = {
      [keys.sha]: sha,
      [keys.count]: String(parsed.rows.length),
      [keys.updatedAt]: now,
      [keys.checkedAt]: now,
    }
    await writeTagTranslations(set, values)
    return { changed: true, count: parsed.rows.length }
  } catch (err) {
    tagTrLastFailedAt[dataset] = Date.now()
    tagTranslationState.error = err instanceof AppError ? err : toAppError(err)
    throw tagTranslationState.error
  } finally {
    tagTranslationState.running = false
  }
}

function parseTagDbText(text) {
  try {
    return JSON.parse(text)
  } catch {
    throw new AppError(E.TAGDB_FAILED, { cause: 'json' })
  }
}

/** 整批取代與設定寫在同一個交易（規則 2）；交易成功後才更新記憶體中的 settings，並讓畫面重新查詢 */
async function writeTagTranslations(set, values) {
  for (const [k, v] of Object.entries(values)) set.push({ statement: UPSERT_SETTING_SQL, values: [k, v] })
  try {
    await transaction(set)
  } catch (err) {
    const e = toAppError(err)
    throw e.code === E.UNKNOWN ? new AppError(E.DB_FAILED, { cause: e.cause }) : e
  }
  Object.assign(settings, values)
  tagsChanged()
  bump()
}

/** 背景檢查：開關開啟、目前語言有翻譯資料且已到期（見 isUpdateDue）才執行；不 await、錯誤吃掉（記在 tagTranslationState.error） */
export function maybeUpdateTagTranslations() {
  const dataset = tagDataset(tagLang)
  if (!dataset || tagTrPromises[dataset]) return
  const keys = tagtrKeys(dataset)
  const due = isUpdateDue({
    enabled: settings.tag_translate === '1',
    now: Date.now(),
    checkedAt: Number(settings[keys.checkedAt]) || 0,
    lastFailedAt: tagTrLastFailedAt[dataset],
    hasData: Number(settings[keys.count]) > 0,
  })
  if (!due) return
  updateTagTranslations().catch(() => {})
}

/** 開關：打開時若目前語言那一份還沒有資料就立刻下載（失敗不丟錯，設定頁會顯示 tagTranslationState.error） */
export async function setTagTranslate(on) {
  await setSetting('tag_translate', on ? '1' : '0')
  bump()
  const keys = tagtrKeys(tagDataset(tagLang))
  if (on && keys && !(Number(settings[keys.count]) > 0)) updateTagTranslations({ force: true }).catch(() => {})
}

/** 一本書的標籤寫入語句（整批取代）；放進寫書名的同一個交易 */
function tagStatements(id, tags) {
  const out = [{ statement: 'DELETE FROM book_tags WHERE gallery_id = ?', values: [id] }]
  for (const { type, name } of tags) {
    out.push({ statement: 'INSERT OR IGNORE INTO tags(type, name) VALUES (?, ?)', values: [type, name] })
    out.push({
      statement: 'INSERT OR IGNORE INTO book_tags(gallery_id, tag_id) SELECT ?, id FROM tags WHERE type = ? AND name = ?',
      values: [id, type, name],
    })
  }
  return out
}

/**
 * schema v3 的舊資料回填：從 book_raw 本地解析英文標題與標籤（不上網），每批 100 本、一批一個交易。
 * 完成後記 tags_backfilled，下次不再做。中途關 App 下次會從頭再做一次（寫入是整批取代，結果相同）。
 */
let backfilling = false
async function backfillTags() {
  if (settings.tags_backfilled === '1' || backfilling) return
  backfilling = true
  try {
    let last = 0
    for (;;) {
      const rows = await query(
        'SELECT r.gallery_id, r.raw_json, r.raw_format FROM book_raw r WHERE r.gallery_id > ? ORDER BY r.gallery_id LIMIT 100',
        [last],
      )
      if (!rows.length) break
      const set = []
      for (const r of rows) {
        const f = parseSearchFieldsRaw(r.raw_json, r.raw_format)
        set.push({ statement: 'UPDATE books SET title_en = ? WHERE gallery_id = ?', values: [f.titleEn, r.gallery_id] })
        set.push(...tagStatements(r.gallery_id, f.tags))
      }
      await transaction(set)
      tagsChanged()
      last = rows[rows.length - 1].gallery_id
      bump()
      await new Promise((r) => setTimeout(r, 0)) // 讓出主執行緒，畫面不卡
    }
    await setSetting('tags_backfilled', '1')
  } finally {
    backfilling = false
  }
}

/**
 * 加入頁「最近加入」：只取顯示欄位，另附所在資料夾（folders: [{kind, name}]，依資料夾順序）。
 * 先在子查詢取出那幾本，才查它們的資料夾（否則每一本收藏都會查一次）。SQL 以 char(30) 相接 kind 與 name、各資料夾之間用 char(31)，在 JS 拆開。
 * @param {number|string} limit 10／20／30／40／50（其他值視為 20）
 */
export const listRecentBooks = (limit = 20) =>
  listWithFolders(`SELECT ${LIST_COLS}, b.added_at, b.queue_seq FROM books b`, SORT_SQL.added_desc, limit)

/** 加入頁「最近看過」：欄位同上，另有 read_at（毫秒）；最近看的在前 */
export const listReadBooks = (limit = 20) =>
  listWithFolders(
    `SELECT ${LIST_COLS}, r.read_at FROM book_reads r JOIN books b ON b.gallery_id = r.gallery_id`,
    'read_at DESC, b.gallery_id DESC',
    limit,
  )

/** select 與 order 只能是寫死的 SQL */
async function listWithFolders(select, order, limit) {
  const rows = await query(
    `SELECT b.*, ${FOLDER_ITEMS_SQL} AS folder_names FROM (${select} ORDER BY ${order} LIMIT ?) b ORDER BY ${order}`,
    [normalizeRecentLimit(limit)],
  )
  return rows.map(({ folder_names, ...b }) => ({ ...b, folders: splitFolderItems(folder_names) }))
}
/** 子查詢：一本書（別名 b）所在的資料夾，之後接合集（kind 為 'collection'），給 splitFolderItems 拆開 */
const FOLDER_ITEMS_SQL = `(SELECT group_concat(item, char(31)) FROM (
  SELECT f.kind || char(30) || f.name AS item, 0 AS part, f.sort_order AS pos, f.id AS id
  FROM book_folders bf JOIN folders f ON f.id = bf.folder_id WHERE bf.gallery_id = b.gallery_id
  UNION ALL
  SELECT 'collection' || char(30) || c.name, 1, c.sort_order, c.id
  FROM collection_books cb JOIN collections c ON c.id = cb.collection_id WHERE cb.gallery_id = b.gallery_id
  ORDER BY part, pos, id))`
const FOLDER_SEP = String.fromCharCode(31)
const KIND_SEP = String.fromCharCode(30)
function splitFolderItems(s) {
  if (!s) return []
  return String(s)
    .split(FOLDER_SEP)
    .map((x) => {
      const i = x.indexOf(KIND_SEP)
      return i < 0 ? { kind: 'user', name: x } : { kind: x.slice(0, i), name: x.slice(i + 1) }
    })
}

/**
 * ⋮ 單本選單的備註：單行、不限長度；換行轉空白、去頭尾空白，空字串存成空值。
 * 內容沒變就不寫。回傳整理後的備註（null＝沒有備註）。
 */
export async function setNote(galleryId, text) {
  const id = Number(galleryId)
  const note = normalizeNote(text)
  const book = await getBook(id)
  if (!book) return note
  if ((book.note ?? null) === note) return note
  try {
    await run('UPDATE books SET note = ? WHERE gallery_id = ?', [note, id])
  } catch (err) {
    throw dbError(err)
  }
  bump()
  return note
}

/** 背景佇列的排隊順序：毫秒時間，保證遞增 */
let lastSeq = 0
function nextSeq() {
  lastSeq = Math.max(Date.now(), lastSeq + 1)
  return lastSeq
}

/** 新增一筆「待補資料」（meta_pending）的書；orIgnore：已存在就略過（否則 UNIQUE 錯誤） */
function insertBookStatement(id, { addedAt = nowSec(), note = null, orIgnore = false } = {}) {
  return {
    statement: `INSERT ${orIgnore ? 'OR IGNORE ' : ''}INTO books(gallery_id, title, title_ja, note, fetch_status, added_at, queue_seq) VALUES (?, '', '', ?, 'meta_pending', ?, ?)`,
    values: [id, note, addedAt, nextSeq()],
  }
}
const nowSec = () => Math.floor(Date.now() / 1000)

/** 有新的待補資料寫進資料庫之後：更新畫面與待處理本數、叫醒佇列、更新直接收藏的 ID 快照 */
async function afterBooksQueued() {
  bump()
  await refreshPendingCount()
  kick('meta')
  pushQuickShareConfig()
}

function checkId(id) {
  const n = Math.trunc(Number(id))
  if (!Number.isSafeInteger(n) || n <= 0 || n > 9_999_999) throw new AppError(E.INVALID_ID)
  return n
}

/**
 * 「先存、後查」：按「加入」只做本機動作，不發任何網路請求。
 * - already：已在所選資料夾 → 不做事
 * - addFolders：已收藏 → 只補資料夾關聯，不重抓資料與封面
 * - new：寫入一筆「待補資料」（meta_pending），交給背景佇列；書是否存在於網站由佇列判斷
 * 「未讀」只對新書生效：已收藏的書即使選了未讀也不會被放回去。
 * @returns {Promise<{kind:'new'|'already'|'addFolders', id:number, originalFolders?:{kind:string, name:string}[]}>}
 *   originalFolders：already／addFolders 時為這本書原本所在的資料夾
 */
export async function quickAdd(id, folderIds = []) {
  id = checkId(id)
  const existing = await getBook(id)
  const existingFolders = existing ? await getBookPlaces(id) : []
  const originalFolders = existingFolders.map((f) => ({ kind: f.kind, name: f.name }))
  // 「未讀」只對新書生效：已收藏（可能已讀過、被移出未讀）的書不會被放回未讀
  const { unread } = await getSystemFolderIds()
  const plan = planAdd(existing ? { folderIds: existingFolders.map((f) => f.id) } : null, folderIds, {
    newOnly: unread ? [unread] : [],
  })
  if (plan.kind === 'already') return { kind: 'already', id, originalFolders }
  if (plan.kind === 'addFolders') {
    await addBooksToFolders([id], plan.toAdd)
    return { kind: 'addFolders', id, originalFolders }
  }
  try {
    await transaction([insertBookStatement(id), ...folderStatements([id], plan.folderIds)])
  } catch (err) {
    if (/UNIQUE|PRIMARY KEY|constraint/i.test(String(err?.message || err))) throw new AppError(E.DUPLICATE)
    throw dbError(err)
  }
  await afterBooksQueued()
  return { kind: 'new', id }
}

/** 資料夾關聯寫入語句；已刪除的自動略過（只插入仍存在的）。folderIds 可含合集鍵 'c:ID'（接在最後一集後面） */
function folderStatements(ids, folderIds) {
  const out = []
  for (const id of ids) {
    for (const fid of folderIds) {
      const collection = collectionIdOf(fid)
      if (collection) {
        out.push({
          statement: `INSERT OR IGNORE INTO collection_books(collection_id, gallery_id, position) SELECT id, ?, ${NEXT_POSITION_SQL} FROM collections WHERE id = ?`,
          values: [Number(id), collection],
        })
        continue
      }
      out.push({
        statement: 'INSERT OR IGNORE INTO book_folders(gallery_id, folder_id) SELECT ?, id FROM folders WHERE id = ?',
        values: [Number(id), Number(fid)],
      })
    }
  }
  return out
}

function dbError(err) {
  const e = toAppError(err)
  return e.code === E.STORAGE_FULL ? e : new AppError(E.DB_FAILED, { cause: String(err) })
}

/** 建立收藏封面資料夾（已存在就略過）。 */
async function ensureCoversDir() {
  try {
    await Filesystem.mkdir({ path: COVERS_DIR, directory: Directory.Data, recursive: true })
  } catch (err) {
    const msg = String(err?.message || err || '')
    if (!/exist/i.test(msg)) throw fileError(err)
  }
}

/** 檔案操作錯誤 → STORAGE_FULL 或 WRITE_FAILED（不會變成 OFFLINE） */
function fileError(err) {
  const msg = String(err?.message || err || '')
  return new AppError(classifyDownloadError(err) === E.STORAGE_FULL ? E.STORAGE_FULL : E.WRITE_FAILED, { cause: msg })
}

/**
 * 把快取中的封面搬進 covers/（寫到新檔名），任何一步失敗都不會讓資料庫指向不存在的檔案。
 */
async function moveCacheToCovers(cachePath, id, ext, suffix = '') {
  await ensureCoversDir()
  const target = `${COVERS_DIR}/${id}${suffix}.${ext}`
  try {
    await Filesystem.rename({ from: cachePath, to: target, directory: Directory.Cache, toDirectory: Directory.Data })
  } catch {
    try {
      await Filesystem.copy({ from: cachePath, to: target, directory: Directory.Cache, toDirectory: Directory.Data })
      await Filesystem.deleteFile({ path: cachePath, directory: Directory.Cache }).catch(() => {})
    } catch (err) {
      await Filesystem.deleteFile({ path: cachePath, directory: Directory.Cache }).catch(() => {})
      throw fileError(err)
    }
  }
  return target
}

/** 封面下載成功後：搬到新檔名 → 更新資料庫 → 刪舊檔。書在下載途中被刪掉時，刪掉新檔。 */
async function replaceCover(id, res) {
  const path = await moveCacheToCovers(res.path, id, res.ext, `-r${Date.now()}`)
  let changes = 0
  let oldPath = null
  try {
    oldPath = (await getBook(id))?.cover_path ?? null
    const r = await run(
      "UPDATE books SET cover_path = ?, cover_ext = ?, cover_rev = cover_rev + 1, fetch_status = 'ok' WHERE gallery_id = ?",
      [path, res.ext, id],
    )
    changes = Number(r?.changes ?? 1)
  } catch (err) {
    await deleteCoverFile(path)
    throw dbError(err)
  }
  if (!changes) return deleteCoverFile(path)
  if (oldPath && oldPath !== path) await deleteCoverFile(oldPath)
}

async function deleteCoverFile(path) {
  if (path) await Filesystem.deleteFile({ path, directory: Directory.Data }).catch(() => {})
}

/** 批次加入資料夾或合集（只加不移）；加入合集時依 ids 的順序排在最後 */
export async function addBooksToFolders(ids, folderIds) {
  if (!ids.length || !folderIds.length) return
  await transaction(folderStatements(ids, folderIds))
  bump()
}

/** 移出資料夾或合集（folderId 可為合集鍵 'c:ID'） */
export async function removeBooksFromFolder(ids, folderId) {
  if (!ids.length) return
  const collection = collectionIdOf(folderId)
  await transaction(
    ids.map((id) => ({
      statement: collection
        ? 'DELETE FROM collection_books WHERE gallery_id = ? AND collection_id = ?'
        : 'DELETE FROM book_folders WHERE gallery_id = ? AND folder_id = ?',
      values: [Number(id), collection || Number(folderId)],
    })),
  )
  bump()
}

/** 從「未讀」移除；回傳原本真的在未讀裡的本數（沒有就不寫入） */
export async function removeFromUnread(ids) {
  const { unread } = await getSystemFolderIds()
  const inUnread = new Set((await query('SELECT gallery_id FROM book_folders WHERE folder_id = ?', [unread])).map((r) => r.gallery_id))
  const hit = ids.filter((id) => inUnread.has(Number(id)))
  await removeBooksFromFolder(hit, unread)
  return hit.length
}

/** 批次刪除：單一交易刪資料（book_raw、book_folders 隨 books 串聯刪除），成功後刪封面檔 */
export async function deleteBooks(ids) {
  if (!ids.length) return
  const paths = []
  for (let i = 0; i < ids.length; i += 500) {
    const part = ids.slice(i, i + 500).map(Number) // 每句參數不可超過 999 個
    const rows = await query(
      `SELECT cover_path FROM books WHERE cover_path IS NOT NULL AND gallery_id IN (${part.map(() => '?').join(',')})`,
      part,
    )
    paths.push(...rows.map((r) => r.cover_path))
  }
  await transaction(
    ids.flatMap((id) => [
      { statement: 'DELETE FROM book_tags WHERE gallery_id = ?', values: [Number(id)] },
      { statement: 'DELETE FROM books WHERE gallery_id = ?', values: [Number(id)] },
    ]),
  )
  tagsChanged()
  bump() // 資料已刪，畫面先更新，不等檔案刪完
  await refreshPendingCount()
  pushQuickShareConfig()
  for (const p of paths) await deleteCoverFile(p)
}

/** 本機 book_raw 的解析結果（不上網）；沒有、壞了或格式不是 format（有給時）回傳 null */
async function localMeta(id, format = null) {
  const raw = (await query('SELECT raw_json, raw_format FROM book_raw WHERE gallery_id = ?', [Number(id)]))[0]
  if (!raw || (format && raw.raw_format !== format)) return null
  try {
    return parseGallery(JSON.parse(raw.raw_json), raw.raw_format)
  } catch {
    return null
  }
}

/** ⋮ 選單標題：完整英文／日文標題；沒有原始資料就只有簡短標題 */
export async function getBookTitles(id) {
  const [book, m] = await Promise.all([getBook(id), localMeta(id)])
  return { pretty: book?.title || '', english: m?.titleEn || '', japanese: m?.titleJa || book?.title_ja || '' }
}

/**
 * 書籍展示頁的內容：書、所在資料夾（含系統資料夾）、所屬合集、全部 7 種標籤、頁數；找不到這本回傳 null。
 * 標籤的 label 和 listTagOptions 相同（翻譯開啟且有翻譯時才有值；翻譯只有標籤、作者、社團三類）。
 */
export async function getBookDetail(id, lang) {
  id = Number(id)
  const src = settings.tag_translate === '1' ? translationSource(lang) : null
  const [books, folders, collections, tags, meta] = await Promise.all([
    query(`SELECT ${LIST_COLS}, b.title_en, b.title_ja FROM books b WHERE b.gallery_id = ?`, [id]),
    getBookFolders(id),
    getBookCollections(id),
    query(
      `SELECT t.id, t.type, t.name, ${src ? `tr.${src.column}` : 'NULL'} AS label
       FROM book_tags bt JOIN tags t ON t.id = bt.tag_id
       ${src ? `LEFT JOIN ${src.table} tr ON tr.type = t.type AND tr.name = t.name` : ''}
       WHERE bt.gallery_id = ? ORDER BY t.name`,
      [id],
    ),
    localMeta(id),
  ])
  return books[0] ? { book: books[0], folders, collections, tags, numPages: meta?.numPages ?? null } : null
}

/**
 * ⋮ 右上角「重新載入」：重新向網站查詢這本（更新書名、原始資料、標籤），再重新下載封面。
 * 只把狀態改回 meta_pending 排進背景佇列（不等網路）；舊封面保留到新封面下載成功為止（replaceCover）。
 */
export async function refreshBook(id) {
  await transaction([
    { statement: "UPDATE books SET fetch_status = 'meta_pending', queue_seq = ? WHERE gallery_id = ?", values: [nextSeq(), Number(id)] },
    doneStatement(Number(id)), // 改成單獨重新載入，不再跟著「更新書籍資料」一起停止
  ])
  bump()
  await refreshPendingCount()
  runQueue()
}

/** 依設定「開啟網頁方式」開啟該本網頁；開不起來時丟錯，介面改成複製連結 */
/** 開該本網頁；成功打開才記到「最近看過」（記錄失敗不影響看書） */
export async function openBookPage(id) {
  await openPage(galleryPageUrl(id))
  await markRead(id).catch((e) => console.warn('mark read failed', e))
}

/** 「最近看過」有變動時遞增；和 dataVersion 分開，看一本書不必讓收藏頁重新查詢 */
export const readVersion = ref(0)
/** 記下這本剛看過（每本只留最後一次）；關閉記錄或不在收藏裡的不記 */
export async function markRead(id) {
  if (settings.read_history !== '1') return
  await run('INSERT OR REPLACE INTO book_reads(gallery_id, read_at) SELECT gallery_id, ? FROM books WHERE gallery_id = ?', [
    Date.now(),
    Number(id),
  ])
  readVersion.value++
}
/** 全部清除「最近看過」；書本身不動 */
export async function clearReadHistory() {
  try {
    await run('DELETE FROM book_reads')
  } catch (err) {
    throw dbError(err)
  }
  readVersion.value++
}
/** 到官網搜尋同時有這些標籤的書；tags：[{type, name}]，language 為空字串＝不附帶語言 */
export const openTagSearch = (tags, language) => openPage(tagSearchUrl(tags, language))

/** 開網頁；開不起來時丟出的錯誤帶 url，介面改成複製連結 */
async function openPage(url) {
  try {
    await openInBrowser(url, settings.open_mode === 'custom_tab' ? 'custom_tab' : 'external')
  } catch (err) {
    throw Object.assign(toAppError(err), { url })
  }
}

// ================= 資料夾 =================
// 系統資料夾（未讀 kind='unread'、典藏 kind='fav'）是 folders 表裡的真資料夾，沿用 book_folders；
// 不能改名、刪除、排序。「全部」「未分類」是虛擬的（介面用 'all'／'uncat'）。

/** 所有資料夾（含系統資料夾，排在最前面）：[{id, name, kind, sort_order, sort_mode}] */
export async function listFolders() {
  return query('SELECT id, name, kind, sort_order, sort_mode FROM folders ORDER BY sort_order, id')
}

/** 資料夾＋分隔線，依畫面順序（系統資料夾在前）；見 folderOrder.js 的 mergeFolderItems */
export async function listFolderItems() {
  const [folders, seps] = await Promise.all([
    listFolders(),
    query('SELECT id, name, sort_order FROM folder_separators ORDER BY sort_order, id'),
  ])
  return mergeFolderItems(folders, seps)
}

let systemIds = null
/** 系統資料夾的 id：{ unread, fav }（找不到為 null）；第一次查詢後快取（系統資料夾不會被刪） */
export async function getSystemFolderIds() {
  if (systemIds?.unread && systemIds?.fav) return systemIds
  const rows = await query("SELECT id, kind FROM folders WHERE kind IN ('unread', 'fav')")
  const ids = { unread: null, fav: null }
  for (const r of rows) ids[r.kind] = Number(r.id)
  systemIds = ids
  return ids
}

/** 新建的資料夾或分隔線接在最後：使用者資料夾與分隔線兩張表的 sort_order 最大值（至少 0） */
async function maxUserSortOrder() {
  const r = await query(
    `SELECT MAX(m) AS m FROM (
       SELECT COALESCE(MAX(sort_order), 0) AS m FROM folders WHERE kind = 'user'
       UNION ALL SELECT COALESCE(MAX(sort_order), 0) AS m FROM folder_separators)`,
  )
  return Math.max(0, Number(r[0]?.m) || 0)
}

async function validateFolderName(name, exceptId = null) {
  const n = normalizeFolderName(name)
  if (!n || RESERVED_NAMES.has(n.toLowerCase())) throw new AppError(E.FOLDER_NAME_INVALID)
  // name 的 UNIQUE 涵蓋整張表（含系統資料夾的佔位名稱），所以重複檢查也比對整張表
  const dup = await query('SELECT id FROM folders WHERE name = ? AND id IS NOT ?', [n, exceptId])
  if (dup.length) throw new AppError(E.FOLDER_NAME_DUP)
  return n
}

export async function createFolder(name) {
  const n = await validateFolderName(name)
  const max = await maxUserSortOrder()
  const res = await run("INSERT INTO folders(name, sort_order, sort_mode, created_at, kind) VALUES (?,?,?,?, 'user')", [
    n,
    max + 1,
    'added_desc',
    nowSec(),
  ])
  bump()
  return res.lastId
}

const insertFolderStatement = (name, sort, sortMode, at) => ({
  statement: "INSERT OR IGNORE INTO folders(name, sort_order, sort_mode, created_at, kind) VALUES (?,?,?,?, 'user')",
  values: [name, sort, SORT_MODES.includes(sortMode) ? sortMode : 'added_desc', at],
})

// 刪除時再確認一次沒有書：列出名單到按下確認之間可能剛好放了書
const DELETE_EMPTY_FOLDER_SQL =
  "DELETE FROM folders WHERE id = ? AND kind = 'user' AND NOT EXISTS (SELECT 1 FROM book_folders bf WHERE bf.folder_id = folders.id)"

/** 沒有任何書的使用者資料夾與合集（依畫面順序）：[{id, name, kind?}]；合集的 id 是 'c:ID'、kind 為 'collection' */
export async function listEmptyFolders() {
  const folders = await query(
    `SELECT id, name FROM folders WHERE kind = 'user'
     AND NOT EXISTS (SELECT 1 FROM book_folders bf WHERE bf.folder_id = folders.id) ORDER BY sort_order, id`,
  )
  return [...folders, ...(await listCollections()).filter((c) => !c.n)]
}

/** 刪除指定的空資料夾與空合集（已經有書的會略過） */
export async function deleteEmptyFolders(ids) {
  if (!ids.length) return
  await transaction(
    ids.map((id) => {
      const collection = collectionIdOf(id)
      return collection
        ? {
            statement: 'DELETE FROM collections WHERE id = ? AND NOT EXISTS (SELECT 1 FROM collection_books cb WHERE cb.collection_id = collections.id)',
            values: [collection],
          }
        : { statement: DELETE_EMPTY_FOLDER_SQL, values: [Number(id)] }
    }),
  )
  bump()
}

/** 改名：只限使用者資料夾（系統資料夾改不動） */
export async function renameFolder(id, name) {
  const n = await validateFolderName(name, Number(id))
  await run("UPDATE folders SET name = ? WHERE id = ? AND kind = 'user'", [n, Number(id)])
  bump()
}

/** 刪除資料夾只刪關聯、不刪書；只限使用者資料夾（系統資料夾刪不掉，也不會清掉它的關聯） */
export async function deleteFolder(id) {
  await transaction([
    {
      statement: "DELETE FROM book_folders WHERE folder_id = (SELECT id FROM folders WHERE id = ? AND kind = 'user')",
      values: [Number(id)],
    },
    { statement: "DELETE FROM folders WHERE id = ? AND kind = 'user'", values: [Number(id)] },
  ])
  bump()
}

/**
 * 依拖曳結果重排「使用者資料夾＋分隔線」：keys 為新順序的項目鍵（'f:ID'／'s:ID'）。
 * 一個交易依序把 sort_order 設成 1、2、3…，失敗整批回滾。
 * 沒列到的項目（例如拖曳時別處新增的）接在後面，維持原本相對順序；系統資料夾與未知的鍵忽略。
 */
export async function reorderFolderItems(keys) {
  try {
    const current = (await listFolderItems()).filter((x) => !isSystemKind(x.kind)).map((x) => x.key)
    const order = planReorder(current, keys)
    const stmts = []
    order.forEach((key, idx) => {
      const k = parseItemKey(key)
      if (!k) return
      stmts.push(
        k.type === 'folder'
          ? { statement: "UPDATE folders SET sort_order = ? WHERE id = ? AND kind = 'user'", values: [idx + 1, k.id] }
          : { statement: 'UPDATE folder_separators SET sort_order = ? WHERE id = ?', values: [idx + 1, k.id] },
      )
    })
    if (stmts.length) await transaction(stmts)
  } finally {
    bump() // 失敗時也通知，讓畫面重新讀回資料庫裡的順序
  }
}

// ---- 分隔線：只是視覺工具，不能放書；名稱可留空、可重複，最多 30 字 ----
function validateSeparatorName(name) {
  const n = normalizeSeparatorName(name)
  if (n == null) throw new AppError(E.SEPARATOR_NAME_INVALID)
  return n
}

/** 新增分隔線（接在最後）；回傳 id */
export async function createSeparator(name) {
  const n = validateSeparatorName(name)
  const max = await maxUserSortOrder()
  const res = await run('INSERT INTO folder_separators(name, sort_order, created_at) VALUES (?,?,?)', [
    n,
    max + 1,
    nowSec(),
  ])
  bump()
  return res.lastId
}

export async function renameSeparator(id, name) {
  const n = validateSeparatorName(name)
  await run('UPDATE folder_separators SET name = ? WHERE id = ?', [n, Number(id)])
  bump()
}

/** 刪除分隔線（不影響任何書） */
export async function deleteSeparator(id) {
  await run('DELETE FROM folder_separators WHERE id = ?', [Number(id)])
  bump()
}

/** 某個篩選（'all'／'uncat'／資料夾 id／合集鍵）的排序；folders＝listFolders() 加 listCollections() 的結果 */
export function sortModeOf(folderKey, folders) {
  if (folderKey === 'all') return settings.sort_all
  if (folderKey === 'uncat') return settings.sort_uncat
  return folders.find((f) => f.id === folderKey)?.sort_mode || 'added_desc'
}

export async function setSortMode(folderKey, mode) {
  if (!SORT_MODES.includes(mode)) return
  if (folderKey === 'all') await setSetting('sort_all', mode)
  else if (folderKey === 'uncat') await setSetting('sort_uncat', mode)
  else if (!collectionIdOf(folderKey)) await run('UPDATE folders SET sort_mode = ? WHERE id = ?', [mode, Number(folderKey)])
}

/**
 * 各資料夾本數：{ all, uncat, byFolder: { [folderId]: n } }（byFolder 含未讀、典藏，以及合集 'c:ID'）。
 * 未分類＝沒有加入任何使用者資料夾（系統資料夾與合集不算）。
 */
export async function folderCounts() {
  const [all, uncat, rows, collections] = await Promise.all([
    query('SELECT COUNT(*) AS n FROM books'),
    query(`SELECT COUNT(*) AS n FROM books b WHERE ${UNCAT_SQL}`),
    query('SELECT folder_id, COUNT(*) AS n FROM book_folders GROUP BY folder_id'),
    listCollections(),
  ])
  return { all: all[0].n, uncat: uncat[0].n, byFolder: Object.fromEntries([...rows.map((r) => [r.folder_id, r.n]), ...collections.filter((c) => c.n).map((c) => [c.id, c.n])]) }
}

// ================= 合集 =================
// 同一套作品依集數排列；和資料夾分開存（collections／collection_books），在介面上以鍵 'c:ID' 和資料夾並列。
// 不列入「未分類」的判斷、CSV 資料夾更新與快速分享。

/** 接在最後一集後面（用在 SELECT … FROM collections 裡） */
const NEXT_POSITION_SQL = 'COALESCE((SELECT MAX(position) FROM collection_books WHERE collection_id = collections.id), 0) + 1'

/** 所有合集：[{id: 'c:ID', name, kind: 'collection', sort_mode: 'position', n}]，欄位和 listFolders 相容 */
export async function listCollections() {
  const rows = await query(
    `SELECT c.id, c.name, (SELECT COUNT(*) FROM collection_books cb WHERE cb.collection_id = c.id) AS n
     FROM collections c ORDER BY c.sort_order, c.id`,
  )
  return rows.map((r) => ({ id: collectionKey(r.id), name: r.name, kind: 'collection', sort_mode: 'position', n: r.n }))
}

/** 可以放書的地方：資料夾（含未讀、典藏）＋合集，都有 id、name、kind */
export async function listPlaces() {
  return [...(await listFolders()), ...(await listCollections())]
}
/** 一本書所在的資料夾與合集：[{id, name, kind}] */
export async function getBookPlaces(id) {
  const collections = await getBookCollections(id)
  return [...(await getBookFolders(id)), ...collections.map((c) => ({ id: c.id, name: c.name, kind: 'collection' }))]
}

/** 合集裡的書，依集數：[{gallery_id, title, title_ja}] */
export async function listCollectionBooks(key) {
  return query(
    `SELECT b.gallery_id, b.title, b.title_ja FROM collection_books cb JOIN books b ON b.gallery_id = cb.gallery_id
     WHERE cb.collection_id = ? ORDER BY cb.position, cb.gallery_id`,
    [collectionIdOf(key)],
  )
}

/** 一本書所屬的合集：[{id, name, index: 第幾集（從 1 起）, total, prev, next}]；prev／next 為前後一集的書 ID 或 null */
export async function getBookCollections(id) {
  const rows = await query(
    `SELECT c.id, c.name, cb.gallery_id FROM collection_books cb JOIN collections c ON c.id = cb.collection_id
     WHERE c.id IN (SELECT collection_id FROM collection_books WHERE gallery_id = ?)
     ORDER BY c.sort_order, c.id, cb.position, cb.gallery_id`,
    [Number(id)],
  )
  const map = new Map()
  for (const r of rows) {
    if (!map.has(r.id)) map.set(r.id, { id: collectionKey(r.id), name: r.name, books: [] })
    map.get(r.id).books.push(r.gallery_id)
  }
  return [...map.values()].map(({ books, ...c }) => {
    const i = books.indexOf(Number(id))
    return { ...c, index: i + 1, total: books.length, prev: books[i - 1] ?? null, next: books[i + 1] ?? null }
  })
}

async function validateCollectionName(name, exceptId = null) {
  const n = normalizeFolderName(name)
  if (!n) throw new AppError(E.COLLECTION_NAME_INVALID)
  if ((await query('SELECT id FROM collections WHERE name = ? AND id IS NOT ?', [n, exceptId])).length) throw new AppError(E.COLLECTION_NAME_DUP)
  return n
}

const insertCollectionStatement = (name) => ({
  statement: 'INSERT OR IGNORE INTO collections(name, sort_order, created_at) SELECT ?, COALESCE(MAX(sort_order), 0) + 1, ? FROM collections',
  values: [name, nowSec()],
})
/** 依名稱把書接在合集最後；書不存在或已經在裡面就略過 */
const namedCollectionStatement = (name, id) => ({
  statement: `INSERT OR IGNORE INTO collection_books(collection_id, gallery_id, position)
    SELECT id, ?, ${NEXT_POSITION_SQL} FROM collections WHERE name = ? AND EXISTS (SELECT 1 FROM books WHERE gallery_id = ?)`,
  values: [Number(id), name, Number(id)],
})

/** 新增合集並依序放入書；回傳鍵 'c:ID' */
export async function createCollection(name, bookIds = []) {
  const n = await validateCollectionName(name)
  await transaction([insertCollectionStatement(n), ...bookIds.map((id) => namedCollectionStatement(n, id))])
  bump()
  return collectionKey((await query('SELECT id FROM collections WHERE name = ?', [n]))[0].id)
}

export async function renameCollection(key, name) {
  const id = collectionIdOf(key)
  await run('UPDATE collections SET name = ? WHERE id = ?', [await validateCollectionName(name, id), id])
  bump()
}

/** 刪除合集只刪關聯、不刪書 */
export async function deleteCollection(key) {
  const id = collectionIdOf(key)
  await transaction([
    { statement: 'DELETE FROM collection_books WHERE collection_id = ?', values: [id] },
    { statement: 'DELETE FROM collections WHERE id = ?', values: [id] },
  ])
  bump()
}

/** 依陣列順序把集數設成 1、2、3… */
const positionStatements = (collectionId, bookIds) =>
  bookIds.map((book, i) => ({
    statement: 'UPDATE collection_books SET position = ? WHERE collection_id = ? AND gallery_id = ?',
    values: [i + 1, collectionId, book],
  }))

/** 依拖曳結果重排集數；沒列到的（拖曳時別處加入的）接在後面 */
export async function reorderCollection(key, bookIds) {
  const id = collectionIdOf(key)
  try {
    const current = (await listCollectionBooks(key)).map((b) => b.gallery_id)
    const order = [...new Set([...bookIds.map(Number).filter((x) => current.includes(x)), ...current])]
    await transaction(positionStatements(id, order))
  } finally {
    bump()
  }
}

/**
 * 「尋找可能的合集」：只提出建議、不寫入合集；見 collectionSuggest.js。
 * 每本書另外帶顯示用的欄位（封面、狀態、資料夾、語言）。dismissed：有沒有按過「不要」
 */
export async function findCollectionSuggestions() {
  const [books, tags, collections, members, dismissedRows] = await Promise.all([
    query(
      `SELECT gallery_id, title, title_ja, EXISTS (SELECT 1 FROM book_tags bt WHERE bt.gallery_id = books.gallery_id) AS tagged
       FROM books WHERE title <> '' OR title_ja <> '' ORDER BY added_at, gallery_id`,
    ),
    query(
      `SELECT bt.gallery_id, t.type, group_concat(t.name, char(31)) AS names FROM book_tags bt JOIN tags t ON t.id = bt.tag_id
       WHERE t.type IN ('artist', 'group') GROUP BY bt.gallery_id, t.type`,
    ),
    listCollections(),
    query('SELECT collection_id, gallery_id FROM collection_books ORDER BY position'),
    query('SELECT key FROM collection_dismissed'),
  ])
  const who = new Map(tags.map((r) => [`${r.gallery_id}:${r.type}`, splitConcat(r.names)]))
  const byId = new Map(collections.map((c) => [c.id, { id: c.id, name: c.name, books: [] }]))
  for (const m of members) byId.get(collectionKey(m.collection_id))?.books.push(m.gallery_id)
  const input = books.map((b) => ({ ...b, artists: who.get(`${b.gallery_id}:artist`), groups: who.get(`${b.gallery_id}:group`) }))
  const pause = () => new Promise((r) => setTimeout(r))

  const keys = dismissedRows.map((r) => r.key)
  const dismissed = keys.filter((k) => k.startsWith('b:')).map((k) => Number(k.slice(2)))
  const old = new Set(keys.filter((k) => !k.startsWith('b:')))
  if (old.size) {
    // v0.5.3 記的是整套的 key：換成目前這套裡的每一本，之後有新的一集才會再建議
    const hit = (await suggestCollections(input, { pause })).filter((s) => s.keys.some((k) => old.has(k)))
    const ids = hit.flatMap((s) => s.books.map((b) => b.gallery_id))
    await transaction([
      { statement: "DELETE FROM collection_dismissed WHERE key NOT LIKE 'b:%'", values: [] },
      ...dismissStatements(ids),
    ])
    dismissed.push(...ids)
  }

  const list = await suggestCollections(input, { collections: [...byId.values()], dismissed, pause })
  const info = await suggestionBooks(list.flatMap((s) => s.books.map((b) => b.gallery_id)))
  for (const s of list) s.books = s.books.map((b) => ({ ...info.get(b.gallery_id), ...b }))
  return { list, dismissed: dismissed.length > 0 }
}

/** 建議頁每一列的顯示欄位：書 id → { …LIST_COLS, folders, languages } */
async function suggestionBooks(ids) {
  const out = new Map()
  for (let i = 0; i < ids.length; i += 500) {
    const part = ids.slice(i, i + 500) // 每句參數不可超過 999 個
    const rows = await query(
      `SELECT ${LIST_COLS}, ${FOLDER_ITEMS_SQL} AS folder_names,
         (SELECT group_concat(t.name, char(31)) FROM book_tags bt JOIN tags t ON t.id = bt.tag_id
          WHERE bt.gallery_id = b.gallery_id AND t.type = 'language' AND t.name <> 'translated') AS languages
       FROM books b WHERE b.gallery_id IN (${part.map(() => '?').join(',')})`,
      part,
    )
    for (const { folder_names, languages, ...b } of rows) {
      out.set(b.gallery_id, { ...b, folders: splitFolderItems(folder_names), languages: splitConcat(languages) })
    }
  }
  return out
}

/** 把建議裡勾選的書加入現有合集，依集數插到適當位置；原有各本的先後不變 */
export async function addSuggestedBooks(key, books) {
  const id = collectionIdOf(key)
  const added = books.filter((b) => b.picked && !b.member).map((b) => b.gallery_id)
  const current = (await listCollectionBooks(key)).map((b) => b.gallery_id)
  await transaction([...folderStatements(added, [key]), ...positionStatements(id, insertByEpisode(current, books, added))])
  bump()
}

const dismissStatements = (ids) =>
  ids.map((id) => ({ statement: 'INSERT OR IGNORE INTO collection_dismissed(key) VALUES (?)', values: [`b:${Number(id)}`] }))
/** 按「不要」：記住當時列出的書；同一套之後有新的一集才會再建議 */
export async function dismissSuggestion(bookIds) {
  await transaction(dismissStatements(bookIds))
}
/** 讓按過「不要」的建議重新出現 */
export async function restoreDismissedSuggestions() {
  await run('DELETE FROM collection_dismissed')
}

// ================= 背景佇列 =================
// 預設只在前景執行；設定 bg_sync 開啟且前景服務正在跑時，切到背景也繼續（見下方「背景下載」）。
// 兩個工作者各自從資料庫取下一本（依 queue_seq＝加入順序）：
// - meta：API 隊伍補詳細資料（meta_pending → cover_pending）；都補完後才做「更新書籍資料」（info_pending → ok，不重抓已有的封面）
// - cover：圖片隊伍抓封面（cover_pending → ok）
// 佇列就是 books.fetch_status，存在資料庫，App 重開後自動繼續。
const NET_RETRY_MS = 30_000

const PENDING = "('meta_pending', 'cover_pending', 'info_pending')"

export async function refreshPendingCount() {
  const [r] = await query(
    `SELECT COUNT(*) AS n, COALESCE(SUM(fetch_status = 'info_pending' OR gallery_id IN (SELECT gallery_id FROM refresh_items)), 0) AS refresh
     FROM books WHERE fetch_status IN ${PENDING}`,
  )
  infoPendingCount.value = r.refresh
  pendingCount.value = r.n
}

const workers = {
  meta: { running: false, again: false, timer: null, promise: null },
  cover: { running: false, again: false, timer: null, promise: null },
}
let paused = false

function updateRunning() {
  queueRunning.value = workers.meta.running || workers.cover.running
}

/** 啟動某個工作者；正在跑就讓它跑完後再檢查一次（避免剛加入的書被漏掉） */
function kick(name) {
  if (paused) return Promise.resolve()
  const w = workers[name]
  if (w.running) {
    w.again = true
    return w.promise
  }
  clearTimeout(w.timer)
  w.timer = null
  w.running = true
  w.again = false
  updateRunning()
  w.promise = (name === 'meta' ? metaLoop() : coverLoop())
    .catch((e) => console.warn(`${name} worker`, e))
    .finally(async () => {
      w.running = false
      updateRunning()
      await refreshPendingCount().catch(() => {})
      if (w.again && !paused && !w.timer) kick(name)
    })
  return w.promise
}

function retryLater(name, ms) {
  const w = workers[name]
  clearTimeout(w.timer)
  w.timer = setTimeout(() => {
    w.timer = null
    kick(name)
  }, ms)
  syncBgService()
}

/** 回到前景、網路恢復、按「繼續抓取」時呼叫 */
export function runQueue() {
  paused = false
  queueState.error = null
  return Promise.all([kick('meta'), kick('cover')])
}

/** 切到背景（且背景下載沒在跑）時呼叫：目前這本做完就停 */
export function stopQueue() {
  paused = true
  for (const w of Object.values(workers)) {
    clearTimeout(w.timer)
    w.timer = null
  }
}

// ================= 背景下載（前景服務＋通知，設定 bg_sync） =================
// 服務只讓 App 不被系統停掉並顯示「還有 N 本」，不做網路、不碰資料庫；抓資料仍是上面的佇列與兩條節流隊伍。
// 何時啟動／更新／停止由純函式 planBgSync 決定（bgSync.js）；服務只在 App 於前景時啟動（Android 12 起的限制）。
// 服務層不 import i18n：通知文字由介面經 setBgSyncLabels 傳入。
/** 設定頁顯示用：permission＝目前有通知權限；checked＝已查過至少一次（還沒查過時不顯示「權限已關閉」） */
export const bgSyncState = reactive({ permission: false, checked: false })
let appActive = true // App 啟動時一定在前景
let bgServiceOn = false // JS 認為服務正在跑
let bgLabels = null // { title, progress（含 {n}）, paused, stop, channel }
let bgLastText = '' // 上次送到通知的文字：一樣就不重送
// 服務被停下（通知的「停止」、6 小時到期、啟動失敗）後，到下次「切到背景再回前景」之前不再自動啟動：
// 「停止」只停這一次（不改設定），也避免啟動失敗時每本書都重試一次
let bgSuppressed = false
let bgIdleSince = 0 // 背景中服務開著、卻沒有工作者在跑也沒在等的起始時間（保險：卡住 1 分鐘就停服務）
const BG_IDLE_STOP_MS = 60_000
let bgChain = Promise.resolve()
let bgQueued = null

function bgEnabled() {
  return settings.bg_sync === '1' && bgSyncState.permission && !!bgLabels && !bgSuppressed
}

/** 介面傳入通知文字；服務正在跑時立刻更新通知內容 */
export function setBgSyncLabels(labels) {
  bgLabels = labels && typeof labels === 'object' ? { ...labels } : null
  return syncBgService()
}

/**
 * 依目前狀態啟動／更新／停止服務。會被很頻繁地呼叫（每本書至少一次）：
 * 排成一條鏈依序執行，還沒輪到的重複呼叫合併成一次（輪到時才讀狀態，所以合併不會漏）。不丟錯。
 */
export function syncBgService() {
  if (bgQueued) return bgQueued
  const p = bgChain
    .then(() => {
      bgQueued = null
      return doSyncBgService()
    })
    .catch((e) => console.warn('bg sync', e))
  bgQueued = p
  bgChain = p
  return p
}

async function doSyncBgService() {
  const running = queueRunning.value
  const waiting = !!(workers.meta.timer || workers.cover.timer)
  const halted = !!(queueState.challenge || queueState.error)
  const pending = pendingCount.value
  let action = planBgSync({ enabled: bgEnabled(), active: appActive, serviceOn: bgServiceOn, pending, running, waiting, halted })

  // 保險：背景中服務開著、還有待處理，卻沒有工作者在跑也沒在等（例如工作者意外結束）→ 1 分鐘後停掉服務，不白白耗電
  if (action === 'none' && bgServiceOn && !appActive && pending > 0 && !running && !waiting && !halted) {
    if (!bgIdleSince) {
      bgIdleSince = Date.now()
      setTimeout(() => syncBgService(), BG_IDLE_STOP_MS)
    } else if (Date.now() - bgIdleSince >= BG_IDLE_STOP_MS - 5_000) {
      action = 'done'
    }
  } else {
    bgIdleSince = 0
  }

  switch (action) {
    case 'start': {
      const text = fillCount(bgLabels.progress, pending)
      const ok = await startBgSync({
        title: bgLabels.title,
        text,
        stopLabel: bgLabels.stop,
        channelName: bgLabels.channel,
      })
      if (ok) {
        bgServiceOn = true
        bgLastText = text
      } else {
        // 退回「只在前景抓」：佇列照常，不顯示錯誤
        console.warn('background sync could not start')
        bgServiceOn = false
        bgSuppressed = true
      }
      break
    }
    case 'update': {
      const text = fillCount(bgLabels?.progress, pending)
      if (text !== bgLastText) {
        bgLastText = text
        await updateBgSync(text)
      }
      break
    }
    case 'done':
    case 'stop':
      await stopBgService(false)
      break
    case 'paused':
      // 背景中卡住（驗證、空間不足…）→ 留一則「已暫停，請開啟 App」；在前景就直接移除通知（畫面上已有提示）
      await stopBgService(!appActive)
      break
    default:
      break
  }
}

async function stopBgService(keepPausedNotice) {
  bgServiceOn = false
  bgLastText = ''
  bgIdleSince = 0
  await stopBgSync({ paused: keepPausedNotice, text: bgLabels?.paused || '' })
  if (!appActive) stopQueue() // 回到「只在前景」：背景中服務停了，佇列也跟著停
}

/** 原生端通知服務自己停下（使用者按「停止」、6 小時到期、進不了前景狀態）；設定 bg_sync 不動 */
function handleBgSyncStopped() {
  bgServiceOn = false
  bgLastText = ''
  bgIdleSince = 0
  bgSuppressed = true
  if (!appActive) stopQueue()
}

/**
 * App 切到前景／背景（App.vue 的 appStateChange）。
 * - 背景：背景下載的服務正在跑就繼續抓；否則停下佇列（目前這本做完就停），和以前一樣
 * - 前景：重新查通知權限（可能在系統設定被收回）→ 續跑佇列 → 視情況啟動服務
 */
export function setAppActive(isActive) {
  const was = appActive
  appActive = !!isActive
  if (appActive) {
    if (!was) bgSuppressed = false
    runQueue().catch(() => {})
    refreshBgSyncPermission()
      .catch(() => {})
      .finally(() => syncBgService())
    return
  }
  // 等前面排著的服務動作（例如剛送出的啟動）做完，再依「服務有沒有在跑」決定停不停佇列
  syncBgService().then(() => {
    if (!appActive && !bgServiceOn) stopQueue()
  })
}

/** 背景中有新書寫進資料庫（例如直接收藏）：背景下載正在跑才叫醒工作者；否則不做事（不在背景連網） */
export function nudgeQueue() {
  if (!bgServiceOn || paused) return
  kick('meta')
  kick('cover')
}

/** 查目前的通知權限並記在 bgSyncState */
async function refreshBgSyncPermission() {
  const granted = await getNotificationPermission()
  bgSyncState.permission = granted
  bgSyncState.checked = true
  return granted
}

/** 設定頁：目前有沒有通知權限 */
export function bgSyncPermission() {
  return refreshBgSyncPermission()
}

/** 設定頁：請求通知權限（Android 13 起跳系統視窗）；回傳是否已允許 */
export async function requestBgSyncPermission() {
  const granted = await requestNotificationPermission()
  bgSyncState.permission = granted
  bgSyncState.checked = true
  return granted
}

/** 設定頁的開關：寫入 bg_sync，再依狀態啟動或停止服務（關掉時正在跑的服務會停） */
export async function setBgSyncEnabled(on) {
  await setSetting('bg_sync', on ? '1' : '0')
  if (on) bgSuppressed = false
  await syncBgService()
}

/** 回到前景時清掉「同步已暫停」那則通知 */
export function clearBgSyncNotice() {
  return clearBgSyncNoticeNative()
}

// 佇列狀態一變就檢查服務要不要啟動／更新／停止（再加上 retryLater、setAppActive、開關等處手動呼叫）
watch([pendingCount, queueRunning, () => queueState.challenge, () => queueState.error], () => syncBgService())

async function nextPending(status) {
  return (
    await query(
      // 新加入的書優先，「更新書籍資料」的排在後面
      `SELECT gallery_id FROM books WHERE fetch_status = ?
       ORDER BY gallery_id IN (SELECT gallery_id FROM refresh_items), queue_seq IS NULL, queue_seq, gallery_id LIMIT 1`,
      [status],
    )
  )[0]
}

/** 封面工作者改狀態；處理途中被停止更新或重新載入（已不是 cover_pending）就不動 */
async function setCoverStatus(id, status) {
  await run("UPDATE books SET fetch_status = ? WHERE gallery_id = ? AND fetch_status = 'cover_pending'", [status, id])
}

/** 這本正在「更新書籍資料」時的紀錄；不是就回傳 null */
async function refreshItem(id) {
  const r = (await query('SELECT options, need_cover FROM refresh_items WHERE gallery_id = ?', [id]))[0]
  return r ? { options: r.options ? r.options.split(',') : [], needCover: !!r.need_cover } : null
}
/** 累計結果的語句；results：[{ option, changed }] */
const statStatements = (results) =>
  results.map(({ option, changed }) => ({
    statement: 'UPDATE refresh_stats SET n = n + 1, changed = changed + ? WHERE option = ?',
    values: [changed ? 1 : 0, option],
  }))
const doneStatement = (id) => ({ statement: 'DELETE FROM refresh_items WHERE gallery_id = ?', values: [id] })

/** 查不到或讀不懂。更新書籍資料時，原本有封面的書恢復原狀、舊資料全部保留（例如網站已下架） */
async function metaFailed(id, status) {
  const item = await refreshItem(id)
  await transaction([
    {
      statement: `UPDATE books SET fetch_status = CASE WHEN fetch_status = 'info_pending' AND cover_path IS NOT NULL
         THEN COALESCE((SELECT prev_status FROM refresh_items r WHERE r.gallery_id = books.gallery_id), 'ok') ELSE ? END
       WHERE gallery_id = ? AND fetch_status IN ('meta_pending', 'info_pending')`,
      values: [status, id],
    },
    ...(item ? [...statStatements(item.options.map((option) => ({ option, changed: false }))), doneStatement(id)] : []),
  ])
}

/** 封面抓完（或失敗）：更新書籍資料的這一本做完了 */
async function finishCover(id, changed) {
  const item = await refreshItem(id)
  if (!item) return
  await transaction([...(item.options.includes('cover') ? statStatements([{ option: 'cover', changed }]) : []), doneStatement(id)])
}

/** 需要使用者處理的錯誤：停下工作者並顯示 */
const FATAL = [E.WRITE_FAILED, E.STORAGE_FULL, E.DB_FAILED, E.ENDPOINT_INVALID]

async function metaLoop() {
  while (!paused) {
    const row = (await nextPending('meta_pending')) || (await nextPending('info_pending'))
    if (!row) break
    const id = row.gallery_id
    let d
    try {
      d = await fetchDetail(id)
    } catch (err) {
      const e = toAppError(err)
      if (e.code === E.NOT_FOUND) {
        await metaFailed(id, 'not_found')
      } else if (e.code === E.BAD_FORMAT) {
        await metaFailed(id, 'meta_failed')
      } else if (e.code === E.RATE_LIMITED) {
        const ms = (e.retryAfter || 30) * 1000
        queueState.apiWaitUntil = Date.now() + ms
        retryLater('meta', ms)
        return
      } else if (e.code === E.CHALLENGE) {
        queueState.challenge = true // 等使用者按「進行驗證」
        return
      } else if (FATAL.includes(e.code)) {
        queueState.error = e.code
        return
      } else {
        // 離線、逾時、被擋：不算失敗，留在佇列稍後自動重試
        queueState.netWaitUntil = Date.now() + NET_RETRY_MS
        retryLater('meta', NET_RETRY_MS)
        return
      }
      bump()
      await refreshPendingCount()
      continue
    }
    queueState.apiWaitUntil = 0
    queueState.netWaitUntil = 0
    queueState.challenge = false
    const book = await getBook(id)
    if (!book) continue // 查詢途中被刪除
    const sf = parseSearchFieldsRaw(d.rawJson, d.rawFormat)
    const item = await refreshItem(id)
    const toCover = book.fetch_status === 'meta_pending' || !book.cover_path || !!item?.needCover
    try {
      // 書名、原始資料與標籤同一個交易（不留半套）
      await transaction([
        {
          statement:
            `UPDATE books SET media_id = ?, title = ?, title_ja = ?, title_en = ?, cover_ext = COALESCE(cover_ext, ?),
               fetch_status = CASE
                 WHEN fetch_status = 'info_pending' AND ? = 0 THEN 'ok'
                 WHEN fetch_status IN ('meta_pending', 'info_pending') THEN 'cover_pending'
                 ELSE fetch_status END
             WHERE gallery_id = ?`,
          values: [d.meta.mediaId, d.meta.title, d.meta.titleJa, sf.titleEn, d.meta.coverExt, toCover ? 1 : 0, id],
        },
        {
          statement: 'INSERT OR REPLACE INTO book_raw(gallery_id, raw_json, raw_format) VALUES (?,?,?)',
          values: [id, d.rawJson, d.rawFormat],
        },
        ...tagStatements(id, sf.tags),
        ...(item ? await infoDoneStatements(id, item, toCover, [d.meta.title, d.meta.titleJa, sf.titleEn], sf.tags) : []),
      ])
    } catch (err) {
      queueState.error = dbError(err).code
      return
    }
    tagsChanged()
    bump()
    await refreshPendingCount() // 更新書籍資料多半不經過封面工作者，這裡就要減
    kick('cover') // 書名有了，封面交給圖片隊伍
  }
}

/** 書名與標籤更新好之後的統計；還要抓封面的留著紀錄，抓完封面才算做完 */
async function infoDoneStatements(id, item, toCover, titles, tags) {
  const [[old], oldTags] = await Promise.all([
    query('SELECT title, title_ja, title_en FROM books WHERE gallery_id = ?', [id]),
    query('SELECT t.type, t.name FROM book_tags bt JOIN tags t ON t.id = bt.tag_id WHERE bt.gallery_id = ?', [id]),
  ])
  const before = { titles: [old.title, old.title_ja, old.title_en], tags: oldTags }
  return [
    ...statStatements(infoChanges(item.options, before, { titles, tags })),
    toCover
      ? { statement: 'UPDATE refresh_items SET options = ? WHERE gallery_id = ?', values: [item.options.includes('cover') ? 'cover' : '', id] }
      : doneStatement(id),
  ]
}

async function coverLoop() {
  await orphanCleanup // 清理時列到「剛搬進來、還沒寫進資料庫」的新封面會誤刪，所以等它做完
  while (!paused) {
    const row = await nextPending('cover_pending')
    if (!row) break
    const id = row.gallery_id
    const meta = await localMeta(id, RAW_FORMAT)
    if (!meta?.coverPath) {
      // 沒有可用的原始資料（舊格式或損壞）→ 先補資料
      await setCoverStatus(id, 'meta_pending')
      kick('meta')
      continue
    }
    try {
      const res = await downloadCover(id, meta, `refetch/${id}-${Date.now()}.tmp`)
      await replaceCover(id, res)
      await finishCover(id, true)
      queueState.imgWaitUntil = 0
      queueState.netWaitUntil = 0
    } catch (err) {
      const e = toAppError(err)
      if (e.code === E.RATE_LIMITED) {
        const ms = (e.retryAfter || 30) * 1000
        queueState.imgWaitUntil = Date.now() + ms
        retryLater('cover', ms)
        return
      }
      if (FATAL.includes(e.code)) {
        queueState.error = e.code
        return
      }
      if (e.code === E.OFFLINE || e.code === E.TIMEOUT) {
        queueState.netWaitUntil = Date.now() + NET_RETRY_MS
        retryLater('cover', NET_RETRY_MS)
        return
      }
      await setCoverStatus(id, 'no_cover') // 封面失敗；⋮ 選單右上角「重新載入」可重試
      await finishCover(id, false)
    }
    bump()
    await refreshPendingCount()
  }
}

// ---- 「更新書籍資料」（設定頁、收藏頁多選）：重新查詢書名與標籤、補缺少的封面；已有的封面不重抓 ----
// 從設定頁更新時，找不到的書（not_found）與已在佇列裡的不列入。進度存在資料庫（refresh_items），App 重開後繼續；新加入的書優先。

/** 設定頁顯示用：可更新的書與各自缺少的項目、每個選項最近一次的結果 */
export async function refreshOverview() {
  const marks = REFRESH_TAG_TYPES.map(() => '?').join(',')
  const [rows, have, files, stats] = await Promise.all([
    query("SELECT gallery_id, cover_path FROM books WHERE fetch_status IN ('ok', 'no_cover', 'meta_failed') ORDER BY gallery_id"),
    query(`SELECT DISTINCT bt.gallery_id, t.type FROM book_tags bt JOIN tags t ON t.id = bt.tag_id WHERE t.type IN (${marks})`, [...REFRESH_TAG_TYPES]),
    listFiles(COVERS_DIR, Directory.Data),
    query('SELECT option, n, changed FROM refresh_stats WHERE n > 0'),
  ])
  const present = new Set(files.map((f) => f.name))
  const fileMissing = (path) => files.length > 0 && !present.has(fileNameOf(path)) // 一個檔都沒列到＝讀不到資料夾，不當成全部不見
  const has = new Set(have.map((r) => `${r.gallery_id}:${r.type}`))
  const books = rows.map((r) => ({
    id: r.gallery_id,
    missing: [
      ...(!r.cover_path || fileMissing(r.cover_path) ? ['cover'] : []),
      ...REFRESH_TAG_TYPES.filter((type) => !has.has(`${r.gallery_id}:${type}`)),
    ],
  }))
  return { books, last: Object.fromEntries(stats.map((s) => [s.option, { n: s.n, changed: s.changed }])) }
}

/**
 * 排進佇列並開始，回傳排入的本數（已在佇列裡的不算）。
 * @param {{options?:string[], ids?:number[]}} target options：設定頁勾選的項目（REFRESH_OPTIONS）；
 *   ids：只重查選取的書（含「找不到」的），不計入各選項的結果
 */
export async function startRefresh({ options = [], ids }) {
  const plan = ids
    ? ids.map((id) => ({ id: Number(id), options: [], info: true, cover: false }))
    : planRefresh((await refreshOverview()).books, options)
  const before = infoPendingCount.value
  const stmts = [{ statement: `DELETE FROM refresh_items WHERE gallery_id NOT IN (SELECT gallery_id FROM books WHERE fetch_status IN ${PENDING})`, values: [] }]
  for (const option of options) stmts.push({ statement: 'INSERT OR REPLACE INTO refresh_stats(option, n, changed) VALUES (?, 0, 0)', values: [option] })
  for (const info of [false, true]) {
    const list = plan.filter((p) => p.info === info)
    for (const cover of [0, 1]) {
      const byOptions = new Map()
      for (const p of list) if (Number(p.cover) === cover) byOptions.set(p.options.join(), [...(byOptions.get(p.options.join()) || []), p.id])
      for (const [key, all] of byOptions) {
        for (let i = 0; i < all.length; i += 500) {
          const part = all.slice(i, i + 500) // 每句參數不可超過 999 個
          const where = `fetch_status NOT IN ${PENDING} AND gallery_id IN (${part.map(() => '?').join(',')})`
          stmts.push(
            {
              statement: `INSERT OR REPLACE INTO refresh_items(gallery_id, prev_status, options, need_cover)
                SELECT gallery_id, fetch_status, ?, ? FROM books WHERE ${where}`,
              values: [key, cover, ...part],
            },
            { statement: `UPDATE books SET fetch_status = ? WHERE ${where}`, values: [info ? 'info_pending' : 'cover_pending', ...part] },
          )
        }
      }
    }
  }
  await transaction(stmts)
  await refreshPendingCount()
  bump()
  const n = infoPendingCount.value - before
  if (n > 0) runQueue()
  return n
}

/** 停止更新：還沒做完的書恢復原狀，已更新的保留；新加入、還在等書名的書不受影響 */
export async function stopRefresh() {
  await transaction([
    {
      // 書名已經補到、只差封面的，不再算「資料讀取失敗」或「找不到」
      statement: `UPDATE books SET fetch_status = (SELECT CASE WHEN books.fetch_status = 'cover_pending' AND r.prev_status IN ('meta_failed', 'not_found')
           THEN 'no_cover' ELSE r.prev_status END FROM refresh_items r WHERE r.gallery_id = books.gallery_id)
         WHERE fetch_status IN ${PENDING} AND gallery_id IN (SELECT gallery_id FROM refresh_items)`,
      values: [],
    },
    {
      // v0.5.14 排入的沒有紀錄
      statement: `UPDATE books SET fetch_status = CASE WHEN cover_path IS NOT NULL THEN 'ok' WHEN title <> '' THEN 'no_cover' ELSE 'meta_failed' END
         WHERE fetch_status = 'info_pending'`,
      values: [],
    },
    { statement: 'DELETE FROM refresh_items', values: [] },
  ])
  await refreshPendingCount()
  bump()
}

// ================= 從瀏覽器分享 =================
function handleSharedText(text) {
  if (!text) return
  sharedInput.value = { id: extractGalleryId(text), at: Date.now() }
}

/** App 啟動後呼叫一次：處理冷啟動帶進來的分享，並監聽 App 在背景時收到的分享 */
export async function listenForShares() {
  await onShareReceived(async () => handleSharedText(await takeSharedText()))
  handleSharedText(await takeSharedText())
}

// ================= 快速分享（直接收藏）=================
// 瀏覽器分享 → 原生 ShareReceiverActivity 只把 ID 記進收件匣（不碰 SQLite）；
// App 在前景時這裡 peek → 以「先存、後查」寫入資料庫 → 才 ack。中途當掉最多重做一次，重做是安全的（已收藏就跳過）。
let shareLabels = null

/** 由介面傳入四句提示文字（含 {id} 佔位符，原樣傳給原生；服務層不 import i18n） */
export function setShareLabels(labels) {
  shareLabels = labels
  return pushQuickShareConfig()
}

/** 把模式、允許的網域、已收藏 ID 快照與提示文字推給原生端；失敗只記 log（原生用上一份設定） */
export async function pushQuickShareConfig() {
  try {
    const rows = await query('SELECT gallery_id FROM books')
    await setQuickShareConfig({
      mode: settings.share_mode,
      hosts: shareHosts(settings.endpoint_page),
      ids: rows.map((r) => r.gallery_id),
      msgSaved: shareLabels?.saved,
      msgDuplicate: shareLabels?.duplicate,
      msgNotNh: shareLabels?.notNh,
      msgFailed: shareLabels?.failed,
    })
  } catch (e) {
    console.warn('push quick share config failed', e)
  }
}

export async function setShareMode(mode) {
  await setSetting('share_mode', mode === 'quick' ? 'quick' : 'open')
  await pushQuickShareConfig()
}

/** 設定「直接收藏時自動加入」：資料夾 id 與合集鍵的陣列（可為空＝都不加） */
export async function setShareAutoFolders(ids) {
  await setSetting('share_auto_folders', JSON.stringify([...new Set(ids.map(folderKey).filter((v) => v !== null))]))
}

let draining = null
/**
 * 處理原生收件匣。資料夾以「處理當下」的設定為準；已收藏的書完全不動（只清掉收件匣）。
 * @returns {Promise<number>} 新增的本數
 */
export function drainQuickShares() {
  if (draining) return draining
  draining = doDrain().finally(() => {
    draining = null
  })
  return draining
}

async function doDrain() {
  const items = await peekQuickShares()
  if (!items.length) return 0
  const have = (await query('SELECT gallery_id FROM books')).map((r) => r.gallery_id)
  const { add, ack } = planQuickShareDrain(items, have)
  if (add.length) {
    const { unread } = await getSystemFolderIds()
    const folderIds = resolveAutoFolders(settings.share_auto_folders, await listPlaces(), unread)
    const stmts = []
    for (const it of add) {
      stmts.push(
        insertBookStatement(it.id, { addedAt: Math.floor(it.at / 1000), orIgnore: true }),
        ...folderStatements([it.id], folderIds),
      )
    }
    try {
      await transaction(stmts)
    } catch (err) {
      throw dbError(err) // 沒寫成功就不 ack，下次再試
    }
  }
  await ackQuickShares(ack)
  if (add.length) await afterBooksQueued()
  return add.length
}

/** App 還活著時，原生端收到直接收藏就通知這裡；callback 收到新增本數（大於 0 才有意義） */
export async function listenForQuickShares(cb) {
  await onQuickShareReceived(async () => {
    try {
      cb(await drainQuickShares())
    } catch (e) {
      console.warn('drain quick shares failed', e)
    }
  })
}

// ================= Cloudflare 驗證 =================
/**
 * 顯示驗證畫面讓使用者手動通過 Cloudflare challenge。
 * @param {{title:string, closeLabel:string}} labels 由介面以 t() 提供
 * @returns {Promise<boolean>} 是否通過
 */
export async function verifyChallenge(labels) {
  const passed = await showChallenge(labels)
  if (passed) {
    queueState.challenge = false
    runQueue()
  }
  return passed
}

/** 設定頁「重設驗證」：清除 nhentai 的 cookie，auto 模式重新從原生請求試起 */
export async function resetVerification() {
  await clearSession()
  await setSetting('last_fetch_ok', '')
}

// ================= 健康檢查 =================
export async function testConnection() {
  const id = Number.parseInt(settings.test_id, 10) || 228922
  const result = { detail: null, cover: null, diagnostics: null }
  let coverDiag = null
  try {
    const d = await fetchDetail(id)
    result.detail = 'ok'
    try {
      const res = await downloadCover(id, d.meta, `test/${id}.tmp`, { diagnose: true })
      result.cover = 'ok'
      await Filesystem.deleteFile({ path: res.path, directory: Directory.Cache }).catch(() => {})
    } catch (err) {
      const e = toAppError(err)
      // 介面以 errText 顯示，只能給已知錯誤碼；原始錯誤在診斷的 cover.attempts
      result.cover = Object.values(E).includes(e.cause) ? e.cause : e.code
    }
  } catch (err) {
    result.detail = toAppError(err).code
  }
  if (result.detail === 'ok') coverDiag = getLastCoverTrace() // 詳情失敗時沒有試封面，不顯示舊紀錄
  // 開發者模式顯示用；只存在這次回傳值，不寫入資料庫
  result.diagnostics = JSON.stringify(
    { app: Capacitor.getPlatform(), testId: id, detail: getLastDetailTrace(), cover: coverDiag },
    null,
    2,
  )
  return result
}

// ================= 儲存空間 =================
const totalSize = (files) => ({ count: files.length, bytes: files.reduce((sum, f) => sum + (Number(f.size) || 0), 0) })

export async function coversSize() {
  return totalSize((await listFiles(COVERS_DIR, Directory.Data)).filter((f) => f.name !== '.nomedia'))
}

/** 暫存資料夾（TEMP_DIRS）的總大小；收藏封面不算在內。 */
export async function tempCacheSize() {
  return totalSize((await Promise.all(TEMP_DIRS.map((dir) => listFiles(dir, Directory.Cache)))).flat())
}

// ================= CSV =================
// 格式 v3（見 csv.js）：書的列有 system 欄（unread／fav）；中繼列備份資料夾與分隔線的順序、各資料夾的排序方式、合集與設定。

const csvLayout = (items) =>
  items
    .filter((x) => !isSystemKind(x.kind))
    .map((x) => (x.type === 'folder' ? { type: 'folder', name: x.name, sortMode: x.sort_mode } : { type: 'separator', name: x.name }))
const splitConcat = (s) => (s ? String(s).split(FOLDER_SEP) : [])

/** 匯出用的版面與設定（中繼列）：使用者資料夾＋分隔線依畫面順序；合集與集數；快速分享與個人設定（BACKUP_PREFS） */
async function csvMeta() {
  const items = await listFolderItems()
  const prefs = Object.fromEntries(Object.keys(BACKUP_PREFS).map((k) => [k, settings[k]]))
  const meta = { layout: csvLayout(items), settings: { ...prefs, share_mode: settings.share_mode === 'quick' ? 'quick' : 'open' } }
  const members = await query('SELECT collection_id, gallery_id FROM collection_books ORDER BY position, gallery_id')
  meta.collections = (await listCollections()).map((c) => ({
    name: c.name,
    books: members.filter((m) => collectionKey(m.collection_id) === c.id).map((m) => m.gallery_id),
  }))
  // 自動加入的資料夾還沒設定過（空字串）時不輸出：匯入端也維持「未設定＝只有未讀」
  if (settings.share_auto_folders !== '') {
    const folders = await listPlaces()
    const { unread } = await getSystemFolderIds()
    const ids = resolveAutoFolders(settings.share_auto_folders, folders, unread)
    const picked = folders.filter((f) => ids.includes(f.id))
    meta.settings.share_auto_system = picked.filter((f) => isSystemKind(f.kind)).map((f) => f.kind)
    meta.settings.share_auto_folders = picked.filter((f) => f.kind === 'user').map((f) => f.name)
    meta.settings.share_auto_collections = picked.filter((f) => f.kind === 'collection').map((f) => f.name)
  }
  return meta
}

export async function exportCsv() {
  // 先處理快速分享的收件匣，確保剛分享的書也在備份裡（失敗不擋匯出）
  await drainQuickShares().catch((e) => console.warn('drain before export failed', e))
  const rows = await query(
    `SELECT b.gallery_id, b.note, b.added_at,
       (SELECT group_concat(f.name, char(31)) FROM book_folders bf JOIN folders f ON f.id = bf.folder_id
          WHERE bf.gallery_id = b.gallery_id AND f.kind = 'user') AS folder_names,
       (SELECT group_concat(f.kind, char(31)) FROM book_folders bf JOIN folders f ON f.id = bf.folder_id
          WHERE bf.gallery_id = b.gallery_id AND f.kind IN ('unread', 'fav')) AS system_kinds
     FROM books b ORDER BY b.added_at, b.gallery_id`,
  )
  const csv = buildCsv(
    rows.map((r) => ({
      gallery_id: r.gallery_id,
      note: r.note,
      added_at: r.added_at,
      folders: splitConcat(r.folder_names),
      system: splitConcat(r.system_kinds),
    })),
    await csvMeta(),
  )
  await shareCsv('nh-shelfie', csv)
  await setSetting('last_export_at', String(nowSec()))
  return rows.length
}

/** 寫到快取的 export/ 後開啟分享面板；檔名＝prefix-年月日.csv */
async function shareCsv(prefix, csv) {
  const d = new Date()
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const { uri } = await Filesystem.writeFile({
    path: `export/${prefix}-${stamp}.csv`,
    data: csv,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true,
  })
  await Share.share({ title: `${prefix}.csv`, files: [uri] })
}

/** 含「|」的使用者資料夾名稱：整理用與舊版 CSV 以 | 分隔資料夾、沒有跳脫，會被拆成兩個，所以要先改名（v3 完整備份不受影響） */
const pipeFolders = (folders) => folders.filter((f) => f.kind === 'user' && f.name.includes('|')).map((f) => f.name)

/**
 * 匯出整理用 CSV（書名、作者、社團、標籤），給外部工具重新分類後再匯入。不是完整備份，所以不更新 last_export_at。
 * 有資料夾名稱含「|」時丟 FOLDER_NAME_PIPE。
 */
export async function exportOrganizeCsv() {
  await drainQuickShares().catch((e) => console.warn('drain before export failed', e))
  const items = await listFolderItems()
  if (pipeFolders(items).length) throw new AppError(E.FOLDER_NAME_PIPE)
  const [books, tagRows] = await Promise.all([
    query(
      `SELECT b.gallery_id, b.title, b.title_en, b.title_ja,
         (SELECT group_concat(f.name, char(31)) FROM book_folders bf JOIN folders f ON f.id = bf.folder_id
            WHERE bf.gallery_id = b.gallery_id AND f.kind = 'user') AS folder_names
       FROM books b ORDER BY b.added_at, b.gallery_id`,
    ),
    query(
      `SELECT bt.gallery_id, t.type, group_concat(t.name, char(31)) AS names FROM book_tags bt JOIN tags t ON t.id = bt.tag_id
       WHERE t.type IN ('artist', 'group', 'tag') GROUP BY bt.gallery_id, t.type`,
    ),
  ])
  const tags = new Map(tagRows.map((r) => [`${r.gallery_id}:${r.type}`, splitConcat(r.names)]))
  const rows = books.map((b) => ({
    gallery_id: b.gallery_id,
    folders: splitConcat(b.folder_names),
    title: b.title_en || b.title,
    title_ja: b.title_ja,
    artists: tags.get(`${b.gallery_id}:artist`),
    groups: tags.get(`${b.gallery_id}:group`),
    tags: tags.get(`${b.gallery_id}:tag`),
  }))
  await shareCsv('nh-shelfie-organize', buildOrganizeCsv(rows, csvLayout(items)))
  return rows.length
}

/**
 * 讀取並驗證 CSV，回傳預覽，尚未寫入。validateCsv 的結果另加：
 * - changes：已收藏、且資料夾和檔案不同的書（更新模式會改的）[{gallery_id, folders, before: 資料夾 id[]}]
 * - newFolders：更新模式會新建的資料夾名稱
 * - updateBlocked：檔案裡有已收藏的書、但不能更新的原因 'no_folders'（沒有資料夾欄）｜'pipe'（本機資料夾名稱含 |，檔案又沒有跳脫）｜null
 */
export async function previewCsvImport(file) {
  if (file.size > CSV_MAX_BYTES) throw new AppError(E.CSV_INVALID, { reason: 'too_large' })
  const buf = await file.arrayBuffer()
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf)
  } catch {
    throw new AppError(E.CSV_INVALID, { reason: 'encoding' })
  }
  const [idRows, folders] = await Promise.all([query('SELECT gallery_id FROM books'), listFolders()])
  const local = new Set(folders.filter((f) => f.kind === 'user').map((f) => f.name))
  const res = validateCsv(text, new Set(idRows.map((r) => r.gallery_id)), local)
  if (!res.headerOk) throw new AppError(E.CSV_INVALID, { reason: 'header' })
  const hasExisting = res.skipped.some((s) => s.reason === 'duplicate')
  const ambiguous = !hasEscapedNames(res.meta) && pipeFolders(folders).length
  const updateBlocked = !hasExisting ? null : !res.hasFolders ? 'no_folders' : ambiguous ? 'pipe' : null
  const changes = updateBlocked ? [] : await folderChanges(res.update)
  const wanted = [
    ...res.meta.layout.filter((x) => x.type === 'folder').map((x) => x.name),
    ...[...res.ok, ...changes].flatMap((r) => r.folders),
  ]
  return { ...res, updateBlocked, changes, newFolders: [...new Set(wanted)].filter((n) => !local.has(n)) }
}

/** 比對目前的使用者資料夾，只留下真的不同的書；before＝目前的資料夾 id（還原用） */
async function folderChanges(update) {
  if (!update?.length) return []
  const rows = await query(
    "SELECT bf.gallery_id, f.id, f.name FROM book_folders bf JOIN folders f ON f.id = bf.folder_id WHERE f.kind = 'user'",
  )
  const current = new Map()
  for (const r of rows) {
    if (!current.has(r.gallery_id)) current.set(r.gallery_id, [])
    current.get(r.gallery_id).push(r)
  }
  return update
    .map((u) => ({ ...u, now: current.get(u.gallery_id) || [] }))
    .filter((u) => u.now.length !== u.folders.length || u.now.some((f) => !u.folders.includes(f.name)))
    .map(({ now, ...u }) => ({ ...u, before: now.map((f) => f.id) }))
}

/** 整本取代使用者資料夾（系統資料夾不動）的語句 */
function replaceFoldersStatements(id, names) {
  return [
    {
      statement: "DELETE FROM book_folders WHERE gallery_id = ? AND folder_id IN (SELECT id FROM folders WHERE kind = 'user')",
      values: [id],
    },
    ...names.map((name) => namedFolderStatement(id, name)),
  ]
}
const namedFolderStatement = (id, name) => ({
  statement: "INSERT OR IGNORE INTO book_folders(gallery_id, folder_id) SELECT ?, id FROM folders WHERE name = ? AND kind = 'user'",
  values: [id, name],
})

/**
 * 匯入（一個交易）：
 * 1. 版面（CSV v2 有 #folder／#separator 時）：依 planLayoutImport 建立缺少的資料夾與分隔線、整體重排
 *    （CSV 列出的在前，本機多出的接在後面）；舊版 CSV 沒有版面 → 維持原本行為。
 * 2. 書裡提到、但版面沒列到的資料夾：自動建立在最後。
 * 3. 新書以 meta_pending 存入；使用者資料夾以名稱、系統資料夾（system 欄）以 kind 加入。已收藏的書在預覽時已整列跳過。
 * 4. 更新模式（update 有給）：已收藏、資料夾和檔案不同的書，整本換成檔案寫的使用者資料夾；其他欄位、未讀、典藏都不動。
 *    寫入前先存還原檔（folders-undo.json），存不了就不更新。
 * 交易後另外寫設定（快速分享需要新資料夾的 id；失敗不影響已匯入的書）；更新模式不套用設定。
 * @param {object[]} okRows validateCsv 的 ok
 * @param {object} [meta] validateCsv 的 meta（舊版 CSV 為空）
 * @param {{gallery_id:number, folders:string[]}[]|null} [update] validateCsv 的 update；null＝只加新書
 * @returns {Promise<{updated:number}>} 實際更新資料夾的本數
 */
export async function commitCsvImport(okRows, meta = null, update = null) {
  const changes = await folderChanges(update)
  // 以名稱比對只看使用者資料夾（系統資料夾的佔位名稱不可能出現在 CSV，normalizeFolderName 會擋掉）
  const existingFolders = new Set((await listFolders()).filter((f) => f.kind === 'user').map((f) => f.name))
  const now = nowSec()
  const set = []
  const addFolder = (name, sort, sortMode = 'added_desc') => {
    if (existingFolders.has(name)) return
    existingFolders.add(name)
    set.push(insertFolderStatement(name, sort, sortMode, now))
  }
  let order
  const layout = Array.isArray(meta?.layout) ? meta.layout : []
  if (layout.length) {
    const local = (await listFolderItems()).filter((x) => !isSystemKind(x.kind))
    const plan = planLayoutImport(local, layout).order
    plan.forEach((it, idx) => {
      const sort = idx + 1
      if (it.type === 'folder') {
        if (it.existingId != null) {
          set.push({ statement: "UPDATE folders SET sort_order = ? WHERE id = ? AND kind = 'user'", values: [sort, it.existingId] })
        } else {
          addFolder(it.name, sort, CSV_SORT_MODES.includes(it.sortMode) ? it.sortMode : undefined)
        }
      } else if (it.existingId != null) {
        set.push({ statement: 'UPDATE folder_separators SET sort_order = ? WHERE id = ?', values: [sort, it.existingId] })
      } else {
        set.push({
          statement: 'INSERT INTO folder_separators(name, sort_order, created_at) VALUES (?,?,?)',
          values: [it.name, sort, now],
        })
      }
    })
    order = plan.length
  } else {
    order = await maxUserSortOrder()
  }
  for (const r of [...okRows, ...changes]) {
    for (const name of r.folders) {
      if (!existingFolders.has(name)) addFolder(name, ++order)
    }
  }
  for (const r of okRows) {
    set.push(insertBookStatement(r.gallery_id, { addedAt: r.added_at, note: r.note || null, orIgnore: true }))
    for (const name of r.folders) set.push(namedFolderStatement(r.gallery_id, name))
    // 系統資料夾（未讀、典藏）以 kind 找
    for (const kind of (r.system || []).filter((k) => SYSTEM_CODES.includes(k))) {
      set.push({
        statement: 'INSERT OR IGNORE INTO book_folders(gallery_id, folder_id) SELECT ?, id FROM folders WHERE kind = ?',
        values: [r.gallery_id, kind],
      })
    }
  }
  for (const c of changes) set.push(...replaceFoldersStatements(c.gallery_id, c.folders))
  // 合集（完整備份才有）：依名稱找到或建立，書接在最後；更新資料夾時不動合集
  for (const c of (!update && meta?.collections) || []) {
    set.push(insertCollectionStatement(c.name), ...c.books.map((id) => namedCollectionStatement(c.name, id)))
  }
  const revertUndo = changes.length ? await saveFolderUndo(changes, now) : null
  try {
    await transaction(set)
  } catch (err) {
    await revertUndo?.()
    throw dbError(err)
  }
  if (!update) await importSettings(meta?.settings).catch((e) => console.warn('import settings failed', e))
  await refreshPendingCount()
  bump()
  runQueue()
  pushQuickShareConfig()
  return { updated: changes.length }
}

// ---- 還原上次的資料夾更新 ----
// 只留最近一次；放在 Data（快取目錄啟動時會清空）。內容：{ v, at, items: 版面, books: { 書 id: 資料夾 id[] } }
const UNDO_FILE = { path: 'backup/folders-undo.json', directory: Directory.Data, encoding: Encoding.UTF8 }

const readUndoText = async () => {
  try {
    const { data } = await Filesystem.readFile(UNDO_FILE)
    return typeof data === 'string' ? data : null
  } catch {
    return null // 沒有還原檔
  }
}
const writeUndoText = (data) => Filesystem.writeFile({ ...UNDO_FILE, data, recursive: true })
const deleteUndo = () => Filesystem.deleteFile({ path: UNDO_FILE.path, directory: UNDO_FILE.directory }).catch(() => {})

async function readUndo() {
  try {
    const u = JSON.parse(await readUndoText())
    return u?.v === 1 && Array.isArray(u.items) && u.books ? u : null
  } catch {
    return null
  }
}

/** 寫入前存還原檔；回傳「匯入失敗時把還原檔恢復成原本那份」的函式 */
async function saveFolderUndo(changes, at) {
  const previous = await readUndoText()
  const items = (await listFolderItems())
    .filter((x) => !isSystemKind(x.kind))
    .map(({ type, id, name, sort_mode }) => ({ type, id, name, sort_mode }))
  const books = Object.fromEntries(changes.map((c) => [c.gallery_id, c.before]))
  try {
    await writeUndoText(JSON.stringify({ v: 1, at, items, books }))
  } catch (err) {
    throw fileError(err)
  }
  return () => (previous ? writeUndoText(previous).catch(() => {}) : deleteUndo())
}

/** 設定頁顯示用：{ at: 秒, count: 本數 }；沒有可還原的更新為 null */
export async function folderUndoInfo() {
  const u = await readUndo()
  return u && { at: Number(u.at) || 0, count: Object.keys(u.books).length }
}

/**
 * 還原上次的資料夾更新（一個交易）：書放回原本的資料夾（之後改過名的沿用新名稱，被刪掉的重新建立）、恢復順序，
 * 並移除那次匯入新建、已經沒有書的資料夾與分隔線。那次匯入的新書保留；已刪除的書略過。
 * @returns {Promise<number>} 還原的本數
 */
export async function undoFolderUpdate() {
  const u = await readUndo()
  if (!u) return 0
  const [current, idRows] = await Promise.all([listFolderItems(), query('SELECT gallery_id FROM books')])
  const have = new Set(idRows.map((r) => r.gallery_id))
  const local = current.filter((x) => !isSystemKind(x.kind))
  const names = new Map() // 原本的資料夾 id → 現在的名稱
  const kept = new Set() // 對應到的現有項目
  const set = []
  u.items.forEach((it, i) => {
    const sort = i + 1
    const same = local.find((x) => x.type === it.type && x.id === it.id)
    if (it.type === 'separator') {
      if (!same) return // 之後被使用者刪掉的分隔線不重建
      kept.add(same.key)
      set.push({ statement: 'UPDATE folder_separators SET sort_order = ? WHERE id = ?', values: [sort, it.id] })
      return
    }
    const folder = same || local.find((x) => x.type === 'folder' && x.name === it.name)
    names.set(it.id, folder ? folder.name : it.name)
    if (folder) {
      kept.add(folder.key)
      set.push({ statement: "UPDATE folders SET sort_order = ? WHERE id = ? AND kind = 'user'", values: [sort, folder.id] })
    } else set.push(insertFolderStatement(it.name, sort, it.sort_mode, nowSec()))
  })
  const ids = Object.keys(u.books).map(Number).filter((id) => have.has(id))
  for (const id of ids) set.push(...replaceFoldersStatements(id, u.books[id].map((f) => names.get(f)).filter(Boolean)))
  // 更新之後才出現的項目接在後面；那次匯入建立（created_at 相同）又沒有書的移除
  local
    .filter((x) => !kept.has(x.key))
    .forEach((x, i) => {
      const table = x.type === 'folder' ? 'folders' : 'folder_separators'
      set.push({ statement: `UPDATE ${table} SET sort_order = ? WHERE id = ?`, values: [u.items.length + i + 1, x.id] })
      set.push(
        x.type === 'folder'
          ? { statement: `${DELETE_EMPTY_FOLDER_SQL} AND created_at = ?`, values: [x.id, u.at] }
          : { statement: 'DELETE FROM folder_separators WHERE id = ? AND created_at = ?', values: [x.id, u.at] },
      )
    })
  try {
    await transaction(set)
  } catch (err) {
    throw dbError(err)
  }
  await deleteUndo()
  bump()
  return ids.length
}

/**
 * 還原設定（CSV 的 #setting 列）：直接覆蓋本機；檔案沒寫的不動。個人設定的值在 csv.js 已檢查過。
 * share_auto_system（unread／fav）、share_auto_folders（使用者資料夾名稱）、share_auto_collections（合集名稱）換成 id；找不到的略過。
 * 都沒出現（CSV 匯出時還沒設定過）→ 不動本機的自動加入設定。
 */
async function importSettings(st) {
  if (!st || typeof st !== 'object') return
  const values = {}
  if (st.share_mode === 'open' || st.share_mode === 'quick') values.share_mode = st.share_mode
  for (const k of Object.keys(BACKUP_PREFS)) if (k in st) values[k] = st[k]
  if ([st.share_auto_system, st.share_auto_folders, st.share_auto_collections].some(Array.isArray)) {
    const folders = await listPlaces()
    const ids = []
    for (const kind of st.share_auto_system || []) {
      const f = folders.find((x) => x.kind === kind && isSystemKind(kind))
      if (f && !ids.includes(f.id)) ids.push(f.id)
    }
    for (const [kind, names] of [['user', st.share_auto_folders], ['collection', st.share_auto_collections]]) {
      for (const name of names || []) {
        const f = folders.find((x) => x.kind === kind && x.name === name)
        if (f && !ids.includes(f.id)) ids.push(f.id)
      }
    }
    values.share_auto_folders = JSON.stringify(ids)
  }
  const entries = Object.entries(values)
  if (!entries.length) return
  await transaction(entries.map(([k, v]) => ({ statement: UPSERT_SETTING_SQL, values: [k, v] })))
  Object.assign(settings, values)
  maybeUpdateTagTranslations() // 還原成「顯示翻譯」但還沒有資料時，現在就下載
}

export { setSetting, settings, openReleasePage }
