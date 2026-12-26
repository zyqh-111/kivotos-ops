import recommendationData from '../data/raid-recommendations.json'

export type RaidRecommendationRegion = 'cn' | 'jp' | 'tw' | 'kr' | 'global'
export type RecommendationStatus = 'ready' | 'stale' | 'unavailable'
export type RecommendationSourceKind = 'usage_and_lineups'

export interface RecommendationRegion {
  id: RaidRecommendationRegion
  label: string
}

export interface RecommendationSource {
  id: string
  label: string
  kind: RecommendationSourceKind
  regions: RaidRecommendationRegion[]
  access: 'build_snapshot' | 'imported_snapshot'
  weight: number
  url: string
  endpoint?: string
  note: string
}

export interface RecommendationPolicy {
  defaultRegion: RaidRecommendationRegion
  regions: RecommendationRegion[]
  targetRank: number
  seasonStrategy: string
  mergeStrategy: string
  maxLookbackSeasons: number
  minimumReliableSamples: number
  studentBuckets: {
    core: number
    common: number
    special: number
  }
  lineupLimit: number
}

export interface RecommendationFallback {
  used: boolean
  generatedAt: string | null
  reason: string | null
}

export interface RaidRecommendationSnapshot {
  schemaVersion: number
  generatedAt: string | null
  status: RecommendationStatus
  fallback: RecommendationFallback
  policy: RecommendationPolicy
  sources: RecommendationSource[]
  seasons: unknown[]
  recommendations: unknown[]
}

export const raidRecommendations = recommendationData as RaidRecommendationSnapshot

export const recommendationRegions = raidRecommendations.policy.regions

export function recommendationRegionLabel(region: string) {
  return recommendationRegions.find(item => item.id === region)?.label ?? region
}

export function recommendationSourceLabel(sourceId: string) {
  return raidRecommendations.sources.find(source => source.id === sourceId)?.label ?? sourceId
}
