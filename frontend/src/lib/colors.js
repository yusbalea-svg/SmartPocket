// Tailwind only generates classes it can see in source, so every badge color is spelled out here.
const PALETTE = {
  emerald: { badge: 'bg-emerald-100 text-emerald-800', tile: 'bg-emerald-50 text-emerald-600', active: 'bg-emerald-600 text-white' },
  amber: { badge: 'bg-amber-100 text-amber-800', tile: 'bg-amber-50 text-amber-600', active: 'bg-amber-500 text-white' },
  rose: { badge: 'bg-rose-100 text-rose-800', tile: 'bg-rose-50 text-rose-600', active: 'bg-rose-600 text-white' },
  sky: { badge: 'bg-sky-100 text-sky-800', tile: 'bg-sky-50 text-sky-600', active: 'bg-sky-600 text-white' },
  blue: { badge: 'bg-blue-100 text-blue-800', tile: 'bg-blue-50 text-blue-600', active: 'bg-blue-600 text-white' },
  indigo: { badge: 'bg-indigo-100 text-indigo-800', tile: 'bg-indigo-50 text-indigo-600', active: 'bg-indigo-600 text-white' },
  violet: { badge: 'bg-violet-100 text-violet-800', tile: 'bg-violet-50 text-violet-600', active: 'bg-violet-600 text-white' },
  pink: { badge: 'bg-pink-100 text-pink-800', tile: 'bg-pink-50 text-pink-600', active: 'bg-pink-600 text-white' },
  orange: { badge: 'bg-orange-100 text-orange-800', tile: 'bg-orange-50 text-orange-600', active: 'bg-orange-500 text-white' },
  teal: { badge: 'bg-teal-100 text-teal-800', tile: 'bg-teal-50 text-teal-600', active: 'bg-teal-600 text-white' },
  lime: { badge: 'bg-lime-100 text-lime-800', tile: 'bg-lime-50 text-lime-700', active: 'bg-lime-600 text-white' },
  slate: { badge: 'bg-slate-200 text-slate-800', tile: 'bg-slate-100 text-slate-600', active: 'bg-slate-700 text-white' },
}

export const COLOR_NAMES = Object.keys(PALETTE)

export function colorClasses(color) {
  return PALETTE[color] ?? PALETTE.slate
}
