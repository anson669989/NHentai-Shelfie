// 合集的選單（介面層）：收藏頁資料夾篩選、設定頁「管理資料夾」與分類選單共用。只呼叫服務層。
import {
  createCollection,
  renameCollection,
  deleteCollection,
  listCollectionBooks,
  reorderCollection,
  removeBooksFromFolder,
} from '../services/library.js'
import { t, errText } from '../i18n.js'
import { actionSheet, confirmDialog, promptDialog, toast } from '../ui.js'
import { shortTitle } from './folderRows.js'

/** 「新增合集」輸入框；建立成功回傳 { id: 'c:ID', name }，取消回傳 null */
export async function promptNewCollection() {
  let id = null
  const name = await promptDialog(t('collection.new'), {
    placeholder: t('collection.namePlaceholder'),
    validate: async (v) => {
      id = await createCollection(v)
    },
  })
  return name != null && id ? { id, name: name.trim() } : null
}

/**
 * 合集的 ⋯ 選單：調整集數、改名、刪除。
 * @param {{id:string, name:string}} item
 * @returns {Promise<boolean>} 是否選了動作（取消為 false）
 */
export async function openCollectionMenu(item) {
  if (!item) return false
  const action = await actionSheet(item.name, [
    { label: t('collection.edit'), value: 'edit' },
    { label: t('folder.rename'), value: 'rename' },
    { label: t('collection.delete'), value: 'delete', danger: true },
  ])
  if (!action) return false
  try {
    if (action === 'edit') await editBooks(item)
    else if (action === 'rename') {
      await promptDialog(t('folder.rename'), {
        value: item.name,
        placeholder: t('collection.namePlaceholder'),
        validate: (v) => renameCollection(item.id, v),
      })
    } else if (await confirmDialog(t('collection.deleteConfirm', { name: item.name }), { okText: t('common.delete'), danger: true })) {
      await deleteCollection(item.id)
    }
  } catch (err) {
    toast(errText(err))
  }
  return true
}

/** 調整集數：按住 ≡ 拖曳，放開就存；⋯ 或點一下可移出 */
async function editBooks(item) {
  const scroll = { top: 0 }
  for (;;) {
    const books = await listCollectionBooks(item.id)
    const action = await actionSheet(
      item.name,
      books.map((b) => ({ label: shortTitle(b.title || b.title_ja || `#${b.gallery_id}`), value: b.gallery_id, more: true, drag: true })),
      {
        tall: true,
        numbered: true,
        scroll,
        lines: [t(books.length ? 'collection.editHint' : 'collection.empty')],
        onReorder: (ids) => reorderCollection(item.id, ids),
      },
    )
    if (!action) return
    const id = typeof action === 'object' ? action.more : action
    const book = books.find((b) => b.gallery_id === id)
    const remove = await actionSheet(`#${id}`, [{ label: t('book.removeFromFolder', { name: item.name }), value: 'remove', danger: true }], {
      lines: [book?.title || book?.title_ja],
    })
    if (remove) await removeBooksFromFolder([id], item.id)
  }
}
