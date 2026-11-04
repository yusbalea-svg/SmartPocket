import {
  Baby, BookOpen, Briefcase, Car, ChefHat, CreditCard, Dumbbell, FileText, Folder, Gift, GraduationCap,
  Heart, House, KeyRound, Landmark, Laptop, PawPrint, Pill, Plane, Receipt, Shirt, ShoppingBag, Star,
  Ticket, Wrench,
} from 'lucide-react'

// Icons a category can use, keyed by the kebab-case Lucide name stored in the DB.
// Importing a fixed set (instead of every Lucide icon) keeps the bundle small.
export const CATEGORY_ICONS = {
  gift: Gift,
  receipt: Receipt,
  'chef-hat': ChefHat,
  'key-round': KeyRound,
  plane: Plane,
  'credit-card': CreditCard,
  ticket: Ticket,
  'shopping-bag': ShoppingBag,
  'file-text': FileText,
  house: House,
  car: Car,
  heart: Heart,
  pill: Pill,
  'graduation-cap': GraduationCap,
  briefcase: Briefcase,
  landmark: Landmark,
  laptop: Laptop,
  wrench: Wrench,
  shirt: Shirt,
  dumbbell: Dumbbell,
  'paw-print': PawPrint,
  baby: Baby,
  'book-open': BookOpen,
  star: Star,
  folder: Folder,
}

export function iconFor(name) {
  return CATEGORY_ICONS[name] ?? Folder
}
