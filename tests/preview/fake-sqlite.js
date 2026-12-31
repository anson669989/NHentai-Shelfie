// 預覽用（npm run preview:ui）：把 SQLite 外掛換成「透過開發伺服器存取 node:sqlite」的假模組。
async function call(op, body) {
  const res = await fetch('/__sql', { method: 'POST', body: JSON.stringify({ op, ...body }) })
  const json = await res.json()
  if (json.error) throw new Error(json.error)
  return json
}
const conn = {
  open: async () => {},
  execute: (sql) => call('exec', { sql }),
  query: (sql, values = []) => call('all', { sql, values }),
  run: (sql, values = []) => call('run', { sql, values }),
  executeSet: (set) => call('set', { set }),
}
export const CapacitorSQLite = {}
export class SQLiteConnection {
  checkConnectionsConsistency = async () => {}
  isConnection = async () => ({ result: false })
  createConnection = async () => conn
}
