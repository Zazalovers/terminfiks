/** People who get dizzy from movement can switch it off in their system. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
