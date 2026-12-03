<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const { t } = useI18n()

useHead({ title: () => t('auth.register.submit') })
</script>

<template>
  <AuthCard mode="register" />
</template>
