<template>
  <RouterView v-slot="{ Component: RouteComponent }">
    <Transition name="page" mode="out-in">
      <KeepAlive :max="keepAliveMax" :include="keepAliveInclude">
        <component :is="RouteComponent" />
      </KeepAlive>
    </Transition>
  </RouterView>
</template>

<script setup lang="ts">
defineProps<{
  keepAliveInclude?: string[]
  keepAliveMax?: number
}>()
</script>
