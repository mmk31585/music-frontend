<script setup lang="ts">
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  FileAudio,
  Info,
  Loader2,
  RefreshCw,
  Shield,
  Trash2,
  Upload,
  X,
} from 'lucide-vue-next'
import { onMounted, onUnmounted, ref } from 'vue'

import { useReputation } from '@/composables/useReputation'
import { type UploadFileState, useUpload } from '@/composables/useUpload'
import { useUserAuthStore } from '@/stores'

const auth = useUserAuthStore()
const {
  addFile,
  clearCompleted,
  isProcessing,
  queue,
  removeFile,
  retryFile,
} = useUpload()
const rep = useReputation(auth.user?.id)

const activeTab = ref<'drafts' | 'upload'>('upload')
const coverFile = ref<File | null>(null)
const coverPreviewUrl = ref<null | string>(null)
const coverInput = ref<HTMLInputElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const dragActive = ref(false)

function revokeCoverPreview() {
  if (coverPreviewUrl.value) {
    URL.revokeObjectURL(coverPreviewUrl.value)
    coverPreviewUrl.value = null
  }
}

function clearCover() {
  coverFile.value = null
  revokeCoverPreview()
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function getStatusColor(status: UploadFileState['status']) {
  switch (status) {
    case 'done':
      return 'text-emerald-400 bg-emerald-500/10'
    case 'error':
      return 'text-red-400 bg-red-500/10'
    case 'processing':
    case 'uploading':
      return 'text-spotify bg-spotify/10'
    default:
      return 'text-amber-400 bg-amber-500/10'
  }
}

function getStatusIcon(status: UploadFileState['status']) {
  switch (status) {
    case 'done':
      return CheckCircle
    case 'error':
      return AlertTriangle
    case 'processing':
    case 'uploading':
      return Loader2
    default:
      return Clock
  }
}

function handleCoverSelected(e: Event) {
  const target = e.target as HTMLInputElement
  if (target.files?.length) {
    revokeCoverPreview()
    coverFile.value = target.files[0] as File
    coverPreviewUrl.value = URL.createObjectURL(coverFile.value)
  } else {
    coverFile.value = null
    revokeCoverPreview()
  }
  target.value = ''
}

function handleDragLeave(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  dragActive.value = false
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  dragActive.value = true
}

function handleDrop(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  dragActive.value = false

  const files = e.dataTransfer?.files
  if (files?.length) {
    const file = files[0]
    if (file && (file.type.startsWith('audio/') || file.name.match(/\.(mp3|flac|wav|ogg|opus|aac|m4a)$/i))) {
      const cover = coverFile.value
      addFile(file, cover || undefined)
      clearCover()
    }
  }
}

function handleFileSelected(e: Event) {
  const target = e.target as HTMLInputElement
  if (target.files?.length) {
    const file = target.files[0] as File
    const cover = coverFile.value
    addFile(file, cover || undefined)
    target.value = ''
    clearCover()
  }
}

function selectCover() {
  coverInput.value?.click()
}

function selectFile() {
  fileInput.value?.click()
}

onMounted(async () => {
  await rep.fetchReputation()
})

onUnmounted(() => {
  revokeCoverPreview()
})
</script>

<template>
  <div class="mx-auto w-full max-w-4xl px-4 pt-8 pb-32 md:px-6">
    <!-- Header -->
    <div class="mb-8">
      <h1 class="text-3xl font-black text-white">Upload Music</h1>
      <p class="mt-1 text-sm text-white/40">
        Share your music with the community. Tracks go through review based on your trust tier.
      </p>
    </div>

    <!-- Reputation bar -->
    <div class="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-white/6 bg-white/3 px-5 py-3">
      <div class="flex items-center gap-3">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-full"
          :class="rep.canAutoPublish ? 'bg-emerald-500/10' : 'bg-blue-500/10'"
        >
          <Shield
            aria-hidden="true"
            class="text-sm"
            :class="rep.canAutoPublish ? 'text-emerald-400' : 'text-blue-400'"
          />
        </div>
        <div>
          <p class="text-xs font-medium text-white/70">{{ rep.tierLabel }}</p>
          <p class="text-[10px] text-white/30">Trust Tier</p>
        </div>
      </div>
      <div class="h-8 w-px bg-white/6" />
      <div class="text-sm tabular-nums">
        <span class="font-semibold text-white">{{ rep.trustScore }}</span>
        <span class="ml-1 text-xs text-white/30">Score</span>
      </div>
      <div class="h-8 w-px bg-white/6" />
      <div class="text-sm tabular-nums">
        <span class="font-semibold text-white">{{ rep.acceptedContributions }}</span>
        <span class="ml-1 text-xs text-white/30">Accepted</span>
      </div>
      <div class="ml-auto">
        <span
          v-if="rep.canAutoPublish"
          class="rounded-full bg-emerald-500/10 px-3 py-1 text-[10px] font-medium text-emerald-400"
        >
          Auto-publish
        </span>
        <span
          v-else
          class="rounded-full bg-amber-500/10 px-3 py-1 text-[10px] font-medium text-amber-400"
        >
          Needs review
        </span>
      </div>
    </div>

    <!-- Upload Queue -->
    <div v-if="queue.length === 0 && activeTab === 'upload'" class="space-y-6">
      <div
        class="flex flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed px-8 py-16 text-center transition"
        :class="dragActive ? 'border-white/40 bg-white/5' : 'border-white/10 hover:border-white/20'"
        @dragover.prevent="handleDragOver"
        @dragleave.prevent="handleDragLeave"
        @drop.prevent="handleDrop"
      >
        <input
          type="file"
          accept="audio/*,.mp3,.flac,.wav,.ogg,.aac,.m4a"
          class="hidden"
          @change="handleFileSelected"
          ref="fileInput"
        />

        <div class="flex h-16 w-16 items-center justify-center rounded-2xl" :class="dragActive ? 'bg-white/10' : 'bg-white/5'">
          <Upload aria-hidden="true" class="text-2xl text-white/20" />
        </div>

        <div>
          <p class="text-base font-semibold text-white/70">
            {{ dragActive ? 'Drop your audio file here' : 'Drop your audio file here or click to browse' }}
          </p>
          <p class="mt-1 text-sm text-white/30">MP3, FLAC, WAV, OGG, AAC, M4A</p>
          <button
            class="bg-spotify hover:bg-spotify-hover mt-5 rounded-full px-8 py-2.5 text-sm font-bold text-black transition hover:scale-105 disabled:opacity-50"
            :disabled="isProcessing"
            @click="selectFile"
          >
            Select Audio File
          </button>
        </div>

        <!-- Cover image (optional) -->
        <div class="mt-6 w-full max-w-sm space-y-3">
          <input
            id="cover-file-input"
            type="file"
            aria-label="Cover image"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            class="hidden"
            @change="handleCoverSelected"
            ref="coverInput"
          />
          <div class="flex items-center justify-between gap-3 rounded-xl border border-white/6 bg-white/3 p-4">
            <div class="flex items-center gap-3 flex-1">
              <div
                class="flex shrink-0 items-center justify-center rounded-lg"
                :style="{ width: '40px', height: '40px', background: 'white/5' }"
              >
                <img
                  v-if="coverPreviewUrl"
                  :src="coverPreviewUrl"
                  class="w-8 h-8 rounded-lg object-cover"
                  alt="cover preview"
                />
                <div v-else class="w-8 h-8 rounded-lg bg-white/10" />
              </div>
              <div class="min-w-0 flex-1">
                <p v-if="coverFile" class="truncate text-sm font-medium text-white">
                  {{ coverFile.name }}
                  <span class="ml-1 text-xs text-white/40">{{ formatBytes(coverFile.size) }}</span>
                </p>
                <p v-else class="text-sm text-white/40">No cover image selected</p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button
                class="flex h-7 w-7 items-center justify-center rounded-full text-white/30 transition hover:bg-white/10 hover:text-white/60"
                :disabled="isProcessing"
                @click="selectCover"
                aria-label="Select cover image"
              >
                <span class="text-xs">Cover</span>
              </button>
              <button
                v-if="coverFile"
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/30 transition hover:bg-white/10 hover:text-white/60"
                :disabled="isProcessing"
                @click="clearCover"
                aria-label="Remove cover"
              >
                <X aria-hidden="true" class="text-xs" />
              </button>
            </div>
          </div>
          <p class="text-[10px] text-white/30 text-center">Optional cover image — JPG, PNG or WebP, max 10 MB</p>
        </div>
      </div>

      <!-- Trust info -->
      <div class="flex items-start gap-3 rounded-xl bg-white/3 p-4">
        <Info aria-hidden="true" class="mt-0.5 shrink-0 text-xs text-white/30" />
        <div class="text-xs leading-relaxed text-white/30">
          <strong class="text-white/50">How uploads work:</strong>
          Based on your trust tier, uploads are auto-published or queued for review. Higher
          reputation earns more slots and faster publishing.
          <router-link to="/gamification" class="text-spotify hover:underline">Learn more</router-link>
        </div>
      </div>
    </div>

    <!-- Active Uploads -->
    <div v-else-if="activeTab === 'upload'" class="space-y-6">
      <div v-for="item in queue" :key="item.id" class="rounded-xl border border-white/6 bg-white/3 p-4">
        <!-- File info -->
        <div class="flex items-center gap-4">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg"
            :class="getStatusColor(item.status)"
          >
            <component :is="getStatusIcon(item.status)" aria-hidden="true" class="text-base" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-white">{{ item.file.name }}</p>
            <p class="text-xs text-white/40">{{ formatBytes(item.file.size) }}</p>
          </div>

          <!-- Progress bar -->
          <div class="flex-1 max-w-md min-w-[150px]">
            <div class="h-2 overflow-hidden rounded-full bg-white/8">
              <div
                class="h-full rounded-full transition-transform duration-300"
                :class="item.status === 'error' ? 'bg-red-500' : item.status === 'done' ? 'bg-emerald-500' : 'bg-spotify'"
                :style="{ width: item.progress + '%' }"
              />
            </div>
            <p class="mt-1 text-xs text-right text-white/40">{{ item.progress }}%</p>
          </div>

          <!-- Status text -->
          <span class="shrink-0 text-xs font-medium" :class="getStatusColor(item.status).replace('bg-', 'bg-').replace('text-', 'text-')">
            {{ item.status === 'queued' ? 'Queued' : item.status === 'reading' ? 'Reading tags...' : item.status === 'uploading' ? 'Uploading...' : item.status === 'processing' ? 'Processing...' : item.status === 'done' ? 'Done' : 'Error' }}
          </span>

          <!-- Error message -->
          <div v-if="item.error" class="w-full mt-2 text-xs text-red-400">{{ item.error }}</div>
        </div>

        <!-- Cover preview if available -->
        <div v-if="item.coverUrl" class="mt-3 flex items-center gap-3 text-xs text-white/40">
          <img :src="item.coverUrl" class="w-6 h-6 rounded object-cover" alt="cover" />
          <span>Cover attached</span>
        </div>

        <!-- Actions -->
        <div class="mt-3 flex items-center gap-2">
          <button
            v-if="item.status === 'error'"
            class="flex items-center gap-1.5 text-xs text-spotify hover:text-spotify-hover transition-colors"
            @click="retryFile(item.id)"
          >
            <RefreshCw aria-hidden="true" class="text-[10px]" />
            Retry
          </button>
          <button
            v-if="item.status !== 'uploading' && item.status !== 'processing' && item.status !== 'reading'"
            class="flex items-center gap-1.5 text-xs text-white/40 hover:text-red-400 transition-colors"
            @click="removeFile(item.id)"
          >
            <Trash2 aria-hidden="true" class="text-[10px]" />
            Remove
          </button>
        </div>
      </div>

      <!-- Clear completed button -->
      <div v-if="queue.some((f) => f.status === 'done')" class="flex justify-end">
        <button class="text-xs text-white/40 hover:text-white/60 transition-colors" @click="clearCompleted">
          Clear completed
        </button>
      </div>

      <!-- Cover selector for next upload -->
      <div class="mt-6 w-full max-w-sm space-y-3">
        <input
          id="cover-file-input"
          type="file"
          aria-label="Cover image"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          class="hidden"
          @change="handleCoverSelected"
          ref="coverInput"
        />
        <div class="flex items-center justify-between gap-3 rounded-xl border border-white/6 bg-white/3 p-4">
          <div class="flex items-center gap-3 flex-1">
            <div
              class="flex shrink-0 items-center justify-center rounded-lg"
              :style="{ width: '40px', height: '40px', background: 'white/5' }"
            >
              <img
                v-if="coverPreviewUrl"
                :src="coverPreviewUrl"
                class="w-8 h-8 rounded-lg object-cover"
                alt="cover preview"
              />
              <div v-else class="w-8 h-8 rounded-lg bg-white/10" />
            </div>
            <div class="min-w-0 flex-1">
              <p v-if="coverFile" class="truncate text-sm font-medium text-white">
                {{ coverFile.name }}
                <span class="ml-1 text-xs text-white/40">{{ formatBytes(coverFile.size) }}</span>
              </p>
              <p v-else class="text-sm text-white/40">Cover for next upload (optional)</p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              class="flex h-7 w-7 items-center justify-center rounded-full text-white/30 transition hover:bg-white/10 hover:text-white/60"
              :disabled="isProcessing"
              @click="selectCover"
              aria-label="Select cover image"
            >
              <span class="text-xs">Cover</span>
            </button>
            <button
              v-if="coverFile"
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/30 transition hover:bg-white/10 hover:text-white/60"
              :disabled="isProcessing"
              @click="clearCover"
              aria-label="Remove cover"
            >
              <X aria-hidden="true" class="text-xs" />
            </button>
          </div>
        </div>
        <p class="text-[10px] text-white/30 text-center">Optional cover image — JPG, PNG or WebP, max 10 MB</p>
      </div>

      <!-- Trust info -->
      <div class="flex items-start gap-3 rounded-xl bg-white/3 p-4">
        <Info aria-hidden="true" class="mt-0.5 shrink-0 text-xs text-white/30" />
        <div class="text-xs leading-relaxed text-white/30">
          <strong class="text-white/50">How uploads work:</strong>
          Based on your trust tier, uploads are auto-published or queued for review. Higher
          reputation earns more slots and faster publishing.
          <router-link to="/gamification" class="text-spotify hover:underline">Learn more</router-link>
        </div>
      </div>
    </div>

    <!-- Drafts tab -->
    <div v-show="activeTab === 'drafts'" class="space-y-4">
      <!-- This would need the drafts from the old useUploader -->
      <div class="flex flex-col items-center gap-3 rounded-2xl border border-white/6 bg-white/3 py-14 text-center">
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5">
          <FileAudio aria-hidden="true" class="text-2xl text-white/15" />
        </div>
        <p class="text-sm text-white/30">Draft history coming soon</p>
        <button class="text-spotify hover:text-spotify-hover text-xs transition-colors" @click="activeTab = 'upload'">
          Upload a track
        </button>
      </div>
    </div>
  </div>
</template>