// 電腦上的預覽（npm run preview:ui）：用 node:sqlite 的記憶體資料庫與假資料操作畫面，檢查排版用。
// 重開伺服器資料就還原。不影響 npm run build。需要 Node 22.13 以上。
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { seed } from './seed.js'

const { DatabaseSync } = process.getBuiltinModule('node:sqlite')
const db = new DatabaseSync(':memory:')
const file = (name) => fileURLToPath(new URL(name, import.meta.url))
let seeded = false

const ops = {
  exec: ({ sql }) => void db.exec(sql),
  all({ sql, values }) {
    // App 建好資料表後第一次讀設定時塞入假資料
    if (!seeded && /FROM settings/.test(sql)) {
      seeded = true
      seed(db)
    }
    return { values: db.prepare(sql).all(...values) }
  },
  run({ sql, values }) {
    const r = db.prepare(sql).run(...values)
    return { changes: { changes: Number(r.changes), lastId: Number(r.lastInsertRowid) } }
  },
  set({ set }) {
    db.exec('BEGIN')
    try {
      for (const s of set) db.prepare(s.statement).run(...s.values)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  },
}

const sqlServer = {
  name: 'preview-sql',
  configureServer(server) {
    server.middlewares.use('/__sql', (req, res) => {
      let text = ''
      req.on('data', (d) => (text += d))
      req.on('end', () => {
        let out
        try {
          const body = JSON.parse(text)
          out = ops[body.op](body) ?? {}
        } catch (e) {
          out = { error: String(e.message) }
        }
        res.end(JSON.stringify(out))
      })
    })
  },
}

// 假封面：依檔名給不同顏色，看得出是不是同一張
const covers = {
  name: 'preview-covers',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const m = /\/covers\/(\d+)/.exec(req.url)
      if (!m) return next()
      res.setHeader('Content-Type', 'image/svg+xml')
      res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="284"><rect width="200" height="284" fill="hsl(${(m[1] * 47) % 360} 60% 60%)"/><text x="100" y="150" font-size="44" text-anchor="middle" fill="#fff">${m[1]}</text></svg>`)
    })
  },
}

export default defineConfig({
  root: file('../..'),
  cacheDir: file('../../node_modules/.vite-preview'),
  server: { port: 5199, strictPort: true, host: '127.0.0.1' },
  resolve: {
    alias: {
      '@capacitor-community/sqlite': file('./fake-sqlite.js'),
      '@capacitor/share': file('./fake-share.js'),
    },
  },
  plugins: [vue(), sqlServer, covers],
})
