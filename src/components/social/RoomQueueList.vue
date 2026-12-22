<template>
  <div dir="rtl" class="surface-card rounded-2xl border border-[var(--border-subtle)] p-4 sm:p-5">
    <div class="mb-4 flex items-center justify-between gap-2">
      <div>
        <h2 class="text-primary text-sm font-bold">صف پیشنهادی</h2>
        <p class="text-tertiary text-[11px]">با رأی دادن، آهنگ بعدی را انتخاب کنید</p>
      </div>
      <button
        type="button"
        class="bg-spotify/15 text-spotify hover:bg-spotify inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold transition hover:text-black"
        @click="$emit('suggest-clicked')"
      >
        <Plus class="h-3.5 w-3.5" aria-hidden="true" />
        <span>پیشنهاد آهنگ</span>
      </button>
    </div>

    <!-- Empty state -->
    <div
      v-if="!candidates.length"
      class="text-tertiary flex flex-col items-center gap-3 py-8 text-center text-xs"
      role="status"
    >
      <Music class="h-8 w-8 opacity-35" aria-hidden="true" />
      <p>هنوز کسی آهنگی پیشنهاد نداده. اولین نفر باش!</p>
    </div>

    <!-- Candidate list -->
    <TransitionGroup v-else name="queue-promote" tag="div" class="space-y-2">
      <div
        v-for="candidate in candidates"
        :key="candidate.id"
        class="bg-surface-2/80 border-border-subtle hover:border-[var(--accent-primary)]/30 flex items-center gap-3 rounded-xl border px-3 py-2.5 transition"
      >
        <div class="bg-surface-3 h-11 w-11 shrink-0 overflow-hidden rounded-lg">
          <img
            v-if="candidate.track?.cover_url"
            :src="candidate.track.cover_url"
            :alt="candidate.track?.title ?? 'کاور آهنگ'"
            loading="lazy"
            class="h-full w-full object-cover"
            @error="onImgError"
          />
          <div v-else class="flex h-full items-center justify-center">
            <Headphones class="text-tertiary h-4 w-4" aria-hidden="true" />
          </div>
        </div>

        <div class="min-w-0 flex-1">
          <p class="text-primary truncate text-sm font-semibold">
            <bdi>{{ candidate.track?.title || 'آهنگ ناشناس' }}</bdi>
          </p>
          <p class="text-tertiary truncate text-[11px]">
            پیشنهاد {{ candidate.suggested_by?.username || 'کاربر میوز' }}
          </p>
        </div>

        <button
          type="button"
          class="flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold tabular-nums transition"
          :class="
            candidate.has_voted
              ? 'bg-spotify text-black shadow-sm'
              : 'bg-surface-3 text-secondary hover:text-primary'
          "
          :aria-label="candidate.has_voted ? 'حذف رأی' : 'رأی مثبت'"
          @click="toggleVote(candidate)"
        >
          <ChevronUp class="h-4 w-4" aria-hidden="true" />
          <span>{{ candidate.vote_count.toLocaleString('fa-IR') }}</span>
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { ChevronUp, Headphones, Music, Plus } from 'lucide-vue-next'

import type { QueueCandidate } from '@/services/api/social/room-queue'

import { onImgError } from '@/utils/helpers'

defineProps<{
  candidates: readonly QueueCandidate[]
}>()

const emit = defineEmits<{
  'suggest-clicked': []
  unvote: [candidateId: string]
  vote: [candidateId: string]
}>()

function toggleVote(candidate: QueueCandidate) {
  if (candidate.has_voted) {
    emit('unvote', candidate.id)
  } else {
    emit('vote', candidate.id)
  }
}
</script>

<style scoped>
.queue-promote-enter-active,
.queue-promote-leave-active {
  transition:
    opacity 200ms ease,
    transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.queue-promote-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.queue-promote-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

@media (prefers-reduced-motion: reduce) {
  .queue-promote-enter-active,
  .queue-promote-leave-active {
    transition: none !important;
  }
}
</style>
