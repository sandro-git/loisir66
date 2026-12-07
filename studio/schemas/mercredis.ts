import { defineType, defineField, defineArrayMember } from 'sanity'

// Page « Les Mercredis des loisirs » (document unique, id « mercredis ») — maquette v5 du 26/11/2026.
// Tant que l'édition est « en préparation », la page n'annonce aucune date (brief : ne pas supposer de dates).

export const mercredisType = defineType({
  name: 'mercredis',
  title: 'Les Mercredis des loisirs',
  type: 'document',
  groups: [
    { name: 'edition', title: 'Prochaine édition', default: true },
    { name: 'page', title: 'Page' },
  ],
  fields: [
    defineField({
      name: 'etat',
      title: 'État de l’édition',
      type: 'string',
      group: 'edition',
      options: { list: [{ title: 'En préparation', value: 'preparation' }, { title: 'Annoncée (dates confirmées)', value: 'annoncee' }], layout: 'radio' },
      initialValue: 'preparation',
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'titreEtat', title: 'Titre de l’annonce', type: 'string', group: 'edition', initialValue: 'Prochaine édition en préparation', description: 'Ex : Mercredis 23 et 30 juin 2027' }),
    defineField({
      name: 'texteEtat',
      title: 'Texte de l’annonce',
      type: 'text',
      rows: 3,
      group: 'edition',
      initialValue: 'Le rendez-vous se tient traditionnellement les deux derniers mercredis de juin. Les dates et modalités exactes seront confirmées prochainement.',
    }),
    defineField({ name: 'dates', title: 'Dates (une fois confirmées)', type: 'array', group: 'edition', of: [defineArrayMember({ type: 'date' })], hidden: ({ document }) => document?.etat !== 'annoncee' }),
    defineField({
      name: 'programme',
      title: 'Programme, conditions et démarches (une fois annoncés)',
      type: 'array',
      group: 'edition',
      of: [defineArrayMember({ type: 'block', styles: [{ title: 'Normal', value: 'normal' }, { title: 'Intertitre', value: 'h3' }] })],
      hidden: ({ document }) => document?.etat !== 'annoncee',
    }),
    defineField({
      name: 'participants',
      title: 'Structures participantes (une fois annoncées)',
      type: 'array',
      group: 'edition',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'adherent' }] })],
      validation: (Rule) => Rule.unique(),
      hidden: ({ document }) => document?.etat !== 'annoncee',
    }),
    defineField({ name: 'notification', title: 'Afficher l’encart « Me prévenir »', type: 'boolean', group: 'edition', initialValue: true, description: 'Inscription à la liste Brevo dédiée aux annonces des Mercredis.' }),

    defineField({ name: 'photo', title: 'Photo principale', type: 'image', group: 'page', options: { hotspot: true }, fields: [defineField({ name: 'alt', title: 'Texte alternatif', type: 'string' })] }),
    defineField({
      name: 'questions',
      title: 'À savoir (questions / réponses)',
      type: 'array',
      group: 'page',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'question',
          fields: [
            defineField({ name: 'question', title: 'Question', type: 'string', validation: (Rule) => Rule.required() }),
            defineField({ name: 'reponse', title: 'Réponse', type: 'text', rows: 3, validation: (Rule) => Rule.required() }),
          ],
          preview: { select: { title: 'question', subtitle: 'reponse' } },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Les Mercredis des loisirs' }) },
})
