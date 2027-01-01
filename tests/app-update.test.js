import { describe, it, expect } from 'vitest'
import { parseVersion, isNewerVersion, parseLatestRelease } from '../src/services/appUpdate.js'

describe('新版本提醒', () => {
  it('版本以數字比較，不是文字', () => {
    expect(isNewerVersion('0.5.10', '0.5.9')).toBe(true)
    expect(isNewerVersion('v0.10.0', '0.9.9')).toBe(true)
    expect(isNewerVersion('1.0.0', '0.99.99')).toBe(true)
    expect(isNewerVersion('0.5.10', '0.5.10')).toBe(false)
    expect(isNewerVersion('0.5.9', '0.5.10')).toBe(false)
    expect(isNewerVersion('0.9.9', '1.0.0')).toBe(false)
  })
  it('測試版、空白與看不懂的版本不提醒', () => {
    for (const v of ['0.4.0-dev.12', '', null, undefined, 'web', '1.2', '1.2.3.4']) {
      expect(parseVersion(v)).toBeNull()
      expect(isNewerVersion('9.9.9', v)).toBe(false)
      expect(isNewerVersion(v, '0.1.0')).toBe(false)
    }
  })
  it('從 GitHub 的回應取出版本', () => {
    expect(parseLatestRelease('{"tag_name":"v0.5.10"}')).toBe('0.5.10')
    for (const t of ['', 'null', '{}', '<html>', '{"tag_name":"nightly"}', '{"tag_name":"<b>1.0.0</b>"}']) expect(parseLatestRelease(t)).toBe('')
  })
})
