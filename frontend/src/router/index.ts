import { createRouter, createWebHashHistory } from 'vue-router';
import MapHome from '@/pages/MapHome.vue';

/**
 * 微信小程序规范 Hash 路由表：
 * - C 端 4-Tab：/ (星图) | /discover (精选福利) | /collection (收藏足迹) | /profile (我的)
 * - 门店详情 + 全屏 3D：/shop/:id (支持 ?mode=3d)
 * - B 端商家工作台：/merchant
 * - 平台内部 1 分钟 3D 打点后台：/admin
 */
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: MapHome,
    },
    {
      path: '/discover',
      name: 'discover',
      component: () => import('@/pages/DiscoverFeed.vue'),
    },
    {
      path: '/collection',
      name: 'collection',
      component: () => import('@/pages/CollectionView.vue'),
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/pages/ProfileView.vue'),
    },
    {
      path: '/shop/:id',
      name: 'shop-detail',
      component: () => import('@/pages/ShopDetail.vue'),
      props: true,
    },
    {
      path: '/merchant',
      name: 'merchant-hub',
      component: () => import('@/pages/merchant/MerchantHub.vue'),
    },
    {
      path: '/admin',
      name: 'admin-editor',
      component: () => import('@/pages/AdminEditor.vue'),
    },
    {
      path: '/splat-lab',
      name: 'splat-lab',
      component: () => import('@/pages/SplatLab.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
});

export default router;
