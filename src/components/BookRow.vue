<template>
  <!-- 橫條裡的封面與文字：「最近加入」與「尋找可能的合集」共用；外層用 .recent-row -->
  <!-- 媽媽模式：有封面的書只放淺灰方塊，不載入圖片 -->
  <div v-if="view.hideCover && src" class="recent-ph mama" />
  <img v-else-if="src && !broken" :src="src" alt="" draggable="false" loading="lazy" @error="broken = true" />
  <div v-else class="recent-ph" :class="{ loading: isLoadingStatus(book) }" />
  <div class="recent-info">
    <div class="muted small">#{{ book.gallery_id }}</div>
    <div v-if="book.title" class="recent-name">{{ view.hideTitle ? '' : book.title }}</div>
    <div v-else class="recent-name muted">{{ t(statusKey(book)) }}</div>
    <div v-if="book.title && showsStatus(book)" class="muted small">{{ t(statusKey(book)) }}</div>
    <slot />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { coverSrc } from '../services/library.js'
import { t } from '../i18n.js'
import { statusKey, isLoadingStatus, showsStatus } from './bookStatus.js'

const props = defineProps({ book: { type: Object, required: true }, view: { type: Object, required: true } })
const src = computed(() => coverSrc(props.book))
const broken = ref(false)
watch(() => props.book, () => (broken.value = false)) // 重新載入列表後再試一次
</script>
