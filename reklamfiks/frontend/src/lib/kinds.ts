import type { Category } from '../ads/types'
import type { UiLang } from './lang'

/** What people call these shops. */
export const KINDS: Record<UiLang, Record<Category, string>> = {
  sq: {
    barber: 'Berber', beauty: 'Sallon', restaurant: 'Restorant', cafe: 'Kafene', fastfood: 'Fast food', garage: 'Autoservis',
    cleaning: 'Pastrim', building: 'Ndërtim', fitness: 'Fitnes', shop: 'Dyqan', other: 'Tjetër',
  },
  de: {
    barber: 'Barber', beauty: 'Coiffeur', restaurant: 'Restaurant', cafe: 'Café', fastfood: 'Take-away', garage: 'Garage',
    cleaning: 'Reinigung', building: 'Bau', fitness: 'Fitness', shop: 'Geschäft', other: 'Anderes',
  },
  en: {
    barber: 'Barber', beauty: 'Salon', restaurant: 'Restaurant', cafe: 'Café', fastfood: 'Takeaway', garage: 'Garage',
    cleaning: 'Cleaning', building: 'Building', fitness: 'Fitness', shop: 'Store', other: 'Other',
  },
}

/** A colour to start with, so a garage doesn't look like a beauty salon. */
export const COLOURS: Record<Category, string> = {
  barber: '#2447d6', beauty: '#c2387e', restaurant: '#b3261e', cafe: '#2f6b4f', fastfood: '#ffc52e', garage: '#f5c400',
  cleaning: '#0b8fb0', building: '#d9480f', fitness: '#b7e32b', shop: '#7a3ff2', other: '#0f766e',
}
