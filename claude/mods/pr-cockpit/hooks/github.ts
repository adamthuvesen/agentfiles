import type { PrCheck, PrSummary, PrThread } from '../types'

type JsonObject = { [key: string]: unknown }

function object(value: unknown): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('expected JSON object')
  return value as JsonObject
}

function string(value: unknown): string {
  if (typeof value !== 'string') throw new Error('expected JSON string')
  return value
}

function boolean(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('expected JSON boolean')
  return value
}

function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('expected JSON array')
  return value
}

function integer(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) throw new Error('expected JSON integer')
  return value
}

const FAILING = new Set(['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'STARTUP_FAILURE'])
const PENDING = new Set(['PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS', 'WAITING', 'REQUESTED'])
const PASSING = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED'])

function check(value: unknown): PrCheck {
  const entry = object(value)
  const name = string(entry.name ?? entry.context)
  const status = entry.status == null ? '' : string(entry.status)
  const outcome = string(entry.conclusion ?? entry.state ?? '')
  if (FAILING.has(outcome)) return { name, status: 'failing' }
  if (PENDING.has(status) || PENDING.has(outcome)) return { name, status: 'pending' }
  if (PASSING.has(outcome)) return { name, status: 'passing' }
  return { name, status: 'unknown' }
}

export function parsePr(text: string): PrSummary {
  const value: unknown = JSON.parse(text)
  const pr = object(value)
  return {
    number: integer(pr.number), title: string(pr.title), url: string(pr.url), state: string(pr.state),
    isDraft: boolean(pr.isDraft), mergeable: string(pr.mergeable),
    reviewDecision: pr.reviewDecision == null || pr.reviewDecision === '' ? 'NO REVIEW' : string(pr.reviewDecision),
    checks: (pr.statusCheckRollup == null ? [] : array(pr.statusCheckRollup)).map(check), threads: [],
  }
}

export function parseRepo(text: string): { owner: string; name: string } {
  const value: unknown = JSON.parse(text)
  const repo = object(value)
  return { owner: string(object(repo.owner).login), name: string(repo.name) }
}

export function parseThreadPage(text: string): { threads: PrThread[]; nextCursor: string | null } {
  const value: unknown = JSON.parse(text)
  const result = object(value)
  if (result.errors !== undefined && array(result.errors).length) throw new Error('GraphQL returned errors')
  const connection = object(object(object(object(result.data).repository).pullRequest).reviewThreads)
  const pageInfo = object(connection.pageInfo)
  const hasNextPage = boolean(pageInfo.hasNextPage)
  const endCursor = pageInfo.endCursor === null ? null : string(pageInfo.endCursor)
  if (hasNextPage && !endCursor) throw new Error('next thread page has no cursor')
  const threads: PrThread[] = []
  for (const value of array(connection.nodes)) {
    const node = object(value)
    const isResolved = boolean(node.isResolved)
    const path = string(node.path)
    const line = node.line === null ? null : integer(node.line)
    const comments = array(object(node.comments).nodes).map(value => {
      const comment = object(value)
      return { author: comment.author === null ? 'unknown' : string(object(comment.author).login), body: string(comment.body) }
    })
    if (!isResolved) threads.push({ path, line, author: comments[0]?.author ?? 'unknown', firstLine: comments[0]?.body.split('\n')[0]?.trim() ?? '' })
  }
  return { threads, nextCursor: hasNextPage ? endCursor : null }
}
