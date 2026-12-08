import { request, test as setup } from '@playwright/test'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { seedAccount } from './support/account'

const STATE_FILE = 'e2e/.auth/user.json'

setup('seed the test account and keep its session', async ({ baseURL }) => {
  if (!baseURL) throw new Error('baseURL is not configured')
  // A stored session that still works is reused, so one account serves every run.
  const api = await request.newContext({ baseURL, storageState: existsSync(STATE_FILE) ? STATE_FILE : undefined })
  await seedAccount(api, baseURL)
  mkdirSync(dirname(STATE_FILE), { recursive: true })
  await api.storageState({ path: STATE_FILE })
  await api.dispose()
})
