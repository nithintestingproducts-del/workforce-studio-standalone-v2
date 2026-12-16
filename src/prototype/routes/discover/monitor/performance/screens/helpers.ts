import { CATALOG_CRITERIA } from '../data/seed'

export const CriterionNameLookup = (id: string) => CATALOG_CRITERIA[id]?.name ?? id
