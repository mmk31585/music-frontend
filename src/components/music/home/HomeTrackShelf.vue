<template>
  <div
    class="home-shelf flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 md:gap-4 lg:grid-cols-4 xl:grid-cols-5"
  >
    <slot />
  </div>
</template>

<style scoped>
.home-shelf {
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.home-shelf::-webkit-scrollbar {
  display: none;
}

/* On mobile horizontal shelf mode, cards size gracefully for 2-up + peek */
@media (max-width: 639px) {
  .home-shelf > :deep(*) {
    width: 44vw;
    min-width: 148px;
    max-width: 184px;
    flex-shrink: 0;
    scroll-snap-align: start;
  }
}
</style>
