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
    const title = i === 1200 ? 'LongTitleWithoutSpaces'.repeat(12) : i === 1199 ? '' : i === 1198 ? '很長的書名'.repeat(30) : `Sample title ${i}x end`
    const status = i === 1199 ? 'not_found' : 'no_cover'
    run('INSERT INTO books(gallery_id, title, title_ja, title_en, note, fetch_status, added_at) VALUES (?,?,?,?,?,?,?)',
      i, title, title, title, i === 1200 ? '很長的備註'.repeat(20) : null, status, 1_700_000_000 + i)
    const n = i === 1200 ? 80 : 12
    for (let k = 0; k < n; k++) run('INSERT OR IGNORE INTO book_tags VALUES (?, ?)', i, 1 + ((i * 7 + k * 31) % 900))
    if (i === 1200) for (let f = 3; f <= 17; f++) run('INSERT INTO book_folders VALUES (?, ?)', i, f)
    else if (i % 3) run('INSERT INTO book_folders VALUES (?, ?)', i, 3 + (i % 8))
  }
  // 合集：極端長的名稱、含超長書名；另外 60 本可被「尋找可能的合集」找到（20 組，每組 3 集，其中一集有兩個版本）
  run('INSERT INTO collections(id, name, sort_order, created_at) VALUES (1, ?, 1, 0)', '三十個字的合集名稱好長'.repeat(3).slice(0, 30))
  run("INSERT INTO collections(id, name, sort_order, created_at) VALUES (2, '合集二', 2, 0), (3, '空的合集', 3, 0)")
  ;[1200, 1199, 1198, 1197, 1196].forEach((id, i) => run('INSERT INTO collection_books VALUES (1, ?, ?)', id, i + 1))
  for (let i = 1; i <= 30; i++) run('INSERT INTO collection_books VALUES (2, ?, ?)', i, i)
  for (let s = 0; s < 20; s++) {
    run('INSERT INTO tags(id, type, name) VALUES (?, ?, ?)', 2001 + s, 'artist', `series artist ${s}`)
    ;['', ' 2', ' Vol.3', ' 2 [English]'].forEach((n, k) => {
      const id = 3001 + s * 10 + k
      const title = `${s === 0 ? 'VeryLongSeriesNameWithoutAnySpaces'.repeat(3) : `Series ${String.fromCharCode(65 + s)}x`}${n}`
      run("INSERT INTO books(gallery_id, title, title_ja, title_en, cover_path, fetch_status, added_at) VALUES (?,?,'',?,?,'ok',?)", id, title, title, `covers/${id}.svg`, 1_600_000_000 + id)
      run('INSERT INTO book_tags VALUES (?, ?)', id, 7 + 9 * (k % 3)) // 語言
      run('INSERT INTO book_tags VALUES (?, ?)', id, 2001 + s)
    })
  }
  // 沒有標作者和社團的一套（只依書名比對，建議上有註明）
  for (let n = 1; n <= 3; n++) {
    const title = `Untagged Series Vol. ${n}`
    run("INSERT INTO books(gallery_id, title, title_ja, title_en, cover_path, fetch_status, added_at) VALUES (?,?,'',?,?,'ok',?)", 3300 + n, title, title, `covers/${3300 + n}.svg`, 1_600_003_300 + n)
    run('INSERT INTO book_tags VALUES (?, 7)', 3300 + n)
  }
  // 最後一組的第一集已經在合集裡 → 建議加入現有合集
  run("INSERT INTO collections(id, name, sort_order, created_at) VALUES (4, 'Series Tx', 4, 0)")
  run('INSERT INTO collection_books VALUES (4, 3191, 1)')
  run("INSERT INTO settings VALUES ('tags_backfilled', '1')")
  db.exec('COMMIT')
}
