import { useEffect, useMemo, useState } from 'react'
import Header from './components/Header.jsx'
import CategoryTabs from './components/CategoryTabs.jsx'
import ItemGrid from './components/ItemGrid.jsx'
import ItemDetail from './components/ItemDetail.jsx'
import AddItemModal from './components/AddItemModal.jsx'
import { getCategories, getItems } from './api.js'

const SEARCH_DEBOUNCE_MS = 250

function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

export default function App() {
  const [categories, setCategories] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [openItem, setOpenItem] = useState(null)
  const [adding, setAdding] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const debouncedSearch = useDebounced(search.trim(), SEARCH_DEBOUNCE_MS)
  const categoriesById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    getItems({ categoryId: selectedId, search: debouncedSearch, signal: controller.signal })
      .then((data) => {
        setItems(data)
        setError(null)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [selectedId, debouncedSearch, refreshKey])

  function handleCreated(item) {
    setAdding(false)
    setRefreshKey((k) => k + 1)
    // Show the new item right away, even if the current tab or search would hide it.
    setOpenItem(item)
  }

  const selected = categoriesById.get(selectedId)

  return (
    <div className="min-h-screen">
      <Header
        search={search}
        onSearchChange={setSearch}
        onAdd={() => setAdding(true)}
        canAdd={categories.length > 0}
      />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <CategoryTabs categories={categories} selectedId={selectedId} onSelect={setSelectedId} />

        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold tracking-tight">{selected ? selected.name : 'All items'}</h2>
          {!error && !loading && (
            <span className="text-sm text-slate-500">
              {items.length} {items.length === 1 ? 'item' : 'items'}
            </span>
          )}
        </div>

        <ItemGrid
          items={items}
          categoriesById={categoriesById}
          loading={loading}
          error={error}
          search={debouncedSearch}
          onOpenItem={setOpenItem}
        />
      </main>

      {openItem && (
        <ItemDetail
          item={openItem}
          category={categoriesById.get(openItem.category_id)}
          onClose={() => setOpenItem(null)}
        />
      )}

      {adding && (
        <AddItemModal
          categories={categories}
          defaultCategoryId={selectedId}
          onClose={() => setAdding(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  )
}
