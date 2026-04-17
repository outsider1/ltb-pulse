const counts = new Map<string, { count: number; reset: number }>()

export function rateLimit(key: string, limit = 60, windowMs = 60_000): boolean {
  const now = Date.now()
  const entry = counts.get(key)

  if (!entry || now > entry.reset) {
    counts.set(key, { count: 1, reset: now + windowMs })
    return true
  }

  if (entry.count >= limit) return false

  entry.count++
  return true
}

setInterval(() => {
  const now = Date.now()
  counts.forEach((v, k) => { if (now > v.reset) counts.delete(k) })
}, 300_000)