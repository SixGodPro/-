import { ref } from 'vue'

/**
 * 自定义壁纸：访客从「相片」里挑一张设为背景，只存在他自己的浏览器里。
 * 不经过服务器，不影响其他人。
 */
const STORAGE_KEY = 'sixgodpro-wallpaper'

function read() {
  try {
    return localStorage.getItem(STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

const custom = ref(read())

function persist(url) {
  try {
    if (url) localStorage.setItem(STORAGE_KEY, url)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* 隐私模式下写不进去，忽略即可 */
  }
}

export function useWallpaper() {
  /** 应用一张壁纸；传空字符串等同恢复默认 */
  function apply(url) {
    custom.value = url || ''
    persist(custom.value)
  }

  function reset() {
    apply('')
  }

  /** 只允许相片清单里的图片，避免存进无效地址 */
  function applyFrom(photos, url) {
    if (!Array.isArray(photos)) return false
    const hit = photos.find((p) => p.src === url)
    if (!hit) return false
    apply(hit.src)
    return true
  }

  return { custom, apply, reset, applyFrom }
}
