// 純函式：展示頁多選標籤 → 官網搜尋的關鍵字（無 I/O；網址由 nhSource.js 的 tagSearchUrl 組成）。
import { AppError, E } from './errors.js'

/** 設定 tag_search_lang 的值（選單順序）：跟隨 App 語言（預設）、不附帶、指定語言 */
export const SEARCH_LANGS = Object.freeze(['app', 'none', 'japanese', 'chinese', 'english'])
const UI_LANG = Object.freeze({ 'zh-TW': 'chinese', 'zh-CN': 'chinese', en: 'english', ja: 'japanese' })

/** 可以點擊篩選、長按多選的標籤類型；原作與語言只顯示 */
const SEARCH_TYPES = Object.freeze(['tag', 'artist', 'group', 'character', 'category'])
const MAX_NAME = 100

/** 實際要附帶的語言（官網的語言名稱）；不附帶時為空字串。設定值不認得時當成跟隨 App 語言 */
export function searchLanguage(setting, uiLang) {
  if (setting === 'none') return ''
  if (setting !== 'app' && SEARCH_LANGS.includes(setting)) return setting
  return Object.hasOwn(UI_LANG, uiLang) ? UI_LANG[uiLang] : ''
}

/** 一個標籤的關鍵字。名稱去掉引號與控制字元；含「 | 」（別名）時只用前面那個 */
function tagTerm({ type, name }) {
  const clean = String(name ?? '')
    .split(' | ')[0]
    .replace(/["\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!SEARCH_TYPES.includes(type) || !clean || clean.length > MAX_NAME) throw new AppError(E.ENDPOINT_INVALID, { type })
  return `${type}:"${clean}"`
}

/**
 * 官網搜尋的關鍵字，例：artist:"some name" tag:"full color" language:japanese
 * 以空格相接＝全部都要符合。類型與語言只接受寫死的值；至少要有一個標籤。
 * @param {{type:string, name:string}[]} tags
 */
export function tagSearchQuery(tags, language = '') {
  if (!tags.length || (language && !Object.values(UI_LANG).includes(language))) throw new AppError(E.ENDPOINT_INVALID)
  return [...tags.map(tagTerm), ...(language ? [`language:${language}`] : [])].join(' ')
}
