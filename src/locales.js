// 介面字串（繁中 / 简中 / English / 日本語）。純資料＋純函式，不 import 任何模組，方便單元測試檢查四語的鍵一致。
// 新增字串時四種語言都要補（tests/locales.test.js 會檢查）。

const zhTW = {
  'nav.folders': '資料夾',
  'nav.add': '新增',
  'nav.settings': '設定',
  'folder.all': '全部',
  'folder.uncat': '未分類',
  'folder.unread': '未讀',
  'folder.fav': '典藏',
  'folder.new': '新增資料夾',
  'folder.namePlaceholder': '資料夾名稱（1–30 字）',
  'folder.rename': '改名',
  'folder.delete': '刪除資料夾',
  'folder.more': '更多動作',
  'folder.dragHandle': '按住拖曳調整順序',
  'folder.deleteConfirm': '刪除資料夾「{name}」？\n裡面的書不會被刪除，沒有其他資料夾的書會回到「未分類」。',
  'folder.empty': '這裡還沒有書',
  'folder.emptyHint': '到「新增」頁面輸入 ID 開始收藏',
  'folder.manage': '管理資料夾',
  'folder.manageHint': '按住「≡」拖曳排序，點一下可改名或刪除。「全部」「未分類」「未讀」「典藏」固定在最上方，不能更改。',
  'sep.title': '分隔線',
  'sep.new': '新增分隔線',
  'sep.namePlaceholder': '分隔線名稱（可留空，最多 30 字）',
  'sep.delete': '刪除分隔線',
  'collection.title': "合集",
  'collection.new': "新增合集",
  'collection.picked': "已選 {n} 個",
  'collection.namePlaceholder': "合集名稱（1–30 字）",
  'collection.edit': "調整集數",
  'collection.editHint': "按住「≡」拖曳調整集數，點一下可移出合集。",
  'collection.empty': "這個合集還沒有書。在「⋮ → 分類」或多選的「分類」加入。",
  'collection.delete': "刪除合集",
  'collection.deleteConfirm': "刪除合集「{name}」？\n裡面的書不會被刪除。",
  'collection.named': "合集：{name}",
  'collection.position': "第 {i}／{n} 集",
  'collection.prev': "上一集",
  'collection.next': "下一集",
  'collection.removeHere': "從此合集移除",
  'sort.position': "集數",
  'suggest.title': "尋找可能的合集",
  'suggest.settingsHint': "從書名和作者找出可能是同一套的書，由你確認後才會建立合集。",
  'suggest.hint': "依書名和作者推測，會有誤判和遺漏，請確認後再建立。點一本可以看詳細內容，按「⋮」或長按可以刪除重複的書；同一集有好幾本時只會先勾一本。",
  'suggest.episode': "第 {n} 集",
  'suggest.compilation': "總集編",
  'suggest.versions': "同一集有 {n} 本",
  'suggest.searching': "尋找中…",
  'suggest.none': "沒有找到新的合集建議",
  'suggest.addTo': "加入現有合集「{name}」",
  'suggest.noAuthor': "沒有作者資料，只依書名比對，請仔細確認",
  'suggest.member': "已在合集裡",
  'suggest.dismiss': "不要",
  'suggest.create': "建立",
  'suggest.add': "加入",
  'suggest.done': "已更新合集「{name}」",
  'suggest.more': "再顯示一些（還有 {n} 組）",
  'suggest.restore': "重新顯示按過「不要」的建議",
  'err.COLLECTION_NAME_INVALID': "合集名稱需為 1–30 字",
  'err.COLLECTION_NAME_DUP': "已有同名合集",
  'settings.folders': '資料夾',
  'settings.foldersCollections': "資料夾與合集",
  'settings.tags': "標籤",
  'settings.tagTranslateSwitch': '標籤篩選顯示翻譯',
  'settings.tagTranslateHint': '影響標籤篩選與書籍展示頁；沒有翻譯的標籤顯示原文。翻譯有中文與日文，依介面語言顯示（英文介面顯示原文）。開啟後每天最多從 GitHub 下載一次目前語言的翻譯資料（中文約 1.3 MB、日文約 1.6 MB）。',
  'settings.tagTrStatus': '翻譯資料：{count} 筆，{date} 更新',
  'settings.tagTrNone': '尚未下載翻譯資料',
  'settings.tagTrUpdating': '更新中…',
  'settings.tagTrUpdateNow': '立即更新',
  'settings.tagTrCredit': '中文翻譯資料：EhTagTranslation（CC BY-NC-SA 3.0）',
  'settings.tagTrCreditJa': '日文翻譯資料：EhPanda Tag Database（標籤清單：EhTagTranslation，CC BY-NC-SA 3.0；日文譯名：e-hentaidb.com，CC BY 4.0）',
  'settings.tagTrNoLang': '目前的介面語言沒有翻譯資料，標籤會顯示原文',
  'settings.share': '分享',
  'settings.shareMode': '從瀏覽器「分享」到 NH Shelfie 時',
  'settings.shareMode.open': '開 App 選資料夾',
  'settings.shareMode.quick': '直接收藏',
  'settings.shareModeHint': '「直接收藏」會留在瀏覽器，畫面跳出「成功收藏」；書名與封面等下次開啟 App 時才會補上。',
  'settings.shareAutoFolders': '直接收藏時自動加入',
  'share.saved': '成功收藏 #{id}',
  'share.duplicate': '重複收藏 #{id}（已在收藏中，未變更）',
  'share.notNh': '非 nhentai 書籍',
  'share.failed': '收藏失敗，請開啟 App 再試',
  'share.drained': '已加入剛才分享的 {n} 本',
  'filter.tagFilter': '標籤篩選',
  'filter.tagPlaceholder': "標籤／作者／角色…",
  'filter.textPlaceholder': '作品名稱／備註／ID',
  'filter.tagsSelected': '已選 {n} 個',
  'filter.clear': '全部清除',
  'filter.done': '完成',
  'filter.clearAll': '清除全部篩選',
  'filter.found': '找到 {n} 本',
  'filter.total': "共 {n} 本",
  'random.pick': "隨機",
  'random.again': "再抽一本",
  'detail.back': "返回",
  'detail.pages': "{n} 頁",
  'detail.openWeb': "開啟網頁",
  'detail.addFolder': "加入資料夾",
  'detail.showTags': "顯示標籤",
  'detail.tagHint': "點標籤看 App 內的書；長按可以選多個標籤，在 App 內找或到官網搜尋。",
  'detail.searchLang': "官網附帶語言：{lang}",
  'detail.findInApp': "在 App 內找",
  'detail.searchSite': "到官網搜尋",
  'searchLang.app': "跟隨 App 語言（{lang}）",
  'searchLang.none': "不附帶",
  'searchLang.japanese': "日文",
  'searchLang.chinese': "中文",
  'searchLang.english': "英文",
  'filter.noOption': '沒有符合的選項',
  'filter.noTags': '還沒有標籤（書補完資料後才會出現）',
  'filter.noResult': '沒有符合條件的書',
  'filter.folderTitle': '資料夾篩選',
  'filter.foldersN': '{n} 個資料夾',
  'tagType.tag': '標籤',
  'tagType.artist': '作者',
  'tagType.group': '社團',
  'tagType.character': "角色",
  'tagType.parody': "原作",
  'tagType.category': "分類",
  'tagType.language': "語言",
  'sort.added_desc': '加入時間（新→舊）',
  'sort.added_asc': '加入時間（舊→新）',
  'sort.id_desc': 'ID（大→小）',
  'sort.id_asc': 'ID（小→大）',
  'sort.title': '書名',
  'book.removeFromFolder': "從「{name}」移除",
  'book.delete': "從資料庫刪除",
  'book.deleteConfirm': "從資料庫刪除 #{id}？封面檔也會一併刪除。",
  'add.placeholder': "輸入 ID、#ID 或貼上網址",
  'add.folders': '資料夾',
  'add.noFolder': '未分類',
  'add.resetFolders': '資料夾恢復預設（未分類、未讀）',
  'add.submit': "加入",
  'add.duplicate': '已收藏 #{id}',
  'add.inFolders': '所在資料夾：{names}',
  'add.added': "已加入 #{id}",
  'add.hint': "輸入 ID（可貼上網址或 #123456）後按「加入」。書名與封面會在背景自動補上，不用等。",
  'settings.appearance': "外觀與語言",
  'settings.themeColor': '主題顏色',
  'settings.darkMode': '深色模式',
  'settings.dark.system': '跟隨系統',
  'settings.dark.light': '淺色',
  'settings.dark.dark': '深色',
  'settings.gridColumns': '封面牆每列欄數',
  'settings.language': '語言',
  'settings.language.auto': '跟隨系統',
  'settings.backup': "備份與 CSV",
  'settings.download': "下載與儲存空間",
  'settings.export': '匯出 CSV',
  'settings.import': '匯入 CSV',
  'settings.lastExport': '上次匯出：{date}',
  'settings.neverExported': '尚未匯出過',
  'settings.exportReminder': '已超過 30 天未匯出，建議備份一次以免資料遺失。',
  'settings.pending': "剩 {n} 本待補資料或封面",
  'settings.resumeQueue': '繼續抓取',
  'settings.bgSync': '背景下載',
  'settings.bgSyncHint': '開啟後，切到別的 App 或關閉螢幕也會繼續補書名與封面，通知列會顯示進度（不顯示書名與封面）。速度不會變快；每天最多連續約 6 小時。',
  'settings.bgSyncDenied': '需要允許通知才能在背景下載。請在系統設定允許 NH Shelfie 的通知後再試一次。',
  'settings.bgSyncNoPerm': '通知權限已關閉，背景下載目前沒有作用。',
  'bgSync.title': '同步中',
  'bgSync.progress': '還有 {n} 本',
  'bgSync.paused': '同步已暫停，請開啟 App 查看',
  'bgSync.stop': '停止',
  'bgSync.channel': '背景下載',
  'settings.queueRunning': '抓取中…',
  'settings.refetchMissing': '重抓所有缺少的封面',
  'settings.refreshInfo': "更新書籍資訊",
  'settings.refreshInfoHint': "重新查詢書名和標籤，可以選全部，或只更新缺少作者等標籤的書。",
  'settings.refreshInfoAll': "全部（{n} 本）",
  'settings.refreshInfoMissing': "缺少{type}（{n} 本）",
  'settings.refreshInfoConfirm': "會重新查詢 {n} 本的書名和標籤，大約需要 {min} 分鐘。\n\n已有的封面不會重抓，資料夾、合集和備註都不變；中途可以停止。",
  'settings.refreshInfoStart': "開始更新",
  'settings.refreshInfoLeft': "還有 {n} 本待更新資訊",
  'settings.refreshInfoStop': "停止更新",
  'settings.refreshInfoStopped': "已停止，已經更新的會保留",
  'settings.refreshInfoNone': "沒有可以更新的書",
  'settings.refetchMarked': '已排入 {n} 本，開始抓取',
  'settings.coversSize': '封面：{count} 張，{size}',
  'settings.calcSize': '計算封面占用空間',
  'settings.clearCache': '清除封面快取',
  'settings.cleared': '已清除',
  'settings.advanced': '進階',
  'settings.endpoints': '站方端點',
  'settings.endpointWarning': '只有在站方換網址時才需要修改。請勿填入不明網域；只接受 https。',
  'settings.endpointDetail': '詳情 API v2（需含 {id}）',
  'settings.endpointCdn': '封面伺服器清單 API（CDN 設定）',
  'settings.endpointPage': '開啟網頁（需含 {id}）',
  'settings.save': '儲存',
  'settings.restoreDefault': '還原預設',
  'settings.saved': '已儲存',
  'settings.testConnection': '測試連線',
  'settings.testing': '測試中…',
  'settings.testResult': '詳情：{detail}\n封面：{cover}',
  'settings.diagnostics': '診斷',
  'settings.fetchLog': '最近 {total} 次抓取成功率：{rate}',
  'settings.fetchLogEmpty': '尚無抓取紀錄',
  'settings.about': '關於',
  'settings.help': '使用說明',
  'settings.version': '版本',
  'settings.updateCheck': "檢查新版本",
  'settings.updateCheckHint': "每天最多一次，只向 GitHub 讀取最新的版本號，不會送出你的資料。",
  'update.available': "有新版本 {v}",
  'update.current': "目前是 {v}。直接安裝覆蓋即可，收藏會保留。",
  'update.get': "前往下載",
  'update.checking': "檢查中…",
  'update.checkNow': "立即檢查",
  'update.upToDate': "目前已是最新版本",
  'update.latest': "最新正式版是 {v}",
  'err.UPDATE_FAILED': "查不到最新版本，請確認網路後再試",
  'settings.devModeOn': '已開啟開發者模式',
  'settings.devModeOff': '已關閉開發者模式',
  'settings.fetchMode': '抓取方式',
  'settings.fetchMode.auto': '自動',
  'settings.fetchMode.native': '原生',
  'settings.fetchMode.webview': 'WebView',
  'settings.lastFetchVia': '上次成功：{via}',
  'settings.resetVerification': '重設驗證（清除 cookie）',
  'settings.verificationReset': '已清除驗證資料',
  'settings.tempSize': '封面快取（暫存）：{count} 個檔案，{size}。收藏的封面不會被刪除。',
  'import.preview': '將新增 {ok} 筆、跳過 {skip} 筆。',
  'import.layout': '同時還原資料夾順序、分隔線、合集，以及檔案裡的設定（例如外觀、媽媽模式、標籤翻譯、分享），會取代目前的設定。',
  'import.syncEta': '書名與封面會在匯入後慢慢補上，大約需要 {min} 分鐘。',
  'import.syncHintOff': '要讓 App 開在畫面上才會繼續；切到別的 App 或關閉螢幕就會暫停，下次開啟時接著抓。想邊用手機邊抓，請先到「設定 → 下載與儲存空間 → 背景下載」開啟。',
  'import.syncHintOn': '已開啟背景下載：切到別的 App 或關閉螢幕也會繼續，通知列會顯示進度。',
  'import.reasons': '跳過原因：',
  'import.reason.invalid_id': '第 {line} 列 ID 無效',
  'import.reason.duplicate': '第 {line} 列已收藏',
  'import.reason.duplicate_in_file': '第 {line} 列與檔案內其他列重複',
  'import.reason.invalid_folder': '第 {line} 列資料夾名稱無效',
  'import.reason.invalid_date': '第 {line} 列日期無效',
  'import.reason.too_many_rows': '超過 20,000 列的部分已略過',
  'settings.exportOrganize': "匯出整理用 CSV",
  'settings.exportOrganizeHint': "附上書名、作者、社團與標籤，方便交給外部工具重新分類；改好後按「匯入 CSV」就能更新資料夾。檔案含你的收藏清單，交給別人前請留意；它不是完整備份。",
  'settings.clearEmpty': "清除空資料夾",
  'settings.clearEmptyHint': "刪除裡面沒有書的自建資料夾與合集；刪除前會先列出名單。未讀、典藏與分隔線不受影響。",
  'settings.clearEmptyConfirm': "要刪除這 {n} 個空資料夾嗎？",
  'settings.clearEmptyDone': "已刪除 {n} 個空資料夾",
  'settings.noEmpty': "沒有空資料夾",
  'settings.undoFolders': "還原上次的資料夾更新",
  'settings.undoFoldersHint': "{date} 匯入 CSV 時更新了 {n} 本書的資料夾。",
  'settings.undoFoldersConfirm': "要把這 {n} 本書放回更新前的資料夾嗎？\n更新之後對這些書做的分類也會一起被取代；那次匯入的新書會保留。",
  'settings.undoFoldersDone': "已還原 {n} 本書的資料夾",
  'import.modeTitle': "要怎麼匯入？",
  'import.modeHint': "檔案裡有 {ok} 本新書；另外有 {n} 本已收藏的書，資料夾和目前不同。",
  'import.modeUpdate': "加入新書並更新資料夾",
  'import.modeUpdateOnly': "只更新已收藏書籍的資料夾",
  'import.modeAdd': "只加入新書",
  'import.modeLayout': "不更新，只還原順序與設定",
  'import.updateBooks': "將更新 {n} 本書的資料夾：以檔案寫的為準，取代原本的資料夾。",
  'import.updateUncat': "其中 {n} 本會變成「未分類」。",
  'import.updateNew': "將新增 {n} 本書。",
  'import.updateFolders': "將新增 {n} 個資料夾：",
  'import.updateKeep': "備註、未讀、典藏，以及沒列在檔案裡的書都不會變動。更新後可以在「設定」頁面還原。",
  'import.more': "…還有 {n} 個",
  'import.layoutOnly': "同時還原資料夾順序與分隔線。",
  'import.blocked.no_folders': "檔案裡沒有 folders 欄，所以不能更新已收藏書籍的資料夾。",
  'import.blocked.pipe': "有資料夾名稱含有「|」，所以不能更新已收藏書籍的資料夾。請先到「管理資料夾」改名。",
  'import.reason.missing_folder': "第 {line} 列缺少資料夾欄，保持原樣",
  'import.noChange': "已收藏的書，資料夾都和檔案相同，不需要更新。",
  'import.confirmUpdate': "更新",
  'import.updated': "已更新 {n} 本書的資料夾，新增 {ok} 本",
  'err.FOLDER_NAME_PIPE': "有資料夾名稱含有「|」，匯入時會被拆開。請先到「管理資料夾」改名",
  'import.confirm': '匯入',
  'import.done': "已匯入 {n} 筆，資料與封面會在背景慢慢補上。",
  'common.ok': '確定',
  'common.cancel': '取消',
  'common.close': '關閉',
  'common.retry': '重試',
  'common.delete': '刪除',
  'common.copied': '無法開啟瀏覽器，已複製連結',
  'common.copy': '複製',
  'common.copiedText': '已複製',
  'common.copyFailed': '無法複製',
  'common.pressAgainToExit': '再按一次返回鍵離開',
  'err.INVALID_ID': "請輸入數字 ID（例如 228922 或 #228922），或貼上 /g/ 網址",
  'err.DUPLICATE': '這本已經收藏過了',
  'err.OFFLINE': '網路連不上。請確認手機有連上網路，再按「重試」',
  'err.TIMEOUT': '網站回應太慢。請稍等一下再按「重試」',
  'err.NOT_FOUND': '找不到這個 ID 的書。請檢查號碼是否輸入正確',
  'err.BLOCKED': '網站暫時拒絕連線。請過幾分鐘再試',
  'err.CHALLENGE': '網站要求先完成安全驗證。請按「進行驗證」，完成後會自動重試',
  'challenge.verify': '進行驗證',
  'challenge.title': '網站安全驗證',
  'challenge.notPassed': '驗證未完成',
  'err.RATE_LIMITED': '查詢太頻繁，網站要求暫停。{sec} 秒後可以再試',
  'err.BAD_FORMAT': '網站的資料格式可能改了，App 暫時讀不懂。請到「設定 → 下載與儲存空間 → 測試連線」檢查，或等 App 更新',
  'err.COVER_FAILED': '封面下載失敗。可以點封面右上角「⋮」，再按選單右上角的重新載入',
  'err.STORAGE_FULL': '手機儲存空間不足。請清出空間（或到設定「清除封面快取」）後再試',
  'err.DB_FAILED': '資料存不進去。請重新開啟 App 再試',
  'err.FOLDER_NAME_INVALID': '名稱需為 1–30 字，且不可和內建資料夾（全部、未分類、未讀、典藏）同名',
  'err.FOLDER_NAME_DUP': '已有同名資料夾',
  'err.SEPARATOR_NAME_INVALID': '分隔線名稱最多 30 字',
  'err.ENDPOINT_INVALID': '端點格式不正確（需為 https 且包含必要欄位）',
  'err.CSV_INVALID': 'CSV 檔案無法讀取（需為 UTF-8、20 MB 以內，且有 gallery_id 欄）',
  'err.TAGDB_FAILED': '翻譯資料更新失敗，之後會自動重試',
  'err.UNKNOWN': '發生未預期的錯誤。請重新開啟 App 再試；若一直發生請回報',
  'err.WRITE_FAILED': '封面存檔失敗（不是網路問題）。請到設定按「清除封面快取」後再試；若仍失敗請回報',
  'book.menu': "更多動作",
  'book.loading': "載入中",
  'book.notFound': "找不到這本",
  'book.metaFailed': "資料讀取失敗",
  'book.coverFailed': "封面失敗",
  'book.copyId': "複製 ID",
  'book.idCopied': "已複製 #{id}",
  'book.classify': "分類（選擇資料夾）",
  'book.requeued': '已排入背景更新標籤與封面',
  'book.refresh': '重新載入（更新標籤與封面）',
  'select.count': "已選 {n} 本",
  'select.all': "全選",
  'select.none': "全不選",
  'select.classify': "分類",
  'select.classifyTitle': "將 {n} 本加入資料夾",
  'select.classified': "已將 {n} 本加入 {f} 個資料夾",
  'select.removeFromFolder': "從此資料夾移除",
  'select.removed': "已移除 {n} 本",
  'select.removeUnread': "移除未讀",
  'select.unreadRemoved': "已將 {n} 本移出「未讀」",
  'select.noUnread': "選取的書都不在「未讀」裡",
  'select.delete': "從資料庫刪除",
  'select.deleteConfirm': "從資料庫刪除 {n} 本？\n封面檔也會一併刪除，無法復原。",
  'select.deleted': "已刪除 {n} 本",
  'queue.rateLimited': "請求太頻繁，稍後自動重試（{sec} 秒）",
  'queue.offline': "網路連不上，{sec} 秒後自動重試",
  'queue.challenge': "網站要求安全驗證，背景補資料已暫停",
  'queue.progress': "背景補資料中，還有 {n} 本",
  'add.recent': "最近加入",
  'add.read': "最近看過",
  'read.clear': "全部清除",
  'read.clearConfirm': "要清除所有「最近看過」的記錄嗎？\n收藏的書不會被刪除，但記錄無法復原。",
  'read.empty': "按「開啟網頁」看過的書會列在這裡。",
  'settings.readHistory': "記錄最近看過",
  'settings.readHistoryHint': "按「開啟網頁」時記下時間，顯示在「新增」頁面。關閉後不再記錄也不顯示；原有的記錄會保留，要刪除請先在清單按「全部清除」。",
  'add.alreadyHere': "#{id} 已在收藏中，資料夾未變更（在：{names}）",
  'add.addedExisting': "已加入 #{id}（原本就在：{names}）",
  'share.noId': "分享的內容裡找不到 ID",
  'book.note': "備註",
  'book.notePlaceholder': "輸入備註（點旁邊空白處自動儲存）",
  'settings.showNote': "在封面下方顯示備註",
  'settings.recentLimit': "「最近加入」與「最近看過」顯示筆數",
  'settings.web': "開啟網頁",
  'settings.openMode': "開啟網頁方式",
  'settings.openMode.external': "外部瀏覽器",
  'settings.openMode.custom_tab': "App 內瀏覽器",
  'settings.openModeHint': "用外部瀏覽器時，從網頁「分享」回 App 後原本的網頁還在；App 內瀏覽器會在分享時被關掉。",
  'settings.coverTap': "點封面時",
  'settings.coverTap.detail': "展示頁",
  'settings.coverTap.web': "直接開網頁",
  'settings.coverTapHint': "「資料夾」頁面的封面和「最近加入」都適用。展示頁可以看標籤、整理資料夾，也能開網頁。",
  'settings.searchLang': "官網搜尋附帶語言",
  'settings.searchLangHint': "在展示頁長按標籤，可以選一個或多個到官網搜尋；這裡決定是否只找某種語言的書。",
  'settings.mama': "媽媽模式",
  'settings.mamaHint': "旁人看到螢幕時不尷尬。點「⋮」打開的選單照常顯示。",
  'settings.mamaDetail': "詳細設定",
  'settings.mamaScope': "套用頁面",
  'settings.mamaScope.library': "資料夾頁（封面牆）",
  'settings.mamaScope.add': "新增頁「最近加入」與「最近看過」（一併隱藏所在資料夾）",
  'settings.mamaHide': "隱藏內容",
  'settings.mamaHide.cover': "封面",
  'settings.mamaHide.title': "書名",
  'settings.mamaHide.note': "備註",
  'filter.mode': '篩選方式',
  'filter.mode.exclude': '排除',
  'filter.mode.any': '包含任一',
  'filter.mode.all': '全部符合',
  'filter.modeHint.exclude': '所選的一個都沒有',
  'filter.modeHint.any': '有所選的其中一個就算',
  'filter.modeHint.all': '所選的每一個都要有',
  'filter.modePrefix': '{mode}：{text}',
  'filter.modeDefault': '（預設）',
  'settings.tagShowOriginal': '附註原文',
  'settings.tagShowOriginalHint': '在翻譯名稱旁用灰色小字顯示原文，例如「全彩 full color」。要先開啟上方的顯示翻譯。',
  'settings.helpHint': '各項功能怎麼用，點這裡查看',
  help: `點一下標題可以展開或收合。

# 📥 新增書本
## 怎麼加入一本書？
- 到「新增」頁面輸入 ID（也可以貼上網址或 #228922），按「加入」就完成，不用等網路。
- 書名與封面會在背景自動補上，「最近加入」清單會跟著更新。
## 資料夾怎麼選？
- 資料夾會記住上次的選擇，連續加入不必每本重選。
- 欄位右邊的灰色圖示可以恢復預設（未分類、未讀）。
## 加入已經收藏的書會怎樣？
- 不會重複收藏，只會補進新選的資料夾。

# 🔗 從瀏覽器分享
## 怎麼從瀏覽器收藏？
- 在 nhentai 的網頁按 Android 的「分享」，選 NH Shelfie。
## 兩種分享方式
- 「開 App 選資料夾」（預設）：打開 App 並填好 ID，選好資料夾後按「加入」。
- 「直接收藏」：畫面留在瀏覽器，跳出「成功收藏」；書名與封面等下次打開 App 才補上。
- 在「設定」頁面的「分享」切換。
## 直接收藏的書放在哪裡？
- 放進「直接收藏時自動加入」設定的資料夾（預設是未讀）。
- 已收藏過的書不會有任何變更。

# 📁 資料夾與分類
## 固定的四個資料夾
- 「全部」「未分類」「未讀」「⭐ 典藏」固定在最上方，不能改名或刪除。
- 「未分類」是指沒有放進任何自建資料夾的書（未讀、典藏不算）。
## 未讀與典藏怎麼用？
- 新書預設放進「未讀」；看完後按「⋮」→「從『未讀』移除」。
- 喜歡的書可以加進「典藏」。
## 怎麼整理自己的資料夾？
- 一本書可以放進多個資料夾。
- 在資料夾選單裡：按住「≡」拖曳排序，按「⋯」改名或刪除，最下方可以新增資料夾。
- 「管理資料夾」可以新增分隔線，把資料夾分組。
## 怎麼清掉沒有書的資料夾？
- 在「設定」頁面的「資料夾與合集」按「清除空資料夾」，會先列出名單再刪除。
## 合集怎麼用？
- 把同一套的書放在一起，依集數排列；列在資料夾選單的最下方。
- 合集預設摺疊，點「合集」標題可以展開或收起，所有資料夾選單會一起改變。
- 能選資料夾的地方都能選合集，也能按「＋ 新增合集」。
- 在資料夾選單按合集右邊的「⋯」→「調整集數」，可以拖曳順序或移出。
- 在展示頁點合集的名稱，會列出整個合集；長按封面再按「全選」，可以一次分類。
- 只放在合集裡、沒有資料夾的書，仍算「未分類」。
## 想自動找出同一套的書？
- 在「設定」頁面的「資料夾與合集」按「尋找可能的合集」，會依書名和作者列出建議，按「建立」才會真的建立。
- 沒有標作者和社團的書，只會互相比對書名，建議上會註明，請多看一眼再建立。
- 同一集有好幾本時會框起來，可以比對封面，按「⋮」刪掉多的。
- 按「不要」後不再列出；之後有新的一集才會再問一次。

# 🔍 搜尋與篩選
## 怎麼找書？
- 「資料夾」頁面上方第一列：打字找標籤、作者、社團、角色或分類，勾選後就會篩選。
- 第二列：打書名、備註或 ID 搜尋；右邊是資料夾篩選，可以一次勾好幾個。
## 「篩選方式」是什麼？
- 排除：所選的一個都沒有。
- 包含任一：有所選的其中一個就算。
- 全部符合：所選的每一個都要有。
- 標籤與資料夾分開設定；標籤預設「全部符合」，資料夾預設「包含任一」。
## 怎麼取消篩選？
- 「全部清除」只取消勾選。
- 「清除全部篩選」會回到完全沒有篩選的樣子。
## 怎麼排序？
- 第一列右邊可以選排序方式，每個資料夾各自記住。

# 📖 單本選單（⋮）
## 怎麼打開？
- 點封面右上角的「⋮」，或在「最近加入」長按一本。
## 可以做什麼？
- 看完整標題、寫備註（點旁邊空白處自動儲存）、複製 ID。
- 分類：勾選後立即儲存，不用按確定。
- 從目前的資料夾移除，或把這本書刪除。
## 封面或資料有問題？
- 選單右上角的灰色重新載入圖示會重新查詢這本書，更新標籤與封面。
- 想一次更新很多本，在「設定」頁面的「下載與儲存空間」按「更新書籍資訊」，可以選全部，或只選缺少作者等標籤的書。
- 有些作品本來就沒有作者或社團，更新後仍可能是空的。

# ☑️ 多選
## 一次處理很多本
- 長按封面進入多選模式，點封面選取或取消。
- 下方可以一次分類、移除未讀、從此資料夾移除或刪除。
- 按「已選 N 本」旁的重新載入圖示，可以更新選取書籍的書名和標籤；已有的封面不會重抓。
- 按返回鍵退出多選。

# 🌐 展示頁與開啟網頁
## 怎麼看書的網頁？
- 點封面或「最近加入」的橫條進入展示頁，再按「開啟網頁」。
- 想跳過展示頁，在「設定」頁面的「點封面時」選「直接開網頁」。
## 怎麼找最近看過的書？
- 在「新增」頁面點「最近看過」，會依時間列出按過「開啟網頁」的書；下次開啟會停在上次選的那一邊。
- 按「全部清除」可以清掉記錄，收藏的書不會刪除；不想記錄可以在「設定」頁面關閉「記錄最近看過」。
## 展示頁可以做什麼？
- 看完整書名、頁數、備註和所有標籤，也能加入或移出資料夾。
- 點標籤：只列出你收藏中有這個標籤的書；按返回鍵會回到展示頁，再按一次回到原本的位置。
- 長按標籤：可以接著點其他標籤一起選，再按「在 App 內找」或「到官網搜尋」，找同時有這些標籤的書；選越多，結果越少。
- 到官網搜尋時要附帶哪種語言，在「設定」頁面的「官網搜尋附帶語言」選。
- 原作與語言只供查看，點了沒有動作。
## 不知道看哪本？
- 按「資料夾」頁面的「隨機」，會從目前列出的書裡抽一本。
## 用哪個瀏覽器開？
- 在「設定」頁面的「開啟網頁」可以選外部瀏覽器（預設）或 App 內瀏覽器。

# 🏷️ 標籤翻譯
## 讓標籤顯示中文或日文
- 在「設定」頁面的「標籤」打開「標籤篩選顯示翻譯」。
- 繁中、简中顯示中文，日本語顯示日文，English 顯示原文；沒有翻譯的標籤顯示原文。
- 打原文或翻譯都搜得到。
## 想同時看到原文？
- 打開「附註原文」，翻譯旁邊會用灰色小字顯示原文。
## 會動到我的資料嗎？
- 不會，只影響標籤篩選的顯示。
- 翻譯資料每天最多從 GitHub 下載一次。

# 🙈 媽媽模式
## 不想讓旁人看到封面
- 在「設定」頁面打開「媽媽模式」，封面會換成灰色方塊。
- 也可以隱藏書名或備註。
## 可以調整什麼？
- 「詳細設定」可以選要套用在哪個頁面、隱藏哪些內容。
- 點「⋮」打開的選單照常顯示。

# 💾 備份與換機
## 怎麼備份？
- 在「設定」頁面的「備份與 CSV」按「匯出 CSV」，透過分享面板存到雲端硬碟或傳給自己。
- 建議每個月匯出一次。
## 怎麼搬到新手機？
- 新手機安裝後按「匯入 CSV」，書名與封面會依 ID 重新抓取。
- CSV 也包含資料夾順序、分隔線、未讀與典藏、合集，以及外觀、媽媽模式、標籤翻譯、分享等設定。背景下載要在新手機重新開啟。
## 想用外部工具整理資料夾？
- 按「匯出整理用 CSV」，檔案會附上書名、作者、社團與標籤。
- 只改 folders 欄：多個資料夾用 | 隔開，留白就是未分類；寫新名稱會自動建立資料夾。
- 改好後按「匯入 CSV」，選擇更新已收藏書籍的資料夾；沒列在檔案裡的書不會變動。
- 結果不滿意，可以在「設定」頁面的「備份與 CSV」按「還原上次的資料夾更新」。
## 怎麼知道有新版本？
- 有新版本時，「設定」頁面的圖示會出現紅點，最上方有下載按鈕。
- 下載後直接安裝覆蓋，不要先解除安裝，否則收藏會一起刪除。
- 不想檢查，可以在「設定」頁面的「關於」關閉。

# ⏬ 背景下載
## 什麼時候會抓書名與封面？
- 預設只在 App 開在畫面上時才會抓。
## 想邊用手機邊抓？
- 在「設定」頁面的「下載與儲存空間」打開「背景下載」，切到別的 App 或關閉螢幕也會繼續，通知列會顯示進度。
- 需要允許通知；速度不會變快。

# ❓ 抓不到資料？
## 出現「請求太頻繁」或「網路連不上」
- App 會自動重試，不用處理。
## 要求安全驗證
- 按提示列的「進行驗證」。
## 一直抓不到
- 到「設定」頁面的「下載與儲存空間」按「測試連線」檢查。

🔒 所有資料只存在這支手機上，不會上傳到任何伺服器。`,
}

const zhCN = {
  'nav.folders': '文件夹',
  'nav.add': '添加',
  'nav.settings': '设置',
  'folder.all': '全部',
  'folder.uncat': '未分类',
  'folder.unread': '未读',
  'folder.fav': '典藏',
  'folder.new': '新建文件夹',
  'folder.namePlaceholder': '文件夹名称（1–30 字）',
  'folder.rename': '重命名',
  'folder.delete': '删除文件夹',
  'folder.more': '更多操作',
  'folder.dragHandle': '按住拖动调整顺序',
  'folder.deleteConfirm': '删除文件夹“{name}”？\n里面的本子不会被删除，不在其他文件夹的本子会回到“未分类”。',
  'folder.empty': '这里还没有本子',
  'folder.emptyHint': '到“添加”页面输入 ID 开始收藏',
  'folder.manage': '管理文件夹',
  'folder.manageHint': '按住“≡”拖动排序，点一下可重命名或删除。“全部”“未分类”“未读”“典藏”固定在最上方，不能更改。',
  'sep.title': '分隔线',
  'sep.new': '新建分隔线',
  'sep.namePlaceholder': '分隔线名称（可留空，最多 30 字）',
  'sep.delete': '删除分隔线',
  'collection.title': "合集",
  'collection.new': "新建合集",
  'collection.picked': "已选 {n} 个",
  'collection.namePlaceholder': "合集名称（1–30 字）",
  'collection.edit': "调整集数",
  'collection.editHint': "按住“≡”拖动调整集数，点一下可移出合集。",
  'collection.empty': "这个合集还没有本子。在“⋮ → 分类”或多选的“分类”中加入。",
  'collection.delete': "删除合集",
  'collection.deleteConfirm': "删除合集“{name}”？\n里面的本子不会被删除。",
  'collection.named': "合集：{name}",
  'collection.position': "第 {i}／{n} 集",
  'collection.prev': "上一集",
  'collection.next': "下一集",
  'collection.removeHere': "从此合集移除",
  'sort.position': "集数",
  'suggest.title': "查找可能的合集",
  'suggest.settingsHint': "从标题和作者找出可能是同一套的本子，由你确认后才会建立合集。",
  'suggest.hint': "根据标题和作者推测，会有误判和遗漏，请确认后再建立。点一本可以看详细内容，点“⋮”或长按可以删除重复的本子；同一集有多本时只会先勾选一本。",
  'suggest.episode': "第 {n} 集",
  'suggest.compilation': "总集篇",
  'suggest.versions': "同一集有 {n} 本",
  'suggest.searching': "查找中…",
  'suggest.none': "没有找到新的合集建议",
  'suggest.addTo': "加入现有合集“{name}”",
  'suggest.noAuthor': "没有作者信息，仅根据标题比对，请仔细确认",
  'suggest.member': "已在合集里",
  'suggest.dismiss': "不要",
  'suggest.create': "建立",
  'suggest.add': "加入",
  'suggest.done': "已更新合集“{name}”",
  'suggest.more': "再显示一些（还有 {n} 组）",
  'suggest.restore': "重新显示点过“不要”的建议",
  'err.COLLECTION_NAME_INVALID': "合集名称需为 1–30 字",
  'err.COLLECTION_NAME_DUP': "已有同名合集",
  'settings.folders': '文件夹',
  'settings.foldersCollections': "文件夹与合集",
  'settings.tags': "标签",
  'settings.tagTranslateSwitch': '标签筛选显示翻译',
  'settings.tagTranslateHint': '影响标签筛选与详情页；没有翻译的标签显示原文。翻译有中文和日文，按界面语言显示（英文界面显示原文）。开启后每天最多从 GitHub 下载一次当前语言的翻译数据（中文约 1.3 MB，日文约 1.6 MB）。',
  'settings.tagTrStatus': '翻译数据：{count} 条，{date} 更新',
  'settings.tagTrNone': '尚未下载翻译数据',
  'settings.tagTrUpdating': '更新中…',
  'settings.tagTrUpdateNow': '立即更新',
  'settings.tagTrCredit': '中文翻译数据：EhTagTranslation（CC BY-NC-SA 3.0）',
  'settings.tagTrCreditJa': '日文翻译数据：EhPanda Tag Database（标签列表：EhTagTranslation，CC BY-NC-SA 3.0；日文译名：e-hentaidb.com，CC BY 4.0）',
  'settings.tagTrNoLang': '当前界面语言没有翻译数据，标签将显示原文',
  'settings.share': '分享',
  'settings.shareMode': '从浏览器“分享”到 NH Shelfie 时',
  'settings.shareMode.open': '打开 App 选文件夹',
  'settings.shareMode.quick': '直接收藏',
  'settings.shareModeHint': '“直接收藏”会留在浏览器，并提示“成功收藏”；标题和封面要等下次打开 App 时才会补全。',
  'settings.shareAutoFolders': '直接收藏时自动加入',
  'share.saved': '成功收藏 #{id}',
  'share.duplicate': '重复收藏 #{id}（已在收藏中，未更改）',
  'share.notNh': '不是 nhentai 的本子',
  'share.failed': '收藏失败，请打开 App 再试',
  'share.drained': '已添加刚才分享的 {n} 本',
  'filter.tagFilter': '标签筛选',
  'filter.tagPlaceholder': "标签／作者／角色…",
  'filter.textPlaceholder': '作品名称／备注／ID',
  'filter.tagsSelected': '已选 {n} 个',
  'filter.clear': '全部清除',
  'filter.done': '完成',
  'filter.clearAll': '清除全部筛选',
  'filter.found': '找到 {n} 本',
  'filter.total': "共 {n} 本",
  'random.pick': "随机",
  'random.again': "再抽一本",
  'detail.back': "返回",
  'detail.pages': "{n} 页",
  'detail.openWeb': "打开网页",
  'detail.addFolder': "加入文件夹",
  'detail.showTags': "显示标签",
  'detail.tagHint': "点标签看 App 内的本子；长按可以选多个标签，在 App 内找或到官网搜索。",
  'detail.searchLang': "官网附带语言：{lang}",
  'detail.findInApp': "在 App 内找",
  'detail.searchSite': "到官网搜索",
  'searchLang.app': "跟随 App 语言（{lang}）",
  'searchLang.none': "不附带",
  'searchLang.japanese': "日文",
  'searchLang.chinese': "中文",
  'searchLang.english': "英文",
  'filter.noOption': '没有符合的选项',
  'filter.noTags': '还没有标签（本子补完资料后才会出现）',
  'filter.noResult': '没有符合条件的本子',
  'filter.folderTitle': '文件夹筛选',
  'filter.foldersN': '{n} 个文件夹',
  'tagType.tag': '标签',
  'tagType.artist': '作者',
  'tagType.group': '社团',
  'tagType.character': "角色",
  'tagType.parody': "原作",
  'tagType.category': "分类",
  'tagType.language': "语言",
  'sort.added_desc': '添加时间（新→旧）',
  'sort.added_asc': '添加时间（旧→新）',
  'sort.id_desc': 'ID（大→小）',
  'sort.id_asc': 'ID（小→大）',
  'sort.title': '标题',
  'book.removeFromFolder': '从“{name}”移除',
  'book.delete': '从数据库删除',
  'book.deleteConfirm': '从数据库删除 #{id}？封面文件也会一并删除。',
  'add.placeholder': '输入 ID、#ID 或粘贴网址',
  'add.folders': '文件夹',
  'add.noFolder': '未分类',
  'add.resetFolders': '文件夹恢复默认（未分类、未读）',
  'add.submit': '添加',
  'add.duplicate': '已收藏 #{id}',
  'add.inFolders': '所在文件夹：{names}',
  'add.added': '已添加 #{id}',
  'add.hint': '输入 ID（也可以粘贴网址或 #123456）后点“添加”。标题和封面会在后台自动补全，无需等待。',
  'settings.appearance': "外观与语言",
  'settings.themeColor': '主题颜色',
  'settings.darkMode': '深色模式',
  'settings.dark.system': '跟随系统',
  'settings.dark.light': '浅色',
  'settings.dark.dark': '深色',
  'settings.gridColumns': '封面墙每行列数',
  'settings.language': '语言',
  'settings.language.auto': '跟随系统',
  'settings.backup': "备份与 CSV",
  'settings.download': "下载与存储空间",
  'settings.export': '导出 CSV',
  'settings.import': '导入 CSV',
  'settings.lastExport': '上次导出：{date}',
  'settings.neverExported': '尚未导出过',
  'settings.exportReminder': '已超过 30 天未导出，建议备份一次，以免数据丢失。',
  'settings.pending': '还有 {n} 本等待补全数据或封面',
  'settings.resumeQueue': '继续获取',
  'settings.bgSync': '后台下载',
  'settings.bgSyncHint': '开启后，切到其他 App 或关闭屏幕也会继续补全标题和封面，通知栏会显示进度（不显示标题和封面）。速度不会变快；每天最多连续约 6 小时。',
  'settings.bgSyncDenied': '需要允许通知才能在后台下载。请在系统设置中允许 NH Shelfie 的通知后再试一次。',
  'settings.bgSyncNoPerm': '通知权限已关闭，后台下载目前不起作用。',
  'bgSync.title': '同步中',
  'bgSync.progress': '还剩 {n} 本',
  'bgSync.paused': '同步已暂停，请打开 App 查看',
  'bgSync.stop': '停止',
  'bgSync.channel': '后台下载',
  'settings.queueRunning': '获取中…',
  'settings.refetchMissing': '重新获取所有缺失的封面',
  'settings.refreshInfo': "更新本子信息",
  'settings.refreshInfoHint': "重新查询标题和标签，可以选全部，或只更新缺少作者等标签的本子。",
  'settings.refreshInfoAll': "全部（{n} 本）",
  'settings.refreshInfoMissing': "缺少{type}（{n} 本）",
  'settings.refreshInfoConfirm': "会重新查询 {n} 本的标题和标签，大约需要 {min} 分钟。\n\n已有的封面不会重新获取，文件夹、合集和备注都不变；中途可以停止。",
  'settings.refreshInfoStart': "开始更新",
  'settings.refreshInfoLeft': "还有 {n} 本待更新信息",
  'settings.refreshInfoStop': "停止更新",
  'settings.refreshInfoStopped': "已停止，已经更新的会保留",
  'settings.refreshInfoNone': "没有可以更新的本子",
  'settings.refetchMarked': '已加入 {n} 本，开始获取',
  'settings.coversSize': '封面：{count} 张，{size}',
  'settings.calcSize': '计算封面占用空间',
  'settings.clearCache': '清除封面缓存',
  'settings.cleared': '已清除',
  'settings.advanced': '高级',
  'settings.endpoints': '站点接口',
  'settings.endpointWarning': '只有在站点更换网址时才需要修改。请勿填写来历不明的域名；仅接受 https。',
  'settings.endpointDetail': '详情 API v2（需包含 {id}）',
  'settings.endpointCdn': '封面服务器列表 API（CDN 配置）',
  'settings.endpointPage': '打开网页（需包含 {id}）',
  'settings.save': '保存',
  'settings.restoreDefault': '恢复默认',
  'settings.saved': '已保存',
  'settings.testConnection': '测试连接',
  'settings.testing': '测试中…',
  'settings.testResult': '详情：{detail}\n封面：{cover}',
  'settings.diagnostics': '诊断',
  'settings.fetchLog': '最近 {total} 次获取成功率：{rate}',
  'settings.fetchLogEmpty': '暂无获取记录',
  'settings.about': '关于',
  'settings.help': '使用说明',
  'settings.version': '版本',
  'settings.updateCheck': "检查新版本",
  'settings.updateCheckHint': "每天最多一次，只向 GitHub 读取最新的版本号，不会发送你的数据。",
  'update.available': "有新版本 {v}",
  'update.current': "当前是 {v}。直接覆盖安装即可，收藏会保留。",
  'update.get': "前往下载",
  'update.checking': "检查中…",
  'update.checkNow': "立即检查",
  'update.upToDate': "当前已是最新版本",
  'update.latest': "最新正式版是 {v}",
  'err.UPDATE_FAILED': "查不到最新版本，请确认网络后再试",
  'settings.devModeOn': '已开启开发者模式',
  'settings.devModeOff': '已关闭开发者模式',
  'settings.fetchMode': '获取方式',
  'settings.fetchMode.auto': '自动',
  'settings.fetchMode.native': '原生',
  'settings.fetchMode.webview': 'WebView',
  'settings.lastFetchVia': '上次成功：{via}',
  'settings.resetVerification': '重置验证（清除 Cookie）',
  'settings.verificationReset': '已清除验证数据',
  'settings.tempSize': '封面缓存（临时文件）：{count} 个文件，{size}。收藏的封面不会被删除。',
  'import.preview': '将新增 {ok} 条，跳过 {skip} 条。',
  'import.layout': '同时恢复文件夹顺序、分隔线、合集，以及文件里的设置（例如外观、妈妈模式、标签翻译、分享），会取代当前的设置。',
  'import.syncEta': '标题和封面会在导入后慢慢补全，大约需要 {min} 分钟。',
  'import.syncHintOff': '需要让 App 保持在屏幕上才会继续；切到其他 App 或关闭屏幕就会暂停，下次打开时接着获取。想边用手机边获取，请先到“设置 → 下载与存储空间 → 后台下载”开启。',
  'import.syncHintOn': '已开启后台下载：切到其他 App 或关闭屏幕也会继续，通知栏会显示进度。',
  'import.reasons': '跳过原因：',
  'import.reason.invalid_id': '第 {line} 行 ID 无效',
  'import.reason.duplicate': '第 {line} 行已收藏',
  'import.reason.duplicate_in_file': '第 {line} 行与文件内其他行重复',
  'import.reason.invalid_folder': '第 {line} 行文件夹名称无效',
  'import.reason.invalid_date': '第 {line} 行日期无效',
  'import.reason.too_many_rows': '超过 20,000 行的部分已忽略',
  'settings.exportOrganize': "导出整理用 CSV",
  'settings.exportOrganizeHint': "附上标题、作者、社团和标签，方便交给外部工具重新分类；改好后点“导入 CSV”就能更新文件夹。文件包含你的收藏清单，交给别人前请留意；它不是完整备份。",
  'settings.clearEmpty': "清除空文件夹",
  'settings.clearEmptyHint': "删除里面没有本子的自建文件夹与合集；删除前会先列出名单。未读、典藏和分隔线不受影响。",
  'settings.clearEmptyConfirm': "要删除这 {n} 个空文件夹吗？",
  'settings.clearEmptyDone': "已删除 {n} 个空文件夹",
  'settings.noEmpty': "没有空文件夹",
  'settings.undoFolders': "恢复上次的文件夹更新",
  'settings.undoFoldersHint': "{date} 导入 CSV 时更新了 {n} 本的文件夹。",
  'settings.undoFoldersConfirm': "要把这 {n} 本放回更新前的文件夹吗？\n更新之后对它们做的分类也会一起被取代；那次导入的新本子会保留。",
  'settings.undoFoldersDone': "已恢复 {n} 本的文件夹",
  'import.modeTitle': "要怎么导入？",
  'import.modeHint': "文件里有 {ok} 本新的；另外有 {n} 本已收藏的，文件夹和目前不同。",
  'import.modeUpdate': "添加新的并更新文件夹",
  'import.modeUpdateOnly': "只更新已收藏本子的文件夹",
  'import.modeAdd': "只添加新的",
  'import.modeLayout': "不更新，只恢复顺序和设置",
  'import.updateBooks': "将更新 {n} 本的文件夹：以文件里写的为准，取代原来的文件夹。",
  'import.updateUncat': "其中 {n} 本会变成“未分类”。",
  'import.updateNew': "将新增 {n} 本。",
  'import.updateFolders': "将新增 {n} 个文件夹：",
  'import.updateKeep': "备注、未读、典藏，以及没列在文件里的本子都不会变动。更新后可以在“设置”页面恢复。",
  'import.more': "…还有 {n} 个",
  'import.layoutOnly': "同时恢复文件夹顺序和分隔线。",
  'import.blocked.no_folders': "文件里没有 folders 列，所以不能更新已收藏本子的文件夹。",
  'import.blocked.pipe': "有文件夹名称含有“|”，所以不能更新已收藏本子的文件夹。请先到“管理文件夹”改名。",
  'import.reason.missing_folder': "第 {line} 行缺少文件夹列，保持原样",
  'import.noChange': "已收藏的本子，文件夹都和文件相同，不需要更新。",
  'import.confirmUpdate': "更新",
  'import.updated': "已更新 {n} 本的文件夹，新增 {ok} 本",
  'err.FOLDER_NAME_PIPE': "有文件夹名称含有“|”，导入时会被拆开。请先到“管理文件夹”改名",
  'import.confirm': '导入',
  'import.done': '已导入 {n} 条，数据和封面会在后台慢慢补全。',
  'common.ok': '确定',
  'common.cancel': '取消',
  'common.close': '关闭',
  'common.retry': '重试',
  'common.delete': '删除',
  'common.copied': '无法打开浏览器，已复制链接',
  'common.copy': '复制',
  'common.copiedText': '已复制',
  'common.copyFailed': '无法复制',
  'common.pressAgainToExit': '再按一次返回键退出',
  'err.INVALID_ID': '请输入数字 ID（例如 228922 或 #228922），或粘贴 /g/ 网址',
  'err.DUPLICATE': '这本已经收藏过了',
  'err.OFFLINE': '网络连接不上。请确认手机已联网，再点“重试”',
  'err.TIMEOUT': '网站响应太慢。请稍等一会儿再点“重试”',
  'err.NOT_FOUND': '找不到这个 ID 的本子。请检查号码是否输入正确',
  'err.BLOCKED': '网站暂时拒绝连接。请过几分钟再试',
  'err.CHALLENGE': '网站要求先完成安全验证。请点“进行验证”，完成后会自动重试',
  'challenge.verify': '进行验证',
  'challenge.title': '网站安全验证',
  'challenge.notPassed': '验证未完成',
  'err.RATE_LIMITED': '请求太频繁，网站要求暂停。{sec} 秒后可以再试',
  'err.BAD_FORMAT': '网站的数据格式可能变了，App 暂时无法识别。请到“设置 → 下载与存储空间 → 测试连接”检查，或等待 App 更新',
  'err.COVER_FAILED': '封面下载失败。可以点封面右上角的“⋮”，再点菜单右上角的重新加载',
  'err.STORAGE_FULL': '手机存储空间不足。请清理空间（或到设置“清除封面缓存”）后再试',
  'err.DB_FAILED': '数据保存失败。请重新打开 App 再试',
  'err.FOLDER_NAME_INVALID': '名称需为 1–30 字，且不能和内置文件夹（全部、未分类、未读、典藏）同名',
  'err.FOLDER_NAME_DUP': '已有同名文件夹',
  'err.SEPARATOR_NAME_INVALID': '分隔线名称最多 30 字',
  'err.ENDPOINT_INVALID': '接口格式不正确（需为 https 且包含必要字段）',
  'err.CSV_INVALID': 'CSV 文件无法读取（需为 UTF-8、20 MB 以内，并且有 gallery_id 列）',
  'err.TAGDB_FAILED': '翻译数据更新失败，稍后会自动重试',
  'err.UNKNOWN': '发生意外错误。请重新打开 App 再试；如果一直出现，请反馈',
  'err.WRITE_FAILED': '封面保存失败（不是网络问题）。请到设置点“清除封面缓存”后再试；仍然失败请反馈',
  'book.menu': '更多操作',
  'book.loading': '加载中',
  'book.notFound': '找不到这本',
  'book.metaFailed': '数据读取失败',
  'book.coverFailed': '封面获取失败',
  'book.copyId': '复制 ID',
  'book.idCopied': '已复制 #{id}',
  'book.classify': '分类（选择文件夹）',
  'book.requeued': '已加入后台更新标签和封面',
  'book.refresh': '重新加载（更新标签和封面）',
  'select.count': '已选 {n} 本',
  'select.all': '全选',
  'select.none': '全不选',
  'select.classify': '分类',
  'select.classifyTitle': '将 {n} 本加入文件夹',
  'select.classified': '已将 {n} 本加入 {f} 个文件夹',
  'select.removeFromFolder': '从此文件夹移除',
  'select.removed': '已移除 {n} 本',
  'select.removeUnread': "移除未读",
  'select.unreadRemoved': "已将 {n} 本移出“未读”",
  'select.noUnread': "选中的本子都不在“未读”里",
  'select.delete': '从数据库删除',
  'select.deleteConfirm': '从数据库删除 {n} 本？\n封面文件也会一并删除，无法恢复。',
  'select.deleted': '已删除 {n} 本',
  'queue.rateLimited': '请求太频繁，稍后自动重试（{sec} 秒）',
  'queue.offline': '网络连接不上，{sec} 秒后自动重试',
  'queue.challenge': '网站要求安全验证，后台补全已暂停',
  'queue.progress': '后台补全中，还剩 {n} 本',
  'add.recent': '最近添加',
  'add.read': "最近看过",
  'read.clear': "全部清除",
  'read.clearConfirm': "要清除所有“最近看过”的记录吗？\n收藏的本子不会被删除，但记录无法恢复。",
  'read.empty': "点“打开网页”看过的本子会列在这里。",
  'settings.readHistory': "记录最近看过",
  'settings.readHistoryHint': "点“打开网页”时记下时间，显示在“添加”页面。关闭后不再记录也不显示；原有的记录会保留，要删除请先在列表点“全部清除”。",
  'add.alreadyHere': '#{id} 已在收藏中，文件夹未更改（在：{names}）',
  'add.addedExisting': '已添加 #{id}（原本就在：{names}）',
  'share.noId': '分享的内容里找不到 ID',
  'book.note': "备注",
  'book.notePlaceholder': "输入备注（点旁边空白处自动保存）",
  'settings.showNote': "在封面下方显示备注",
  'settings.recentLimit': "“最近添加”和“最近看过”显示条数",
  'settings.web': "打开网页",
  'settings.openMode': "打开网页方式",
  'settings.openMode.external': "外部浏览器",
  'settings.openMode.custom_tab': "App 内浏览器",
  'settings.openModeHint': "用外部浏览器时，从网页“分享”回 App 后原来的网页还在；App 内浏览器会在分享时被关掉。",
  'settings.coverTap': "点封面时",
  'settings.coverTap.detail': "详情页",
  'settings.coverTap.web': "直接打开网页",
  'settings.coverTapHint': "“文件夹”页面的封面和“最近添加”都适用。详情页可以看标签、整理文件夹，也能打开网页。",
  'settings.searchLang': "官网搜索附带语言",
  'settings.searchLangHint': "在详情页长按标签，可以选一个或多个到官网搜索；这里决定是否只找某种语言的本子。",
  'settings.mama': "妈妈模式",
  'settings.mamaHint': "旁人看到屏幕时不尴尬。点“⋮”打开的菜单照常显示。",
  'settings.mamaDetail': "详细设置",
  'settings.mamaScope': "应用页面",
  'settings.mamaScope.library': "文件夹页（封面墙）",
  'settings.mamaScope.add': "添加页“最近添加”和“最近看过”（同时隐藏所在文件夹）",
  'settings.mamaHide': "隐藏内容",
  'settings.mamaHide.cover': "封面",
  'settings.mamaHide.title': "标题",
  'settings.mamaHide.note': "备注",
  'filter.mode': '筛选方式',
  'filter.mode.exclude': '排除',
  'filter.mode.any': '包含任一',
  'filter.mode.all': '全部符合',
  'filter.modeHint.exclude': '所选的一个都没有',
  'filter.modeHint.any': '有所选的任意一个即可',
  'filter.modeHint.all': '所选的每一个都要有',
  'filter.modePrefix': '{mode}：{text}',
  'filter.modeDefault': '（默认）',
  'settings.tagShowOriginal': '附注原文',
  'settings.tagShowOriginalHint': '在翻译名称旁用灰色小字显示原文，例如“全彩 full color”。需要先开启上方的显示翻译。',
  'settings.helpHint': '各项功能怎么用，点这里查看',
  help: `点一下标题可以展开或收起。

# 📥 添加本子
## 怎么添加一本？
- 在“添加”页面输入 ID（也可以粘贴网址或 #228922），点“添加”即可，无需等待网络。
- 标题和封面会在后台自动补全，“最近添加”列表会跟着更新。
## 文件夹怎么选？
- 文件夹会记住上次的选择，连续添加时不用每本都重新选。
- 文件夹栏右边的灰色图标可以恢复默认（未分类、未读）。
## 添加已经收藏的本子会怎样？
- 不会重复收藏，只会加入新选的文件夹。

# 🔗 从浏览器分享
## 怎么从浏览器收藏？
- 在 nhentai 的网页点 Android 的“分享”，选择 NH Shelfie。
## 两种分享方式
- “打开 App 选文件夹”（默认）：打开 App 并填好 ID，选好文件夹后点“添加”。
- “直接收藏”：停留在浏览器，提示“成功收藏”；标题和封面要等下次打开 App 时才补全。
- 在“设置”页面的“分享”切换。
## 直接收藏的本子放在哪里？
- 放进“直接收藏时自动加入”设置的文件夹（默认是未读）。
- 已收藏过的本子不会有任何更改。

# 📁 文件夹与分类
## 固定的四个文件夹
- “全部”“未分类”“未读”“⭐ 典藏”固定在最上方，不能重命名或删除。
- “未分类”指没有放进任何自建文件夹的本子（未读、典藏不算）。
## 未读和典藏怎么用？
- 新本子默认放进“未读”；看完后点“⋮”→“从‘未读’移除”。
- 喜欢的本子可以加进“典藏”。
## 怎么整理自己的文件夹？
- 一本可以放进多个文件夹。
- 在文件夹菜单里：按住“≡”拖动排序，点“⋯”重命名或删除，最下方可以新建文件夹。
- “管理文件夹”可以新建分隔线，给文件夹分组。
## 怎么清掉没有本子的文件夹？
- 在“设置”页面的“文件夹与合集”点“清除空文件夹”，会先列出名单再删除。
## 合集怎么用？
- 把同一套的本子放在一起，按集数排列；列在文件夹菜单的最下方。
- 合集默认折叠，点“合集”标题可以展开或收起，所有文件夹菜单会一起改变。
- 能选文件夹的地方都能选合集，也能点“＋ 新建合集”。
- 在文件夹菜单点合集右边的“⋯”→“调整集数”，可以拖动顺序或移出。
- 在详情页点合集的名称，会列出整个合集；长按封面再点“全选”，可以一次分类。
- 只放在合集里、没有文件夹的本子，仍算“未分类”。
## 想自动找出同一套的本子？
- 在“设置”页面的“文件夹与合集”点“查找可能的合集”，会根据标题和作者列出建议，点“建立”才会真的建立。
- 没有标作者和社团的本子，只会互相比对标题，建议上会注明，请多看一眼再建立。
- 同一集有多本时会框起来，可以比对封面，点“⋮”删掉多余的。
- 点“不要”后不再列出；之后有新的一集才会再问一次。

# 🔍 搜索与筛选
## 怎么找本子？
- “文件夹”页面顶部第一行：输入文字查找标签、作者、社团、角色或分类，勾选后即可筛选。
- 第二行：输入标题、备注或 ID 搜索；右边是文件夹筛选，可以一次勾选多个。
## “筛选方式”是什么？
- 排除：所选的一个都没有。
- 包含任一：有所选的任意一个即可。
- 全部符合：所选的每一个都要有。
- 标签和文件夹分开设置；标签默认“全部符合”，文件夹默认“包含任一”。
## 怎么取消筛选？
- “全部清除”只取消勾选。
- “清除全部筛选”会回到完全没有筛选的状态。
## 怎么排序？
- 第一行右边可以选择排序方式，每个文件夹各自记住。

# 📖 单本菜单（⋮）
## 怎么打开？
- 点封面右上角的“⋮”，或在“最近添加”长按一本。
## 可以做什么？
- 查看完整标题、写备注（点旁边空白处自动保存）、复制 ID。
- 分类：勾选后立即保存，不用点确定。
- 从当前文件夹移除，或把这本删除。
## 封面或数据有问题？
- 菜单右上角的灰色重新加载图标会重新查询这本，更新标签和封面。
- 想一次更新很多本，在“设置”页面的“下载与存储空间”点“更新本子信息”，可以选全部，或只选缺少作者等标签的本子。
- 有些作品本来就没有作者或社团，更新后仍可能是空的。

# ☑️ 多选
## 一次处理很多本
- 长按封面进入多选模式，点封面选中或取消。
- 底部可以批量分类、移除未读、从此文件夹移除或删除。
- 点“已选 N 本”旁的重新加载图标，可以更新所选本子的标题和标签；已有的封面不会重新获取。
- 按返回键退出多选。

# 🌐 详情页与打开网页
## 怎么看本子的网页？
- 点封面或“最近添加”的横条进入详情页，再点“打开网页”。
- 想跳过详情页，在“设置”页面的“点封面时”选“直接打开网页”。
## 怎么找最近看过的本子？
- 在“添加”页面点“最近看过”，会按时间列出点过“打开网页”的本子；下次打开会停在上次选的那一边。
- 点“全部清除”可以清掉记录，收藏的本子不会删除；不想记录可以在“设置”页面关闭“记录最近看过”。
## 详情页可以做什么？
- 看完整标题、页数、备注和所有标签，也能加入或移出文件夹。
- 点标签：只列出你收藏中有这个标签的本子；按返回键会回到详情页，再按一次回到原来的位置。
- 长按标签：可以接着点其他标签一起选，再点“在 App 内找”或“到官网搜索”，找同时有这些标签的本子；选越多，结果越少。
- 到官网搜索时要附带哪种语言，在“设置”页面的“官网搜索附带语言”选。
- 原作与语言只供查看，点了没有动作。
## 不知道看哪本？
- 点“文件夹”页面的“随机”，会从当前列出的本子里抽一本。
## 用哪个浏览器打开？
- 在“设置”页面的“打开网页”可以选外部浏览器（默认）或 App 内浏览器。

# 🏷️ 标签翻译
## 让标签显示中文或日文
- 在“设置”页面的“标签”打开“标签筛选显示翻译”。
- 繁中、简中显示中文，日本語显示日文，English 显示原文；没有翻译的标签显示原文。
- 输入原文或翻译都能搜到。
## 想同时看到原文？
- 打开“附注原文”，翻译旁边会用灰色小字显示原文。
## 会改动我的数据吗？
- 不会，只影响标签筛选的显示。
- 翻译数据每天最多从 GitHub 下载一次。

# 🙈 妈妈模式
## 不想让旁人看到封面
- 在“设置”页面打开“妈妈模式”，封面会换成灰色方块。
- 也可以隐藏标题或备注。
## 可以调整什么？
- “详细设置”可以选择应用在哪个页面、隐藏哪些内容。
- 点“⋮”打开的菜单照常显示。

# 💾 备份与换机
## 怎么备份？
- 在“设置”页面的“备份与 CSV”点“导出 CSV”，通过分享面板保存到网盘或发给自己。
- 建议每个月导出一次。
## 怎么搬到新手机？
- 新手机安装后点“导入 CSV”，标题和封面会根据 ID 重新获取。
- CSV 也包含文件夹顺序、分隔线、未读和典藏、合集，以及外观、妈妈模式、标签翻译、分享等设置。后台下载要在新手机重新开启。
## 想用外部工具整理文件夹？
- 点“导出整理用 CSV”，文件会附上标题、作者、社团和标签。
- 只改 folders 列：多个文件夹用 | 隔开，留空就是未分类；写新名称会自动创建文件夹。
- 改好后点“导入 CSV”，选择更新已收藏本子的文件夹；没列在文件里的本子不会变动。
- 结果不满意，可以在“设置”页面的“备份与 CSV”点“恢复上次的文件夹更新”。
## 怎么知道有新版本？
- 有新版本时，“设置”页面的图标会出现红点，最上方有下载按钮。
- 下载后直接覆盖安装，不要先卸载，否则收藏会一起删除。
- 不想检查，可以在“设置”页面的“关于”关闭。

# ⏬ 后台下载
## 什么时候会获取标题和封面？
- 默认只在 App 显示在屏幕上时才会获取。
## 想边用手机边获取？
- 在“设置”页面的“下载与存储空间”打开“后台下载”，切到别的 App 或关闭屏幕也会继续，通知栏会显示进度。
- 需要允许通知；速度不会变快。

# ❓ 获取不到数据？
## 出现“请求太频繁”或“网络连接不上”
- App 会自动重试，无需处理。
## 要求安全验证
- 点提示栏里的“进行验证”。
## 一直获取不到
- 到“设置”页面的“下载与存储空间”点“测试连接”检查。

🔒 所有数据只保存在这台手机上，不会上传到任何服务器。`,
}

const en = {
  'nav.folders': 'Folders',
  'nav.add': 'Add',
  'nav.settings': 'Settings',
  'folder.all': 'All',
  'folder.uncat': 'Uncategorized',
  'folder.unread': 'Unread',
  'folder.fav': 'Favorites',
  'folder.new': 'New folder',
  'folder.namePlaceholder': 'Folder name (1–30 chars)',
  'folder.rename': 'Rename',
  'folder.delete': 'Delete folder',
  'folder.more': 'More actions',
  'folder.dragHandle': 'Hold and drag to reorder',
  'folder.deleteConfirm': 'Delete folder "{name}"?\nBooks are kept; books without any folder go to "Uncategorized".',
  'folder.empty': 'No books here yet',
  'folder.emptyHint': 'Go to the Add page and enter an ID',
  'folder.manage': 'Manage folders',
  'folder.manageHint': 'Hold "≡" and drag to reorder; tap an item to rename or delete it. All, Uncategorized, Unread and Favorites stay on top and can\'t be changed.',
  'sep.title': 'Divider',
  'sep.new': 'New divider',
  'sep.namePlaceholder': 'Divider name (optional, up to 30 characters)',
  'sep.delete': 'Delete divider',
  'collection.title': "Collections",
  'collection.new': "New collection",
  'collection.picked': "{n} selected",
  'collection.namePlaceholder': "Collection name (1–30 characters)",
  'collection.edit': "Reorder volumes",
  'collection.editHint': "Hold \"≡\" and drag to reorder. Tap an item to remove it from the collection.",
  'collection.empty': "This collection is empty. Add items from \"⋮ → Folders\" or by multi-selecting.",
  'collection.delete': "Delete collection",
  'collection.deleteConfirm': "Delete the collection \"{name}\"?\nThe items in it are not deleted.",
  'collection.named': "Collection: {name}",
  'collection.position': "{i} of {n}",
  'collection.prev': "Previous",
  'collection.next': "Next",
  'collection.removeHere': "Remove from collection",
  'sort.position': "Volume order",
  'suggest.title': "Find possible collections",
  'suggest.settingsHint': "Looks for items that may belong together, based on title and artist. Nothing is created until you confirm.",
  'suggest.hint': "These are guesses from titles and artists, so check before creating. Tap an item for details, or use \"⋮\" (or long-press) to delete a duplicate. When there are several versions of one volume, only one is ticked.",
  'suggest.episode': "Volume {n}",
  'suggest.compilation': "Compilation",
  'suggest.versions': "{n} versions",
  'suggest.searching': "Searching…",
  'suggest.none': "No new suggestions",
  'suggest.addTo': "Add to the collection \"{name}\"",
  'suggest.noAuthor': "No artist listed. Matched by title only, so check carefully.",
  'suggest.member': "Already in it",
  'suggest.dismiss': "Dismiss",
  'suggest.create': "Create",
  'suggest.add': "Add",
  'suggest.done': "Collection \"{name}\" updated",
  'suggest.more': "Show more ({n} left)",
  'suggest.restore': "Show dismissed suggestions again",
  'err.COLLECTION_NAME_INVALID': "Collection names must be 1–30 characters",
  'err.COLLECTION_NAME_DUP': "A collection with this name already exists",
  'settings.folders': 'Folders',
  'settings.foldersCollections': "Folders & collections",
  'settings.tags': "Tags",
  'settings.tagTranslateSwitch': 'Show translated names in the tag filter',
  'settings.tagTranslateHint': 'Affects the tag filter and the details page; tags without a translation stay as they are. Chinese and Japanese translations are available and follow the app language (English shows the original tags). When on, translation data for the current language (about 1.3 MB for Chinese, 1.6 MB for Japanese) is downloaded from GitHub at most once a day.',
  'settings.tagTrStatus': 'Translation data: {count} entries, updated {date}',
  'settings.tagTrNone': 'Translation data not downloaded yet',
  'settings.tagTrUpdating': 'Updating…',
  'settings.tagTrUpdateNow': 'Update now',
  'settings.tagTrCredit': 'Chinese translation data: EhTagTranslation (CC BY-NC-SA 3.0)',
  'settings.tagTrCreditJa': 'Japanese translation data: EhPanda Tag Database (tag list: EhTagTranslation, CC BY-NC-SA 3.0; Japanese names: e-hentaidb.com, CC BY 4.0)',
  'settings.tagTrNoLang': 'No translation data for the current app language; tags are shown as-is',
  'settings.share': 'Sharing',
  'settings.shareMode': 'When you share from a browser to NH Shelfie',
  'settings.shareMode.open': 'Open app to choose',
  'settings.shareMode.quick': 'Save instantly',
  'settings.shareModeHint': '"Save instantly" keeps you in the browser and shows "Saved". The title and cover are filled in the next time you open the app.',
  'settings.shareAutoFolders': 'Folders for instant saves',
  'share.saved': 'Saved #{id}',
  'share.duplicate': '#{id} is already saved (nothing changed)',
  'share.notNh': 'Not an nhentai gallery',
  'share.failed': "Couldn't save. Open the app and try again",
  'share.drained': 'Added {n} shared item(s)',
  'filter.tagFilter': 'Tag filter',
  'filter.tagPlaceholder': "Tag, artist…",
  'filter.textPlaceholder': 'Title / note / ID',
  'filter.tagsSelected': '{n} selected',
  'filter.clear': 'Clear all',
  'filter.done': 'Done',
  'filter.clearAll': 'Clear all filters',
  'filter.found': '{n} found',
  'filter.total': "{n} items",
  'random.pick': "Random",
  'random.again': "Another one",
  'detail.back': "Back",
  'detail.pages': "{n} pages",
  'detail.openWeb': "Open web page",
  'detail.addFolder': "Add to folder",
  'detail.showTags': "Show tags",
  'detail.tagHint': "Tap a tag to see your saved items; long-press to pick several tags and find them in the app or on the website.",
  'detail.searchLang': "Website language: {lang}",
  'detail.findInApp': "Find in app",
  'detail.searchSite': "Search website",
  'searchLang.app': "App language ({lang})",
  'searchLang.none': "None",
  'searchLang.japanese': "Japanese",
  'searchLang.chinese': "Chinese",
  'searchLang.english': "English",
  'filter.noOption': 'No matching options',
  'filter.noTags': 'No tags yet (they appear after book info is fetched)',
  'filter.noResult': 'No books match these filters',
  'filter.folderTitle': 'Folder filter',
  'filter.foldersN': '{n} folders',
  'tagType.tag': 'Tag',
  'tagType.artist': 'Artist',
  'tagType.group': 'Group',
  'tagType.character': "Character",
  'tagType.parody': "Parody",
  'tagType.category': "Category",
  'tagType.language': "Language",
  'sort.added_desc': 'Added (newest)',
  'sort.added_asc': 'Added (oldest)',
  'sort.id_desc': 'ID (high→low)',
  'sort.id_asc': 'ID (low→high)',
  'sort.title': 'Title',
  'book.removeFromFolder': "Remove from \"{name}\"",
  'book.delete': "Delete from library",
  'book.deleteConfirm': "Delete #{id} from the library? Its cover file will be deleted too.",
  'add.placeholder': "Enter ID, #ID or paste a URL",
  'add.folders': 'Folders',
  'add.noFolder': 'Uncategorized',
  'add.resetFolders': 'Reset folders to default (Uncategorized, Unread)',
  'add.submit': "Add",
  'add.duplicate': 'Already saved #{id}',
  'add.inFolders': 'In folders: {names}',
  'add.added': "Added #{id}",
  'add.hint': "Enter an ID (a URL or #123456 works too) and tap Add. Title and cover are filled in automatically in the background.",
  'settings.appearance': "Appearance & language",
  'settings.themeColor': 'Theme color',
  'settings.darkMode': 'Dark mode',
  'settings.dark.system': 'System',
  'settings.dark.light': 'Light',
  'settings.dark.dark': 'Dark',
  'settings.gridColumns': 'Covers per row',
  'settings.language': 'Language',
  'settings.language.auto': 'System',
  'settings.backup': "Backup & CSV",
  'settings.download': "Downloads & storage",
  'settings.export': 'Export CSV',
  'settings.import': 'Import CSV',
  'settings.lastExport': 'Last export: {date}',
  'settings.neverExported': 'Never exported',
  'settings.exportReminder': 'No export in over 30 days. Back up to avoid data loss.',
  'settings.pending': "{n} waiting for details or cover",
  'settings.resumeQueue': 'Resume fetching',
  'settings.bgSync': 'Background download',
  'settings.bgSyncHint': 'Keeps fetching titles and covers while you use other apps or the screen is off. A notification shows progress (no titles or covers). It is not faster; limited to about 6 hours a day.',
  'settings.bgSyncDenied': 'Background download needs notification permission. Allow notifications for NH Shelfie in system settings, then try again.',
  'settings.bgSyncNoPerm': 'Notifications are turned off, so background download is not active.',
  'bgSync.title': 'Syncing',
  'bgSync.progress': '{n} left',
  'bgSync.paused': 'Sync paused. Open the app to continue.',
  'bgSync.stop': 'Stop',
  'bgSync.channel': 'Background download',
  'settings.queueRunning': 'Fetching…',
  'settings.refetchMissing': 'Re-fetch all missing covers',
  'settings.refreshInfo': "Update item info",
  'settings.refreshInfoHint': "Looks up titles and tags again, for everything or only for items missing a type of tag, such as artist.",
  'settings.refreshInfoAll': "Everything ({n})",
  'settings.refreshInfoMissing': "Missing: {type} ({n})",
  'settings.refreshInfoConfirm': "This looks up titles and tags again for {n} items and takes about {min} min.\n\nExisting covers are not downloaded again. Folders, collections and notes stay as they are, and you can stop at any time.",
  'settings.refreshInfoStart': "Start",
  'settings.refreshInfoLeft': "{n} left to update",
  'settings.refreshInfoStop': "Stop",
  'settings.refreshInfoStopped': "Stopped. Items already updated are kept.",
  'settings.refreshInfoNone': "Nothing to update",
  'settings.refetchMarked': '{n} queued, fetching',
  'settings.coversSize': 'Covers: {count} files, {size}',
  'settings.calcSize': 'Calculate cover storage',
  'settings.clearCache': 'Clear cover cache',
  'settings.cleared': 'Cleared',
  'settings.advanced': 'Advanced',
  'settings.endpoints': 'Site endpoints',
  'settings.endpointWarning': 'Only change these if the site moves. Never enter unknown domains; https only.',
  'settings.endpointDetail': 'Detail API v2 (must contain {id})',
  'settings.endpointCdn': 'Cover server list API (CDN config)',
  'settings.endpointPage': 'Web page (must contain {id})',
  'settings.save': 'Save',
  'settings.restoreDefault': 'Restore defaults',
  'settings.saved': 'Saved',
  'settings.testConnection': 'Test connection',
  'settings.testing': 'Testing…',
  'settings.testResult': 'Detail: {detail}\nCover: {cover}',
  'settings.diagnostics': 'Diagnostics',
  'settings.fetchLog': 'Success rate of last {total} fetches: {rate}',
  'settings.fetchLogEmpty': 'No fetch history yet',
  'settings.about': 'About',
  'settings.help': 'How to use',
  'settings.version': 'Version',
  'settings.updateCheck': "Check for new versions",
  'settings.updateCheckHint': "At most once a day. Only reads the latest version number from GitHub; none of your data is sent.",
  'update.available': "Version {v} is available",
  'update.current': "You have {v}. Install over it; your collection is kept.",
  'update.get': "Download",
  'update.checking': "Checking…",
  'update.checkNow': "Check now",
  'update.upToDate': "You have the latest version",
  'update.latest': "The latest release is {v}",
  'err.UPDATE_FAILED': "Couldn't check for the latest version. Check your connection and try again",
  'settings.devModeOn': 'Developer mode on',
  'settings.devModeOff': 'Developer mode off',
  'settings.fetchMode': 'Fetch method',
  'settings.fetchMode.auto': 'Auto',
  'settings.fetchMode.native': 'Native',
  'settings.fetchMode.webview': 'WebView',
  'settings.lastFetchVia': 'Last success: {via}',
  'settings.resetVerification': 'Reset verification (clear cookies)',
  'settings.verificationReset': 'Verification data cleared',
  'settings.tempSize': 'Cover cache (temporary): {count} files, {size}. Saved covers are not deleted.',
  'import.preview': '{ok} will be added, {skip} skipped.',
  'import.layout': 'Folder order, dividers, collections and the settings in the file (such as appearance, privacy mode, tag translation and sharing) will be restored too, replacing your current settings.',
  'import.syncEta': 'Titles and covers are fetched after the import; this takes about {min} min.',
  'import.syncHintOff': 'Fetching only continues while the app is on screen; it pauses when you switch apps or turn the screen off and resumes next time. To keep going in the background, turn on Settings → Downloads & storage → Background download first.',
  'import.syncHintOn': 'Background download is on: fetching continues while you use other apps or the screen is off, with progress in a notification.',
  'import.reasons': 'Skipped:',
  'import.reason.invalid_id': 'Line {line}: invalid ID',
  'import.reason.duplicate': 'Line {line}: already saved',
  'import.reason.duplicate_in_file': 'Line {line}: duplicate in file',
  'import.reason.invalid_folder': 'Line {line}: invalid folder name',
  'import.reason.invalid_date': 'Line {line}: invalid date',
  'import.reason.too_many_rows': 'Rows beyond 20,000 were ignored',
  'settings.exportOrganize': "Export CSV for organizing",
  'settings.exportOrganizeHint': "Includes titles, artists, groups and tags so an external tool can re-sort your books. Use Import CSV afterwards to update the folders. The file lists your whole collection, so be careful who you give it to; it is not a full backup.",
  'settings.clearEmpty': "Clear empty folders",
  'settings.clearEmptyHint': "Deletes your own folders and collections that contain no books, after showing you the list. Unread, Favorites and dividers are not affected.",
  'settings.clearEmptyConfirm': "Delete these {n} empty folder(s)?",
  'settings.clearEmptyDone': "Deleted {n} empty folder(s)",
  'settings.noEmpty': "No empty folders",
  'settings.undoFolders': "Undo last folder update",
  'settings.undoFoldersHint': "A CSV import on {date} updated the folders of {n} book(s).",
  'settings.undoFoldersConfirm': "Put these {n} book(s) back into their previous folders?\nAny sorting done to them since then is replaced too. Books added by that import are kept.",
  'settings.undoFoldersDone': "Restored the folders of {n} book(s)",
  'import.modeTitle': "How do you want to import?",
  'import.modeHint': "The file has {ok} new book(s), and {n} saved book(s) whose folders differ from the current ones.",
  'import.modeUpdate': "Add new and update folders",
  'import.modeUpdateOnly': "Update folders of saved books",
  'import.modeAdd': "Only add new books",
  'import.modeLayout': "Only restore order and settings",
  'import.updateBooks': "The folders of {n} book(s) will be replaced with the ones in the file.",
  'import.updateUncat': "{n} of them will become \"Uncategorized\".",
  'import.updateNew': "{n} book(s) will be added.",
  'import.updateFolders': "{n} folder(s) will be created:",
  'import.updateKeep': "Notes, Unread, Favorites and books not listed in the file stay as they are. You can undo this on the Settings page.",
  'import.more': "…and {n} more",
  'import.layoutOnly': "Folder order and dividers will be restored too.",
  'import.blocked.no_folders': "The file has no folders column, so folders of saved books cannot be updated.",
  'import.blocked.pipe': "A folder name contains \"|\", so folders of saved books cannot be updated. Rename it in Manage folders first.",
  'import.reason.missing_folder': "Line {line}: folders cell missing, left unchanged",
  'import.noChange': "Saved books already have the folders listed in the file; nothing to update.",
  'import.confirmUpdate': "Update",
  'import.updated': "Updated folders of {n} book(s), added {ok}",
  'err.FOLDER_NAME_PIPE': "A folder name contains \"|\" and would be split on import. Rename it in Manage folders first",
  'import.confirm': 'Import',
  'import.done': "Imported {n}. Details and covers will be filled in gradually in the background.",
  'common.ok': 'OK',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.retry': 'Retry',
  'common.delete': 'Delete',
  'common.copied': 'Could not open a browser; link copied',
  'common.copy': 'Copy',
  'common.copiedText': 'Copied',
  'common.copyFailed': 'Could not copy',
  'common.pressAgainToExit': 'Press back again to exit',
  'err.INVALID_ID': "Enter a numeric ID (e.g. 228922 or #228922) or paste a /g/ URL",
  'err.DUPLICATE': 'This one is already in your collection',
  'err.OFFLINE': 'Can’t reach the network. Check your connection, then tap Retry',
  'err.TIMEOUT': 'The site is responding slowly. Wait a moment, then tap Retry',
  'err.NOT_FOUND': 'No gallery with this ID. Please check the number',
  'err.BLOCKED': 'The site is refusing connections for now. Try again in a few minutes',
  'err.CHALLENGE': 'The site wants a security check first. Tap Verify; it retries automatically afterwards',
  'challenge.verify': 'Verify',
  'challenge.title': 'Site security check',
  'challenge.notPassed': 'Verification not completed',
  'err.RATE_LIMITED': 'Too many lookups; the site asked us to pause. Try again in {sec}s',
  'err.BAD_FORMAT': 'The site’s data format may have changed. Run Settings → Downloads & storage → Test connection, or wait for an app update',
  'err.COVER_FAILED': 'Cover download failed. Tap "⋮" on the cover, then the reload icon at the top right of the menu',
  'err.STORAGE_FULL': 'Your phone is out of storage. Free up space (or Clear cover cache in Settings) and try again',
  'err.DB_FAILED': 'Couldn’t save the data. Restart the app and try again',
  'err.FOLDER_NAME_INVALID': 'Name must be 1–30 chars and not a built-in folder name',
  'err.FOLDER_NAME_DUP': 'A folder with this name already exists',
  'err.SEPARATOR_NAME_INVALID': 'Divider names can be up to 30 characters',
  'err.ENDPOINT_INVALID': 'Invalid endpoint (https and required fields only)',
  'err.CSV_INVALID': 'Cannot read CSV (UTF-8, max 20 MB, needs a gallery_id column)',
  'err.TAGDB_FAILED': "Couldn't update the translation data. It will retry automatically",
  'err.UNKNOWN': 'Something unexpected went wrong. Restart the app; report it if it keeps happening',
  'err.WRITE_FAILED': 'Couldn’t save the cover file (not a network problem). Tap Clear cover cache in Settings and try again; report it if it keeps failing',
  'book.menu': "More actions",
  'book.loading': "Loading",
  'book.notFound': "Not found",
  'book.metaFailed': "Data error",
  'book.coverFailed': "Cover failed",
  'book.copyId': "Copy ID",
  'book.idCopied': "Copied #{id}",
  'book.classify': "Folders…",
  'book.requeued': 'Queued to update tags and cover',
  'book.refresh': 'Reload (update tags and cover)',
  'select.count': "{n} selected",
  'select.all': "Select all",
  'select.none': "Select none",
  'select.classify': "Add to folders",
  'select.classifyTitle': "Add {n} to folders",
  'select.classified': "Added {n} to {f} folder(s)",
  'select.removeFromFolder': "Remove from folder",
  'select.removed': "Removed {n}",
  'select.removeUnread': "Remove from Unread",
  'select.unreadRemoved': "Removed {n} from Unread",
  'select.noUnread': "None of the selected items are in Unread",
  'select.delete': "Delete",
  'select.deleteConfirm': "Delete {n} item(s) from the library?\nTheir cover files will be deleted too. This cannot be undone.",
  'select.deleted': "Deleted {n}",
  'queue.rateLimited': "Too many requests — retrying automatically ({sec}s)",
  'queue.offline': "Can't connect — retrying in {sec}s",
  'queue.challenge': "The site requires verification; background fetching is paused",
  'queue.progress': "Fetching details in background: {n} left",
  'add.recent': "Recently added",
  'add.read': "Recently read",
  'read.clear': "Clear all",
  'read.clearConfirm': "Clear everything in Recently read?\nYour saved items are not deleted, but the history cannot be restored.",
  'read.empty': "Items you open with Open web page are listed here.",
  'settings.readHistory': "Keep reading history",
  'settings.readHistoryHint': "Notes the time when you tap Open web page and lists it on the Add page. When off, nothing is recorded or shown; existing history is kept, so tap Clear all in the list first if you want it deleted.",
  'add.alreadyHere': "#{id} is already saved; folders unchanged (in: {names})",
  'add.addedExisting': "Added #{id} (already in: {names})",
  'share.noId': "No gallery ID found in the shared content",
  'book.note': "Note",
  'book.notePlaceholder': "Add a note (saved when you tap elsewhere)",
  'settings.showNote': "Show notes under covers",
  'settings.recentLimit': "Items in \"Recently added\" and \"Recently read\"",
  'settings.web': "Opening pages",
  'settings.openMode': "Open pages in",
  'settings.openMode.external': "External browser",
  'settings.openMode.custom_tab': "In-app browser",
  'settings.openModeHint': "With the external browser, the page stays open after you share it back to the app; the in-app browser closes when you share.",
  'settings.coverTap': "Tapping a cover",
  'settings.coverTap.detail': "Details page",
  'settings.coverTap.web': "Web page",
  'settings.coverTapHint': "Applies to covers on the Folders page and to \"Recently added\". The details page shows tags and folders, and can open the web page.",
  'settings.searchLang': "Language for website search",
  'settings.searchLangHint': "Long-press tags on the details page to search the website for one or more of them; choose whether to limit results to one language.",
  'settings.mama': "Privacy mode",
  'settings.mamaHint': "Nothing awkward if someone glances at your screen. The \"⋮\" menu still shows everything.",
  'settings.mamaDetail': "Details",
  'settings.mamaScope': "Apply to",
  'settings.mamaScope.library': "Folders page (cover grid)",
  'settings.mamaScope.add': "\"Recently added\" and \"Recently read\" on the Add page (also hides folders)",
  'settings.mamaHide': "Hide",
  'settings.mamaHide.cover': "Covers",
  'settings.mamaHide.title': "Titles",
  'settings.mamaHide.note': "Notes",
  'filter.mode': 'Mode',
  'filter.mode.exclude': 'Exclude',
  'filter.mode.any': 'Any',
  'filter.mode.all': 'All',
  'filter.modeHint.exclude': 'Has none of the selected',
  'filter.modeHint.any': 'Has at least one of the selected',
  'filter.modeHint.all': 'Has every one of the selected',
  'filter.modePrefix': '{mode}: {text}',
  'filter.modeDefault': ' (default)',
  'settings.tagShowOriginal': 'Show original names too',
  'settings.tagShowOriginalHint': 'Shows the original tag in small grey text next to the translation, e.g. "全彩 full color". Needs the translation switch above to be on.',
  'settings.helpHint': 'Tap here to see how each feature works',
  help: `Tap a title to expand or collapse it.

# 📥 Adding items
## How do I add an item?
- On the Add page, enter an ID (a URL or #228922 also works) and tap Add — no waiting for the network.
- Title and cover are filled in automatically in the background, and "Recently added" updates by itself.
## How are folders chosen?
- Your last folder choice is remembered, so you don't have to pick it again for every item.
- The grey icon to the right of the folder field resets it to the default (Uncategorized, Unread).
## What if I add an item I already have?
- It isn't saved twice; it is only put into the newly selected folders.

# 🔗 Sharing from the browser
## How do I save from the browser?
- On an nhentai web page, tap Android's Share and choose NH Shelfie.
## Two ways to share
- "Open app to choose" (default): the app opens with the ID filled in; pick folders and tap Add.
- "Save instantly": you stay in the browser and see "Saved". Title and cover are filled in the next time you open the app.
- Switch between them under Sharing on the Settings page.
## Where do instantly saved items go?
- Into the folders set in "Folders for instant saves" (Unread by default).
- Items you already have are left unchanged.

# 📁 Folders
## The four fixed folders
- All, Uncategorized, Unread and ⭐ Favorites are always at the top and can't be renamed or deleted.
- Uncategorized means items that aren't in any folder you created (Unread and Favorites don't count).
## How do Unread and Favorites work?
- New items go into Unread by default; when you're done with one, tap "⋮" → Remove from "Unread".
- Add the ones you like to Favorites.
## How do I organize my own folders?
- An item can be in several folders.
- In the folder menu: drag "≡" to reorder, tap "⋯" to rename or delete, and create a new folder at the bottom.
- Manage folders lets you add dividers to group your folders.
## How do I remove folders with no books?
- Under Folders & collections on the Settings page, tap Clear empty folders; the list is shown before anything is deleted.
## How do collections work?
- They keep a series together in volume order, and are listed at the bottom of the folder menu.
- They are folded by default. Tap the Collections heading to show or hide them; every folder menu changes together.
- Wherever you can pick a folder you can also pick a collection, or tap "＋ New collection".
- In the folder menu, tap "⋯" next to a collection → Reorder volumes to drag items or remove them.
- On the details page, tap a collection's name to list all of it; long-press a cover and select all to sort them in one go.
- Items that are only in a collection still count as Uncategorized.
## Can the app find series for me?
- Under Folders & collections on the Settings page, tap Find possible collections. Suggestions are based on title and artist; nothing is created until you tap Create.
- Items with no artist or group are only compared with each other, by title. These suggestions are labeled, so check them carefully.
- Several versions of one volume are grouped so you can compare covers; tap "⋮" to delete the extra ones.
- Dismissed suggestions stay hidden until a new volume appears.

# 🔍 Search and filters
## How do I find an item?
- First row of the Folders page: type to find a tag, artist, group, character or category, then tick it to filter.
- Second row: search by title, note or ID; the folder filter on the right lets you tick several folders.
## What is "Mode"?
- Exclude: has none of the selected.
- Any: has at least one of the selected.
- All: has every one of the selected.
- Tags and folders each have their own mode; tags default to All, folders default to Any.
## How do I clear the filters?
- "Clear all" only unticks.
- "Clear all filters" goes back to no filtering at all.
## How do I sort?
- Choose the sort order on the right of the first row; each folder remembers its own.

# 📖 Item menu (⋮)
## How do I open it?
- Tap "⋮" at the top-right of a cover, or long-press an item in "Recently added".
## What can I do there?
- See the full titles, write a note (saved when you tap elsewhere) and copy the ID.
- Choose folders: saved as you tick, no OK button needed.
- Remove the item from the current folder, or delete it.
## Something wrong with the cover or info?
- The grey reload icon at the top right of the menu looks the item up again and updates its tags and cover.
- To update many items at once, tap Update item info under Downloads & storage on the Settings page; choose everything or only items missing a type of tag, such as artist.
- Some works simply have no artist or group, so those may still be empty afterwards.

# ☑️ Multi-select
## Handle many items at once
- Long-press a cover to start selecting; tap covers to select or deselect.
- Use the bottom bar to add to folders, remove from Unread, remove from this folder or delete.
- Tap the reload icon next to the selected count to update the titles and tags of those items; existing covers are not downloaded again.
- Press Back to leave multi-select.

# 🌐 Details page and web pages
## How do I view an item's web page?
- Tap a cover or a row in "Recently added" to open its details page, then tap Open web page.
- To skip the details page, set "Tapping a cover" to Web page on the Settings page.
## How do I find what I read recently?
- Tap Recently read on the Add page to list items you opened with Open web page, newest first; the app remembers which list you chose.
- Clear all removes the history but not your saved items; to stop recording, turn off Keep reading history on the Settings page.
## What can I do on the details page?
- See the full title, page count, note and all tags, and add or remove folders.
- Tap a tag to list your saved items with that tag. Press Back to return to the details page, and again to return to where you were.
- Long-press a tag, then tap more tags to select them too. Find in app or Search website lists items that have all of them; the more you pick, the fewer results.
- Choose the language for website searches under "Language for website search" on the Settings page.
- Parody and language are shown for reference only.
## Can't decide what to read?
- Tap Random on the Folders page to pick one from the items currently listed.
## Which browser is used?
- Under Opening pages on the Settings page, choose the external browser (default) or the in-app browser.

# 🏷️ Tag translation
## Show tags in Chinese or Japanese
- Under Tags on the Settings page, turn on Show translated names in the tag filter.
- 繁中 / 简中 show Chinese, 日本語 shows Japanese, English shows the original tags; tags without a translation stay as they are.
- You can search by either the original or the translated name.
## Want to see the original too?
- Turn on "Show original names too" and the original appears in small grey text next to the translation.
## Does it change my data?
- No — it only affects how the tag filter is displayed.
- Translation data is downloaded from GitHub at most once a day.

# 🙈 Privacy mode
## Keep covers away from prying eyes
- Turn on Privacy mode on the Settings page and covers are replaced with grey boxes.
- Titles and notes can be hidden too.
## What can I adjust?
- "Details" lets you choose which pages it applies to and what to hide.
- Menus opened with "⋮" are shown as usual.

# 💾 Backup / new phone
## How do I back up?
- Under Backup & CSV on the Settings page, tap Export CSV, then save it to cloud storage or send it to yourself via the share sheet.
- Exporting about once a month is a good habit.
## How do I move to a new phone?
- After installing on the new phone, tap Import CSV; titles and covers are fetched again by ID.
- The CSV also keeps your folder order, dividers, Unread and Favorites, collections, and settings such as appearance, privacy mode, tag translation and sharing. Turn on background download again on the new phone.
## Want to sort folders with an external tool?
- Tap Export CSV for organizing; the file includes titles, artists, groups and tags.
- Only edit the folders column: separate several folders with |, leave it blank for Uncategorized; new names create new folders.
- Then tap Import CSV and choose to update folders of saved books; books not in the file stay as they are.
- Not happy with the result? Under Backup & CSV on the Settings page, tap Undo last folder update.
## How do I know there is a new version?
- A red dot appears on the icon of the Settings page, with a download button at the top of that page.
- Install the download over the old app. Don't uninstall first, or your collection is deleted.
- To stop checking, turn it off under About on the Settings page.

# ⏬ Background download
## When are titles and covers fetched?
- By default, only while the app is on screen.
## Want to keep using your phone meanwhile?
- Under Downloads & storage on the Settings page, turn on Background download: fetching continues when you switch apps or turn off the screen, and a notification shows the progress.
- It needs notification permission and does not make fetching faster.

# ❓ Not loading?
## "Too many requests" or "Can't connect"
- The app retries automatically — nothing to do.
## The site asks for verification
- Tap "Verify" on the notice bar.
## It keeps failing
- Under Downloads & storage on the Settings page, tap Test connection.

🔒 All data stays on this device and is never uploaded anywhere.`,
}

const ja = {
  'nav.folders': 'フォルダ',
  'nav.add': '追加',
  'nav.settings': '設定',
  'folder.all': 'すべて',
  'folder.uncat': '未分類',
  'folder.unread': '未読',
  'folder.fav': 'お気に入り',
  'folder.new': '新しいフォルダ',
  'folder.namePlaceholder': 'フォルダ名（1〜30文字）',
  'folder.rename': '名前を変更',
  'folder.delete': 'フォルダを削除',
  'folder.more': 'その他の操作',
  'folder.dragHandle': '押さえてドラッグで並べ替え',
  'folder.deleteConfirm': 'フォルダ「{name}」を削除しますか？\n本は削除されず、どのフォルダにもない本は「未分類」に戻ります。',
  'folder.empty': 'まだ本がありません',
  'folder.emptyHint': '「追加」ページで ID を入力してください',
  'folder.manage': 'フォルダを管理',
  'folder.manageHint': '「≡」を長押ししてドラッグで並べ替え、タップで名前の変更や削除ができます。「すべて」「未分類」「未読」「お気に入り」は常に先頭にあり、変更できません。',
  'sep.title': '区切り線',
  'sep.new': '区切り線を追加',
  'sep.namePlaceholder': '区切り線の名前（省略可、30 文字まで）',
  'sep.delete': '区切り線を削除',
  'collection.title': "シリーズ",
  'collection.new': "シリーズを追加",
  'collection.picked': "{n} 件選択中",
  'collection.namePlaceholder': "シリーズ名（1～30 文字）",
  'collection.edit': "巻の順番を変更",
  'collection.editHint': "「≡」を押さえたままドラッグで並べ替え。タップするとシリーズから外せます。",
  'collection.empty': "このシリーズはまだ空です。「⋮」のフォルダ選択か、複数選択から追加できます。",
  'collection.delete': "シリーズを削除",
  'collection.deleteConfirm': "シリーズ「{name}」を削除しますか？\n中の作品は削除されません。",
  'collection.named': "シリーズ：{name}",
  'collection.position': "{i}／{n}",
  'collection.prev': "前の巻",
  'collection.next': "次の巻",
  'collection.removeHere': "シリーズから外す",
  'sort.position': "巻の順番",
  'suggest.title': "シリーズの候補を探す",
  'suggest.settingsHint': "タイトルと作者から同じシリーズらしい作品を探します。確認するまで作成されません。",
  'suggest.hint': "タイトルと作者からの推測なので、確認してから作成してください。タップで詳細を表示、「⋮」または長押しで重複した作品を削除できます。同じ巻が複数あるときは 1 冊だけ選ばれています。",
  'suggest.episode': "第 {n} 巻",
  'suggest.compilation': "総集編",
  'suggest.versions': "同じ巻が {n} 冊",
  'suggest.searching': "検索中…",
  'suggest.none': "新しい候補はありません",
  'suggest.addTo': "既存のシリーズ「{name}」に追加",
  'suggest.noAuthor': "作者情報がないため、タイトルだけで照合しています。よく確認してください",
  'suggest.member': "追加済み",
  'suggest.dismiss': "不要",
  'suggest.create': "作成",
  'suggest.add': "追加",
  'suggest.done': "シリーズ「{name}」を更新しました",
  'suggest.more': "さらに表示（残り {n} 組）",
  'suggest.restore': "「不要」にした候補をもう一度表示",
  'err.COLLECTION_NAME_INVALID': "シリーズ名は 1～30 文字で入力してください",
  'err.COLLECTION_NAME_DUP': "同じ名前のシリーズがあります",
  'settings.folders': 'フォルダ',
  'settings.foldersCollections': "フォルダとシリーズ",
  'settings.tags': "タグ",
  'settings.tagTranslateSwitch': 'タグの絞り込みに翻訳名を表示',
  'settings.tagTranslateHint': 'タグの絞り込みと詳細ページに影響します。翻訳のないタグは原文のまま表示されます。翻訳は中国語と日本語があり、アプリの言語に合わせて表示されます（英語では原文のまま）。オンにすると、現在の言語の翻訳データ（中国語は約 1.3 MB、日本語は約 1.6 MB）を GitHub から 1 日 1 回まで取得します。',
  'settings.tagTrStatus': '翻訳データ：{count} 件、{date} 更新',
  'settings.tagTrNone': '翻訳データは未取得です',
  'settings.tagTrUpdating': '更新中…',
  'settings.tagTrUpdateNow': '今すぐ更新',
  'settings.tagTrCredit': '中国語の翻訳データ：EhTagTranslation（CC BY-NC-SA 3.0）',
  'settings.tagTrCreditJa': '日本語の翻訳データ：EhPanda Tag Database（タグ一覧：EhTagTranslation、CC BY-NC-SA 3.0／日本語名：e-hentaidb.com、CC BY 4.0）',
  'settings.tagTrNoLang': '現在のアプリの言語には翻訳データがないため、タグは原文のまま表示されます',
  'settings.share': '共有',
  'settings.shareMode': 'ブラウザから NH Shelfie に共有したとき',
  'settings.shareMode.open': 'アプリを開いて選ぶ',
  'settings.shareMode.quick': 'すぐに保存',
  'settings.shareModeHint': '「すぐに保存」ではブラウザに留まったまま「保存しました」と表示されます。タイトルと表紙は次にアプリを開いたときに取得します。',
  'settings.shareAutoFolders': 'すぐに保存するときの追加先',
  'share.saved': '#{id} を保存しました',
  'share.duplicate': '#{id} は保存済みです（変更なし）',
  'share.notNh': 'nhentai の作品ではありません',
  'share.failed': '保存できませんでした。アプリを開いてもう一度お試しください',
  'share.drained': '共有された {n} 件を追加しました',
  'filter.tagFilter': 'タグ絞り込み',
  'filter.tagPlaceholder': "タグ／作者…",
  'filter.textPlaceholder': 'タイトル／メモ／ID',
  'filter.tagsSelected': '{n} 件選択中',
  'filter.clear': 'すべて解除',
  'filter.done': '完了',
  'filter.clearAll': '絞り込みをすべて解除',
  'filter.found': '{n} 冊見つかりました',
  'filter.total': "全 {n} 冊",
  'random.pick': "ランダム",
  'random.again': "もう 1 冊",
  'detail.back': "戻る",
  'detail.pages': "{n} ページ",
  'detail.openWeb': "ウェブページを開く",
  'detail.addFolder': "フォルダに追加",
  'detail.showTags': "タグを表示",
  'detail.tagHint': "タップでアプリ内の作品を表示。長押しすると複数のタグを選んで、アプリ内または公式サイトで探せます。",
  'detail.searchLang': "サイト検索の言語：{lang}",
  'detail.findInApp': "アプリ内で探す",
  'detail.searchSite': "公式サイトで検索",
  'searchLang.app': "アプリの言語（{lang}）",
  'searchLang.none': "なし",
  'searchLang.japanese': "日本語",
  'searchLang.chinese': "中国語",
  'searchLang.english': "英語",
  'filter.noOption': '一致する候補がありません',
  'filter.noTags': 'タグはまだありません（作品情報の取得後に表示されます）',
  'filter.noResult': '条件に一致する作品がありません',
  'filter.folderTitle': 'フォルダ絞り込み',
  'filter.foldersN': '{n} 個のフォルダ',
  'tagType.tag': 'タグ',
  'tagType.artist': '作者',
  'tagType.group': 'サークル',
  'tagType.character': "キャラクター",
  'tagType.parody': "原作",
  'tagType.category': "カテゴリー",
  'tagType.language': "言語",
  'sort.added_desc': '追加日（新しい順）',
  'sort.added_asc': '追加日（古い順）',
  'sort.id_desc': 'ID（大きい順）',
  'sort.id_asc': 'ID（小さい順）',
  'sort.title': 'タイトル',
  'book.removeFromFolder': "「{name}」から外す",
  'book.delete': "ライブラリから削除",
  'book.deleteConfirm': "#{id} をライブラリから削除しますか？表紙ファイルも削除されます。",
  'add.placeholder': "ID・#ID を入力、または URL を貼り付け",
  'add.folders': 'フォルダ',
  'add.noFolder': '未分類',
  'add.resetFolders': 'フォルダを初期設定に戻す（未分類・未読）',
  'add.submit': "追加",
  'add.duplicate': '#{id} は保存済み',
  'add.inFolders': 'フォルダ：{names}',
  'add.added': "#{id} を追加しました",
  'add.hint': "ID（URL や #123456 も可）を入力して「追加」を押します。タイトルと表紙はバックグラウンドで自動取得されます。",
  'settings.appearance': "外観と言語",
  'settings.themeColor': 'テーマカラー',
  'settings.darkMode': 'ダークモード',
  'settings.dark.system': 'システムに従う',
  'settings.dark.light': 'ライト',
  'settings.dark.dark': 'ダーク',
  'settings.gridColumns': '1 行の表紙数',
  'settings.language': '言語',
  'settings.language.auto': 'システムに従う',
  'settings.backup': "バックアップと CSV",
  'settings.download': "ダウンロードと保存容量",
  'settings.export': 'CSV をエクスポート',
  'settings.import': 'CSV をインポート',
  'settings.lastExport': '前回のエクスポート：{date}',
  'settings.neverExported': 'まだエクスポートしていません',
  'settings.exportReminder': '30 日以上エクスポートしていません。バックアップをおすすめします。',
  'settings.pending': "詳細・表紙の取得待ち {n} 件",
  'settings.resumeQueue': '取得を再開',
  'settings.bgSync': 'バックグラウンドでダウンロード',
  'settings.bgSyncHint': 'オンにすると、他のアプリを使っているときや画面オフのときもタイトルと表紙の取得を続けます。通知に進み具合を表示します（タイトルや表紙は表示しません）。速度は変わりません。1 日に最長約 6 時間までです。',
  'settings.bgSyncDenied': 'バックグラウンドでのダウンロードには通知の許可が必要です。システム設定で NH Shelfie の通知を許可してから、もう一度お試しください。',
  'settings.bgSyncNoPerm': '通知がオフのため、バックグラウンドでのダウンロードは動作していません。',
  'bgSync.title': '同期中',
  'bgSync.progress': '残り {n} 件',
  'bgSync.paused': '同期を一時停止しました。アプリを開いて確認してください。',
  'bgSync.stop': '停止',
  'bgSync.channel': 'バックグラウンドでのダウンロード',
  'settings.queueRunning': '取得中…',
  'settings.refetchMissing': '不足している表紙をすべて再取得',
  'settings.refreshInfo': "作品情報を更新",
  'settings.refreshInfoHint': "タイトルとタグを取得し直します。すべて、または作者などのタグがない作品だけを選べます。",
  'settings.refreshInfoAll': "すべて（{n} 冊）",
  'settings.refreshInfoMissing': "{type}なし（{n} 冊）",
  'settings.refreshInfoConfirm': "{n} 冊のタイトルとタグを取得し直します。約 {min} 分かかります。\n\n取得済みの表紙は再取得しません。フォルダ、シリーズ、メモはそのままです。途中で停止できます。",
  'settings.refreshInfoStart': "更新を開始",
  'settings.refreshInfoLeft': "情報の更新待ち {n} 冊",
  'settings.refreshInfoStop': "更新を停止",
  'settings.refreshInfoStopped': "停止しました。更新済みの情報は残ります",
  'settings.refreshInfoNone': "更新できる作品がありません",
  'settings.refetchMarked': '{n} 冊を取得します',
  'settings.coversSize': '表紙：{count} 枚、{size}',
  'settings.calcSize': '表紙の使用容量を計算',
  'settings.clearCache': '表紙キャッシュを削除',
  'settings.cleared': '削除しました',
  'settings.advanced': '詳細',
  'settings.endpoints': 'サイトのエンドポイント',
  'settings.endpointWarning': 'サイトの URL が変わった時だけ変更してください。https のみ、不明なドメインは入力しないでください。',
  'settings.endpointDetail': '詳細 API v2（{id} を含む）',
  'settings.endpointCdn': '表紙サーバー一覧 API（CDN 設定）',
  'settings.endpointPage': 'ページ（{id} を含む）',
  'settings.save': '保存',
  'settings.restoreDefault': '初期値に戻す',
  'settings.saved': '保存しました',
  'settings.testConnection': '接続テスト',
  'settings.testing': 'テスト中…',
  'settings.testResult': '詳細：{detail}\n表紙：{cover}',
  'settings.diagnostics': '診断',
  'settings.fetchLog': '直近 {total} 回の成功率：{rate}',
  'settings.fetchLogEmpty': '取得履歴はまだありません',
  'settings.about': 'このアプリについて',
  'settings.help': '使い方',
  'settings.version': 'バージョン',
  'settings.updateCheck': "新しいバージョンを確認",
  'settings.updateCheckHint': "1 日 1 回まで、GitHub から最新のバージョン番号だけを読み取ります。あなたのデータは送信しません。",
  'update.available': "新しいバージョン {v} があります",
  'update.current': "現在は {v} です。そのまま上書きインストールでき、コレクションは残ります。",
  'update.get': "ダウンロード",
  'update.checking': "確認中…",
  'update.checkNow': "今すぐ確認",
  'update.upToDate': "最新バージョンです",
  'update.latest': "最新の正式版は {v} です",
  'err.UPDATE_FAILED': "最新バージョンを確認できませんでした。接続を確認してもう一度お試しください",
  'settings.devModeOn': '開発者モードをオンにしました',
  'settings.devModeOff': '開発者モードをオフにしました',
  'settings.fetchMode': '取得方法',
  'settings.fetchMode.auto': '自動',
  'settings.fetchMode.native': 'ネイティブ',
  'settings.fetchMode.webview': 'WebView',
  'settings.lastFetchVia': '前回の成功：{via}',
  'settings.resetVerification': '確認をリセット（Cookie を削除）',
  'settings.verificationReset': '確認データを削除しました',
  'settings.tempSize': '表紙キャッシュ（一時）：{count} 件、{size}。保存済みの表紙は削除されません。',
  'import.preview': '{ok} 件を追加、{skip} 件をスキップします。',
  'import.layout': 'フォルダの順序・区切り線・シリーズと、ファイル内の設定（外観・ママモード・タグ翻訳・共有など）も復元し、現在の設定を置き換えます。',
  'import.syncEta': 'タイトルと表紙はインポート後に少しずつ取得します。約 {min} 分かかります。',
  'import.syncHintOff': 'アプリを画面に表示している間だけ取得します。他のアプリに切り替えたり画面をオフにすると一時停止し、次に開いたときに再開します。バックグラウンドでも続けたい場合は、先に「設定 → ダウンロードと保存容量 → バックグラウンドでダウンロード」をオンにしてください。',
  'import.syncHintOn': 'バックグラウンドでのダウンロードがオンです。他のアプリを使っているときや画面オフのときも取得を続け、通知に進み具合を表示します。',
  'import.reasons': 'スキップ理由：',
  'import.reason.invalid_id': '{line} 行目：ID が無効',
  'import.reason.duplicate': '{line} 行目：保存済み',
  'import.reason.duplicate_in_file': '{line} 行目：ファイル内で重複',
  'import.reason.invalid_folder': '{line} 行目：フォルダ名が無効',
  'import.reason.invalid_date': '{line} 行目：日付が無効',
  'import.reason.too_many_rows': '20,000 行を超えた分は無視しました',
  'settings.exportOrganize': "整理用 CSV をエクスポート",
  'settings.exportOrganizeHint': "タイトル・作者・サークル・タグ付きなので、外部ツールで分類し直せます。編集後に「CSV をインポート」を押すとフォルダを更新できます。コレクションの一覧が含まれるため、渡す相手にはご注意ください。完全なバックアップではありません。",
  'settings.clearEmpty': "空のフォルダを削除",
  'settings.clearEmptyHint': "本が入っていない自作フォルダとシリーズを削除します。削除前に一覧を表示します。未読・お気に入り・区切り線はそのままです。",
  'settings.clearEmptyConfirm': "この {n} 個の空フォルダを削除しますか？",
  'settings.clearEmptyDone': "空フォルダを {n} 個削除しました",
  'settings.noEmpty': "空のフォルダはありません",
  'settings.undoFolders': "前回のフォルダ更新を元に戻す",
  'settings.undoFoldersHint': "{date} の CSV インポートで {n} 冊のフォルダを更新しました。",
  'settings.undoFoldersConfirm': "この {n} 冊を更新前のフォルダに戻しますか？\n更新後に行った分類も置き換えられます。そのとき追加した本は残ります。",
  'settings.undoFoldersDone': "{n} 冊のフォルダを元に戻しました",
  'import.modeTitle': "インポート方法",
  'import.modeHint': "新しい本が {ok} 冊、フォルダが現在と異なる保存済みの本が {n} 冊あります。",
  'import.modeUpdate': "追加してフォルダも更新",
  'import.modeUpdateOnly': "保存済みの本のフォルダを更新",
  'import.modeAdd': "新しい本だけ追加",
  'import.modeLayout': "順序と設定だけ復元",
  'import.updateBooks': "{n} 冊のフォルダを、ファイルに書かれたフォルダに置き換えます。",
  'import.updateUncat': "そのうち {n} 冊は「未分類」になります。",
  'import.updateNew': "{n} 冊を追加します。",
  'import.updateFolders': "{n} 個のフォルダを作成します：",
  'import.updateKeep': "メモ・未読・お気に入りと、ファイルにない本は変わりません。更新後は「設定」ページで元に戻せます。",
  'import.more': "…ほか {n} 個",
  'import.layoutOnly': "フォルダの順序と区切り線も復元します。",
  'import.blocked.no_folders': "ファイルに folders 列がないため、保存済みの本のフォルダは更新できません。",
  'import.blocked.pipe': "名前に「|」を含むフォルダがあるため、保存済みの本のフォルダは更新できません。先に「フォルダを管理」で名前を変更してください。",
  'import.reason.missing_folder': "{line} 行目：フォルダ欄がないため変更なし",
  'import.noChange': "保存済みの本のフォルダはファイルと同じなので、更新は不要です。",
  'import.confirmUpdate': "更新",
  'import.updated': "{n} 冊のフォルダを更新し、{ok} 冊を追加しました",
  'err.FOLDER_NAME_PIPE': "名前に「|」を含むフォルダがあり、インポート時に分割されます。先に「フォルダを管理」で名前を変更してください",
  'import.confirm': 'インポート',
  'import.done': "{n} 件をインポートしました。詳細と表紙はバックグラウンドで順次取得されます。",
  'common.ok': 'OK',
  'common.cancel': 'キャンセル',
  'common.close': '閉じる',
  'common.retry': '再試行',
  'common.delete': '削除',
  'common.copied': 'ブラウザを開けないため、リンクをコピーしました',
  'common.copy': 'コピー',
  'common.copiedText': 'コピーしました',
  'common.copyFailed': 'コピーできませんでした',
  'common.pressAgainToExit': 'もう一度戻るで終了',
  'err.INVALID_ID': "数字の ID（例：228922 や #228922）を入力するか、/g/ の URL を貼り付けてください",
  'err.DUPLICATE': 'すでにコレクションにあります',
  'err.OFFLINE': 'ネットワークにつながりません。接続を確認してから「再試行」を押してください',
  'err.TIMEOUT': 'サイトの応答が遅いです。少し待ってから「再試行」を押してください',
  'err.NOT_FOUND': 'この ID の作品が見つかりません。番号を確認してください',
  'err.BLOCKED': 'サイトが一時的に接続を拒否しています。数分後にお試しください',
  'err.CHALLENGE': 'サイトのセキュリティ確認が必要です。「確認する」を押すと、完了後に自動で再試行します',
  'challenge.verify': '確認する',
  'challenge.title': 'サイトのセキュリティ確認',
  'challenge.notPassed': '確認が完了しませんでした',
  'err.RATE_LIMITED': '検索が多すぎるため、サイトから一時停止を求められました。{sec} 秒後に再試行できます',
  'err.BAD_FORMAT': 'サイトのデータ形式が変わった可能性があります。「設定 → ダウンロードと保存容量 → 接続テスト」で確認するか、アプリの更新をお待ちください',
  'err.COVER_FAILED': '表紙を取得できませんでした。表紙右上の「⋮」を開き、メニュー右上の再読み込みをタップしてください',
  'err.STORAGE_FULL': 'ストレージが不足しています。空き容量を作る（または設定の「表紙キャッシュを削除」）してから再試行してください',
  'err.DB_FAILED': 'データを保存できませんでした。アプリを再起動して再試行してください',
  'err.FOLDER_NAME_INVALID': '1〜30 文字で、組み込みフォルダ名以外にしてください',
  'err.FOLDER_NAME_DUP': '同じ名前のフォルダがあります',
  'err.SEPARATOR_NAME_INVALID': '区切り線の名前は 30 文字までです',
  'err.ENDPOINT_INVALID': 'エンドポイントが正しくありません（https と必須項目が必要）',
  'err.CSV_INVALID': 'CSV を読み込めません（UTF-8、20 MB 以内、gallery_id 列が必要）',
  'err.TAGDB_FAILED': '翻訳データを更新できませんでした。後で自動的に再試行します',
  'err.UNKNOWN': '予期しないエラーが発生しました。アプリを再起動し、続く場合は報告してください',
  'err.WRITE_FAILED': '表紙ファイルを保存できませんでした（ネットワークの問題ではありません）。設定の「表紙キャッシュを削除」を押して再試行し、続く場合は報告してください',
  'book.menu': "その他の操作",
  'book.loading': "読み込み中",
  'book.notFound': "見つかりません",
  'book.metaFailed': "データ取得失敗",
  'book.coverFailed': "表紙取得失敗",
  'book.copyId': "ID をコピー",
  'book.idCopied': "#{id} をコピーしました",
  'book.classify': "フォルダを選択",
  'book.requeued': 'タグと表紙をバックグラウンドで更新します',
  'book.refresh': '再読み込み（タグと表紙を更新）',
  'select.count': "{n} 件選択中",
  'select.all': "すべて選択",
  'select.none': "選択を解除",
  'select.classify': "フォルダに追加",
  'select.classifyTitle': "{n} 件をフォルダに追加",
  'select.classified': "{n} 件を {f} 個のフォルダに追加しました",
  'select.removeFromFolder': "このフォルダから外す",
  'select.removed': "{n} 件を外しました",
  'select.removeUnread': "未読から外す",
  'select.unreadRemoved': "{n} 件を「未読」から外しました",
  'select.noUnread': "選択した作品は「未読」に入っていません",
  'select.delete': "削除",
  'select.deleteConfirm': "{n} 件をライブラリから削除しますか？\n表紙ファイルも削除され、元に戻せません。",
  'select.deleted': "{n} 件を削除しました",
  'queue.rateLimited': "リクエストが多すぎます。自動で再試行します（{sec} 秒）",
  'queue.offline': "接続できません。{sec} 秒後に自動で再試行します",
  'queue.challenge': "サイトの認証が必要なため、バックグラウンド取得を一時停止しています",
  'queue.progress': "バックグラウンドで取得中：残り {n} 件",
  'add.recent': "最近追加",
  'add.read': "最近読んだ",
  'read.clear': "すべて消去",
  'read.clearConfirm': "「最近読んだ」の履歴をすべて消去しますか？\n保存した本は削除されませんが、履歴は元に戻せません。",
  'read.empty': "「ウェブページを開く」で読んだ本がここに並びます。",
  'settings.readHistory': "読んだ履歴を記録",
  'settings.readHistoryHint': "「ウェブページを開く」を押した時刻を記録し、「追加」ページに表示します。オフにすると記録も表示もしません。これまでの履歴は残るので、消す場合は先に一覧で「すべて消去」を押してください。",
  'add.alreadyHere': "#{id} は保存済みです。フォルダは変更していません（{names}）",
  'add.addedExisting': "#{id} を追加しました（既存：{names}）",
  'share.noId': "共有された内容に ID が見つかりません",
  'book.note': "メモ",
  'book.notePlaceholder': "メモを入力（ほかの場所をタップで自動保存）",
  'settings.showNote': "表紙の下にメモを表示",
  'settings.recentLimit': "「最近追加」と「最近読んだ」の表示件数",
  'settings.web': "ページを開く",
  'settings.openMode': "ページの開き方",
  'settings.openMode.external': "外部ブラウザ",
  'settings.openMode.custom_tab': "アプリ内ブラウザ",
  'settings.openModeHint': "外部ブラウザなら、ページから「共有」でアプリに戻っても元のページが残ります。アプリ内ブラウザは共有時に閉じられます。",
  'settings.coverTap': "表紙をタップしたとき",
  'settings.coverTap.detail': "詳細ページ",
  'settings.coverTap.web': "ウェブページ",
  'settings.coverTapHint': "「フォルダ」ページの表紙と「最近追加」の両方に適用されます。詳細ページではタグの確認、フォルダの整理、ウェブページを開くことができます。",
  'settings.searchLang': "公式サイト検索に加える言語",
  'settings.searchLangHint': "詳細ページでタグを長押しすると、1 つまたは複数のタグを公式サイトで検索できます。結果を特定の言語だけに絞るかを選べます。",
  'settings.mama': "ママモード",
  'settings.mamaHint': "画面を見られても気まずくならないように隠します。「⋮」メニューは通常どおり表示されます。",
  'settings.mamaDetail': "詳細設定",
  'settings.mamaScope': "適用するページ",
  'settings.mamaScope.library': "フォルダページ（表紙一覧）",
  'settings.mamaScope.add': "追加ページの「最近追加」と「最近読んだ」（フォルダ名も隠す）",
  'settings.mamaHide': "隠す内容",
  'settings.mamaHide.cover': "表紙",
  'settings.mamaHide.title': "タイトル",
  'settings.mamaHide.note': "メモ",
  'filter.mode': '条件',
  'filter.mode.exclude': '除外',
  'filter.mode.any': 'いずれか',
  'filter.mode.all': 'すべて',
  'filter.modeHint.exclude': '選んだものを 1 つも含まない',
  'filter.modeHint.any': '選んだもののどれか 1 つを含む',
  'filter.modeHint.all': '選んだものをすべて含む',
  'filter.modePrefix': '{mode}：{text}',
  'filter.modeDefault': '（既定）',
  'settings.tagShowOriginal': '原文も表示',
  'settings.tagShowOriginalHint': '翻訳名の横に原文を小さな灰色の文字で表示します（例：「フルカラー full color」）。上の翻訳表示をオンにしているときだけ有効です。',
  'settings.helpHint': '各機能の使い方はこちら',
  help: `見出しをタップすると開閉できます。

# 📥 作品を追加
## 作品を追加するには？
- 「追加」ページで ID（URL や #228922 も可）を入力し、「追加」を押すだけで完了です。通信を待つ必要はありません。
- タイトルと表紙はバックグラウンドで自動的に取得され、「最近追加」の一覧も更新されます。
## フォルダの選び方
- 前回選んだフォルダを覚えているので、続けて追加するときに毎回選び直す必要はありません。
- フォルダ欄の右にある灰色のアイコンで初期設定（未分類・未読）に戻せます。
## 保存済みの作品を追加すると？
- 二重には保存されず、新しく選んだフォルダに入るだけです。

# 🔗 ブラウザから共有
## ブラウザから保存するには？
- nhentai のウェブページで Android の「共有」から NH Shelfie を選びます。
## 2 つの共有方法
- 「アプリを開いて選ぶ」（既定）：アプリが開いて ID が入力されるので、フォルダを選んで「追加」を押します。
- 「すぐに保存」：ブラウザに留まったまま「保存しました」と表示されます。タイトルと表紙は次にアプリを開いたときに取得します。
- 「設定」ページの「共有」で切り替えます。
## すぐに保存した作品はどこに入る？
- 「すぐに保存するときの追加先」のフォルダ（既定は未読）に入ります。
- 保存済みの作品は何も変更されません。

# 📁 フォルダと分類
## 固定の 4 つのフォルダ
- 「すべて」「未分類」「未読」「⭐ お気に入り」は常に先頭にあり、名前の変更や削除はできません。
- 「未分類」は自分で作ったフォルダに 1 つも入っていない作品です（未読・お気に入りは含みません）。
## 未読とお気に入りの使い方
- 新しい作品は既定で「未読」に入ります。読み終えたら「⋮」→『「未読」から外す』を選びます。
- 気に入った作品は「お気に入り」に追加できます。
## 自分のフォルダを整理するには？
- 1 つの作品を複数のフォルダに入れられます。
- フォルダメニューでは、「≡」を押さえてドラッグで並べ替え、「⋯」で名前の変更・削除、一番下で新規作成ができます。
- 「フォルダを管理」では区切り線を追加して、フォルダをグループ分けできます。
## 本が入っていないフォルダを消すには？
- 「設定」ページの「フォルダとシリーズ」で「空のフォルダを削除」を押すと、一覧を確認してから削除できます。
## シリーズの使い方
- 同じシリーズの作品をまとめ、巻の順番に並べます。フォルダメニューの一番下に表示されます。
- 初期状態では折りたたまれています。見出しの「シリーズ」を押すと開閉でき、すべてのフォルダメニューに反映されます。
- フォルダを選べる場所ではシリーズも選べ、「＋ シリーズを追加」で新規作成もできます。
- フォルダメニューでシリーズ右側の「⋯」→「巻の順番を変更」を選ぶと、ドラッグで並べ替えたり外したりできます。
- 詳細ページでシリーズ名をタップすると、そのシリーズの作品が一覧表示されます。表紙を長押しして全選択すると、まとめて分類できます。
- シリーズだけに入っていてフォルダに入っていない作品は「未分類」のままです。
## 同じシリーズを自動で探すには？
- 「設定」ページの「フォルダとシリーズ」で「シリーズの候補を探す」を押すと、タイトルと作者から候補を表示します。「作成」を押すまで作成されません。
- 作者もサークルも登録されていない作品は、同じく登録のない作品どうしをタイトルだけで照合します。候補に注意書きが出るので、よく確認してください。
- 同じ巻が複数あるときは枠で囲まれます。表紙を見比べ、「⋮」から不要なものを削除できます。
- 「不要」にした候補は、新しい巻が増えるまで表示されません。

# 🔍 検索と絞り込み
## 作品を探すには？
- 「フォルダ」ページ上部の 1 行目：文字を入力してタグ・作者・サークル・キャラクター・カテゴリーを探し、チェックすると絞り込まれます。
- 2 行目：タイトル・メモ・ID で検索します。右側はフォルダの絞り込みで、複数チェックできます。
## 「条件」とは？
- 除外：選んだものを 1 つも含まない。
- いずれか：選んだもののどれか 1 つを含む。
- すべて：選んだものをすべて含む。
- タグとフォルダは別々に設定します。タグの既定は「すべて」、フォルダの既定は「いずれか」です。
## 絞り込みを解除するには？
- 「すべて解除」はチェックを外すだけです。
- 「絞り込みをすべて解除」は絞り込みのない状態に戻します。
## 並べ替えるには？
- 1 行目の右側で並び順を選べます。フォルダごとに覚えています。

# 📖 作品メニュー（⋮）
## 開き方
- 表紙右上の「⋮」をタップ、または「最近追加」の行を長押しします。
## できること
- 完全なタイトルの確認、メモ（ほかの場所をタップで自動保存）、ID のコピー。
- フォルダ選択：チェックするとすぐ保存されます。確定ボタンは不要です。
- 今のフォルダから外す、または作品を削除する。
## 表紙や情報がおかしいときは？
- メニュー右上の灰色の再読み込みアイコンで作品を再取得し、タグと表紙を更新します。
- まとめて更新するには、「設定」ページの「ダウンロードと保存容量」で「作品情報を更新」を押します。すべて、または作者などのタグがない作品だけを選べます。
- もともと作者やサークルがない作品もあるため、更新後も空のままのことがあります。

# ☑️ 複数選択
## まとめて操作する
- 表紙を長押しすると複数選択モードになり、表紙をタップして選択・解除します。
- 下のバーでまとめてフォルダ追加・未読から外す・このフォルダから外す・削除ができます。
- 「N 件選択中」の横の再読み込みアイコンで、選んだ作品のタイトルとタグを更新できます。取得済みの表紙は再取得しません。
- 戻るボタンで終了します。

# 🌐 詳細ページとウェブページ
## 作品のウェブページを見るには？
- 表紙または「最近追加」の行をタップすると詳細ページが開きます。そこで「ウェブページを開く」を押します。
- 詳細ページを省くには、「設定」ページの「表紙をタップしたとき」で「ウェブページ」を選びます。
## 最近読んだ本を探すには？
- 「追加」ページで「最近読んだ」を押すと、「ウェブページを開く」で開いた本が新しい順に並びます。選んだ側は次回も記憶されます。
- 「すべて消去」で履歴を消せます（保存した本は消えません）。記録したくない場合は「設定」ページの「読んだ履歴を記録」をオフにします。
## 詳細ページでできることは？
- 完全なタイトル、ページ数、メモ、すべてのタグを確認でき、フォルダの追加や解除もできます。
- タグをタップ：保存済みの作品のうち、そのタグが付いたものだけを表示します。戻るキーで詳細ページへ、もう一度押すと元の位置へ戻ります。
- タグを長押し：続けてほかのタグもタップして選べます。「アプリ内で探す」か「公式サイトで検索」を押すと、選んだタグをすべて含む作品を探します。多く選ぶほど結果は少なくなります。
- 公式サイトの検索に加える言語は、「設定」ページの「公式サイト検索に加える言語」で選べます。
- 原作と言語は表示だけで、タップしても何も起きません。
## どれを読むか迷ったら？
- 「フォルダ」ページの「ランダム」を押すと、表示中の作品から 1 冊選びます。
## どのブラウザで開く？
- 「設定」ページの「ページを開く」で外部ブラウザ（既定）かアプリ内ブラウザを選べます。

# 🏷️ タグ翻訳
## タグを中国語・日本語で表示する
- 「設定」ページの「タグ」で「タグの絞り込みに翻訳名を表示」をオンにします。
- 繁中・简中は中国語、日本語は日本語、English は原文で表示されます。翻訳のないタグは原文のままです。
- 原文でも翻訳名でも検索できます。
## 原文も一緒に見たいときは？
- 「原文も表示」をオンにすると、翻訳名の横に原文が小さな灰色の文字で表示されます。
## データは変更される？
- いいえ。タグの絞り込みの表示だけに影響します。
- 翻訳データは GitHub から 1 日 1 回まで取得します。

# 🙈 ママモード
## 表紙を人に見られたくないとき
- 「設定」ページで「ママモード」をオンにすると、表紙が灰色の四角になります。
- タイトルやメモも隠せます。
## 調整できること
- 「詳細設定」で適用するページと隠す内容を選べます。
- 「⋮」で開くメニューは通常どおり表示されます。

# 💾 バックアップと機種変更
## バックアップするには？
- 「設定」ページの「バックアップと CSV」で「CSV をエクスポート」を押し、共有メニューからクラウドに保存するか自分に送ります。
- 月に 1 回ほどエクスポートしておくと安心です。
## 新しい端末に移すには？
- 新しい端末にインストールして「CSV をインポート」を押すと、タイトルと表紙を ID から再取得します。
- CSV にはフォルダの順序・区切り線・未読とお気に入り・シリーズと、外観・ママモード・タグ翻訳・共有などの設定も含まれます。バックグラウンドでのダウンロードは新しい端末で有効にし直してください。
## 外部ツールでフォルダを整理するには？
- 「整理用 CSV をエクスポート」を押すと、タイトル・作者・サークル・タグ付きのファイルを出力します。
- folders 列だけを編集します。複数のフォルダは | で区切り、空欄は未分類、新しい名前は自動で作成されます。
- 編集後に「CSV をインポート」を押し、保存済みの本のフォルダの更新を選びます。ファイルにない本は変わりません。
- 元に戻したいときは「設定」ページの「バックアップと CSV」で「前回のフォルダ更新を元に戻す」を押します。
## 新しいバージョンはどう分かる？
- 「設定」ページのアイコンに赤い点が付き、一番上にダウンロードボタンが出ます。
- ダウンロード後はそのまま上書きインストールします。先にアンインストールするとコレクションも消えます。
- 確認が不要なら、「設定」ページの「このアプリについて」でオフにできます。

# ⏬ バックグラウンドでダウンロード
## タイトルと表紙はいつ取得される？
- 既定では、アプリを画面に表示している間だけ取得します。
## スマホを使いながら取得したいときは？
- 「設定」ページの「ダウンロードと保存容量」で「バックグラウンドでダウンロード」をオンにすると、ほかのアプリに切り替えたり画面を消したりしても続行し、通知に進み具合が表示されます。
- 通知の許可が必要です。取得が速くなるわけではありません。

# ❓ 取得できない時
## 「リクエストが多すぎます」「接続できません」と表示される
- 自動で再試行されます。操作は不要です。
## サイトの認証を求められた
- 通知バーの「確認する」を押してください。
## ずっと取得できない
- 「設定」ページの「ダウンロードと保存容量」で「接続テスト」を押して確認してください。

🔒 すべてのデータはこの端末内だけに保存され、どこにもアップロードされません。`,
}

export const DICTS = { 'zh-TW': zhTW, 'zh-CN': zhCN, en, ja }
export const LANGUAGES = [
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
]

/**
 * 手機語言標籤 → App 語言。
 * zh-CN / zh-SG / zh-Hans(-*) → 简体；zh-TW / zh-HK / zh-MO / zh-Hant(-*) 與其他中文 → 繁體；ja → 日本語；其餘 → English。
 */
export function detectLang(tag) {
  const l = String(tag || '').replace(/_/g, '-').toLowerCase()
  if (/^ja\b/.test(l)) return 'ja'
  if (/^zh\b/.test(l)) {
    if (/\bhant\b/.test(l)) return 'zh-TW'
    if (/\bhans\b/.test(l) || /^zh-(cn|sg|my)\b/.test(l)) return 'zh-CN'
    return 'zh-TW'
  }
  return 'en'
}
