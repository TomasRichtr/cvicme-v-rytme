const PUBLIC_PATHS = ['/login', '/register']

export default defineNuxtRouteMiddleware(async (to) => {
  if (PUBLIC_PATHS.includes(to.path)) return
  const { data } = await useFetch('/api/me')
  if (data.value?.user) return
  return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
})
