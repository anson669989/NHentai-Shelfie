// 純函式：收藏頁的搜尋與篩選（不碰資料庫；SQL 只組參數化的 WHERE，由 library.js 執行）。
// 三個條件的組合：標籤 且 資料夾 且 文字。
// 標籤與資料夾各有一個「篩選方式」：exclude（排除＝所選的一個都沒有）、any（包含任一）、all（全部符合）；
// 預設是 標籤＝all、資料夾＝any。

/** 資料夾篩選的值：'all' | 'uncat' | 資料夾 id（整數；含系統資料夾「未讀」「典藏」）| 合集 'c:<id>' */
const ALL = 'all'
const UNCAT = 'uncat'

/** 合集在介面上的識別鍵 'c:<id>'（資料夾是整數 id，所以不會混淆） */
export const collectionKey = (id) => `c:${Number(id)}`
/** 'c:12' → 12；不是合集的鍵回傳 null */
export function collectionIdOf(key) {
  const m = typeof key === 'string' ? key.match(/^c:([1-9]\d{0,14})$/) : null
  return m ? Number(m[1]) : null
}
/** 資料夾 id 或合集鍵整理成一致的型別：數字字串 → 整數、'c:ID' 原樣、其他 → null */
export function folderKey(v) {
  if (collectionIdOf(v)) return v
  const n = v === null || v === '' ? NaN : Number(v)
  return Number.isInteger(n) ? n : null
}
/** 整理成合法的篩選值（不含 'all'）；不合法為 null */
function filterKey(v) {
  if (v === UNCAT || collectionIdOf(v)) return v
  const n = Number(v)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}

/**
 * 「未分類」條件（books 別名 b）：沒有加入任何使用者資料夾（kind = 'user'）。
 * 系統資料夾（未讀、典藏）不算，所以「未分類＋未讀」可以同時成立。library.js 的 folderCounts 共用。
 */
export const UNCAT_SQL =
  "NOT EXISTS (SELECT 1 FROM book_folders bf JOIN folders f ON f.id = bf.folder_id WHERE bf.gallery_id = b.gallery_id AND f.kind = 'user')"

/**
 * 整理資料夾篩選：只留 'uncat' 與存在的資料夾、合集（去重、維持順序）；空的或含 'all' 時回到 ['all']。
 * @param {any} value 陣列或 JSON 字串
 * @param {(number|string)[]|null} validIds 目前存在的資料夾 id 與合集鍵；null＝不檢查
 */
export function normalizeFolderFilter(value, validIds = null) {
  let arr = value
  if (typeof arr === 'string') {
    try {
      arr = JSON.parse(arr)
    } catch {
      arr = null
    }
  }
  if (!Array.isArray(arr) || arr.includes(ALL)) return [ALL]
  const valid = validIds ? new Set(validIds.map(filterKey)) : null
  const out = []
  for (const v of arr) {
    const k = filterKey(v)
    if (k == null || out.includes(k)) continue
    if (k !== UNCAT && valid && !valid.has(k)) continue
    out.push(k)
  }
  return out.length ? out : [ALL]
}

/**
 * 勾選／取消一個資料夾：勾「全部」清掉其他；勾其他項取消「全部」；全都不勾就回到「全部」。
 */
export function toggleFolderFilter(current, key) {
  if (key === ALL) return [ALL]
  const cur = normalizeFolderFilter(current).filter((k) => k !== ALL)
  const k = filterKey(key)
  const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]
  return next.length ? next : [ALL]
}

export const isAllFolders = (f) => !f?.length || f.includes(ALL)

/** 篩選方式（選單由上到下的順序）：排除、包含任一、全部符合 */
export const FILTER_MODES = Object.freeze(['exclude', 'any', 'all'])
export const DEFAULT_TAG_MODE = 'all'
export const DEFAULT_FOLDER_MODE = 'any'
/** 整理篩選方式：不是三個值之一就用 fallback */
export const normalizeFilterMode = (value, fallback) => (FILTER_MODES.includes(value) ? value : fallback)

/**
 * 排序依據：只選一個（含「全部」「未分類」）用它記住的排序；選多個用「全部」的排序。
 * 只選一個合集時依集數；但「排除」列出的是合集以外的書，用「全部」的排序。
 */
export function sortKeyOf(folderFilter, folderMode) {
  const f = normalizeFolderFilter(folderFilter)
  if (f.length !== 1 || (folderMode === 'exclude' && collectionIdOf(f[0]))) return ALL
  return f[0]
}

/** LIKE 用：跳脫 \ % _，搭配 ESCAPE '\' */
export function escapeLike(s) {
  return String(s ?? '').replace(/[\\%_]/g, (c) => '\\' + c)
}

/** 文字搜尋整理：去頭尾空白；空字串＝不篩選 */
export function normalizeSearchText(s) {
  return String(s ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
}

/**
 * 組出列表查詢的 WHERE（books 別名 b）。全部參數化。
 * 篩選方式只在有勾選時才有作用（資料夾為「全部」或沒勾標籤時不產生條件）：
 * - 資料夾 any：在所選的任一個裡；all：所選的每一個都在（「未分類」當成一個條件）；exclude：所選的一個都不在
 * - 標籤 all：所選的每一個都有；any：有其中一個；exclude：一個都沒有（還沒補完資料、沒有標籤的書也算）
 * @param {{folders?:any[], folderMode?:string, tagIds?:number[], tagMode?:string, text?:string}} filter
 * @returns {{where:string, values:any[]}} where 不含 "WHERE" 關鍵字；沒有條件時為空字串
 */
export function buildFilterWhere({ folders = [ALL], folderMode, tagIds = [], tagMode, text = '' } = {}) {
  const parts = []
  const values = []

  const f = normalizeFolderFilter(folders)
  if (!isAllFolders(f)) {
    const fm = normalizeFilterMode(folderMode, DEFAULT_FOLDER_MODE)
    const conds = []
    if (f.includes(UNCAT)) conds.push(UNCAT_SQL)
    const ids = f.filter((k) => typeof k === 'number')
    if (ids.length) {
      const marks = ids.map(() => '?').join(',')
      if (fm === 'all') {
        conds.push(
          `(SELECT COUNT(DISTINCT bf.folder_id) FROM book_folders bf WHERE bf.gallery_id = b.gallery_id AND bf.folder_id IN (${marks})) = ?`,
        )
        values.push(...ids, ids.length)
      } else {
        conds.push(`EXISTS (SELECT 1 FROM book_folders bf WHERE bf.gallery_id = b.gallery_id AND bf.folder_id IN (${marks}))`)
        values.push(...ids)
      }
    }
    const cols = f.map(collectionIdOf).filter(Boolean)
    if (cols.length) {
      const inSql = `FROM collection_books cb WHERE cb.gallery_id = b.gallery_id AND cb.collection_id IN (${cols.map(() => '?').join(',')})`
      conds.push(fm === 'all' ? `(SELECT COUNT(*) ${inSql}) = ?` : `EXISTS (SELECT 1 ${inSql})`)
      values.push(...cols, ...(fm === 'all' ? [cols.length] : []))
    }
    const joined = `(${conds.join(fm === 'all' ? ' AND ' : ' OR ')})`
    parts.push(fm === 'exclude' ? `NOT ${joined}` : joined)
  }

  const tags = [...new Set((tagIds || []).map(Number).filter((n) => Number.isSafeInteger(n) && n > 0))]
  if (tags.length) {
    const tm = normalizeFilterMode(tagMode, DEFAULT_TAG_MODE)
    const marks = tags.map(() => '?').join(',')
    if (tm === 'all') {
      parts.push(
        `b.gallery_id IN (SELECT gallery_id FROM book_tags WHERE tag_id IN (${marks}) GROUP BY gallery_id HAVING COUNT(DISTINCT tag_id) = ?)`,
      )
      values.push(...tags, tags.length)
    } else {
      parts.push(
        `${tm === 'exclude' ? 'NOT ' : ''}EXISTS (SELECT 1 FROM book_tags bt WHERE bt.gallery_id = b.gallery_id AND bt.tag_id IN (${marks}))`,
      )
      values.push(...tags)
    }
  }

  const q = normalizeSearchText(text)
  if (q) {
    const like = `%${escapeLike(q)}%`
    const idq = q.replace(/^[#＃]\s*/, '')
    const idLike = /^\d+$/.test(idq) ? `%${idq}%` : like
    parts.push(
      "(b.title LIKE ? ESCAPE '\\' OR b.title_ja LIKE ? ESCAPE '\\' OR b.title_en LIKE ? ESCAPE '\\'" +
        " OR COALESCE(b.note, '') LIKE ? ESCAPE '\\' OR CAST(b.gallery_id AS TEXT) LIKE ? ESCAPE '\\')",
    )
    values.push(like, like, like, like, idLike)
  }

  return { where: parts.join(' AND '), values }
}

/** 是否有任何篩選（顯示「找到 N 本」與「清除全部篩選」） */
export function hasActiveFilter({ folders = [ALL], tagIds = [], text = '' } = {}) {
  return !isAllFolders(normalizeFolderFilter(folders)) || tagIds.length > 0 || !!normalizeSearchText(text)
}

// 排好序的選項，依原陣列記住：打字、勾選時不必每次重排（選項可能有好幾千個）
const sortedCache = new WeakMap()
function sortedOptions(options) {
  let out = sortedCache.get(options)
  if (!out) {
    out = [...options].sort((a, b) => b.n - a.n || String(a.label || a.name).localeCompare(String(b.label || b.name)))
    sortedCache.set(options, out)
  }
  return out
}

/**
 * 標籤選項清單：打字即時篩選（不分大小寫、原文 name 或翻譯 label 任一包含關鍵字即可）；
 * options 視為不可變（要改就給新陣列）。已勾選的排最上面（不受打字影響），其他依本數多到少、同本數依名稱。最多回傳 limit 筆。
 * @param {{id:number, type:string, name:string, label?:string|null, n:number}[]} options
 * @param {string} query
 * @param {Iterable<number>} selectedIds
 * @returns {{items:object[], more:number}} more：因數量上限沒列出的筆數
 */
export function filterTagOptions(options, query, selectedIds = [], limit = 200) {
  const sel = new Set([...selectedIds].map(Number))
  const q = normalizeSearchText(query).toLowerCase()
  const picked = []
  const rest = []
  for (const o of options ? sortedOptions(options) : []) {
    if (sel.has(o.id)) picked.push(o)
    else if (!q || String(o.name).toLowerCase().includes(q) || (o.label && String(o.label).toLowerCase().includes(q))) rest.push(o)
  }
  const all = [...picked, ...rest]
  return { items: all.slice(0, limit), more: Math.max(0, all.length - limit) }
}
