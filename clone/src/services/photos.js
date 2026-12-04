/** 读取相片清单；由 scripts/build-photos.mjs 在构建时生成。 */
export async function fetchPhotos() {
  try {
    // 与播放列表同理：静态托管对 json 缓存很重，带时间戳才能拿到最新
    const response = await fetch(`/photos.json?v=${Date.now()}`, { cache: 'no-cache' })
    if (!response.ok) return []
    const data = await response.json()
    return Array.isArray(data) ? data.filter((p) => p && p.src) : []
  } catch {
    return []
  }
}
