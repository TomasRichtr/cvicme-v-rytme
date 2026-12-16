import { getRequestHeader, type H3Event } from 'h3'

// The request header that swaps the model for a deterministic fake. Only the dev server reads it: a build compiles the branch away.
const MOCK_HEADER = 'x-coach-mock'

export const isCoachMockRequested = (event: H3Event): boolean => import.meta.dev && getRequestHeader(event, MOCK_HEADER) === '1'

const isConfigured = (event: H3Event): boolean => {
  const { apiKey, model } = useRuntimeConfig(event).coach
  return Boolean(apiKey && model)
}

// The Coach can run when a model is configured, or on the dev server when the fake is asked for.
export const isCoachAvailable = (event: H3Event): boolean => isConfigured(event) || isCoachMockRequested(event)
