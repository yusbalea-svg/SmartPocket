// Mirrors the backend limits (backend/app/config.py) so users get instant feedback.
export const MAX_FILE_BYTES = 15 * 1024 * 1024
export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
export const ACCEPT_ATTR = '.png,.jpg,.jpeg,.webp,.pdf'
export const SUPPORTED_LABEL = 'PNG, JPG, WEBP or PDF'

const EXTENSIONS = /\.(png|jpe?g|webp|pdf)$/i

/** Returns { title, message } describing why the file can't be attached, or null if it's fine. */
export function checkFile(file) {
  if (!ACCEPTED_TYPES.includes(file.type) && !EXTENSIONS.test(file.name)) {
    return {
      title: `"${file.name}" can't be attached`,
      message: `This file type isn't supported. You can attach ${SUPPORTED_LABEL} files.`,
    }
  }
  if (file.size > MAX_FILE_BYTES) {
    return {
      title: `"${file.name}" is too large`,
      message: `It's ${formatBytes(file.size)}; files can be up to 15 MB.`,
    }
  }
  return null
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
