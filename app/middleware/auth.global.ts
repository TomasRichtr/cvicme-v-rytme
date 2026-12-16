import { PUBLIC_PAGES } from '#shared/public-pages'

export default defineNuxtRouteMiddleware(async (to) => {
  // A path without a route has nothing to guard; letting it through gives the visitor a real 404.
  const name = useRouteBaseName()(to)
  if (to.matched.length === 0 || (typeof name === 'string' && PUBLIC_PAGES.includes(name))) return
  const { data } = await useCurrentAccount()
  if (data.value?.user) return
  // The sign-in page and the way back share the language of the path that was asked for.
  const localePath = useLocalePath()
  return navigateTo({ path: localePath('login'), query: { redirect: localePath(to.fullPath) } })
})
