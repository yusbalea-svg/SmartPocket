import { AlertTriangle, Inbox, SearchX } from 'lucide-react'
import ItemCard from './ItemCard.jsx'

const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

function Message({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <Icon className="size-10 text-slate-400" aria-hidden="true" />
      <h2 className="mt-3 font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{children}</p>
    </div>
  )
}

export default function ItemGrid({ items, categoriesById, loading, error, search, onOpenItem }) {
  if (error) {
    return (
      <Message icon={AlertTriangle} title="Couldn't load your items">
        {error}
      </Message>
    )
  }

  if (loading && items.length === 0) {
    return (
      <div className={GRID} aria-busy="true" aria-label="Loading items">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
            <div className="aspect-[4/3] animate-pulse bg-slate-200" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return search ? (
      <Message icon={SearchX} title="No matches">
        Nothing matches “{search}”. Try a different word or another category.
      </Message>
    ) : (
      <Message icon={Inbox} title="Nothing here yet">
        Items you save in this category will show up here.
      </Message>
    )
  }

  return (
    <div className={`${GRID} transition-opacity ${loading ? 'opacity-60' : ''}`}>
      {items.map((item) => (
        <ItemCard key={item.id} item={item} category={categoriesById.get(item.category_id)} onOpen={onOpenItem} />
      ))}
    </div>
  )
}
