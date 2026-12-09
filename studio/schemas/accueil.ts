import { defineType, defineField, defineArrayMember } from 'sanity'

// Document unique (id « accueil ») : contenus et liens de la page d'accueil et du pied de page.
export const accueilType = defineType({
  name: 'accueil',
  title: 'Page d’accueil & coordonnées',
  type: 'document',
  groups: [
    { name: 'hero', title: 'Bandeau', default: true },
    { name: 'zoom', title: 'Zoom sur' },
    { name: 'instagram', title: 'Instagram' },
    { name: 'contact', title: 'Coordonnées & réseaux' },
  ],
  fields: [
    defineField({
      name: 'heroTitre',
      title: 'Titre',
      type: 'string',
      group: 'hero',
      initialValue: 'Découvrez les loisirs du 66,',
    }),
    defineField({
      name: 'heroSousTitre',
      title: 'Sous-titre',
      type: 'string',
      group: 'hero',
      initialValue: 'directement auprès des professionnels d’ici.',
    }),
    defineField({
      name: 'slides',
      title: 'Photos du bandeau',
      type: 'array',
      group: 'hero',
      of: [
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [defineField({ name: 'alt', title: 'Texte alternatif', type: 'string' })],
        }),
      ],
      options: { layout: 'grid' },
    }),
    // Encart « Zoom sur » entre « Nos territoires » et Instagram (brief Zoom Avent du 26/11/2026).
    // Retiré automatiquement à la date de fin (heure du serveur) : rien ne se réaffiche l'année suivante sans nouvelle date.
    defineField({
      name: 'zoom',
      title: 'Zoom sur',
      type: 'object',
      group: 'zoom',
      options: { collapsible: false },
      fields: [
        defineField({ name: 'actif', title: 'Afficher l’encart', type: 'boolean', initialValue: false }),
        defineField({
          name: 'fin',
          title: 'Retrait automatique le',
          type: 'datetime',
          description: 'Heure de Paris. Ex : 25/12/2026 à 00:00 pour le calendrier de l’Avent. L’encart disparaît tout seul à cet instant.',
          options: { dateFormat: 'DD/MM/YYYY', timeFormat: 'HH:mm', timeStep: 15 },
          validation: (Rule) => Rule.custom((fin, ctx) => ((ctx.parent as any)?.actif && !fin ? 'Indiquez une date de fin.' : true)),
        }),
        defineField({ name: 'intro', title: 'Phrase sous « Zoom sur »', type: 'string', initialValue: 'Nos idées et temps forts du moment.' }),
        defineField({
          name: 'illustration',
          title: 'Illustration',
          type: 'string',
          options: { list: [{ title: 'Calendrier de l’Avent (dessin)', value: 'calendrier' }, { title: 'Photo', value: 'photo' }], layout: 'radio', direction: 'horizontal' },
          initialValue: 'calendrier',
        }),
        defineField({
          name: 'photo',
          title: 'Photo',
          type: 'image',
          options: { hotspot: true },
          fields: [defineField({ name: 'alt', title: 'Texte alternatif', type: 'string' })],
          hidden: ({ parent }) => (parent as any)?.illustration !== 'photo',
        }),
        defineField({ name: 'surtitre', title: 'Surtitre', type: 'string', description: 'Ex : Le calendrier de l’Avent APLPO' }),
        defineField({ name: 'titre', title: 'Titre', type: 'text', rows: 2, description: 'Un retour à la ligne est conservé.', validation: (Rule) => Rule.max(90).warning('90 caractères maximum conseillés.') }),
        defineField({
          name: 'texte',
          title: 'Texte',
          type: 'array',
          of: [defineArrayMember({ type: 'block', styles: [{ title: 'Normal', value: 'normal' }], lists: [], marks: { decorators: [{ title: 'Gras', value: 'strong' }], annotations: [] } })],
        }),
        defineField({ name: 'signature', title: 'Touche manuscrite', type: 'string', description: 'Ex : De belles idées pour Noël !' }),
        defineField({ name: 'boutonLibelle', title: 'Texte du bouton', type: 'string', initialValue: 'Découvrir sur Instagram' }),
        defineField({ name: 'boutonUrl', title: 'Lien du bouton', type: 'url', description: 'Par défaut : le compte Instagram (onglet Coordonnées & réseaux).' }),
        defineField({ name: 'compte', title: 'Mention sous le bouton', type: 'string', description: 'Ex : @activites_et_loisirs66' }),
      ],
    }),
    defineField({
      name: 'instagramPhotos',
      title: 'Photos « Vos loisirs sur Instagram »',
      type: 'array',
      group: 'instagram',
      of: [
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({ name: 'alt', title: 'Texte alternatif', type: 'string' }),
            defineField({ name: 'lien', title: 'Lien vers la publication', type: 'url' }),
          ],
        }),
      ],
      options: { layout: 'grid' },
    }),
    defineField({ name: 'instagram', title: 'Compte Instagram (URL)', type: 'url', group: 'contact' }),
    defineField({ name: 'facebook', title: 'Page Facebook (URL)', type: 'url', group: 'contact' }),
    defineField({ name: 'linkedin', title: 'Page LinkedIn (URL)', type: 'url', group: 'contact' }),
    defineField({ name: 'email', title: 'E-mail de contact', type: 'string', group: 'contact' }),
    defineField({ name: 'telephone', title: 'Téléphone', type: 'string', group: 'contact' }),
  ],
  preview: { prepare: () => ({ title: 'Page d’accueil & coordonnées' }) },
})
