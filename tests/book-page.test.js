import { describe, it, expect } from 'vitest'
import { pickRandomId } from '../src/components/randomBook.js'
import { SEARCH_LANGS, searchLanguage, tagSearchQuery } from '../src/services/tagSearch.js'
import { tagSearchUrl } from '../src/services/nhSource.js'
import { DEFAULTS } from '../src/services/settings.js'
import { E } from '../src/services/errors.js'
import { DICTS } from '../src/locales.js'

const books = (n) => Array.from({ length: n }, (_, i) => ({ gallery_id: i + 1 }))

describe('pickRandomId（隨機選書）', () => {
  it('沒有書時為 null；只有一本時就是那本', () => {
    expect(pickRandomId([])).toBe(null)
    expect(pickRandomId(books(1), 1)).toBe(1)
  })
  it('不會連續抽到同一本，而且其他每一本都抽得到', () => {
    for (const last of [1, 3, 5]) {
      const seen = new Set()
      for (let i = 0; i < 4; i++) seen.add(pickRandomId(books(5), last, () => (i + 0.5) / 4))
      expect([...seen].sort()).toEqual([1, 2, 3, 4, 5].filter((x) => x !== last))
    }
  })
  it('上次那本已不在列表中時，從全部裡抽', () => {
    expect(pickRandomId(books(3), 99, () => 0)).toBe(1)
    expect(pickRandomId(books(3), 99, () => 0.999)).toBe(3)
  })
})

describe('官網搜尋關鍵字', () => {
  const tag = (type, name) => ({ type, name })
  it('附帶語言：預設跟隨 App 語言；可以指定或不附帶', () => {
    expect(searchLanguage(DEFAULTS.tag_search_lang, 'zh-TW')).toBe('chinese')
    expect(searchLanguage('app', 'zh-CN')).toBe('chinese')
    expect(searchLanguage('app', 'en')).toBe('english')
    expect(searchLanguage('app', 'ja')).toBe('japanese')
    expect(searchLanguage('none', 'ja')).toBe('')
    expect(searchLanguage('japanese', 'en')).toBe('japanese')
    expect(searchLanguage('亂填', 'ja')).toBe('japanese')
  })
  it('組出 類型:"名稱" 與語言；別名只用前面那個', () => {
    expect(tagSearchQuery([tag('tag', 'full color')], 'japanese')).toBe('tag:"full color" language:japanese')
    expect(tagSearchQuery([tag('artist', 'aaa | bbb')])).toBe('artist:"aaa"')
    expect(tagSearchQuery([tag('artist', 'a b'), tag('tag', 'c'), tag('character', 'd')], 'chinese')).toBe('artist:"a b" tag:"c" character:"d" language:chinese')
  })
  it('名稱裡的引號與控制字元不會變成別的搜尋條件', () => {
    expect(tagSearchQuery([tag('tag', 'a" language:"x\n')])).toBe('tag:"a language: x"')
  })
  it('網址固定在官網搜尋頁，名稱經過編碼', () => {
    const u = new URL(tagSearchUrl([tag('tag', 'a&q=b #/../x')], 'japanese'))
    expect(u.origin + u.pathname + u.hash).toBe('https://nhentai.net/search/')
    expect([...u.searchParams]).toEqual([['q', 'tag:"a&q=b #/../x" language:japanese']])
  })
  it('沒有標籤、只顯示的類型、不認得的語言、空名稱都拒絕', () => {
    const ok = tag('tag', 'x')
    for (const args of [[[]], [[ok, tag('parody', 'x')]], [[tag('language', 'x')]], [[ok], 'klingon'], [[ok, tag('tag', ' "" ')]], [[tag('tag', 'x'.repeat(101))]]]) {
      expect(() => tagSearchQuery(...args)).toThrow(expect.objectContaining({ code: E.ENDPOINT_INVALID }))
    }
  })
  it('每個語言選項四種介面語言都有名稱', () => {
    for (const d of Object.values(DICTS)) for (const l of SEARCH_LANGS) expect(d['searchLang.' + l]).toBeTruthy()
  })
})
