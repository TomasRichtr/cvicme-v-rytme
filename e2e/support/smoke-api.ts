const origin = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
export const SESSION_COOKIE = 'better-auth.session_token'

export type Reply = { status: number, body: unknown, cookies: string[] }

export const call = async (path: string, init: { method?: string, body?: unknown, account?: string } = {}): Promise<Reply> => {
  const { method = 'GET', body, account } = init
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: { origin, ...(account ? { cookie: account } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null, cookies: response.headers.getSetCookie() }
}
