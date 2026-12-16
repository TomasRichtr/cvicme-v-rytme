<script setup lang="ts">
const { t } = useI18n()
const { data } = await useCurrentAccount()
const isGuest = computed(() => !data.value?.user)

useHead({ title: () => (isGuest.value ? t('landing.title') : t('nav.workouts')) })
</script>

<template>
  <WorkoutList v-if="!isGuest" />
  <LandingPage v-else />
</template>
