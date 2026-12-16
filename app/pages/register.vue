<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const { t } = useI18n()

useHead({ title: () => t('auth.register.submit') })
useSeoMeta({ description: () => t('auth.register.metaDescription') })
</script>

<template>
  <AuthCard mode="register" />
</template>
