import { createApp } from 'vue';
import App from '@/App.vue';
import router from '@/router';
import '@/styles/mobile-safe.css';

// 防止 iOS Safari 双指手势误触发整页缩放
document.addEventListener('gesturestart', (event) => {
  event.preventDefault();
});

createApp(App).use(router).mount('#app');
