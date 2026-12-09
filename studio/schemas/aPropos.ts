import { defineType, defineField, defineArrayMember } from 'sanity'

// Page « À propos » (document unique, id « aPropos ») — maquette validée du 26/11/2026.
// Les structures sont des références vers les fiches adhérent : pas de nom ni d'adresse saisis deux fois.

const lienFiche = (titre = 'Fiche de la structure (facultatif)') =>
  defineField({
    name: 'fiche',
    title: titre,
    type: 'reference',
    to: [{ type: 'adherent' }],
    description: 'Lien vers la fiche sur le site. Sans fiche (structure qui n’est plus membre), le nom ci-dessous s’affiche sans lien.',
  })

const libelleStructure = defineField({
  name: 'structure',
  title: 'Nom affiché de la structure (facultatif)',
  type: 'string',
  description: 'Par défaut : le nom de la fiche. Obligatoire pour afficher une structure sans fiche. Ex : Base nautique du Parroudé',
})

export const aProposType = defineType({
  name: 'aPropos',
  title: 'À propos',
  type: 'document',
  groups: [
    { name: 'presentation', title: 'Présentation', default: true },
    { name: 'bureau', title: 'Bureau & CA' },
    { name: 'actions', title: 'Actions & adhésion' },
  ],
  fields: [
    // ——— Présentation
    defineField({ name: 'photo', title: 'Photo', type: 'image', group: 'presentation', options: { hotspot: true },
      fields: [defineField({ name: 'alt', title: 'Texte alternatif', type: 'string' })] }),
    defineField({ name: 'legendePhoto', title: 'Touche manuscrite sous la photo', type: 'string', group: 'presentation', initialValue: 'Des passions à partager.' }),
    defineField({
      name: 'presentation',
      title: 'Texte de présentation',
      type: 'array',
      group: 'presentation',
      of: [defineArrayMember({ type: 'block', styles: [{ title: 'Normal', value: 'normal' }], lists: [], marks: { decorators: [{ title: 'Gras', value: 'strong' }], annotations: [] } })],
    }),
    defineField({
      name: 'objectifs',
      title: 'Nos objectifs (5 conseillés)',
      type: 'array',
      group: 'presentation',
      of: [defineArrayMember({ type: 'string' })],
      description: 'Les icônes suivent l’ordre : soleil, calendrier, bulles, poignée de main, diplôme.',
    }),

    // ——— Bureau & CA
    defineField({ name: 'introBureau', title: 'Phrase d’introduction du bureau', type: 'string', group: 'bureau' }),
    defineField({
      name: 'bureau',
      title: 'Membres du bureau',
      type: 'array',
      group: 'bureau',
      description: 'Ordre d’affichage : présidence, vice-présidences, puis trésorerie et secrétariat.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'membreBureau',
          fields: [
            defineField({ name: 'nom', title: 'Prénom et nom', type: 'string', validation: (Rule) => Rule.required() }),
            defineField({
              name: 'fonction',
              title: 'Fonction',
              type: 'string',
              options: { list: ['Présidente', 'Président', 'Vice-présidente', 'Vice-président', 'Trésorière', 'Trésorier', 'Secrétaire'] },
              validation: (Rule) => Rule.required(),
            }),
            defineField({ name: 'territoire', title: 'Territoire représenté (vice-présidences)', type: 'string' }),
            defineField({ name: 'portrait', title: 'Portrait (carré, affiché entier)', type: 'image' }),
            lienFiche(),
            libelleStructure,
          ],
          preview: { select: { title: 'nom', subtitle: 'fonction', media: 'portrait' } },
        }),
      ],
    }),
    defineField({
      name: 'representants',
      title: 'Les représentants de nos branches (CA)',
      type: 'array',
      group: 'bureau',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'brancheCA',
          fields: [
            defineField({ name: 'branche', title: 'Branche', type: 'string', validation: (Rule) => Rule.required() }),
            defineField({
              name: 'membres',
              title: 'Représentants',
              type: 'array',
              of: [
                defineArrayMember({
                  type: 'object',
                  name: 'representant',
                  fields: [
                    defineField({ name: 'nom', title: 'Prénom et nom', type: 'string', validation: (Rule) => Rule.required() }),
                    lienFiche(),
                    libelleStructure,
                  ],
                  preview: { select: { title: 'nom', fiche: 'fiche.nom', structure: 'structure' }, prepare: ({ title, fiche, structure }) => ({ title, subtitle: structure || fiche }) },
                }),
              ],
            }),
          ],
          preview: { select: { title: 'branche' } },
        }),
      ],
    }),

    // ——— Actions & adhésion
    defineField({ name: 'imageMercredis', title: 'Image « Les Mercredis des loisirs »', type: 'image', group: 'actions', options: { hotspot: true } }),
    defineField({ name: 'imageGroupes', title: 'Image « Les loisirs au service des groupes »', type: 'image', group: 'actions', options: { hotspot: true } }),
    defineField({ name: 'brochureMice', title: 'Lien de la brochure MICE', type: 'url', group: 'actions', description: 'PDF hébergé sur un Drive ou un site. Sans lien, le bouton est masqué.' }),
    defineField({ name: 'brochureJeunesse', title: 'Lien de la brochure Jeunesse', type: 'url', group: 'actions' }),
    defineField({ name: 'adhesionUrl', title: 'Lien « Nous rejoindre » (HelloAsso)', type: 'url', group: 'actions', description: 'Formulaire d’adhésion de l’année en cours.' }),
  ],
  preview: { prepare: () => ({ title: 'À propos' }) },
})
