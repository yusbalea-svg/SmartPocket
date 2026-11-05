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

/** category: { name, icon, color, dynamic_fields } */
export function createCategory(category) {
  return request('/api/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(category),
  })
}

function itemForm({ categoryId, title, notes, customData, file }) {
  const body = new FormData()
  body.set('category_id', categoryId)
  body.set('title', title)
  // Always sent so an edit can clear the notes (the server stores '' as no notes).
  body.set('notes', notes ?? '')
  body.set('custom_data', JSON.stringify(customData ?? {}))
  if (file) body.set('file', file)
  return body
}

/** fields: { categoryId, title, notes, customData, file } */
export function createItem(fields) {
  return request('/api/items', { method: 'POST', body: itemForm(fields) })
}

/** Same fields as createItem, plus `removeFile` to drop the current file without replacing it. */
export function updateItem(id, { removeFile, ...fields }) {
  const body = itemForm(fields)
  if (removeFile) body.set('remove_file', 'true')
  return request(`/api/items/${id}`, { method: 'PUT', body })
}

export function deleteItem(id) {
  return request(`/api/items/${id}`, { method: 'DELETE' })
}

export function getItems({ categoryId, search, signal } = {}) {
  const params = new URLSearchParams()
  if (categoryId != null) params.set('category_id', categoryId)
  if (search) params.set('search', search)
  const qs = params.toString()
  return request(`/api/items${qs ? `?${qs}` : ''}`, { signal })
}
