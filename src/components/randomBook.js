// 純函式：從目前列表隨機抽一本；兩本以上時不會連續抽到同一本。
/**
 * @param {{gallery_id:number}[]} books
 * @param {number|null} lastId 上次抽到的
 * @returns {number|null} 沒有書時為 null
 */
export function pickRandomId(books, lastId = null, random = Math.random) {
  const n = books?.length || 0
  if (!n) return null
  const last = n > 1 ? books.findIndex((b) => b.gallery_id === lastId) : -1
  if (last < 0) return books[Math.floor(random() * n)].gallery_id
  const i = Math.floor(random() * (n - 1)) // 從其他 n-1 本裡抽，跳過上次那本
  return books[i < last ? i : i + 1].gallery_id
}
