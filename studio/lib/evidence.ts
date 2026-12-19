import { createHash } from 'node:crypto'
import { normalize, compile, version, auditReports, type ModelInput } from './algorithm.ts'
import type { EngineRecord } from './records'
export const sha = (s: string) => createHash('sha256').update(s).digest('hex')
type Build = Partial<Pick<EngineRecord, 'library' | 'manifest' | 'compiler' | 'version'>>
/** Newest first. Dashboard and detail views must apply the same evidence rules. */
export function inspect(
  project: ModelInput & { id: string },
  records: EngineRecord[],
  build: Build,
) {
  const input = normalize(project)
  const key = sha(JSON.stringify(input)),
    hash = sha(compile(input))
  const history = records
    .filter((r) => r.project === project.id)
    .slice(0, 12)
    .map((r) => ({
      ...r,
      current:
        Boolean(build.compiler && build.library && build.manifest) &&
        build.version === version &&
        r.version === version &&
        r.key === key &&
        r.hash === hash &&
        r.library === build.library &&
        r.compiler === build.compiler &&
        r.manifest === build.manifest &&
        (r.status !== 'verified' ||
          Boolean(r.source && r.finish && r.log && auditReports(r.source, r.log).ok)) &&
        (!r.source || sha(r.source) === hash),
    }))
  return { key, history }
}
