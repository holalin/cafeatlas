<template>
  <Transition name="modal">
    <div v-if="visible" class="share-backdrop" @click.self="emit('close')">
      <div class="share-modal">
        <div class="modal-header">
          <span class="modal-title editorial-title">✦ 咖星图 · 门店数字名片</span>
          <button type="button" class="close-btn" @click="emit('close')">✕</button>
        </div>

        <!-- 杂志风实体卡片预览 -->
        <div class="digital-card">
          <div class="card-banner">
            <img :src="shop.poster_url" :alt="shop.name" class="banner-img" />
            <div class="banner-overlay">
              <span class="card-edition">CAFEATLAS · 3D SPACE CARD</span>
              <span class="card-coords">{{ shop.lat.toFixed(4) }}°N, {{ shop.lng.toFixed(4) }}°E</span>
            </div>
          </div>

          <div class="card-content">
            <h3 class="card-shop-name editorial-title">{{ shop.name }}</h3>
            <p class="card-address">{{ shop.address }}</p>

            <div class="card-info-grid">
              <div class="info-cell">
                <span class="cell-label">营业时间</span>
                <span class="cell-val">{{ shop.business_hours }}</span>
              </div>
              <div class="info-cell">
                <span class="cell-label">电源与空间</span>
                <span class="cell-val">{{ shop.outlet_count || '已标注 3D 实景座位' }}</span>
              </div>
            </div>

            <div v-if="recommendedDrink" class="card-featured-drink">
              <span class="feat-badge">主理人推荐</span>
              <span class="feat-name">{{ recommendedDrink.name }}</span>
              <span class="feat-price">¥{{ recommendedDrink.price }}</span>
            </div>

            <div class="card-tags">
              <span v-for="tag in shop.tags" :key="tag" class="card-tag"># {{ tag }}</span>
            </div>

            <div class="card-footer">
              <div class="footer-brand">
                <div class="brand-main editorial-title">✦ 咖星图 CafeAtlas</div>
                <div class="brand-sub">扫码直达 3D 实景漫游与电子豆单</div>
              </div>
              <div class="star-stamp" aria-hidden="true">
                <div class="stamp-ring">3D</div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="action-btn secondary" @click="copyShareLink">
            {{ copied ? '✓ 已复制链接' : '复制门店链接' }}
          </button>
          <button type="button" class="action-btn primary" @click="exportCardPng">
            保存高清名片图
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ShopDetail } from '@/types/cafe';

const props = defineProps<{
  visible: boolean;
  shop: ShopDetail;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'exported'): void;
}>();

const copied = ref(false);

const recommendedDrink = computed(() => {
  for (const cat of props.shop.menu.categories) {
    const rec = cat.items.find((i) => i.is_recommended);
    if (rec) return rec;
  }
  return props.shop.menu.categories[0]?.items[0] ?? null;
});

async function copyShareLink() {
  const shareUrl = `${window.location.origin}${window.location.pathname}#/shop/${props.shop.id}`;
  try {
    await navigator.clipboard.writeText(`${props.shop.name}（3D 实景探店）：${shareUrl}`);
    copied.value = true;
    window.setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    copied.value = true;
  }
}

function exportCardPng() {
  const canvas = document.createElement('canvas');
  canvas.width = 750;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 背景：暖奶油纸感 + 深浓缩咖啡顶部横幅
  ctx.fillStyle = '#F6F1E8';
  ctx.fillRect(0, 0, 750, 1080);

  const grad = ctx.createLinearGradient(0, 0, 750, 380);
  grad.addColorStop(0, '#2E1E14');
  grad.addColorStop(1, '#171412');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 750, 360);

  // 金色星芒装饰
  ctx.strokeStyle = 'rgba(214,178,110,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(600, 165, 95, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#EED49B';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('✦ CAFEATLAS · 3D SPACE CARD', 54, 84);

  ctx.fillStyle = '#F6F1E8';
  ctx.font = '700 46px Georgia, serif';
  ctx.fillText(props.shop.name, 54, 210);

  ctx.fillStyle = '#D6C4AD';
  ctx.font = '400 24px sans-serif';
  ctx.fillText(props.shop.address, 54, 266);

  ctx.fillStyle = '#D6B26E';
  ctx.font = '500 20px monospace';
  ctx.fillText(
    `${props.shop.lat.toFixed(4)}°N · ${props.shop.lng.toFixed(4)}°E  |  ${props.shop.business_hours}`,
    54,
    316
  );

  // 纸面核心亮点区
  ctx.fillStyle = '#2B1D14';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText('空间速览 & 推荐豆单', 54, 444);

  ctx.fillStyle = '#6E5845';
  ctx.font = '400 24px sans-serif';
  ctx.fillText(props.shop.signature_note || props.shop.subtitle || '', 54, 495);
  ctx.fillText(`插座配置：${props.shop.outlet_count || '详见 3D 实景锚点'}`, 54, 548);

  if (recommendedDrink.value) {
    ctx.fillStyle = '#2B1D14';
    ctx.fillRect(54, 600, 642, 130);
    ctx.fillStyle = '#EED49B';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('✦ 主理人推荐', 84, 646);
    ctx.fillStyle = '#F6F1E8';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(
      `${recommendedDrink.value.name}   ¥${recommendedDrink.value.price}`,
      84,
      698
    );
  }

  // 标签区
  ctx.fillStyle = '#8C6239';
  ctx.font = '500 24px sans-serif';
  ctx.fillText(props.shop.tags.map((t) => `#${t}`).join('   '), 54, 800);

  // 底部铭牌
  ctx.strokeStyle = 'rgba(43,29,20,0.2)';
  ctx.beginPath();
  ctx.moveTo(54, 910);
  ctx.lineTo(696, 910);
  ctx.stroke();

  ctx.fillStyle = '#2B1D14';
  ctx.font = '700 32px Georgia, serif';
  ctx.fillText('✦ 咖星图 · CafeAtlas', 54, 976);
  ctx.fillStyle = '#7A6552';
  ctx.font = '400 21px sans-serif';
  ctx.fillText('大连独立精品咖啡 3D 指南 · 咖星图', 54, 1018);

  const link = document.createElement('a');
  link.download = `咖星图-${props.shop.name.split('·')[0].trim()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  emit('exported');
}
</script>

<style scoped>
.share-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(14, 11, 9, 0.78);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(var(--sat) + 18px) 18px calc(var(--sab) + 18px);
}

.share-modal {
  width: 100%;
  max-width: 370px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--ca-cream);
}

.modal-title {
  font-size: 15px;
  color: var(--ca-gold-bright);
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: var(--ca-cream);
  font-size: 14px;
}

.digital-card {
  border-radius: 22px;
  overflow: hidden;
  background: var(--ca-cream);
  color: var(--ca-espresso);
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(214, 178, 110, 0.55);
}

.card-banner {
  position: relative;
  height: 152px;
  overflow: hidden;
}

.banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.banner-overlay {
  position: absolute;
  inset: 0;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: linear-gradient(180deg, rgba(23, 20, 18, 0.55) 0%, rgba(23, 20, 18, 0.12) 100%);
}

.card-edition {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--ca-gold-bright);
}

.card-coords {
  align-self: flex-end;
  font-family: var(--font-mono);
  font-size: 10px;
  color: rgba(246, 241, 232, 0.88);
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(23, 20, 18, 0.55);
}

.card-content {
  padding: 16px 18px 18px;
}

.card-shop-name {
  margin: 0;
  font-size: 19px;
  color: var(--ca-espresso);
}

.card-address {
  margin: 4px 0 12px;
  font-size: 12px;
  color: #77604c;
}

.card-info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.info-cell {
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(43, 29, 20, 0.06);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cell-label {
  font-size: 10px;
  color: #8c7158;
}

.cell-val {
  font-size: 11px;
  font-weight: 600;
  color: var(--ca-espresso);
}

.card-featured-drink {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 12px;
  background: #2b1d14;
  color: var(--ca-cream);
  margin-bottom: 11px;
}

.feat-badge {
  flex-shrink: 0;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--ca-gold);
  color: #171412;
  font-size: 10px;
  font-weight: 700;
}

.feat-name {
  flex: 1;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.feat-price {
  font-family: var(--font-serif);
  font-size: 14px;
  color: var(--ca-gold-bright);
  font-weight: 700;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.card-tag {
  font-size: 11px;
  color: #865c29;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px dashed rgba(43, 29, 20, 0.18);
}

.brand-main {
  font-size: 14px;
  font-weight: 700;
  color: var(--ca-espresso);
}

.brand-sub {
  font-size: 10px;
  color: #856d57;
}

.star-stamp {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #171412;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--ca-gold);
}

.stamp-ring {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--ca-gold-bright);
}

.modal-actions {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 10px;
}

.action-btn {
  padding: 12px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
}

.action-btn.secondary {
  background: rgba(246, 241, 232, 0.12);
  color: var(--ca-cream);
  border: 1px solid rgba(214, 178, 110, 0.35);
}

.action-btn.primary {
  background: linear-gradient(135deg, #efd49d, #c69a4b);
  color: #171412;
  box-shadow: 0 8px 24px rgba(214, 178, 110, 0.35);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.24s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
