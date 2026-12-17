<script setup lang="ts">
import type { AuthFormField, ButtonProps, FormSubmitEvent } from '@nuxt/ui'
import type { InputHTMLAttributes } from 'vue'
import { PASSWORD_MIN_LENGTH } from '#shared/auth'
import { z } from 'zod'

type Mode = 'login' | 'register'
// Keyboards: no capitals or spell-check marks, and "Go" instead of "Return".
type AuthField = AuthFormField & Pick<InputHTMLAttributes, 'autocapitalize' | 'spellcheck' | 'enterkeyhint'>

const props = defineProps<{ mode: Mode }>()

const errorToast = useErrorToast()
const route = useRoute()
const { t } = useI18n()
const translate = useTranslate()
const localePath = useLocalePath()
const { isGoogleAuthEnabled } = useRuntimeConfig().public
const isSubmitting = shallowRef(false)
const isRegistering = computed(() => props.mode === 'register')

const loginSchema = z.object({ email: emailFieldSchema, password: passwordFieldSchema })
const registerSchema = loginSchema.extend({ name: z.string().trim().min(1, 'errors.nameRequired') })

type AuthData = z.output<typeof loginSchema> | z.output<typeof registerSchema>

const KEYBOARD = { size: 'xl', autocapitalize: 'none', spellcheck: false, enterkeyhint: 'go' } as const

const fields = computed<AuthField[]>(() => {
  const name: AuthField = { ...KEYBOARD, name: 'name', type: 'text', autocomplete: 'name', label: t('auth.name.label'), placeholder: t('auth.name.placeholder') }
  const email: AuthField = { ...KEYBOARD, name: 'email', type: 'email', autocomplete: 'email', label: t('auth.email.label'), placeholder: t('auth.email.placeholder') }
  const password: AuthField = { ...KEYBOARD, name: 'password', type: 'password', autocomplete: isRegistering.value ? 'new-password' : 'current-password', label: t('auth.password.label'), placeholder: t('auth.password.placeholder', PASSWORD_MIN_LENGTH) }
  return isRegistering.value ? [name, email, password] : [email, password]
})

const schema = computed(() => translateSchema(isRegistering.value ? registerSchema : loginSchema, translate))
const providers = computed<ButtonProps[]>(() => (isGoogleAuthEnabled ? [{ label: t('auth.google'), icon: 'i-simple-icons-google', size: 'xl', onClick: signInWithGoogle }] : []))
const switchTarget = computed(() => ({ path: localePath(isRegistering.value ? 'login' : 'register'), query: route.query }))

const copy = computed(() => {
  if (isRegistering.value) return { title: t('auth.register.title'), description: t('auth.register.description'), submit: t('auth.register.submit'), metaDescription: t('auth.register.metaDescription') }
  return { title: t('auth.login.title'), description: t('auth.login.description'), submit: t('auth.login.submit'), metaDescription: t('auth.login.metaDescription') }
})

// The card is the whole of both pages, so it owns their title and search description.
useHead({ title: () => copy.value.submit })
useSeoMeta({ description: () => copy.value.metaDescription })

const onSubmit = async ({ data }: FormSubmitEvent<AuthData>): Promise<void> => {
  isSubmitting.value = true
  try {
    await ('name' in data ? signUpWithEmail(data) : signInWithEmail(data))
    await navigateTo(readRedirectTarget(route.query.redirect), { external: true })
  } catch (error) {
    errorToast(isRegistering.value ? t('errors.signUpFailed') : t('errors.signInFailed'), error, t('errors.generic'))
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <UAuthForm
    :title="copy.title"
    :description="copy.description"
    :fields="fields"
    :schema="schema"
    :providers="providers"
    :submit="{ label: copy.submit, size: 'xl' }"
    :loading="isSubmitting"
    @submit="onSubmit"
  >
    <template #footer>
      <p class="text-center text-sm text-muted">
        {{ isRegistering ? $t('auth.hasAccount') : $t('auth.noAccount') }}
        <ULink
          :to="switchTarget"
          class="inline-flex min-h-11 items-center align-middle font-medium text-primary"
        >{{ isRegistering ? $t('auth.login.submit') : $t('auth.register.submit') }}</ULink>
      </p>
    </template>
  </UAuthForm>
</template>
