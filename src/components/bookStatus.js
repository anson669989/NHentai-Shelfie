// 書的抓取狀態 → 佔位圖文字的 i18n key（收藏頁與加入頁共用；不碰任何 I/O）
export function statusKey(book) {
  switch (book?.fetch_status) {
    case 'meta_pending':
    case 'cover_pending':
    case 'info_pending':
      return 'book.loading'
    case 'not_found':
      return 'book.notFound'
    case 'meta_failed':
      return 'book.metaFailed'
    default:
      return 'book.coverFailed'
  }
}

export const isLoadingStatus = (book) => ['meta_pending', 'cover_pending', 'info_pending'].includes(book?.fetch_status)

/** 有書名時要不要另外顯示狀態。正在更新資訊、原本就有封面的書照常顯示，不標「載入中」 */
export const showsStatus = (book) => book.fetch_status !== 'ok' && !(book.fetch_status === 'info_pending' && book.cover_path)
