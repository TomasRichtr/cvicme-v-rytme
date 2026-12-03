<script setup lang="ts">
import type { AuthFormField, ButtonProps, FormSubmitEvent } from '@nuxt/ui'
import { PASSWORD_MIN_LENGTH } from '#shared/auth'
import { z } from 'zod'

type Mode = 'login' | 'register'

const props = defineProps<{ mode: Mode }>()

const errorToast = useErrorToast()
const route = useRoute()
const { isGoogleAuthEnabled } = useRuntimeConfig().public
const isSubmitting = shallowRef(false)
const isRegistering = computed(() => props.mode === 'register')

const loginSchema = z.object({ email: emailFieldSchema, password: passwordFieldSchema })
const registerSchema = loginSchema.extend({ name: z.string().trim().min(1, 'Enter your name') })

type AuthData = z.output<typeof loginSchema> | z.output<typeof registerSchema>

const nameField: AuthFormField = { name: 'name', type: 'text', label: 'Name', placeholder: 'Your name' }
const emailField: AuthFormField = { name: 'email', type: 'text', label: 'Email', placeholder: 'Enter your email' }
const passwordField: AuthFormField = { name: 'password', type: 'password', label: 'Password', placeholder: `At least ${PASSWORD_MIN_LENGTH} characters` }

const fields = computed<AuthFormField[]>(() => (isRegistering.value ? [nameField, emailField, passwordField] : [emailField, passwordField]))
const schema = computed(() => (isRegistering.value ? registerSchema : loginSchema))
const providers = computed<ButtonProps[]>(() => (isGoogleAuthEnabled ? [{ label: 'Continue with Google', icon: 'i-simple-icons-google', onClick: signInWithGoogle }] : []))
const switchTarget = computed(() => ({ path: isRegistering.value ? '/login' : '/register', query: route.query }))

const copy = computed(() => {
  if (isRegistering.value) return { title: 'Create your account', description: 'Save your workouts and session history.', submit: 'Create account' }
  return { title: 'Welcome back', description: 'Sign in to run your workouts.', submit: 'Sign in' }
})

const onSubmit = async ({ data }: FormSubmitEvent<AuthData>): Promise<void> => {
  isSubmitting.value = true
  try {
    await ('name' in data ? signUpWithEmail(data) : signInWithEmail(data))
    await navigateTo(readRedirectTarget(route.query.redirect), { external: true })
  } catch (error) {
    errorToast(isRegistering.value ? 'Registration failed' : 'Sign in failed', error, 'Something went wrong. Please try again.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <UAuthForm
    icon="i-lucide-timer"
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
        {{ isRegistering ? 'Already have an account?' : 'New here?' }}
        <ULink
          :to="switchTarget"
          class="font-medium text-primary"
        >{{ isRegistering ? 'Sign in' : 'Create an account' }}</ULink>
      </p>
    </template>
  </UAuthForm>
</template>
