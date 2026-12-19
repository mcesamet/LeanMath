import type { ModelInput } from './algorithm'
export type EngineRecord = {
  id: string
  project: string
  key: string
  input: ModelInput
  hash: string
  version: string
  library: string
  compiler: string
  manifest: string
  created: number
  start?: number
  finish?: number
  status: 'queued' | 'running' | 'cancelled' | 'verified' | 'failed'
  current: boolean
  source?: string
  log?: string
  workerHash?: string
  command?: string[]
  events?: { at: number; step: string; detail?: string }[]
  exitCode?: number | null
  axioms?: string[]
  reports?: Record<string, string[]>
}
export type Snapshot = {
  worker: { online: boolean; version?: string; lean?: string; library?: string }
  queued: number
  history: EngineRecord[]
  key: string
}
