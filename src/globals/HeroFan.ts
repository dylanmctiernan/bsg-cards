import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

/**
 * Hero Fan — the fanned cards on the homepage, managed as its own setting and
 * linked to the gallery (a relationship to Cards). Pick which cards fan out and
 * drag to set their order; each links to its /gallery/[slug] page. Independent
 * of the gallery's own ordering.
 */
export const HeroFan: GlobalConfig = {
  slug: 'hero-fan',
  label: 'Homepage Fan',
  access: {
    read: () => true,
    update: isEditorOrAdmin,
  },
  fields: [
    {
      name: 'cards',
      label: 'Fanned cards',
      type: 'relationship',
      relationTo: 'cards',
      hasMany: true,
      admin: {
        description:
          'The cards that fan out on the homepage. Pick a handful (5 looks best) and drag to set the fan order. Leave empty to auto-use the first few cards.',
      },
    },
  ],
}
