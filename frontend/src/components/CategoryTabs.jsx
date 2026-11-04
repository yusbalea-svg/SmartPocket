import { LayoutGrid } from 'lucide-react'
import CategoryIcon from './CategoryIcon.jsx'
import { colorClasses } from '../lib/colors.js'

function Tab({ active, activeClass, onClick, children }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
        active ? activeClass : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      {children}
    </button>
  )
}

export default function CategoryTabs({ categories, selectedId, onSelect }) {
  return (
    <nav role="tablist" aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      <Tab active={selectedId == null} activeClass="bg-slate-900 text-white" onClick={() => onSelect(null)}>
        <LayoutGrid className="size-4" aria-hidden="true" />
        All
      </Tab>
      {categories.map((category) => (
        <Tab
          key={category.id}
          active={selectedId === category.id}
          activeClass={colorClasses(category.color).active}
          onClick={() => onSelect(category.id)}
        >
          <CategoryIcon name={category.icon} className="size-4" />
          {category.name}
        </Tab>
      ))}
    </nav>
  )
}
