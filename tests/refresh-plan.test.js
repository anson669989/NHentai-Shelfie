import { describe, it, expect } from 'vitest'
import { countRefresh, estimateRefreshMinutes, infoChanges, planRefresh } from '../src/services/refreshPlan.js'

const books = [
  { id: 1, missing: ['cover', 'artist'] },
  { id: 2, missing: ['artist', 'group'] },
  { id: 3, missing: ['cover'] },
  { id: 4, missing: [] },
]

describe('更新書籍資料的計畫', () => {
  it('每個選項的本數', () => {
    expect(countRefresh(books)).toEqual({ cover: 2, artist: 2, group: 1, tag: 0, language: 0, all: 4 })
  })
  it('勾幾項時同一本只算一次；只缺封面的不重查書名', () => {
    expect(planRefresh(books, ['cover', 'artist'])).toEqual([
      { id: 1, options: ['cover', 'artist'], info: true, cover: true },
      { id: 2, options: ['artist'], info: true, cover: false },
      { id: 3, options: ['cover'], info: false, cover: true },
    ])
    expect(planRefresh(books, [])).toEqual([])
  })
  it('全部：每本都重查，缺封面的順便補', () => {
    const plan = planRefresh(books, ['all', 'cover'])
    expect(plan.map((p) => [p.id, p.options.join(), p.info, p.cover])).toEqual([[1, 'all', true, true], [2, 'all', true, false], [3, 'all', true, true], [4, 'all', true, false]])
  })
  it('預估時間：書名每本 3 秒、封面每本 1 秒，取較久的', () => {
    const many = (n, info, cover) => Array.from({ length: n }, () => ({ info, cover }))
    expect(estimateRefreshMinutes(many(120, false, true))).toBe(2)
    expect(estimateRefreshMinutes(many(120, true, true))).toBe(6)
    expect(estimateRefreshMinutes(many(20, true, false), 20)).toBe(2)
  })
  it('有沒有改到：缺少的標籤看現在有沒有；全部看書名或標籤是否不同', () => {
    const before = { titles: ['A', null], tags: [{ type: 'tag', name: 'x' }, { type: 'tag', name: 'y' }] }
    const same = { titles: ['A', ''], tags: [{ type: 'tag', name: 'y' }, { type: 'tag', name: 'x' }] }
    const more = { titles: ['A', ''], tags: [...same.tags, { type: 'artist', name: 'z' }] }
    expect(infoChanges(['all'], before, same)).toEqual([{ option: 'all', changed: false }])
    expect(infoChanges(['all'], before, { ...same, titles: ['B', ''] })).toEqual([{ option: 'all', changed: true }])
    expect(infoChanges(['cover', 'artist', 'group'], before, more)).toEqual([{ option: 'artist', changed: true }, { option: 'group', changed: false }])
  })
})
