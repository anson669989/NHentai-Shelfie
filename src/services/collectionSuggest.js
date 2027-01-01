// 純函式：從書名與作者找出「可能是同一套」的書（無 I/O）。只提出建議，由使用者確認才建立合集。
// 做法：書名去掉括號內容與集數後相同、而且作者（沒有作者才看社團）相同的歸成一組，至少有兩個不同的集數才算。
// 第一集常常不寫集數（當成第 1 集），也可能帶副標題；續集的寫法也很多。單看一本無法確定的寫法列為「其他可能」
// （guessSeries），同作者裡真的有另一集對得上才採用。一定會有誤判與遺漏，寧可少報。
// 作者和社團都沒標的書：只和同樣沒標的互相比書名（longEnough 夠長才比、不採用「其他可能」），建議上會註明。

const KANJI = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }
const ROMAN = { ii: 2, iii: 3, iv: 4, vi: 6, vii: 7, viii: 8, ix: 9 }
/** 總集編排在所有集數之後 */
export const COMPILATION = 1000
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

/** 去掉括號與「 | 」後面的別名，空白整理成一個 */
const cleanTitle = (title) => stripBrackets(String(title ?? '').normalize('NFKC')).split(' | ')[0].replace(/\s+/g, ' ').trim()

/** 系列名稱 → { base, name }；少於 2 個字回傳 null */
function seriesOf(s) {
  const name = s.replace(/^[\s\-~〜:・,.]+|[\s\-~〜:・,.]+$/g, '')
  const base = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  return [...base].length < 2 ? null : { base, name }
}

/**
 * @param {string} title
 * @returns {{base:string, name:string, episode:number|null}|null} base：比對用；name：顯示用的系列名稱；
 *   episode：null＝沒寫集數（通常是第一集）。去掉集數後少於 2 個字的回傳 null
 */
export function parseSeriesTitle(title) {
  let s = cleanTitle(title)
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
  const series = seriesOf(s)
  return series && { ...series, episode }
}

const WORDS = { 弐: 2, 二: 2, 参: 3, 三: 3, 四: 4, 五: 5, ni: 2, san: 3, yon: 4 }
/**
 * 單看一本無法確定的寫法，列出其他可能的系列與集數；要有同作者的另一集對得上才可採用。
 * - 數字後面直接接副標題、緊接在英文後面、2nd：「Tale 2 After School」「Tale2」「Tale 2nd」「Tale Sono 2」
 * - 最後是漢字或羅馬拼音的數字：「物語 弐」「Tale Ni」；續篇：「続・物語」「Tale Zoku」（當成第 2 集）
 * - 沒寫集數但有副標題：「Tale ~Subtitle~」（subtitle: true，可能是第 1 集）
 * @param {string} title
 * @returns {{base:string, name:string, episode:number, subtitle?:true}[]}
 */
export function guessSeries(title) {
  const s = cleanTitle(title)
  const out = []
  const add = (text, episode, extra) => {
    const series = seriesOf(text)
    if (series) out.push({ ...series, episode, ...extra })
  }
  for (const m of s.matchAll(/(?:\s*(?:\bsono|その)\s*)?(?<![\d.])(\d{1,2}(?:\.\d)?)(?:nd|rd|th)?(?![\p{L}\d.])/giu)) add(s.slice(0, m.index), Number(m[1]))
  let m = /(?:[\s・](?:その)?([弐参二三四五])|\s(ni|san|yon))$/i.exec(s)
  if (m) add(s.slice(0, m.index), WORDS[(m[1] || m[2]).toLowerCase()])
  m = /^(?:続|續|zoku\b)[\s・-]*(.+)$/i.exec(s)
  if (m) add(m[1], 2)
  m = /(?:\s*[続續][編篇]?|\szoku(?:hen)?)$/i.exec(s)
  if (m) add(s.slice(0, m.index), 2)
  m = /\s[-–—―]|[~〜:]/.exec(s)
  if (m && parseSeriesTitle(title)?.episode === null) add(s.slice(0, m.index), 1, { subtitle: true })
  return out
}

/**
 * 採用「其他可能」（直接改 parsed 的 keys、name、episode）：
 * - 已經有同系列別集的書不動
 * - 對得上的系列裡要有不同的集數；帶副標題的第 1 集還要那套沒有別的第 1 集
 */
function applyGuesses(parsed) {
  const group = (rows) => {
    const map = new Map()
    for (const [key, episode] of rows) map.set(key, (map.get(key) || new Set()).add(episode))
    return map
  }
  const exact = group(parsed.flatMap((p) => p.keys.map((k) => [k, p.episode])))
  const todo = parsed.filter((p) => p.guesses.length && !p.keys.some((k) => exact.get(k).size > 1))
  const guessed = group(todo.flatMap((p) => p.guesses.filter((g) => !g.subtitle).map((g) => [g.key, g.episode])))
  const subtitled = new Set(todo.flatMap((p) => p.guesses.filter((g) => g.subtitle).map((g) => g.key)))
  for (const p of todo) {
    const g = p.guesses.find(({ key, episode, subtitle }) => {
      if (p.keys.includes(key)) return false
      const known = new Set([...(exact.get(key) || []), ...(guessed.get(key) || [])])
      if (subtitle) return known.size > 0 && !known.has(1)
      if (subtitled.has(key)) known.add(1)
      return [...known].some((e) => e !== episode)
    })
    if (g) Object.assign(p, { keys: [...p.keys, g.key], name: g.name, episode: g.episode })
  }
}

/** 沒有作者可核對時，太短的書名容易撞名：中日韓文字至少 4 個字，英數至少 8 個字母（混用時一個中日韓字算兩個字母） */
const longEnough = (base) => [...base].reduce((n, c) => n + (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}ー]/u.test(c) ? 2 : 1), 0) >= 8

/**
 * tagged：已經讀到標籤。還沒讀到標籤的書不知道有沒有作者，不可當成「沒有作者」
 * @typedef {{gallery_id:number, title:string, title_ja?:string, artists?:string[], groups?:string[], tagged?:any}} SuggestBook
 * @param {SuggestBook[]} books 依加入時間由舊到新
 * @param {{
 *   collections?: {id:string, name:string, books:number[]}[],
 *   dismissed?: Iterable<number>,
 *   pause?: () => Promise<any>,
 * }} [opts] collections：現有合集；dismissed：按「不要」時列出的書 ID——之後有新的一集才再建議；pause：每處理一批就等它一次，讓畫面有空更新
 * @returns {Promise<{keys:string[], name:string, noAuthor:boolean, target:{id:string, name:string}|null,
 *   books:{gallery_id:number, title:string, episode:number, picked:boolean, member:boolean}[]}[]>}
 *   noAuthor：沒有作者和社團資料，只依書名比對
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
    const noAuthor = !who.length && Boolean(b.tagged)
    const keys = noAuthor
      ? titles.filter((p) => longEnough(p.base)).map((p) => `n:\n${p.base}`)
      : who.flatMap((w) => titles.map((p) => `${w}\n${p.base}`))
    if (!keys.length) continue
    const guesses = [b.title, b.title_ja].flatMap(guessSeries).flatMap((g) => who.map((w) => ({ ...g, key: `${w}\n${g.base}` })))
    parsed.push({ book: b, keys, guesses, noAuthor, name: titles[0].name, episode: titles.find((p) => p.episode != null)?.episode ?? 1 })
  }
  await pause()
  applyGuesses(parsed)
  for (const { keys } of parsed) {
    for (const k of keys) {
      if (!parent.has(k)) parent.set(k, k)
      parent.set(find(k), find(keys[0]))
    }
  }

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
    // 已經處理過的集數：在合集裡，或按過「不要」（換成同一集的其他版本也算）。沒有新的集數就不再建議
    const handled = new Set(rows.filter((r) => r.member || skip.has(r.gallery_id)).map((r) => r.episode))
    if (rows.every((r) => handled.has(r.episode))) continue
    if (target) for (const r of rows) if (!r.member && handled.has(r.episode)) r.picked = false
    out.push({
      keys,
      name: [...list.find((p) => p.book.gallery_id === rows[0].gallery_id).name].slice(0, 30).join('').trim(),
      noAuthor: list[0].noAuthor, // 有作者和沒作者的 key 不同，不會在同一組
      target: target && { id: target.id, name: target.name },
      books: rows,
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * 把新的集數插進合集，不改變原有各本的先後（使用者可能拖曳過）。
 * 接在「集數不大於它」的最大那集後面；沒有的話放在第一個較大的集數前面；都不知道集數就接在最後。
 * @param {number[]} order 合集目前的順序
 * @param {{gallery_id:number, episode:number}[]} known 知道集數的書（含已在合集裡的）
 * @param {number[]} added 要加入的書
 * @returns {number[]}
 */
export function insertByEpisode(order, known, added) {
  const ep = new Map(known.map((b) => [b.gallery_id, b.episode]))
  const out = [...order]
  const todo = added.filter((id) => !order.includes(id)).sort((a, b) => ep.get(a) - ep.get(b))
  for (const id of todo) {
    const mine = ep.get(id)
    let after = -1
    let before = -1
    out.forEach((x, i) => {
      const e = ep.get(x)
      if (e === undefined) return
      if (e <= mine && (after < 0 || e >= ep.get(out[after]))) after = i
      if (e > mine && before < 0) before = i
    })
    out.splice(after >= 0 ? after + 1 : before >= 0 ? before : out.length, 0, id)
  }
  return out
}
