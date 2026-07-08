import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { request as playwrightRequest } from '@playwright/test'
import { BACKEND_BASE_URL } from './constants'

const rootDir = fileURLToPath(new URL('.', import.meta.url))
const backendRepoDir = path.resolve(rootDir, '../../apiboxsym--be-monolit-cms')

function runBackendConsole(args: string[]) {
  execFileSync('php', ['bin/console', ...args, '--env=test', '--no-interaction'], {
    cwd: backendRepoDir,
    stdio: 'inherit',
  })
}

/**
 * Runs once before the whole `tests-e2e-full` run (after the `webServer`s
 * are confirmed reachable, per Playwright's execution order — the backend
 * process is already up by the time this runs, just possibly against a
 * stale/pre-migration schema, which is fine: PHP's built-in dev server has
 * no persistent connection pool, so the *next* request after we drop/
 * recreate/migrate gets a fresh connection to the new schema).
 *
 * Drops + recreates + migrates `apiboxsym_test` for a guaranteed-clean
 * slate. No further seeding is needed: migration `Version20260708160100`
 * already inserts a complete `site_settings` row (`title: "site"`) with all
 * 8 groups both frontend apps require to boot — attempting to seed another
 * one here 422s on the entity's unique `title` constraint. Article-level
 * seed data is not created here either; each spec creates whatever
 * hierarchy it needs directly through the real, authenticated API/UI, so
 * tests stay self-contained.
 */
export default async function globalSetup(): Promise<void> {
  console.log('[globalSetup] Resetting apiboxsym_test...')
  runBackendConsole(['doctrine:database:drop', '--force', '--if-exists'])
  runBackendConsole(['doctrine:database:create'])
  runBackendConsole(['doctrine:migrations:migrate'])

  const api = await playwrightRequest.newContext({ baseURL: BACKEND_BASE_URL })
  try {
    const response = await api.get('/api/site_settings?title=site')
    if (!response.ok()) {
      throw new Error(
        `[globalSetup] Sanity check for the migration-seeded "site" record failed: ${response.status()} ${await response.text()}`,
      )
    }
    const body = (await response.json()) as { member?: unknown[]; 'hydra:member'?: unknown[] }
    const members = body.member ?? body['hydra:member'] ?? []
    if (members.length === 0) {
      throw new Error(
        '[globalSetup] Migration should have seeded a site_settings "site" record, but none was found.',
      )
    }
  } finally {
    await api.dispose()
  }

  console.log('[globalSetup] Done.')
}
