export function formatDateTime(dateString: string | null): string {
  if (!dateString) {
    return '—'
  }
  return new Intl.DateTimeFormat('ar-DZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateString))
}

export function formatBytes(bytes: number | null): string {
  if (bytes == null) {
    return '—'
  }
  if (bytes === 0) {
    return '0 B'
  }
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(value < 10 && i > 0 ? 1 : 0)} ${units[i]}`
}

export function formatBoolean(value: boolean): string {
  return value ? 'نعم' : 'لا'
}

export function formatJson(value: unknown): string {
  if (value == null) {
    return '—'
  }
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}
