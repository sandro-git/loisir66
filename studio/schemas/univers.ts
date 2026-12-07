import { defineType, defineField, defineArrayMember } from 'sanity'

// Les « univers » de la page d'accueil regroupent une ou plusieurs branches (univers principal d'un adhérent).
// Ordre d'affichage automatique : nombre de membres décroissant (cahier des charges §2).
export const universType = defineType({
  name: 'univers',
  title: 'Univers (accueil)',
  type: 'document',
  fields: [
    defineField({ name: 'titre', title: 'Titre', type: 'string', validation: (Rule) => Rule.required() }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'titre', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'image', title: 'Image', type: 'image', options: { hotspot: true } }),
    defineField({
      name: 'branches',
      title: 'Branches incluses',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'branche' }] })],
    }),
    defineField({
      name: 'motsCles',
      title: 'Synonymes de recherche',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      options: { layout: 'tags' },
      description: 'Mots que les visiteurs peuvent taper pour trouver les activités de cet univers (non affichés). Ex : zoo, ferme, animaux.',
    }),
  ],
  preview: { select: { title: 'titre', media: 'image' } },
})
