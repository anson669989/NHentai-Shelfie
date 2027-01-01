// SQLite 存取（@capacitor-community/sqlite）。所有查詢一律參數化。
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'

const DB_NAME = 'nhcollection'
let sqlite = null
let conn = null

// 以 PRAGMA user_version 記 schema 版本，逐版遷移。
// 新增版本時在陣列尾端加一個元素即可；不要改動已發佈的舊版本。
const MIGRATIONS = [
  // v1：路線 A
  `
  CREATE TABLE IF NOT EXISTS books (
    gallery_id   INTEGER PRIMARY KEY,
    media_id     TEXT,
    title        TEXT NOT NULL DEFAULT '',
    title_ja     TEXT NOT NULL DEFAULT '',
    cover_path   TEXT,
    cover_ext    TEXT,
    cover_rev    INTEGER NOT NULL DEFAULT 0,
    note         TEXT,
    fetch_status TEXT NOT NULL DEFAULT 'ok',
    added_at     INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS book_raw (
    gallery_id INTEGER PRIMARY KEY REFERENCES books(gallery_id) ON DELETE CASCADE,
    raw_json   TEXT NOT NULL,
    raw_format TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS folders (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    sort_mode  TEXT NOT NULL DEFAULT 'added_desc',
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS book_folders (
    gallery_id INTEGER NOT NULL REFERENCES books(gallery_id) ON DELETE CASCADE,
    folder_id  INTEGER NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
    PRIMARY KEY (gallery_id, folder_id)
  );
  CREATE INDEX IF NOT EXISTS idx_book_folders_folder ON book_folders(folder_id);
  CREATE INDEX IF NOT EXISTS idx_books_status ON books(fetch_status);
  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT
  );
  CREATE TABLE IF NOT EXISTS fetch_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    at          INTEGER NOT NULL,
    gallery_id  INTEGER,
    kind        TEXT,
    http_status INTEGER,
    error_code  TEXT
  );
  `,
  // v2（任務 006「先存、後查」）：背景佇列的排隊順序 queue_seq（加入時的毫秒時間）。
  // fetch_status 新值：meta_pending（待補資料）→ cover_pending（有書名、待抓封面）→ ok；
  // 失敗：not_found（站上找不到）、meta_failed（資料讀不懂）、no_cover（封面失敗）。
  // 舊的 pending：已有 api-v2 原始資料就只差封面，否則先補資料。
  `
  ALTER TABLE books ADD COLUMN queue_seq INTEGER;
  UPDATE books SET queue_seq = added_at * 1000 WHERE fetch_status = 'pending';
  UPDATE books SET fetch_status = CASE
      WHEN EXISTS (SELECT 1 FROM book_raw r WHERE r.gallery_id = books.gallery_id AND r.raw_format = 'api-v2')
        THEN 'cover_pending'
      ELSE 'meta_pending'
    END
    WHERE fetch_status = 'pending';
  CREATE INDEX IF NOT EXISTS idx_books_queue ON books(fetch_status, queue_seq);
  `,
  // v3（任務 007 搜尋與標籤篩選）：tags／book_tags，books 補英文標題 title_en（文字搜尋用）。
  // 遷移只建表；舊資料由 library.js 啟動後從 book_raw 本地分批回填（不上網，完成後記 tags_backfilled）。
  `
  ALTER TABLE books ADD COLUMN title_en TEXT NOT NULL DEFAULT '';
  CREATE TABLE IF NOT EXISTS tags (
    id   INTEGER PRIMARY KEY,
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    UNIQUE (type, name)
  );
  CREATE TABLE IF NOT EXISTS book_tags (
    gallery_id INTEGER NOT NULL REFERENCES books(gallery_id) ON DELETE CASCADE,
    tag_id     INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (gallery_id, tag_id)
  );
  CREATE INDEX IF NOT EXISTS idx_book_tags_tag ON book_tags(tag_id);
  `,
  // v4（2026-11 更新）：系統資料夾、分隔線、標籤翻譯。
  // folders.kind：user（使用者資料夾，舊資料全是）／unread（未讀）／fav（典藏）。系統資料夾的 name 只是佔位字串，
  // 介面一律經 folderLabel() 顯示翻譯名稱；sort_order 為負數，固定排在使用者資料夾之前。
  // 第 2 句是保險：萬一已有同名資料夾，先改名避免 UNIQUE 衝突讓遷移失敗。
  // folder_separators：分隔線（獨立一張表，book_folders 的外鍵只指向 folders，所以分隔線不可能被拿來分類書），
  // 和使用者資料夾共用同一個 sort_order 序列。tag_translations：EhTagTranslation 的標籤翻譯（整批取代）。
  `
  ALTER TABLE folders ADD COLUMN kind TEXT NOT NULL DEFAULT 'user';
  UPDATE folders SET name = name || '_' WHERE name IN ('::nhs-unread::', '::nhs-fav::');
  INSERT INTO folders(name, sort_order, sort_mode, created_at, kind) VALUES ('::nhs-unread::', -2, 'added_desc', 0, 'unread');
  INSERT INTO folders(name, sort_order, sort_mode, created_at, kind) VALUES ('::nhs-fav::', -1, 'added_desc', 0, 'fav');
  CREATE TABLE IF NOT EXISTS folder_separators (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tag_translations (
    type  TEXT NOT NULL,
    name  TEXT NOT NULL,
    zh_cn TEXT NOT NULL,
    zh_tw TEXT NOT NULL,
    PRIMARY KEY (type, name)
  );
  `,
  // v5（2026-11 更新，階段 F）：日文標籤翻譯（EhPanda Tag Database 的 ja.json）。
  // 另開一張表、不在 tag_translations 加欄位：兩種語言的來源、版本、更新時間都不同，且各自整批取代
  // （放同一張表的話更新中文會把日文一起刪掉；zh_cn／zh_tw 又是 NOT NULL，只有日文的項目存不進去）。
  `
  CREATE TABLE IF NOT EXISTS tag_translations_ja (
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    ja   TEXT NOT NULL,
    PRIMARY KEY (type, name)
  );
  `,
  // v6（2026-12 更新）：合集。和 folders 分開：名稱可以和資料夾相同，也不影響「未分類」、CSV 更新與快速分享。
  // position：集數順序（由小到大，不一定連續）。collection_dismissed：按過「不要」的書 'b:<gallery_id>'
  // （v0.5.3 存的是整套的 key，library.js 的 findCollectionSuggestions 會換成新格式）。
  `
  CREATE TABLE IF NOT EXISTS collections (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS collection_books (
    collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    gallery_id    INTEGER NOT NULL REFERENCES books(gallery_id) ON DELETE CASCADE,
    position      INTEGER NOT NULL,
    PRIMARY KEY (collection_id, gallery_id)
  );
  CREATE INDEX IF NOT EXISTS idx_collection_books_book ON collection_books(gallery_id);
  CREATE TABLE IF NOT EXISTS collection_dismissed (
    key TEXT PRIMARY KEY
  );
  `,
  // v7（2027-01）：最近看過。每本只留最後一次按「開啟網頁」的時間（毫秒）；刪除書時跟著刪。
  `
  CREATE TABLE IF NOT EXISTS book_reads (
    gallery_id INTEGER PRIMARY KEY REFERENCES books(gallery_id) ON DELETE CASCADE,
    read_at    INTEGER NOT NULL
  );
  `,
  // v8（2027-01）：更新書籍資料。refresh_items：這次更新還沒做完的書（prev_status：停止時還原用；options：算在哪些選項，
  // 逗號分隔，多選更新為空字串；need_cover：有書名資料後還要抓封面）。refresh_stats：每個選項最近一次更新的結果。
  `
  CREATE TABLE IF NOT EXISTS refresh_items (
    gallery_id  INTEGER PRIMARY KEY REFERENCES books(gallery_id) ON DELETE CASCADE,
    prev_status TEXT NOT NULL,
    options     TEXT NOT NULL DEFAULT '',
    need_cover  INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS refresh_stats (
    option  TEXT PRIMARY KEY,
    n       INTEGER NOT NULL DEFAULT 0,
    changed INTEGER NOT NULL DEFAULT 0
  );
  `,
]

export async function initDb() {
  if (conn) return conn
  sqlite = new SQLiteConnection(CapacitorSQLite)
  await sqlite.checkConnectionsConsistency().catch(() => {})
  const exists = (await sqlite.isConnection(DB_NAME, false)).result
  conn = exists
    ? await sqlite.retrieveConnection(DB_NAME, false)
    : await sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false)
  await conn.open()
  await conn.execute('PRAGMA foreign_keys = ON;', false)
  await migrate()
  return conn
}

async function migrate() {
  const cur = Number((await query('PRAGMA user_version'))[0]?.user_version || 0)
  if (cur >= MIGRATIONS.length) return
  if (cur > 0) {
    // 已有資料時，遷移前先備份資料庫檔
    await backupDatabase(cur).catch((e) => console.warn('backup failed', e))
  }
  for (let v = cur; v < MIGRATIONS.length; v++) {
    await conn.execute(MIGRATIONS[v], true)
    await conn.execute(`PRAGMA user_version = ${v + 1};`, false)
  }
}

async function backupDatabase(version) {
  // 以 SQLite 內建 VACUUM INTO 複製一份到資料庫所在目錄（App 私有目錄，不需額外權限）
  const main = (await query('PRAGMA database_list')).find((r) => r.name === 'main')
  if (!main?.file) return
  const dir = main.file.replace(/[^/]+$/, '')
  const target = `${dir}nhcollection-backup-v${Number(version)}.db`.replace(/'/g, "''")
  await conn.execute(`VACUUM INTO '${target}';`, false)
}

export async function query(sql, values = []) {
  const res = await conn.query(sql, values)
  return res.values || []
}

export async function run(sql, values = []) {
  const res = await conn.run(sql, values, true)
  return res.changes || {}
}

/**
 * 在單一交易內執行多個語句；任一失敗整批回滾。
 * @param {{statement:string, values:any[]}[]} set
 */
export async function transaction(set) {
  if (!set.length) return
  await conn.executeSet(set, true)
}
