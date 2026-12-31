// 預覽用：電腦上沒有 Android 分享面板，只在主控台記下要分享的檔案。
export const Share = {
  async share(opts) {
    window.__lastShare = opts
    console.info('[preview] share', opts)
  },
}
