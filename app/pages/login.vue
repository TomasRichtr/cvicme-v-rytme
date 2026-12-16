<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const { t } = useI18n()

useHead({ title: () => t('auth.login.submit') })
useSeoMeta({ description: () => t('auth.login.metaDescription') })
</script>

<template>
  <AuthCard mode="login" />
</template>
