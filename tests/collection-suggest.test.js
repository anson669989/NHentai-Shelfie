import { describe, it, expect, vi } from 'vitest'
import { insertByEpisode, parseSeriesTitle, suggestCollections } from '../src/services/collectionSuggest.js'

const ep = (s) => parseSeriesTitle(s)?.episode
const base = (s) => parseSeriesTitle(s)?.base
const book = (gallery_id, title, artist = 'a', extra = {}) => ({ gallery_id, title, artists: artist ? [artist] : [], ...extra })
const ids = (s, only = () => true) => s.books.filter(only).map((b) => b.gallery_id)

describe('parseSeriesTitle（書名 → 系列與集數）', () => {
  it('各種集數寫法得到同一個系列', () => {
    const cases = {
      'My Story': null, 'My Story 2': 2, 'My Story ３': 3, 'My Story Vol. 4': 4, 'My Story vol.05': 5, 'My Story Ch.6': 6, 'My Story #7': 7,
      'My Story II': 2, 'My Story 2.5': 2.5, 'My Story 第3話': 3, 'My Story 第二巻': 2, 'My Story 第十二話': 12, 'My Story 前編': 1, 'My Story 中編': 2,
      'My Story 後編': 3, 'My Story 上巻': 1, 'My Story 下': 3, 'My Story Kouhen': 3, 'My Story 総集編': 1000,
      '(C99) [Circle (Artist)] My Story 2 [Chinese] [DL版]': 2, 'My Story 2 ~Subtitle~': 2, 'My Story Ch. 1-3': 1, 'My Story | 別名': null,
    }
    for (const [title, episode] of Object.entries(cases)) expect([title, base(title), ep(title)]).toEqual([title, 'mystory', episode])
  })
  it('沒有空白的日文書名', () => {
    expect(parseSeriesTitle('ひみつの部屋2')).toMatchObject({ base: 'ひみつの部屋', episode: 2 })
    expect(parseSeriesTitle('ひみつの部屋 第3話 夏')).toMatchObject({ base: 'ひみつの部屋', episode: 3 })
  })
  it('不是集數的數字不當成集數', () => {
    for (const s of ['Room C95', 'Year 2019', 'Mix100', 'Boku no 3nin']) expect([s, ep(s)]).toEqual([s, null])
  })
  it('去掉集數後太短的不處理', () => {
    for (const s of ['', null, 'A 2', '第2話', '[only brackets]']) expect(parseSeriesTitle(s)).toBe(null)
  })
})

describe('suggestCollections（合集建議）', () => {
  it('同作者、同系列、集數不同才建議，依集數排列', async () => {
    const r = await suggestCollections([book(3, 'Tale 3'), book(1, 'Tale'), book(2, 'Tale 2'), book(9, 'Other'), book(8, 'Tale 4', 'someone')])
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ name: 'Tale', target: null })
    expect(ids(r[0])).toEqual([1, 2, 3])
  })
  it('同一集的不同版本不算兩集；和別集一起時只先勾一本', async () => {
    expect(await suggestCollections([book(1, 'Tale 1 [English]'), book(2, 'Tale 1 [Chinese]')])).toEqual([])
    const [s] = await suggestCollections([book(1, 'Tale 1 [English]'), book(2, 'Tale 1 [Chinese]'), book(3, 'Tale 2')])
    expect(ids(s)).toEqual([1, 2, 3])
    expect(ids(s, (b) => b.picked)).toEqual([1, 3])
  })
  it('沒有作者時看社團；標籤還沒讀到就不建議', async () => {
    const g = { groups: ['g'] }
    expect(await suggestCollections([book(1, 'Tale 1', '', g), book(2, 'Tale 2', '', g)])).toHaveLength(1)
    expect(await suggestCollections([book(1, 'Tale 1', ''), book(2, 'Tale 2', '')])).toEqual([])
  })
  it('作者和社團都沒標：只互相比書名，並註明；不和有標的混在一起', async () => {
    const none = (id, title, extra = {}) => book(id, title, '', { tagged: 1, ...extra })
    const park = [1, 2, 3, 4].map((n) => none(n, `Animal Park Vol. ${n}`, { title_ja: `動物楽園 ${n}` }))
    const r = await suggestCollections(park)
    expect(r.map((s) => [s.name, s.noAuthor, ids(s)])).toEqual([['Animal Park', true, [1, 2, 3, 4]]])
    expect(await suggestCollections([none(1, '動物樂園1'), none(2, '動物樂園2')])).toHaveLength(1)
    // 有作者的照舊：不會因為書名相同就和沒作者的歸在一起
    expect(await suggestCollections([park[0], book(2, 'Animal Park Vol. 2')])).toEqual([])
    expect(await suggestCollections([park[0], none(2, 'Animal Park Vol. 2', { groups: ['g'] })])).toEqual([])
    const mixed = await suggestCollections([...park.slice(0, 2), book(3, 'Animal Park 3'), book(4, 'Animal Park 4')])
    expect(mixed.map((s) => [s.noAuthor, ids(s)])).toEqual([[true, [1, 2]], [false, [3, 4]]])
  })
  it('沒有作者時更嚴格：太短、同一集、要用猜的都不算', async () => {
    for (const titles of [['催眠 1', '催眠 2'], ['Tale 1', 'Tale 2'], ['Animal Park 1', 'Animal Park 1 [English]'], ['Animal Park', 'Animal Park 2 After School'], ['Animal Park ~Sub~', 'Animal Park 2']]) {
      expect([titles, await suggestCollections(titles.map((x, i) => book(i + 1, x, '', { tagged: 1 })))]).toEqual([titles, []])
    }
  })
  it('英文名不同但日文名相同，也算同一套', async () => {
    const r = await suggestCollections([
      book(1, 'Himitsu', 'a', { title_ja: '[社] ひみつの部屋 [中国翻訳]' }),
      book(2, 'Secret Room 2', 'a', { title_ja: '[社] ひみつの部屋2' }),
    ])
    expect(r.map((s) => ids(s))).toEqual([[1, 2]])
  })
  it('第一集沒寫數字：帶副標題、續集寫法特別時也找得到', async () => {
    const found = [
      ['Tale', 'Tale 2'], ['Tale ~Sub~', 'Tale 2'], ['Tale -Sub A-', 'Tale 2 -Sub B-'], ['Tale: Sub', 'Tale 2 After School'],
      ['Tale', 'Tale 2 After School'], ['Tale', 'Tale2'], ['Tale', 'Tale 2nd'], ['Tale', 'Tale Sono 2'], ['Tale', 'Tale 2 + Omake'],
      ['Tale', 'Tale Ni'], ['Tale', 'Tale Zoku'], ['物語', '物語 弐'], ['物語', '続・物語'], ['物語', '物語 続編'], ['物語', '物語 その2'],
    ]
    for (const titles of found) {
      const r = await suggestCollections(titles.map((t, i) => book(i + 1, t)))
      expect([titles, r[0]?.books.map((b) => b.episode), r[0]?.name]).toEqual([titles, [1, 2], titles[0].startsWith('物') ? '物語' : 'Tale'])
    }
  })
  it('沒有別集可以對照，或已經有第一集時，不亂猜', async () => {
    const none = [
      ['Tale', 'Tale'], ['Tale ~A~', 'Tale ~B~'], ['Tale', 'Tale ~Side~'], ['Tale', 'Tale After'], ['Tale', 'Tale 3nin'], ['Tale', 'Tale 2019'],
      ['Tale', 'Other 2 Girls'], ['物語', '物語2人'], ['Onii-chan', 'Onii 2'],
    ]
    for (const titles of none) expect([titles, await suggestCollections(titles.map((t, i) => book(i + 1, t)))]).toEqual([titles, []])
    const [s] = await suggestCollections([book(1, 'Tale'), book(2, 'Tale 2'), book(3, 'Tale ~Side~')])
    expect(ids(s)).toEqual([1, 2])
    expect(await suggestCollections([book(1, 'Tale'), book(2, 'Tale 2 After School', 'b')])).toEqual([]) // 作者不同
  })
  it('按過「不要」：不再出現，換成同一集的其他版本也一樣；有新的一集才再建議', async () => {
    const books = [book(1, 'Tale 1'), book(2, 'Tale 2')]
    const dismissed = [1, 2]
    expect(await suggestCollections(books, { dismissed })).toEqual([])
    expect(await suggestCollections([...books, book(4, 'Tale 2 [English]')], { dismissed })).toEqual([])
    const [s] = await suggestCollections([...books, book(3, 'Tale 3')], { dismissed })
    expect(ids(s, (b) => b.picked)).toEqual([1, 2, 3])
  })
  it('加入現有合集時略過的集數，下次有新的一集時不預先勾選', async () => {
    const opts = { collections: [{ id: 'c:1', name: 'T', books: [1, 2] }], dismissed: [1, 2, 3] }
    const books = [book(1, 'Tale 1'), book(2, 'Tale 2'), book(3, 'Tale 3')]
    expect(await suggestCollections(books, opts)).toEqual([])
    const [s] = await suggestCollections([...books, book(4, 'Tale 4')], opts)
    expect(ids(s, (b) => b.picked && !b.member)).toEqual([4])
  })
  it('都已在同一合集 → 不建議；少了幾集 → 建議加進那個合集', async () => {
    const books = [book(1, 'Tale 1'), book(5, 'Tale 1 [English]'), book(2, 'Tale 2')]
    const col = (list) => ({ collections: [{ id: 'c:1', name: 'T', books: list }] })
    expect(await suggestCollections(books, col([5, 2]))).toEqual([]) // 第一集用的是另一個版本
    const [s] = await suggestCollections([...books, book(3, 'Tale 3')], col([5, 2]))
    expect(s.target).toEqual({ id: 'c:1', name: 'T' })
    expect(ids(s, (b) => b.picked && !b.member)).toEqual([3])
  })
  it('5,000 本分批計算，中途讓出執行緒', async () => {
    const pause = vi.fn(async () => {})
    const books = Array.from({ length: 5000 }, (_, i) => book(i + 1, `Series ${String.fromCharCode(97 + (i % 26))}${(i / 5) | 0}x ${(i % 5) + 1}`, `a${(i / 5) | 0}`))
    await suggestCollections(books, { pause })
    expect(pause.mock.calls.length).toBeGreaterThan(20)
  })
})

describe('insertByEpisode（續集插入位置）', () => {
  const known = [1, 2, 3, 4, 5].map((n) => ({ gallery_id: n * 10, episode: n }))
  const cases = [
    ['補中間', [10, 30], [20], [10, 20, 30]],
    ['補最前面', [20, 30], [10], [10, 20, 30]],
    ['接最後', [10, 20], [40, 30], [10, 20, 30, 40]],
    ['不打亂拖曳過的順序', [30, 10], [20], [30, 10, 20]],
    ['合集裡有別套的書', [99, 10, 30, 98], [20, 40], [99, 10, 20, 30, 40, 98]],
    ['都不知道集數', [99, 98], [20], [99, 98, 20]],
    ['已經在裡面', [10, 20], [20], [10, 20]],
  ]
  for (const [name, order, added, result] of cases) it(name, () => expect(insertByEpisode(order, known, added)).toEqual(result))
})
