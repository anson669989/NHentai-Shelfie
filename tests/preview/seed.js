// 預覽用的假資料：一般情況＋排版的極端情況（超長書名、沒有書名、很多標籤、很多資料夾）。
export function seed(db) {
  const run = (sql, ...v) => db.prepare(sql).run(...v)
  db.exec('BEGIN')
  for (let i = 1; i <= 40; i++) {
    const name = i === 1 || i === 20 ? '三十個字的資料夾名稱'.repeat(3).slice(i === 1 ? 0 : 1) : i === 2 ? 'W'.repeat(30) : `資料夾 ${i}`
    run('INSERT INTO folders(name, sort_order, created_at) VALUES (?, ?, 0)', name, i)
  }
  // 第 16 個以後的資料夾沒有書（測「清除空資料夾」的長名單）
  run("INSERT INTO folder_separators(name, sort_order, created_at) VALUES ('分隔線', 3, 0)")
  const types = ['tag', 'tag', 'tag', 'artist', 'group', 'character', 'parody', 'language', 'category']
  for (let i = 1; i <= 900; i++) run('INSERT INTO tags(id, type, name) VALUES (?, ?, ?)', i, types[i % 9], `sample name ${i}`)
  for (let i = 1; i <= 1200; i++) {
    const title = i === 1200 ? 'LongTitleWithoutSpaces'.repeat(12) : i === 1199 ? '' : i === 1198 ? '很長的書名'.repeat(30) : `Sample title ${i}`
    const status = i === 1199 ? 'not_found' : 'no_cover'
    run('INSERT INTO books(gallery_id, title, title_ja, title_en, note, fetch_status, added_at) VALUES (?,?,?,?,?,?,?)',
      i, title, title, title, i === 1200 ? '很長的備註'.repeat(20) : null, status, 1_700_000_000 + i)
    const n = i === 1200 ? 80 : 12
    for (let k = 0; k < n; k++) run('INSERT OR IGNORE INTO book_tags VALUES (?, ?)', i, 1 + ((i * 7 + k * 31) % 900))
    if (i === 1200) for (let f = 3; f <= 17; f++) run('INSERT INTO book_folders VALUES (?, ?)', i, f)
    else if (i % 3) run('INSERT INTO book_folders VALUES (?, ?)', i, 3 + (i % 8))
  }
  run("INSERT INTO settings VALUES ('tags_backfilled', '1')")
  db.exec('COMMIT')
}
