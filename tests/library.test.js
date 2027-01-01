// 服務層 library.js 的整合測試：用 Node 內建的 SQLite 跑真的 schema 與 SQL，網路與檔案系統以假的取代。
// 涵蓋：先存後查 → 背景佇列 → 封面、標籤選項的快取、刪除、CSV 匯出再匯入、快速分享、啟動時清孤兒封面。
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// 較舊的 Node 沒有 node:sqlite（22.13 起不需旗標）→ 整組略過
let sqlite = null
try {
  sqlite = process.getBuiltinModule?.('node:sqlite') ?? null
} catch {
  sqlite = null
}

const h = vi.hoisted(() => ({
  db: null,
  sql: [], // 執行過的查詢
  files: new Map(), // 'DATA:covers/1.jpg' → 內容
  shared: '',
  inbox: [],
  acked: [],
  shareConfig: null,
  details: new Map(), // id → 詳情 JSON；沒有＝NOT_FOUND
  openFails: false, // 開網頁失敗
  latestVersion: null, // 查最新版本的假函式
  readdirGate: null, // 讓 readdir 停在這裡（測啟動不被卡住）
}))

vi.mock('@capacitor-community/sqlite', () => {
  const conn = {
    open: async () => {},
    execute: async (sql) => void h.db.exec(sql),
    query: async (sql, values = []) => {
      h.sql.push(sql)
      return { values: h.db.prepare(sql).all(...values).map((r) => ({ ...r })) }
    },
    run: async (sql, values = []) => {
      const r = h.db.prepare(sql).run(...values)
      return { changes: { changes: Number(r.changes), lastId: Number(r.lastInsertRowid) } }
    },
    executeSet: async (set) => {
      h.db.exec('BEGIN')
      try {
        for (const s of set) h.db.prepare(s.statement).run(...s.values)
        h.db.exec('COMMIT')
      } catch (e) {
        h.db.exec('ROLLBACK')
        throw e
      }
    },
  }
  return {
    CapacitorSQLite: {},
    SQLiteConnection: class {
      checkConnectionsConsistency = async () => {}
      isConnection = async () => ({ result: false })
      createConnection = async () => conn
    },
  }
})
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE', Data: 'DATA' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: {
    mkdir: async () => {},
    rmdir: async () => {},
    getUri: async ({ directory }) => ({ uri: `file:///${directory}` }),
    writeFile: async ({ path, directory, data }) => {
      if (h.writeError) throw new Error(h.writeError)
      h.files.set(`${directory}:${path}`, data)
      return { uri: `file:///${directory}/${path}` }
    },
    readFile: async ({ path, directory }) => {
      const data = h.files.get(`${directory}:${path}`)
      if (data === undefined) throw new Error('File does not exist')
      return { data }
    },
    readdir: async ({ path, directory }) => {
      const prefix = `${directory}:${path}/`
      const files = [...h.files.keys()].filter((k) => k.startsWith(prefix)).map((k) => ({ name: k.slice(prefix.length), size: 1 }))
      if (h.readdirGate) await h.readdirGate
      return { files }
    },
    rename: async ({ from, to, directory, toDirectory }) => {
      h.files.set(`${toDirectory}:${to}`, h.files.get(`${directory}:${from}`))
      h.files.delete(`${directory}:${from}`)
    },
    deleteFile: async ({ path, directory }) => void h.files.delete(`${directory}:${path}`),
  },
}))
vi.mock('@capacitor/share', () => ({ Share: { share: async () => {} } }))
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'web', isPluginAvailable: () => false, convertFileSrc: (u) => u.replace('file://', 'http://x') },
  CapacitorHttp: {},
}))
vi.mock('@capacitor/app', () => ({ App: { getInfo: async () => ({ version: '1' }) } }))
vi.mock('@capacitor/browser', () => ({ Browser: { open: async () => { if (h.openFails) throw new Error('no browser') } } }))
vi.mock('nh-webfetch', () => ({
  NhWebFetch: {
    setQuickShareConfig: async (c) => void (h.shareConfig = c),
    peekQuickShares: async () => ({ items: h.inbox }),
    ackQuickShares: async ({ ids }) => {
      h.acked.push(...ids)
      h.inbox = h.inbox.filter((x) => !ids.includes(x.id))
    },
  },
}))
vi.mock('../src/services/tagDbSource.js', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchLatestVersion: () => h.latestVersion(),
}))
vi.mock('../src/services/nhSource.js', async (importOriginal) => {
  const real = await importOriginal()
  const { parseGallery } = await import('../src/services/parse.js')
  return {
    ...real,
    fetchDetail: async (id) => {
      const json = h.details.get(id)
      if (!json) {
        // 每次重新 import：resetModules 後要用和 library 同一份 AppError 類別
        const { AppError, E } = await import('../src/services/errors.js')
        throw new AppError(E.NOT_FOUND)
      }
      return { meta: parseGallery(json, 'api-v2'), rawJson: JSON.stringify(json), rawFormat: 'api-v2' }
    },
    downloadCover: async (id, meta, path) => {
      h.files.set(`CACHE:${path}`, 'img')
      return { path, ext: 'jpg' }
    },
  }
})

const detail = (id, tags = []) => ({
  id,
  media_id: String(id * 10),
  title: { pretty: `Book ${id}`, english: `[EN] Book ${id}`, japanese: `本 ${id}` },
  cover: { path: `galleries/${id * 10}/cover.jpg` },
  tags: tags.map((name) => ({ type: 'tag', name })),
})

let lib
async function boot() {
  vi.resetModules()
  lib = await import('../src/services/library.js')
  await lib.initLibrary()
}
/** 等背景佇列跑完 */
async function idle() {
  await vi.waitFor(() => {
    if (lib.queueRunning.value || lib.pendingCount.value) throw new Error('busy')
  })
}
const one = (sql, ...v) => h.db.prepare(sql).get(...v)
const covers = () => [...h.files.keys()].filter((k) => k.startsWith('DATA:covers/') && !k.endsWith('.nomedia'))
const names = async (lang = 'en') => (await lib.listTagOptions(lang)).map((o) => `${o.name}:${o.n}`).sort()

describe.skipIf(!sqlite)('library（真的 SQLite）', () => {
  beforeEach(async () => {
    h.db = new sqlite.DatabaseSync(':memory:')
    Object.assign(h, { sql: [], files: new Map(), inbox: [], acked: [], shareConfig: null, details: new Map(), readdirGate: null, writeError: '' })
    await boot()
  })
  afterEach(() => idle()) // 佇列跑完才換下一個資料庫

  it('加入 → 背景補書名、標籤與封面；重複加入與補資料夾', async () => {
    h.details.set(1, detail(1, ['a', 'b']))
    const f = await lib.createFolder('F')
    expect((await lib.quickAdd(1, [f])).kind).toBe('new')
    await idle()
    const [b] = await lib.listBooks({ folders: ['all'] }, 'added_desc')
    expect(b).toMatchObject({ gallery_id: 1, title: 'Book 1', fetch_status: 'ok', cover_rev: 1 })
    expect(covers()).toEqual([`DATA:${b.cover_path}`])
    expect(await names()).toEqual(['a:1', 'b:1'])
    expect(await lib.quickAdd(1, [f])).toMatchObject({ kind: 'already', originalFolders: [{ kind: 'user', name: 'F' }] })
    const g = await lib.createFolder('G')
    expect((await lib.quickAdd(1, [g])).kind).toBe('addFolders')
    expect(await lib.folderCounts()).toEqual({ all: 1, uncat: 0, byFolder: { [f]: 1, [g]: 1 } })
    expect(h.shareConfig.ids).toBe('1')
  })

  it('找不到的書標成 not_found，備註與資料夾仍保留；重新載入後補上資料', async () => {
    const f = await lib.createFolder('F')
    await lib.quickAdd(5, [f])
    await idle()
    expect((await lib.getBook(5)).fetch_status).toBe('not_found')
    await lib.setNote(5, ' n1\nn2 ')
    h.details.set(5, detail(5))
    await lib.refreshBook(5)
    await idle()
    expect(await lib.getBook(5)).toMatchObject({ title: 'Book 5', note: 'n1 n2', fetch_status: 'ok' })
    expect((await lib.getBookFolders(5)).map((x) => x.id)).toEqual([f])
    expect(await lib.getBookTitles(5)).toEqual({ pretty: 'Book 5', english: '[EN] Book 5', japanese: '本 5' })
  })

  const overview = async () => {
    const { books, last } = await lib.refreshOverview()
    return { missing: Object.fromEntries(books.map((b) => [b.id, b.missing.join()])), last }
  }
  const save = async (...ids) => {
    for (const id of ids) {
      if (!h.details.has(id)) h.details.set(id, detail(id, ['a']))
      await lib.quickAdd(id)
    }
    await idle()
  }

  it('更新書籍資料：只更新缺少的項目，記下更新與補到的本數；查不到時舊資料保留', async () => {
    await save(1, 2, 3)
    await lib.quickAdd(4) // 網站上找不到 → 不列入
    await idle()
    await lib.setNote(1, 'n')
    expect((await overview()).missing).toEqual({ 1: 'artist,group,language', 2: 'artist,group,language', 3: 'artist,group,language' })
    const withArtist = (id) => ({ ...detail(id, ['a']), title: { pretty: `New ${id}`, english: '', japanese: '' }, tags: [{ type: 'artist', name: 'x' }, { type: 'tag', name: 'a' }] })
    h.details.set(1, withArtist(1)).set(2, withArtist(2)).delete(3) // 3 已從網站下架
    expect(await lib.startRefresh({ options: ['artist', 'group'] })).toBe(3)
    await idle()
    expect(await lib.getBook(1)).toMatchObject({ title: 'New 1', note: 'n', fetch_status: 'ok', cover_rev: 1 })
    expect(await lib.getBook(3)).toMatchObject({ title: 'Book 3', fetch_status: 'ok', cover_rev: 1 })
    expect(await names()).toEqual(['a:3', 'x:2'])
    expect(await overview()).toMatchObject({
      missing: { 1: 'group,language', 2: 'group,language', 3: 'artist,group,language' },
      last: { artist: { n: 3, changed: 2 }, group: { n: 3, changed: 0 } },
    })
    expect((await lib.getBook(4)).fetch_status).toBe('not_found')
    // 全部：沒有變動就不算；再更新一次會換成新的結果
    h.details.set(2, { ...withArtist(2), title: { pretty: 'Newer', english: '', japanese: '' } })
    expect(await lib.startRefresh({ options: ['all'] })).toBe(3)
    await idle()
    expect((await overview()).last).toEqual({ artist: { n: 3, changed: 2 }, group: { n: 3, changed: 0 }, all: { n: 3, changed: 1 } })
    expect(one('SELECT COUNT(*) AS n FROM refresh_items').n).toBe(0)
  })

  it('更新書籍資料：只補封面時不重查書名；檔案不見的也補；讀不到資料夾時不當成全部不見', async () => {
    await save(1, 2, 3)
    h.db.exec("UPDATE books SET cover_path = NULL, fetch_status = 'no_cover' WHERE gallery_id = 1")
    h.files.delete(`DATA:${(await lib.getBook(2)).cover_path}`)
    h.details.set(1, { ...detail(1), title: { pretty: 'X', english: '', japanese: '' } })
    expect((await overview()).missing).toMatchObject({ 1: 'cover,artist,group,language', 2: 'cover,artist,group,language' })
    expect(await lib.startRefresh({ options: ['cover'] })).toBe(2)
    await idle()
    expect(await lib.getBook(1)).toMatchObject({ title: 'Book 1', fetch_status: 'ok', cover_rev: 2 })
    expect(await overview()).toMatchObject({ missing: { 1: 'artist,group,language' }, last: { cover: { n: 2, changed: 2 } } })
    for (const k of [...h.files.keys()]) h.files.delete(k)
    expect((await overview()).missing[1]).toBe('artist,group,language')
  })

  it('更新書籍資料：全部也補缺少的封面；封面與標籤一起勾時各自計算', async () => {
    await save(1, 2)
    h.files.delete(`DATA:${(await lib.getBook(1)).cover_path}`)
    await lib.startRefresh({ options: ['all'] })
    await idle()
    expect(await lib.getBook(1)).toMatchObject({ cover_rev: 2, fetch_status: 'ok' })
    expect((await lib.getBook(2)).cover_rev).toBe(1)
    h.files.delete(`DATA:${(await lib.getBook(1)).cover_path}`)
    h.details.set(1, { ...detail(1), tags: [{ type: 'language', name: 'x' }] })
    await lib.startRefresh({ options: ['cover', 'language'] })
    await idle()
    expect((await overview()).last).toEqual({ all: { n: 2, changed: 0 }, cover: { n: 1, changed: 1 }, language: { n: 2, changed: 1 } })
  })

  it('更新書籍資料：多選只更新選取的書（含找不到的），不計入各選項的結果', async () => {
    await save(1, 2, 4)
    await lib.quickAdd(3)
    await idle()
    for (const id of [1, 2, 3]) h.details.set(id, { ...detail(id, ['new']), title: { pretty: `New ${id}`, english: '', japanese: '' } })
    expect(await lib.startRefresh({ ids: [1, 3, 4, 99] })).toBe(3)
    expect(await lib.startRefresh({ ids: [] })).toBe(0)
    await idle()
    expect(await lib.getBook(1)).toMatchObject({ title: 'New 1', cover_rev: 1, fetch_status: 'ok' })
    expect(await lib.getBook(2)).toMatchObject({ title: 'Book 2' })
    expect(await lib.getBook(3)).toMatchObject({ title: 'New 3', cover_rev: 1, fetch_status: 'ok' })
    expect((await overview()).last).toEqual({})
  })

  it('更新書籍資料：停止時還沒做的恢復原狀；等著補書名的新書不受影響', async () => {
    await save(1, 2, 3)
    h.db.exec("UPDATE books SET cover_path = NULL, fetch_status = 'not_found' WHERE gallery_id = 2; UPDATE books SET fetch_status = 'info_pending' WHERE gallery_id = 3")
    lib.stopQueue()
    await lib.quickAdd(5)
    lib.stopQueue()
    h.db.exec(`UPDATE books SET fetch_status = 'meta_pending' WHERE gallery_id = 5;
      INSERT INTO refresh_items(gallery_id, prev_status) VALUES (1, 'ok'), (2, 'not_found');
      UPDATE books SET fetch_status = 'info_pending' WHERE gallery_id IN (1, 2)`)
    await lib.refreshPendingCount()
    expect([lib.pendingCount.value, lib.infoPendingCount.value]).toEqual([4, 3])
    await lib.stopRefresh()
    expect(h.db.prepare('SELECT fetch_status AS s FROM books ORDER BY gallery_id').all().map((r) => r.s)).toEqual(['ok', 'not_found', 'ok', 'meta_pending'])
    expect([lib.pendingCount.value, lib.infoPendingCount.value]).toEqual([1, 0])
    await lib.runQueue()
  })

  it('標籤選項跟著資料變動更新（新增、刪除、重新載入、翻譯開關）', async () => {
    h.details.set(1, detail(1, ['a', 'b'])).set(2, detail(2, ['b']))
    await lib.quickAdd(1)
    await lib.quickAdd(2)
    await idle()
    expect(await names()).toEqual(['a:1', 'b:2'])
    h.details.set(2, detail(2, ['c']))
    await lib.refreshBook(2)
    await idle()
    expect(await names()).toEqual(['a:1', 'b:1', 'c:1'])
    await lib.deleteBooks([1])
    expect(await names()).toEqual(['c:1'])
    expect(covers()).toHaveLength(1)
    h.db.exec("INSERT INTO tag_translations VALUES ('tag','c','丙cn','丙tw')")
    expect((await lib.listTagOptions('zh-TW'))[0].label).toBeNull()
    await lib.setSetting('tag_translate', '1')
    expect((await lib.listTagOptions('zh-TW'))[0].label).toBe('丙tw')
    expect((await lib.listTagOptions('zh-CN'))[0].label).toBe('丙cn')
    expect((await lib.listTagOptions('en'))[0].label).toBeNull()
  })

  it('一次刪很多本（超過 SQLite 參數上限的本數）：封面檔與關聯都清掉', async () => {
    const ids = Array.from({ length: 1200 }, (_, i) => i + 1)
    h.db.exec('BEGIN')
    for (const id of ids) {
      h.db.prepare("INSERT INTO books(gallery_id, cover_path, fetch_status, added_at) VALUES (?, ?, 'ok', 1)").run(id, `covers/${id}.jpg`)
      h.files.set(`DATA:covers/${id}.jpg`, 'x')
    }
    h.db.exec('COMMIT')
    await lib.deleteBooks(ids.slice(0, 1100))
    expect(one('SELECT COUNT(*) AS n FROM books').n).toBe(100)
    expect(covers()).toHaveLength(100)
  })

  it('最近加入：順序、筆數與所在資料夾（依資料夾順序）', async () => {
    const { unread, fav } = await lib.getSystemFolderIds()
    const f = await lib.createFolder('F')
    for (let i = 1; i <= 12; i++) await lib.quickAdd(i, i === 12 ? [f, fav, unread] : [])
    const r = await lib.listRecentBooks(10)
    expect(r.map((b) => b.gallery_id)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3])
    expect(r[0].folders.map((x) => x.kind)).toEqual(['unread', 'fav', 'user'])
    expect(r[0].folders[2].name).toBe('F')
    expect(r[1].folders).toEqual([])
  })

  it('CSV 匯出再匯入到空的資料庫：書、備註、資料夾、分隔線與系統資料夾都還原', async () => {
    const { unread } = await lib.getSystemFolderIds()
    const f = await lib.createFolder('F')
    await lib.createSeparator('S')
    await lib.createFolder('G')
    await lib.quickAdd(1, [f, unread])
    await lib.setNote(1, 'note')
    await idle()
    await lib.exportCsv()
    const csv = [...h.files].find(([k]) => k.startsWith('CACHE:export/'))[1]
    h.db = new sqlite.DatabaseSync(':memory:')
    await boot()
    const res = await lib.previewCsvImport(new Blob([csv]))
    expect(res.ok).toHaveLength(1)
    await lib.commitCsvImport(res.ok, res.meta)
    expect((await lib.listFolderItems()).map((x) => (x.kind && x.kind !== 'user' ? x.kind : x.name))).toEqual(['unread', 'fav', 'F', 'S', 'G'])
    expect((await lib.getBook(1)).note).toBe('note')
    expect((await lib.getBookFolders(1)).map((x) => x.kind)).toEqual(['unread', 'user'])
  })

  it('完整備份：名稱含 | 的資料夾與個人設定都還原；用它更新資料夾時不套用設定', async () => {
    const f = await lib.createFolder('a|b')
    await lib.quickAdd(1, [f])
    await idle()
    await lib.setSetting('theme_color', '#3f51b5')
    await lib.setSetting('mama_mode', '1')
    await lib.setSetting('bg_sync', '1')
    await lib.exportCsv()
    const csv = [...h.files].find(([k]) => k.startsWith('CACHE:export/'))[1]
    h.db = new sqlite.DatabaseSync(':memory:')
    await boot()
    Object.assign(lib.settings, { theme_color: '#ed2553', mama_mode: '0', bg_sync: '0' })
    let res = await lib.previewCsvImport(new Blob([csv]))
    await lib.commitCsvImport(res.ok, res.meta)
    expect((await lib.getBookFolders(1)).map((x) => x.name)).toEqual(['a|b'])
    expect(lib.settings).toMatchObject({ theme_color: '#3f51b5', mama_mode: '1', bg_sync: '0' })
    expect(h.db.prepare("SELECT value FROM settings WHERE key = 'theme_color'").get().value).toBe('#3f51b5')
    // 本機有名稱含 | 的資料夾，仍可用完整備份更新資料夾
    await idle()
    await lib.removeBooksFromFolder([1], (await lib.listFolders()).find((x) => x.name === 'a|b').id)
    await lib.setSetting('mama_mode', '0')
    res = await lib.previewCsvImport(new Blob([csv]))
    expect(res.updateBlocked).toBeNull()
    expect(res.changes).toHaveLength(1)
    await lib.commitCsvImport(res.ok, res.meta, res.update)
    expect((await lib.getBookFolders(1)).map((x) => x.name)).toEqual(['a|b'])
    expect(lib.settings.mama_mode).toBe('0')
  })

  it('最近看過：成功開網頁才記錄、每本一筆、可全部清除；刪除書時一起刪；關閉就不記', async () => {
    const ids = async () => (await lib.listReadBooks()).map((b) => b.gallery_id)
    const f = await lib.createFolder('F')
    for (const id of [1, 2, 3]) await lib.quickAdd(id, [f])
    await idle()
    await lib.setSetting('open_mode', 'custom_tab')
    const clock = vi.spyOn(Date, 'now')
    let now = 1_800_000_000_000
    const open = (id) => {
      clock.mockReturnValue((now += 1000))
      return lib.openBookPage(id)
    }
    try {
      for (const id of [1, 2, 3, 1, 99]) await open(id) // 99 不在收藏裡
      expect(await ids()).toEqual([1, 3, 2])
      expect((await lib.listReadBooks())[0]).toMatchObject({ read_at: 1_800_000_004_000, folders: [{ kind: 'user', name: 'F' }] })
      h.openFails = true
      await expect(open(2)).rejects.toBeTruthy()
      h.openFails = false
      expect(await ids()).toEqual([1, 3, 2])
      await lib.setSetting('read_history', '0')
      await open(2)
      expect(await ids()).toEqual([1, 3, 2])
    } finally {
      h.openFails = false
      clock.mockRestore()
    }
    await lib.deleteBooks([3])
    expect(one('SELECT count(*) AS n FROM book_reads').n).toBe(2)
    await lib.clearReadHistory()
    expect(await ids()).toEqual([])
    expect((await lib.listRecentBooks()).map((b) => b.gallery_id).sort()).toEqual([1, 2])
  })

  it('新版本提醒：查到較新的版本才提醒；每天一次；關掉或測試版不查', async () => {
    const fetchLatestVersion = (h.latestVersion = vi.fn(async () => '0.5.11'))
    lib.updateState.current = '0.5.10'
    expect(lib.newVersion.value).toBe('')
    lib.maybeCheckUpdate()
    await vi.waitFor(() => expect(lib.newVersion.value).toBe('0.5.11'))
    await vi.waitFor(() => expect(lib.updateState.running).toBe(false))
    lib.maybeCheckUpdate()
    expect(fetchLatestVersion).toHaveBeenCalledTimes(1)
    await lib.setSetting('update_check', '0')
    expect(lib.newVersion.value).toBe('')
    await lib.setSetting('update_checked_at', '0')
    lib.maybeCheckUpdate()
    await lib.setSetting('update_check', '1')
    lib.updateState.current = '0.5.11' // 更新後提醒自動消失
    expect(lib.newVersion.value).toBe('')
    lib.updateState.current = '0.4.0-dev.3'
    lib.maybeCheckUpdate()
    expect(fetchLatestVersion).toHaveBeenCalledTimes(1)
    fetchLatestVersion.mockResolvedValue('')
    await expect(lib.checkUpdate()).rejects.toMatchObject({ code: 'UPDATE_FAILED' })
  })

  it('快速分享收件匣：新書寫入（保留分享時間），已收藏的不動，全部 ack', async () => {
    await lib.quickAdd(1)
    h.inbox = [{ id: 1, at: 5000 }, { id: 2, at: 7000 }]
    expect(await lib.drainQuickShares()).toBe(1)
    expect((await lib.getBook(2)).added_at).toBe(7)
    expect((await lib.getBookFolders(2)).map((x) => x.kind)).toEqual(['unread'])
    expect(h.acked).toEqual([1, 2])
  })

  describe('用 CSV 更新已收藏書籍的資料夾', () => {
    let a, b, sys
    const foldersOf = async (id) => (await lib.getBookFolders(id)).map((f) => (f.kind === 'user' ? f.name : f.kind))
    const importCsv = async (lines, update = true) => {
      const res = await lib.previewCsvImport(new Blob([lines.join('\n')]))
      return { res, ...(await lib.commitCsvImport(res.ok, res.meta, update ? res.update : null)) }
    }
    beforeEach(async () => {
      sys = await lib.getSystemFolderIds()
      a = await lib.createFolder('A')
      b = await lib.createFolder('B')
      await lib.quickAdd(1, [a, sys.unread])
      await lib.quickAdd(2, [a, sys.fav])
      await lib.quickAdd(3, [b])
      await lib.quickAdd(4, [b])
      await lib.setNote(1, 'keep')
      await idle()
    })
    const CSV = ['gallery_id,folders,note', '1,B|新的,changed', '2,,', '3,B,', '9,另一個,']

    it('取代使用者資料夾並建立新資料夾；未讀、典藏、備註與沒列到的書不動', async () => {
      const { res, updated } = await importCsv(CSV)
      expect(res.changes.map((c) => c.gallery_id)).toEqual([1, 2]) // 3 相同，不算變動
      expect(res.newFolders).toEqual(['另一個', '新的'])
      expect(updated).toBe(2)
      expect(await foldersOf(1)).toEqual(['unread', 'B', '新的'])
      expect(await foldersOf(2)).toEqual(['fav'])
      expect(await foldersOf(3)).toEqual(['B'])
      expect(await foldersOf(4)).toEqual(['B'])
      expect(await foldersOf(9)).toEqual(['unread', '另一個'])
      expect((await lib.getBook(1)).note).toBe('keep')
      expect((await lib.folderCounts()).uncat).toBe(1)
    })

    it('只加新書：已收藏的書不變，也沒有還原檔', async () => {
      await importCsv(CSV, false)
      expect(await foldersOf(1)).toEqual(['unread', 'A'])
      expect(await lib.folderUndoInfo()).toBeNull()
    })

    it('還原：回到更新前（含順序、改過名與被刪掉的資料夾），移除那次新建的空資料夾，新書保留', async () => {
      await importCsv(['gallery_id,folders', '#folder,新的', '#folder,B', '#separator,S', ...CSV.slice(1).map((l) => l.replace(/,[^,]*$/, ''))])
      expect(await lib.folderUndoInfo()).toMatchObject({ count: 2 })
      expect((await lib.listFolderItems()).slice(2).map((x) => x.name)).toEqual(['新的', 'B', 'S', 'A', '另一個'])
      await lib.deleteEmptyFolders((await lib.listEmptyFolders()).map((f) => f.id)) // A 已經空了
      await lib.renameFolder(b, 'B2')
      expect(await lib.undoFolderUpdate()).toBe(2)
      expect(await foldersOf(1)).toEqual(['unread', 'A'])
      expect(await foldersOf(2)).toEqual(['fav', 'A'])
      expect((await lib.listFolderItems()).slice(2).map((x) => x.name)).toEqual(['A', 'B2', '另一個'])
      expect(await foldersOf(9)).toEqual(['unread', '另一個'])
      expect(await lib.folderUndoInfo()).toBeNull()
    })

    it('同一個檔案再匯入一次：沒有變動，也不會蓋掉還原檔', async () => {
      await importCsv(CSV)
      const { res, updated } = await importCsv(CSV)
      expect([res.changes, res.newFolders, updated]).toEqual([[], [], 0])
      await lib.undoFolderUpdate()
      expect(await foldersOf(1)).toEqual(['unread', 'A'])
    })

    it('還原檔存不了就不更新；寫入資料庫失敗時整批取消、還原檔恢復原狀', async () => {
      h.writeError = 'ENOSPC'
      await expect(importCsv(CSV)).rejects.toMatchObject({ code: 'STORAGE_FULL' })
      h.writeError = ''
      expect(await foldersOf(1)).toEqual(['unread', 'A'])
      h.db.exec("CREATE TRIGGER boom BEFORE INSERT ON book_folders WHEN NEW.gallery_id = 1 BEGIN SELECT RAISE(ABORT, 'boom'); END")
      await expect(importCsv(CSV)).rejects.toMatchObject({ code: 'DB_FAILED' })
      expect(await foldersOf(1)).toEqual(['unread', 'A'])
      expect(await foldersOf(2)).toEqual(['fav', 'A'])
      expect((await lib.listFolders()).map((f) => f.name)).not.toContain('新的')
      expect(await lib.folderUndoInfo()).toBeNull()
    })

    it('不能更新的情況：沒有 folders 欄、本機資料夾名稱含 |', async () => {
      const preview = (text) => lib.previewCsvImport(new Blob([text]))
      expect((await preview('gallery_id,note\n1,x')).updateBlocked).toBe('no_folders')
      await lib.createFolder('x|y')
      expect(await preview('gallery_id,folders\n1,B')).toMatchObject({ updateBlocked: 'pipe', changes: [] })
      expect((await preview('gallery_id,folders\n99,B')).updateBlocked).toBeNull()
      await expect(lib.exportOrganizeCsv()).rejects.toMatchObject({ code: 'FOLDER_NAME_PIPE' })
    })

    it('整理用匯出：有書名與標籤，直接匯回沒有變動', async () => {
      h.details.set(1, { ...detail(1, ['t1', 't2']), tags: [{ type: 'artist', name: 'x' }, { type: 'tag', name: 't1' }] })
      await lib.refreshBook(1)
      await idle()
      expect(await lib.exportOrganizeCsv()).toBe(4)
      const csv = [...h.files].find(([k]) => k.includes('nh-shelfie-organize-'))[1]
      expect(csv).toContain('1,A,[EN] Book 1,本 1,x,,t1')
      expect((await importCsv([csv])).res.changes).toEqual([])
      expect(lib.settings.last_export_at).toBe('')
    })

    it('清除空資料夾：只刪沒有書的自建資料夾，確認期間放了書的不刪', async () => {
      const c = await lib.createFolder('C')
      const d = await lib.createFolder('D')
      const list = await lib.listEmptyFolders()
      expect(list.map((f) => f.name)).toEqual(['C', 'D'])
      await lib.addBooksToFolders([4], [d])
      await lib.deleteEmptyFolders([c, d, sys.unread, a])
      expect((await lib.listFolders()).map((f) => f.name).slice(2)).toEqual(['A', 'B', 'D'])
      expect(await lib.getSystemFolderIds()).toEqual(sys)
    })
  })

  it('資料夾：重複名稱擋下、重排、刪除只刪關聯', async () => {
    const a = await lib.createFolder('A')
    const b = await lib.createFolder('B')
    await expect(lib.createFolder('A')).rejects.toMatchObject({ code: 'FOLDER_NAME_DUP' })
    await lib.reorderFolderItems([`f:${b}`, `f:${a}`])
    expect((await lib.listFolders()).map((x) => x.name).slice(2)).toEqual(['B', 'A'])
    await lib.quickAdd(1, [a])
    await lib.deleteFolder(a)
    expect(await lib.getBook(1)).not.toBeNull()
    expect((await lib.folderCounts()).uncat).toBe(1)
  })

  it('啟動時刪掉孤兒封面、保留有對應紀錄的', async () => {
    h.details.set(1, detail(1))
    await lib.quickAdd(1)
    await idle()
    const kept = covers()
    h.files.set('DATA:covers/999.jpg', 'x')
    await boot()
    await vi.waitFor(() => expect(covers()).toEqual(kept))
  })

  it('清孤兒封面不擋啟動；清完之前不會搬進新封面（避免誤刪）', async () => {
    h.details.set(1, detail(1))
    h.files.set('DATA:covers/999.jpg', 'x')
    let open
    h.readdirGate = new Promise((r) => (open = r))
    await boot() // readdir 還卡著，啟動照樣完成
    await lib.quickAdd(1)
    await vi.waitFor(async () => expect((await lib.getBook(1)).fetch_status).toBe('cover_pending'))
    await new Promise((r) => setTimeout(r, 50))
    expect(covers()).toEqual(['DATA:covers/999.jpg'])
    open()
    await idle()
    expect(covers()).toEqual([`DATA:${(await lib.getBook(1)).cover_path}`])
  })

  it('書籍展示頁的資料：7 種標籤、翻譯、頁數、資料夾；篩選清單不含原作與語言', async () => {
    const types = ['tag', 'artist', 'group', 'character', 'parody', 'category', 'language']
    h.details.set(1, { ...detail(1), num_pages: 24, tags: types.map((type) => ({ type, name: `x ${type}` })) })
    h.db.exec("INSERT INTO tag_translations VALUES ('tag','x tag','標cn','標tw')")
    const f = await lib.createFolder('F')
    await lib.quickAdd(1, [f])
    await idle()
    const d = await lib.getBookDetail(1, 'zh-TW')
    expect(d.book).toMatchObject({ gallery_id: 1, title_en: '[EN] Book 1', title_ja: '本 1', fetch_status: 'ok' })
    expect(d.numPages).toBe(24)
    expect(d.folders.map((x) => x.name)).toEqual(['F'])
    expect(d.tags.map((x) => x.type).sort()).toEqual([...types].sort())
    expect(d.tags.every((x) => x.label === null)).toBe(true)
    await lib.setSetting('tag_translate', '1')
    expect((await lib.getBookDetail(1, 'zh-TW')).tags.filter((x) => x.label)).toMatchObject([{ type: 'tag', label: '標tw' }])
    const options = await lib.listTagOptions('en')
    expect(options.map((o) => o.type).sort()).toEqual(['artist', 'category', 'character', 'group', 'tag'])
    const character = options.find((o) => o.type === 'character')
    expect((await lib.listBooks({ folders: ['all'], tagIds: [character.id] }, 'added_desc')).map((b) => b.gallery_id)).toEqual([1])
  })

  it('書籍展示頁：還沒抓到資料的書也能開，不存在的回傳 null', async () => {
    await lib.quickAdd(9)
    expect(await lib.getBookDetail(9, 'en')).toMatchObject({ book: { gallery_id: 9 }, tags: [], numPages: null })
    expect(await lib.getBookDetail(10, 'en')).toBe(null)
  })

  describe('合集', () => {
    const list = async (folders, mode, folderMode) => (await lib.listBooks({ folders, folderMode }, mode)).map((b) => b.gallery_id)
    beforeEach(async () => {
      for (const id of [1, 2, 3, 4]) await lib.quickAdd(id)
      await idle()
    })

    it('集數排序、重排、移出，未分類不受影響；刪書與刪合集會清掉關聯', async () => {
      const f = await lib.createFolder('同名')
      const c = await lib.createCollection('同名', [3, 1])
      await lib.addBooksToFolders([2, 1], [c, f])
      expect(await list([c], 'position')).toEqual([3, 1, 2])
      expect(await lib.folderCounts()).toMatchObject({ uncat: 2, byFolder: { [f]: 2, [c]: 3 } })
      await lib.reorderCollection(c, [2, 3])
      expect(await list([c], 'position')).toEqual([2, 3, 1])
      expect(await lib.getBookCollections(3)).toEqual([{ id: c, name: '同名', index: 2, total: 3, prev: 2, next: 1 }])
      expect((await lib.getBookDetail(3, 'en')).collections).toHaveLength(1)
      await lib.removeBooksFromFolder([3], c)
      await lib.deleteBooks([2])
      expect(await list([c], 'position')).toEqual([1])
      expect((await lib.getBookFolders(1)).some((x) => x.id === f)).toBe(true)
      await lib.deleteCollection(c)
      expect(one('SELECT COUNT(*) AS n FROM collection_books').n).toBe(0)
      expect(await lib.getBook(1)).toBeTruthy()
    })

    it('新增頁與直接收藏可以選合集；最近加入會列出；完整備份還原直接收藏的合集', async () => {
      const c = await lib.createCollection('A', [1])
      expect(await lib.quickAdd(9, [c])).toMatchObject({ kind: 'new' })
      expect(await lib.quickAdd(9, [c])).toMatchObject({ kind: 'already', originalFolders: [{ kind: 'collection', name: 'A' }] })
      expect(await lib.quickAdd(2, [c])).toMatchObject({ kind: 'addFolders' })
      expect(await list([c], 'position')).toEqual([1, 9, 2])
      expect((await lib.listRecentBooks()).find((b) => b.gallery_id === 9).folders).toEqual([{ kind: 'collection', name: 'A' }])
      await lib.setShareAutoFolders([c, c])
      expect(lib.settings.share_auto_folders).toBe(JSON.stringify([c]))
      await idle()
      await lib.exportCsv()
      const csv = [...h.files].find(([k]) => /export\/nh-shelfie-\d/.test(k))[1]
      expect(csv).toContain('#setting,share_auto_collections,A')
      h.db = new sqlite.DatabaseSync(':memory:')
      await boot()
      const res = await lib.previewCsvImport(new File([csv], 'x.csv'))
      await lib.commitCsvImport(res.ok, res.meta)
      expect(lib.settings.share_auto_folders).toBe(JSON.stringify([(await lib.listCollections())[0].id]))
    })

    it('多選「移除未讀」：只移出未讀，回傳實際移出的本數', async () => {
      const { unread, fav } = await lib.getSystemFolderIds()
      await lib.addBooksToFolders([1, 2], [unread, fav])
      expect(await lib.removeFromUnread([1, 2, 3])).toBe(2)
      expect(await list([unread])).toEqual([])
      expect((await list([fav])).sort()).toEqual([1, 2])
      expect(await lib.removeFromUnread([1, 3])).toBe(0)
    })

    it('三種篩選方式，可和資料夾混用', async () => {
      const f = await lib.createFolder('F')
      const a = await lib.createCollection('A', [1, 2])
      const b = await lib.createCollection('B', [2, 3])
      await lib.addBooksToFolders([2, 4], [f])
      expect(await list([a, b], 'id_asc', 'any')).toEqual([1, 2, 3])
      expect(await list([a, b], 'id_asc', 'all')).toEqual([2])
      expect(await list([a, f], 'id_asc', 'any')).toEqual([1, 2, 4])
      expect(await list([a, f], 'id_asc', 'all')).toEqual([2])
      expect(await list([a], 'id_asc', 'exclude')).toEqual([3, 4])
      expect(await list([a, f], 'id_asc', 'exclude')).toEqual([3])
    })

    it('名稱規則；空合集列入「清除空資料夾」', async () => {
      const a = await lib.createCollection(' A ')
      const b = await lib.createCollection('B', [1])
      await expect(lib.createCollection('A')).rejects.toMatchObject({ code: 'COLLECTION_NAME_DUP' })
      await expect(lib.renameCollection(b, 'A')).rejects.toMatchObject({ code: 'COLLECTION_NAME_DUP' })
      await expect(lib.createCollection(' ')).rejects.toMatchObject({ code: 'COLLECTION_NAME_INVALID' })
      await lib.renameCollection(b, 'B')
      expect(await lib.listEmptyFolders()).toMatchObject([{ id: a, name: 'A', kind: 'collection' }])
      await lib.deleteEmptyFolders([a, b])
      expect((await lib.listCollections()).map((c) => c.name)).toEqual(['B'])
    })

    it('完整備份還原合集與集數；重複匯入結果相同；更新資料夾時不動合集', async () => {
      await lib.createCollection('A, "1"', [3, 1, 2])
      await lib.createCollection('空')
      await lib.exportCsv()
      const csv = [...h.files].find(([k]) => /export\/nh-shelfie-\d/.test(k))[1]
      const file = () => new File([csv], 'x.csv')
      h.db = new sqlite.DatabaseSync(':memory:')
      await boot()
      for (let i = 0; i < 2; i++) {
        const res = await lib.previewCsvImport(file())
        await lib.commitCsvImport(res.ok, res.meta)
        expect((await lib.listCollections()).map((c) => [c.name, c.n])).toEqual([['A, "1"', 3], ['空', 0]])
        expect(await list([(await lib.listCollections())[0].id], 'position')).toEqual([3, 1, 2])
      }
      await lib.deleteCollection((await lib.listCollections())[1].id)
      const res = await lib.previewCsvImport(file())
      await lib.commitCsvImport(res.ok, res.meta, res.update)
      expect(await lib.listCollections()).toHaveLength(1)
    })

    it('建議：確認後才建立；按「不要」後不再出現，可以恢復', async () => {
      for (const [id, title] of [[1, 'Tale'], [2, 'Tale 2'], [3, 'Saga 1'], [4, 'Saga 2']]) {
        h.details.set(id, { ...detail(id), title: { pretty: title, english: title, japanese: '' }, tags: [{ type: 'artist', name: 'x' }] })
        await lib.refreshBook(id)
      }
      await idle()
      const { list: found } = await lib.findCollectionSuggestions()
      expect(found.map((s) => s.name)).toEqual(['Saga', 'Tale'])
      expect(await lib.listCollections()).toEqual([])
      expect(found[0].books[0]).toMatchObject({ fetch_status: 'ok', folders: [], languages: [] })
      expect(found[0].books[0].cover_path).toBeTruthy()
      await lib.dismissSuggestion(found[0].books.map((b) => b.gallery_id))
      await lib.createCollection('Tale', found[1].books.map((b) => b.gallery_id))
      expect(await lib.findCollectionSuggestions()).toMatchObject({ list: [] })
      await lib.restoreDismissedSuggestions()
      expect((await lib.findCollectionSuggestions()).list.map((s) => s.name)).toEqual(['Saga'])
    })

    it('建議：沒標作者的書依書名比對；標籤還沒讀到的不算', async () => {
      for (const [id, title] of [[1, 'Animal Park 1'], [2, 'Animal Park 2'], [3, 'Animal Park 3']]) {
        h.details.set(id, { ...detail(id), title: { pretty: title, english: title, japanese: '' }, tags: [{ type: 'language', name: 'chinese' }] })
        await lib.refreshBook(id)
      }
      await idle()
      h.db.prepare('DELETE FROM book_tags WHERE gallery_id = 3').run()
      const { list: found } = await lib.findCollectionSuggestions()
      expect(found.map((s) => [s.name, s.noAuthor, s.books.map((b) => b.gallery_id)])).toEqual([['Animal Park', true, [1, 2]]])
    })

    it('續集加入現有合集時依集數插入；v0.5.3 的「不要」記錄自動換成新格式', async () => {
      for (const [id, title] of [[1, 'Tale 1'], [2, 'Tale 2'], [3, 'Tale 3'], [4, 'Other']]) {
        h.details.set(id, { ...detail(id), title: { pretty: title, english: title, japanese: '' }, tags: [{ type: 'artist', name: 'x' }] })
        await lib.refreshBook(id)
      }
      await idle()
      h.db.prepare('INSERT INTO collection_dismissed VALUES (?)').run('a:x\ntale')
      expect(await lib.findCollectionSuggestions()).toEqual({ list: [], dismissed: true })
      expect(h.db.prepare('SELECT key FROM collection_dismissed ORDER BY key').all().map((r) => r.key)).toEqual(['b:1', 'b:2', 'b:3'])
      await lib.restoreDismissedSuggestions()
      const c = await lib.createCollection('T', [1, 3])
      const [s] = (await lib.findCollectionSuggestions()).list
      expect(s.target.id).toBe(c)
      await lib.addSuggestedBooks(c, s.books)
      expect(await list([c], 'position')).toEqual([1, 2, 3])
      expect((await lib.findCollectionSuggestions()).list).toEqual([])
    })

    it('從 v5 升級：書、資料夾、備註、標籤都保留', async () => {
      const f = await lib.createFolder('F')
      await lib.addBooksToFolders([1], [f])
      await lib.setNote(1, 'n')
      h.db.exec('DROP TABLE collection_dismissed; DROP TABLE collection_books; DROP TABLE collections; DROP TABLE book_reads; DROP TABLE refresh_items; DROP TABLE refresh_stats; PRAGMA user_version = 5')
      await boot()
      expect(one('PRAGMA user_version').user_version).toBe(8)
      expect(await lib.getBook(1)).toMatchObject({ note: 'n' })
      expect((await lib.getBookFolders(1)).some((x) => x.id === f)).toBe(true)
      expect(await lib.listCollections()).toEqual([])
      expect((await lib.folderCounts()).all).toBe(4)
    })
  })

  it('標籤選項有快取：標籤沒變動時不重查，換語言或變動後重查', async () => {
    h.details.set(1, detail(1, ['a']))
    await lib.quickAdd(1)
    await idle()
    const count = () => h.sql.filter((s) => s.includes('JOIN book_tags')).length
    const first = await lib.listTagOptions('en')
    const n = count()
    await lib.setNote(1, 'x')
    await lib.createFolder('F')
    expect(await lib.listTagOptions('en')).toBe(first)
    expect(count()).toBe(n)
    await lib.setSetting('tag_translate', '1')
    await lib.listTagOptions('ja')
    expect(count()).toBe(n + 1)
  })
})
