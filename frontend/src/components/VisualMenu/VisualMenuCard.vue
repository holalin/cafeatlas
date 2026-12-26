<template>
  <section class="visual-menu-card">
    <div class="vm-head">
      <div>
        <div class="vm-kicker">
          {{ visualMenu.source === 'merchant_upload' ? '商家实拍菜单' : 'AI 定制可爱手绘菜单' }}
        </div>
        <h2 class="vm-title editorial-title">门店画册菜单</h2>
      </div>

      <!-- 模式切换：3D 立体折页菜单 / 平面点击查看 -->
      <div class="mode-switch">
        <button
          type="button"
          class="ms-btn"
          :class="{ active: viewMode === '3d' }"
          @click="viewMode = '3d'"
        >
          ✦ 立体菜单
        </button>
        <button
          type="button"
          class="ms-btn"
          :class="{ active: viewMode === 'flat' }"
          @click="viewMode = 'flat'"
        >
          平面查看
        </button>
      </div>
    </div>

    <!-- 模式 A：可手势倾斜 + 点击翻页的 3D 立体菜单折页 -->
    <div v-if="viewMode === '3d'" class="stage-3d-wrap">
      <div
        class="stage-3d"
        @pointerdown="onTiltStart"
        @pointermove="onTiltMove"
        @pointerup="onTiltEnd"
        @pointercancel="onTiltEnd"
      >
        <div
          class="menu-book"
          :class="{ opened: bookOpened }"
          :style="{
            transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateX(${bookOpened ? '28%' : '0%'})`,
          }"
          @click="toggleBookOpen"
        >
          <!-- 右侧内页（固定底板） -->
          <div class="book-page inner-page">
            <img :src="visualMenu.inner_image_url" :alt="`${shopName} 菜单内页`" />
            <span class="page-corner-hint">点击放大</span>
          </div>

          <!-- 左侧可翻转封面页（带双面质感） -->
          <div class="book-cover">
            <div class="cover-face cover-front">
              <img :src="visualMenu.cover_image_url" :alt="`${shopName} 菜单封面`" />
            </div>
            <div class="cover-face cover-back">
              <div class="cover-back-paper">
                <div class="cb-ornament">✦</div>
                <div class="cb-name editorial-title">{{ shopName.split('·')[0].trim() }}</div>
                <div class="cb-note">{{ visualMenu.prompt_note }}</div>
                <div class="cb-sub">CAFEATLAS · DALIAN</div>
              </div>
            </div>
          </div>

          <!-- 立体书脊阴影 -->
          <div class="book-spine" />
        </div>
      </div>

      <div class="stage-3d-controls">
        <span class="stage-tip">拖动可 3D 转动角度 · 点击封面翻开菜单</span>
        <div class="stage-btns">
          <button type="button" class="ctrl-chip" @click="toggleBookOpen">
            {{ bookOpened ? '合上封面' : '翻开内页' }}
          </button>
          <button
            type="button"
            class="ctrl-chip primary"
            @click="openLightbox(bookOpened ? visualMenu.inner_image_url : visualMenu.cover_image_url)"
          >
            大图细看
          </button>
        </div>
      </div>
    </div>

    <!-- 模式 B：平面画册卡片（点击任意页放大查看） -->
    <div v-else class="flat-gallery">
      <button
        type="button"
        class="flat-page-card"
        @click="openLightbox(visualMenu.cover_image_url)"
      >
        <img :src="visualMenu.cover_image_url" :alt="`${shopName} 菜单封面`" />
        <span class="flat-label">封面 · 点击放大</span>
      </button>
      <button
        type="button"
        class="flat-page-card"
        @click="openLightbox(visualMenu.inner_image_url)"
      >
        <img :src="visualMenu.inner_image_url" :alt="`${shopName} 今日菜单`" />
        <span class="flat-label">今日菜单 · 点击放大</span>
      </button>
    </div>

    <!-- 全屏高清大图预览 Lightbox -->
    <Transition name="fade">
      <div v-if="lightboxUrl" class="lightbox-backdrop" @click.self="lightboxUrl = ''">
        <div class="lightbox-box">
          <div class="lb-bar">
            <span class="lb-title editorial-title">{{ shopName.split('·')[0].trim() }} · 菜单大图</span>
            <button type="button" class="lb-close" @click="lightboxUrl = ''">✕</button>
          </div>
          <div class="lb-img-wrap scrollable-y">
            <img :src="lightboxUrl" alt="放大查看菜单" class="lb-img" />
          </div>
          <div class="lb-switcher">
            <button
              type="button"
              class="lb-tab"
              :class="{ active: lightboxUrl === visualMenu.cover_image_url }"
              @click="lightboxUrl = visualMenu.cover_image_url"
            >
              看封面
            </button>
            <button
              type="button"
              class="lb-tab"
              :class="{ active: lightboxUrl === visualMenu.inner_image_url }"
              @click="lightboxUrl = visualMenu.inner_image_url"
            >
              看今日菜单页
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { VisualMenuConfig } from '@/types/cafe';

const props = defineProps<{
  visualMenu: VisualMenuConfig;
  shopName: string;
}>();

const viewMode = ref<'3d' | 'flat'>(props.visualMenu.mode_default || '3d');
const bookOpened = ref(false);
const lightboxUrl = ref('');

// 3D 立体菜单微倾交互状态
const tiltX = ref(6);
const tiltY = ref(-12);
let dragging = false;
let moved = false;
let startX = 0;
let startY = 0;
let baseTiltX = 6;
let baseTiltY = -12;

function onTiltStart(e: PointerEvent) {
  dragging = true;
  moved = false;
  startX = e.clientX;
  startY = e.clientY;
  baseTiltX = tiltX.value;
  baseTiltY = tiltY.value;
}

function onTiltMove(e: PointerEvent) {
  if (!dragging) return;
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;
  if (Math.hypot(dx, dy) > 5) moved = true;
  tiltY.value = Math.max(-30, Math.min(26, baseTiltY + dx * 0.22));
  tiltX.value = Math.max(-16, Math.min(20, baseTiltX - dy * 0.18));
}

function onTiltEnd() {
  dragging = false;
}

function toggleBookOpen() {
  if (moved) {
    moved = false;
    return;
  }
  bookOpened.value = !bookOpened.value;
  if (bookOpened.value) {
    tiltX.value = 5;
    tiltY.value = -4;
  } else {
    tiltX.value = 6;
    tiltY.value = -12;
  }
}

function openLightbox(url: string) {
  lightboxUrl.value = url;
}
</script>

<style scoped>
.visual-menu-card {
  margin: 12px 14px 0;
  padding: 16px;
  border-radius: 22px;
  background: var(--ca-surface);
  border: 1px solid var(--ca-border);
  box-shadow: var(--ca-shadow-sm);
}

.vm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}

.vm-kicker {
  font-size: 10px;
  color: var(--ca-accent);
  font-weight: 600;
  letter-spacing: 0.05em;
}

.vm-title {
  margin: 2px 0 0;
  font-size: 16px;
  color: var(--ca-espresso);
}

.mode-switch {
  display: flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  border: 1px solid var(--ca-border);
}

.ms-btn {
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--ca-muted);
  font-weight: 500;
  transition: all 0.2s ease;
}

.ms-btn.active {
  background: var(--ca-espresso);
  color: #fcfaf5;
  font-weight: 600;
}

/* --- 3D 立体翻页菜单舞台 --- */
.stage-3d-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stage-3d {
  position: relative;
  height: 292px;
  border-radius: 18px;
  background: radial-gradient(circle at 50% 35%, #fdfaf3 0%, #ede4d4 100%);
  border: 1px solid rgba(156, 107, 59, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1100px;
  overflow: hidden;
  touch-action: none;
  cursor: grab;
}

.menu-book {
  position: relative;
  width: 176px;
  height: 240px;
  transform-style: preserve-3d;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  filter: drop-shadow(0 18px 24px rgba(44, 30, 22, 0.22));
}

.book-page,
.book-cover {
  position: absolute;
  inset: 0;
  border-radius: 6px 14px 14px 6px;
}

.inner-page {
  overflow: hidden;
  background: #fffdf8;
  border: 1px solid rgba(156, 107, 59, 0.24);
}

.inner-page img,
.cover-front img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.page-corner-hint {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(44, 30, 22, 0.72);
  color: #fcfaf5;
  font-size: 9px;
}

.book-cover {
  transform-origin: left center;
  transform-style: preserve-3d;
  transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1);
  z-index: 4;
}

.menu-book.opened .book-cover {
  transform: rotateY(-158deg);
}

.cover-face {
  position: absolute;
  inset: 0;
  border-radius: 6px 14px 14px 6px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  overflow: hidden;
  border: 1px solid rgba(156, 107, 59, 0.28);
}

.cover-back {
  transform: rotateY(180deg);
  background: #f5ede0;
  padding: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cover-back-paper {
  width: 100%;
  height: 100%;
  border-radius: 10px;
  border: 1px dashed rgba(156, 107, 59, 0.35);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 12px;
  gap: 8px;
}

.cb-ornament {
  font-size: 18px;
  color: var(--ca-accent);
}

.cb-name {
  font-size: 14px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.cb-note {
  font-size: 10px;
  color: var(--ca-muted);
  line-height: 1.5;
}

.cb-sub {
  margin-top: 8px;
  font-family: var(--font-mono);
  font-size: 8px;
  letter-spacing: 0.12em;
  color: var(--ca-muted-light);
}

.book-spine {
  position: absolute;
  left: -3px;
  top: 2px;
  bottom: 2px;
  width: 6px;
  border-radius: 4px;
  background: linear-gradient(90deg, #b89872, #dfc7a5);
  transform: translateZ(1px);
}

.stage-3d-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.stage-tip {
  font-size: 11px;
  color: var(--ca-muted);
}

.stage-btns {
  display: flex;
  gap: 6px;
}

.ctrl-chip {
  padding: 6px 11px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
  font-size: 11px;
  font-weight: 600;
}

.ctrl-chip.primary {
  background: var(--ca-espresso);
  color: #fcfaf5;
}

/* --- 平面画册查看 --- */
.flat-gallery {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.flat-page-card {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--ca-border);
  background: #fbf6ec;
  aspect-ratio: 56 / 76;
  box-shadow: var(--ca-shadow-sm);
}

.flat-page-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.flat-label {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 8px;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(44, 30, 22, 0.74);
  color: #fcfaf5;
  font-size: 10px;
  text-align: center;
}

/* --- 大图 Lightbox --- */
.lightbox-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(34, 24, 18, 0.78);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(var(--sat) + 16px) 16px calc(var(--sab) + 16px);
}

.lightbox-box {
  width: 100%;
  max-width: 400px;
  max-height: 86vh;
  border-radius: 22px;
  background: var(--ca-surface);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: var(--ca-shadow-lg);
}

.lb-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.lb-title {
  font-size: 15px;
  color: var(--ca-espresso);
}

.lb-close {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--ca-surface-alt);
  color: var(--ca-espresso);
}

.lb-img-wrap {
  flex: 1;
  min-height: 0;
  border-radius: 16px;
  overflow-y: auto;
  background: #f5efe4;
}

.lb-img {
  width: 100%;
  display: block;
  border-radius: 14px;
}

.lb-switcher {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.lb-tab {
  padding: 9px;
  border-radius: 999px;
  background: var(--ca-surface-alt);
  color: var(--ca-muted);
  font-size: 12px;
  font-weight: 600;
}

.lb-tab.active {
  background: var(--ca-espresso);
  color: #fcfaf5;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
