<script setup>
import { computed } from 'vue'
import { useWallpaper } from '../composables/useWallpaper.js'

const props = defineProps({
  photos: { type: Array, default: () => [] }
})

const { custom, applyFrom, reset } = useWallpaper()

const hasPhotos = computed(() => props.photos.length > 0)

function onSetWallpaper(photo) {
  applyFrom(props.photos, photo.src)
}
</script>

<template>
  <section v-if="hasPhotos" id="photos" class="photo-section" aria-labelledby="photos-heading">
    <header class="photo-section__header">
      <div class="photo-section__title-group">
        <span class="photo-section__badge">Photos</span>
        <h2 id="photos-heading">相片</h2>
      </div>
      <button v-if="custom" type="button" class="photo-section__reset" @click="reset">
        恢复默认壁纸
      </button>
    </header>

    <div class="photo-grid">
      <figure
        v-for="photo in photos"
        :key="photo.id"
        class="photo-card"
        :class="{ 'photo-card--active': custom === photo.src }"
      >
        <img :src="photo.src" :alt="photo.name" loading="lazy" decoding="async" />
        <figcaption class="photo-card__bar">
          <span class="photo-card__name">{{ photo.name }}</span>
          <button
            type="button"
            class="photo-card__btn"
            :disabled="custom === photo.src"
            @click="onSetWallpaper(photo)"
          >
            {{ custom === photo.src ? '当前壁纸' : '设为壁纸' }}
          </button>
        </figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.photo-section {
  padding: clamp(1.1rem, 2vw, 1.6rem);
  border: 1px solid var(--border);
  border-radius: var(--radius-2xl);
  background: var(--panel-bg);
  box-shadow: var(--shadow-card);
}

.photo-section__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: clamp(0.9rem, 1.6vw, 1.2rem);
}

.photo-section__title-group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.4rem;
}

.photo-section__badge {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--fg-muted);
  font-family: 'MinecraftPixel', monospace;
  font-size: 1rem;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.08em;
}

.photo-section__badge::before {
  content: '';
  width: 22px;
  height: 1px;
  background: currentColor;
  opacity: 0.5;
}

.photo-section h2 {
  margin: 0;
  font-size: clamp(1.4rem, 3.2vw, 1.9rem);
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.04em;
  color: #ffffff;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.photo-section__reset {
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--surface-inset);
  color: var(--fg-muted);
  font-size: 0.82rem;
  cursor: pointer;
  transition: background var(--dur-fast) ease, border-color var(--dur-fast) ease, color var(--dur-fast) ease;
}

.photo-section__reset:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
  color: var(--fg-strong);
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: clamp(0.7rem, 1.4vw, 1rem);
}

.photo-card {
  position: relative;
  margin: 0;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--border-soft);
  background: var(--surface-flat);
  transition: border-color var(--dur-base) ease, transform var(--dur-base) var(--ease-out);
}

.photo-card:hover {
  border-color: var(--border-strong);
  transform: translateY(-2px);
}

.photo-card--active {
  border-color: var(--accent-line);
  box-shadow: var(--shadow-card-hover);
}

.photo-card img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.photo-card__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.55rem 0.7rem;
}

.photo-card__name {
  font-size: 0.82rem;
  color: var(--fg-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.photo-card__btn {
  flex: none;
  padding: 0.3rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--surface-inset);
  color: var(--fg);
  font-size: 0.76rem;
  cursor: pointer;
  transition: background var(--dur-fast) ease, border-color var(--dur-fast) ease;
}

.photo-card__btn:hover:not(:disabled) {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}

.photo-card__btn:disabled {
  color: var(--fg-subtle);
  cursor: default;
  opacity: 0.7;
}

@media (max-width: 640px) {
  .photo-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  }
  .photo-card img {
    aspect-ratio: 1 / 1;
  }
}
</style>
