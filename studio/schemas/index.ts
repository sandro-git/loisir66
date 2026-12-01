import { adherentType } from './adherent'
import { brancheType } from './branche'
import { universType } from './univers'
import { territoireType } from './territoire'
import { accueilType } from './accueil'
import { campagneType } from './campagne'
import { pageType } from './page'
import { aProposType } from './aPropos'
import { mercredisType } from './mercredis'

import type { SchemaPluginOptions } from 'sanity'

export const schema: SchemaPluginOptions = {
  types: [adherentType, brancheType, universType, territoireType, accueilType, campagneType, pageType, aProposType, mercredisType],
  // « accueil » et « aPropos » sont des documents uniques ; « campagne » se crée via « Nouvelle campagne » (identifiant privé).
  templates: (templates) => templates.filter((t) => !['accueil', 'aPropos', 'mercredis', 'campagne'].includes(t.schemaType)),
}
