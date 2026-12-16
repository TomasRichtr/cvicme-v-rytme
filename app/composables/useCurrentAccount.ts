// Refreshing after checkout also updates the account menu and workout limits.
export const useCurrentAccount = () => useFetch('/api/me', { key: 'current-account' })
