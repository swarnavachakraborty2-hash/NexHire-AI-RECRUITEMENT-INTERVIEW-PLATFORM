/** Convert GitHub's repository file view URLs into direct image URLs. */
export function getAvatarUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''

  const source = value.trim()
  try {
    const url = new URL(source)
    if (url.hostname.toLowerCase() !== 'github.com') return source

    const parts = url.pathname.split('/').filter(Boolean)
    const fileTypeIndex = parts.findIndex((part) => part === 'blob' || part === 'raw')
    if (parts.length < 5 || fileTypeIndex !== 2) return source

    const [owner, repository, , ...filePath] = parts
    url.hostname = 'raw.githubusercontent.com'
    url.pathname = `/${[owner, repository, ...filePath].join('/')}`
    return url.toString()
  } catch {
    return source
  }
}
