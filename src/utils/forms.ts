export function buildFormData(formData: FormData, data: unknown, prefix: string = '') {
  if (data === null || data === undefined) return

  const isFile = (v: unknown): v is Blob | File => v instanceof File || v instanceof Blob

  if (isFile(data)) {
    if (prefix.trim() !== '') formData.append(prefix, data)
    return
  }

  if (typeof data === 'object' && !isFile(data)) {
    if (Array.isArray(data)) {
      for (const [i, value] of data.entries()) {
        const key = `${prefix}[${i}]`
        buildFormData(formData, value, key)
      }
    } else if (data !== null) {
      for (const key of Object.keys(data)) {
        const value = (data as Record<string, unknown>)[key]
        const formKey = prefix ? `${prefix}[${key}]` : key
        buildFormData(formData, value, formKey)
      }
    }
    return
  }

  formData.append(prefix, String(data))
}
