import { iconFor } from '../lib/icons.js'

export default function CategoryIcon({ name, ...props }) {
  const Icon = iconFor(name)
  return <Icon aria-hidden="true" {...props} />
}
