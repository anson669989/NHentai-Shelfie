// 「更新書籍資訊」的確認與排入（設定頁與收藏頁多選共用）：只更新書名與標籤，不重抓已有的封面。
import { startRefreshInfo, pendingCount, bgSyncState } from '../services/library.js'
import { estimateSyncMinutes } from '../services/bgSync.js'
import { settings } from '../services/settings.js'
import { confirmDialog, toast } from '../ui.js'
import { t } from '../i18n.js'

/**
 * @param {number} n 預計更新的本數
 * @param {{type?:string, ids?:number[]}} [target] 見 library.startRefreshInfo
 * @returns {Promise<boolean>} 是否已開始；失敗時丟錯
 */
export async function confirmRefreshInfo(n, target) {
  const background = settings.bg_sync === '1' && bgSyncState.permission
  const message = [
    t('settings.refreshInfoConfirm', { n, min: estimateSyncMinutes(n + pendingCount.value) }),
    t(background ? 'import.syncHintOn' : 'import.syncHintOff'),
  ].join('\n\n')
  if (!(await confirmDialog(message, { okText: t('settings.refreshInfoStart') }))) return false
  toast(t('settings.refetchMarked', { n: await startRefreshInfo(target) }))
  return true
}
