// 純函式：「更新書籍資料」要更新哪些書、哪些算有補到（無 I/O）。
import { estimateSyncMinutes } from './bgSync.js'

/** 可以挑「缺少」的標籤；角色、原作很多書本來就沒有，不列 */
export const REFRESH_TAG_TYPES = Object.freeze(['artist', 'group', 'tag', 'language'])
/** 設定頁的選項，依顯示順序 */
export const REFRESH_OPTIONS = Object.freeze(['cover', ...REFRESH_TAG_TYPES, 'all'])

/**
 * @param {{id:number, missing:string[]}[]} books missing：缺少的項目（'cover' 或 REFRESH_TAG_TYPES）
 * @returns {Record<string, number>} 每個選項各有幾本
 */
export function countRefresh(books) {
  const out = Object.fromEntries(REFRESH_OPTIONS.map((o) => [o, 0]))
  out.all = books.length
  for (const b of books) for (const m of b.missing) out[m]++
  return out
}

/**
 * 勾選的項目 → 要更新的書（同一本只列一次）。勾「全部」時其他項目不另外計算。
 * @returns {{id:number, options:string[], info:boolean, cover:boolean}[]} info：要重查書名與標籤；cover：要抓封面
 */
export function planRefresh(books, picked) {
  const all = picked.includes('all')
  return books.flatMap((b) => {
    const options = all ? ['all'] : b.missing.filter((m) => picked.includes(m))
    if (!options.length) return []
    return [{ id: b.id, options, info: options.some((o) => o !== 'cover'), cover: b.missing.includes('cover') }]
  })
}

/** 預估分鐘數：書名與標籤每本 3 秒、封面每本 1 秒，兩條隊伍同時進行 */
export const estimateRefreshMinutes = (plan, pending = 0) =>
  Math.max(estimateSyncMinutes(plan.filter((p) => p.info).length + pending), Math.ceil(plan.filter((p) => p.cover).length / 60))

/**
 * 重查一本之後，各選項算不算「有改到」：缺少的標籤＝現在有了；全部＝書名或標籤有任何不同。
 * @param {string[]} options
 * @param {{titles:string[], tags:{type:string, name:string}[]}} before
 * @param {{titles:string[], tags:{type:string, name:string}[]}} after
 * @returns {{option:string, changed:boolean}[]} 不含 cover（封面由封面工作者計算）
 */
export function infoChanges(options, before, after) {
  const key = (x) => JSON.stringify([x.titles.map((s) => s || ''), [...new Set(x.tags.map((g) => `${g.type}:${g.name}`))].sort()])
  return options
    .filter((o) => o !== 'cover')
    .map((option) => ({ option, changed: option === 'all' ? key(before) !== key(after) : after.tags.some((g) => g.type === option) }))
}
