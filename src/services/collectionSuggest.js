// 純函式：從書名與作者找出「可能是同一套」的書（無 I/O）。只提出建議，由使用者確認才建立合集。
// 做法：書名去掉括號內容與集數後相同、而且作者（沒有作者才看社團）相同的歸成一組，至少有兩個不同的集數才算。
// 一定會有誤判與遺漏，寧可少報。

const KANJI = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }
const ROMAN = { ii: 2, iii: 3, iv: 4, vi: 6, vii: 7, viii: 8, ix: 9 }
/** 總集編排在所有集數之後 */
const COMPILATION = 1000
const UNIT = '話|话|巻|卷|章|回|集|部|弾|弹|夜|編|篇|期|冊|册'

/** 十進位數字或一到九十九的漢字數字 */
function toNumber(s) {
  if (/^\d/.test(s)) return Number(s)
  const [tens, ones] = s.includes('十') ? s.split('十') : [null, s]
  return (tens === null ? 0 : (KANJI[tens] || 1) * 10) + (KANJI[ones] || 0)
}

// 依序嘗試；value 回傳集數。寫法要明確才認，避免把書名裡的數字當成集數
const NUM = '(\\d{1,3}(?:\\.\\d)?)(?:\\s*[-~+&]\\s*\\d{1,3})?'
const RULES = [
  [/(総集[編篇]|總集[編篇]|总集[编篇]|soushuu-?hen|compilation)\s*(\d{1,2})?/i, (m) => COMPILATION + (Number(m[2]) || 0)],
  [new RegExp(`(?<![a-z])(?:vol(?:ume)?|chapter|ch|part|episode|ep|no(?=\\.))\\s*[.:]?\\s*${NUM}(?!\\d)`, 'i'), (m) => Number(m[1])],
  [new RegExp(`[#＃]\\s*${NUM}(?!\\d)`), (m) => Number(m[1])],
  [new RegExp(`(?<![\\d.])第?\\s*${NUM}\\s*(?:${UNIT})(?:目)?`), (m) => Number(m[1])],
  [new RegExp(`第\\s*([一二三四五六七八九十]{1,3})\\s*(?:${UNIT})?`), (m) => toNumber(m[1])],
  [/([前中後后])\s*[編篇编]/, (m) => ({ 前: 1, 中: 2, 後: 3, 后: 3 })[m[1]]],
  [/\b(zenpen|chuuhen|kouhen)\b/i, (m) => ({ zenpen: 1, chuuhen: 2, kouhen: 3 })[m[1].toLowerCase()]],
  [/([上中下])\s*[巻卷編篇编]/, (m) => ({ 上: 1, 中: 2, 下: 3 })[m[1]]],
  [/\s([上中下前後])\s*$/, (m) => ({ 上: 1, 前: 1, 中: 2, 下: 3, 後: 3 })[m[1]]],
  // 沒有標示的數字：要在書名最後，或後面接著副標題的符號；前面不可緊接英文字母（例如 C95）
  [/(?<![a-z\d.])(\d{1,2}(?:\.\d)?)(?:\s*[-~+&]\s*\d{1,2})?\s*$/i, (m) => Number(m[1])],
  [/(?<=[^a-z\d.])(\d{1,2})\s*(?=[-~〜:|].*\S)/i, (m) => Number(m[1])],
  [/\s(viii|vii|vi|iv|ix|iii|ii)\s*$/i, (m) => ROMAN[m[1].toLowerCase()]],
]

/** 去掉（可巢狀的）括號內容 */
function stripBrackets(s) {
  let prev
  do {
    prev = s
    s = s.replace(/\([^()]*\)|\[[^[\]]*\]|【[^【】]*】|\{[^{}]*\}/g, ' ')
  } while (s !== prev)
  return s
}

/**
 * @param {string} title
 * @returns {{base:string, name:string, episode:number|null}|null} base：比對用；name：顯示用的系列名稱；
 *   episode：null＝沒寫集數（通常是第一集）。去掉集數後少於 2 個字的回傳 null
 */
export function parseSeriesTitle(title) {
  let s = stripBrackets(String(title ?? '').normalize('NFKC')).split(' | ')[0].replace(/\s+/g, ' ').trim()
  let episode = null
  for (const [re, value] of RULES) {
    const m = re.exec(s)
    if (!m) continue
    episode = value(m)
    // 集數後面的副標題每集不同，一起去掉；寫在最前面時才留後面的
    const before = s.slice(0, m.index).trim()
    s = /[\p{L}\p{N}].*[\p{L}\p{N}]/u.test(before) ? before : s.slice(m.index + m[0].length)
    break
  }
  const name = s.replace(/^[\s\-~〜:・,.]+|[\s\-~〜:・,.]+$/g, '')
  const base = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  return [...base].length < 2 ? null : { base, name, episode }
}

/**
 * @typedef {{gallery_id:number, title:string, title_ja?:string, artists?:string[], groups?:string[]}} SuggestBook
 * @param {SuggestBook[]} books 依加入時間由舊到新
 * @param {{
 *   collections?: {id:string, name:string, books:number[]}[],
 *   dismissed?: Iterable<string>,
 *   pause?: () => Promise<any>,
 * }} [opts] collections：現有合集；dismissed：按過「不要」的 keys；pause：每處理一批就等它一次，讓畫面有空更新
 * @returns {Promise<{keys:string[], name:string, target:{id:string, name:string}|null,
 *   books:{gallery_id:number, title:string, episode:number, picked:boolean, member:boolean}[]}[]>}
 *   target：有書已經在某個合集裡 → 建議把其餘的加進去；member：已在 target 裡。
 *   同一集有好幾本（不同語言）時只先勾一本
 */
export async function suggestCollections(books, { collections = [], dismissed = [], pause = async () => {} } = {}) {
  const skip = new Set(dismissed)
  const parent = new Map() // key → 上層 key（同一本書的各個 key 屬於同一組）
  const find = (k) => {
    while (parent.get(k) !== k) k = parent.get(k)
    return k
  }
  const parsed = []
  for (let i = 0; i < books.length; i++) {
    if (i % 200 === 199) await pause()
    const b = books[i]
    const who = b.artists?.length ? b.artists.map((x) => `a:${x}`) : (b.groups || []).map((x) => `g:${x}`)
    const titles = [parseSeriesTitle(b.title), parseSeriesTitle(b.title_ja)].filter(Boolean)
    const keys = who.flatMap((w) => titles.map((p) => `${w}\n${p.base}`))
    if (!keys.length) continue
    for (const k of keys) {
      if (!parent.has(k)) parent.set(k, k)
      parent.set(find(k), find(keys[0]))
    }
    parsed.push({ book: b, keys, name: titles[0].name, episode: titles.find((p) => p.episode != null)?.episode ?? 1 })
  }
  await pause()

  const groups = new Map()
  for (const p of parsed) {
    const root = find(p.keys[0])
    if (!groups.has(root)) groups.set(root, [])
    groups.get(root).push(p)
  }
  const inCollections = new Map() // 書 → 所在的合集
  for (const c of collections) for (const id of c.books) inCollections.set(id, [...(inCollections.get(id) || []), c])

  const out = []
  for (const list of groups.values()) {
    if (new Set(list.map((p) => p.episode)).size < 2) continue
    const keys = [...new Set(list.flatMap((p) => p.keys))].sort()
    if (keys.some((k) => skip.has(k))) continue
    // 已經有部分在合集裡：挑包含最多本的那個
    const hits = new Map()
    for (const p of list) for (const c of inCollections.get(p.book.gallery_id) || []) hits.set(c, (hits.get(c) || 0) + 1)
    const target = [...hits].sort((a, b) => b[1] - a[1])[0]?.[0] || null
    const members = new Set(target?.books)
    const rows = list
      .map((p) => ({ gallery_id: p.book.gallery_id, title: p.book.title || p.book.title_ja, episode: p.episode, member: members.has(p.book.gallery_id) }))
      .sort((a, b) => a.episode - b.episode || b.member - a.member) // 同一集時已在合集裡的優先
    const seen = new Set()
    for (const r of rows) {
      r.picked = !seen.has(r.episode)
      seen.add(r.episode)
    }
    if (rows.every((r) => r.member || !r.picked)) continue // 每一集都已經在同一個合集裡
    out.push({
      keys,
      name: [...list.find((p) => p.book.gallery_id === rows[0].gallery_id).name].slice(0, 30).join('').trim(),
      target: target && { id: target.id, name: target.name },
      books: rows,
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}
