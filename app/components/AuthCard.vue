<script setup lang="ts">
import type { AuthFormField, ButtonProps, FormSubmitEvent } from '@nuxt/ui'
import { PASSWORD_MIN_LENGTH } from '#shared/auth'
import { z } from 'zod'

type Mode = 'login' | 'register'

const props = defineProps<{ mode: Mode }>()

const errorToast = useErrorToast()
const route = useRoute()
const { t } = useI18n()
const translate = useTranslate()
const { isGoogleAuthEnabled } = useRuntimeConfig().public
const isSubmitting = shallowRef(false)
const isRegistering = computed(() => props.mode === 'register')

const loginSchema = z.object({ email: emailFieldSchema, password: passwordFieldSchema })
const registerSchema = loginSchema.extend({ name: z.string().trim().min(1, 'errors.nameRequired') })

type AuthData = z.output<typeof loginSchema> | z.output<typeof registerSchema>

const fields = computed<AuthFormField[]>(() => {
  const name: AuthFormField = { name: 'name', type: 'text', label: t('auth.name.label'), placeholder: t('auth.name.placeholder'), size: 'xl' }
  const email: AuthFormField = { name: 'email', type: 'text', label: t('auth.email.label'), placeholder: t('auth.email.placeholder'), size: 'xl' }
  const password: AuthFormField = { name: 'password', type: 'password', label: t('auth.password.label'), placeholder: t('auth.password.placeholder', PASSWORD_MIN_LENGTH), size: 'xl' }
  return isRegistering.value ? [name, email, password] : [email, password]
})

const schema = computed(() => translateSchema(isRegistering.value ? registerSchema : loginSchema, translate))
const providers = computed<ButtonProps[]>(() => (isGoogleAuthEnabled ? [{ label: t('auth.google'), icon: 'i-simple-icons-google', size: 'xl', onClick: signInWithGoogle }] : []))
const switchTarget = computed(() => ({ path: isRegistering.value ? '/login' : '/register', query: route.query }))

const copy = computed(() => {
  if (isRegistering.value) return { title: t('auth.register.title'), description: t('auth.register.description'), submit: t('auth.register.submit') }
  return { title: t('auth.login.title'), description: t('auth.login.description'), submit: t('auth.login.submit') }
})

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
          class="font-medium text-primary"
        >{{ isRegistering ? $t('auth.login.submit') : $t('auth.register.submit') }}</ULink>
      </p>
    </template>
  </UAuthForm>
</template>
