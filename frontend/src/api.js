async function request(path, options) {
  let res
  try {
    res = await fetch(path, options)
  } catch {
    throw new Error('Cannot reach the Smart Pocket server. Is the backend running on port 8000?')
  }
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`
    try {
      const body = await res.json()
      if (typeof body.detail === 'string') detail = body.detail
    } catch {
      // Non-JSON error body; keep the status text.
    }
    throw new Error(detail)
  }
  return res.status === 204 ? null : res.json()
}

export function getCategories() {
  return request('/api/categories')
}

/** fields: { categoryId, title, notes, customData, file } */
export function createItem({ categoryId, title, notes, customData, file }) {
  const body = new FormData()
  body.set('category_id', categoryId)
  body.set('title', title)
  if (notes) body.set('notes', notes)
  body.set('custom_data', JSON.stringify(customData ?? {}))
  if (file) body.set('file', file)
  return request('/api/items', { method: 'POST', body })
}

export function getItems({ categoryId, search, signal } = {}) {
  const params = new URLSearchParams()
  if (categoryId != null) params.set('category_id', categoryId)
  if (search) params.set('search', search)
  const qs = params.toString()
  return request(`/api/items${qs ? `?${qs}` : ''}`, { signal })
}
