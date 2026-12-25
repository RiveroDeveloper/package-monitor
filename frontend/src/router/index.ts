import { createRouter, createWebHistory } from 'vue-router';

import { whenSessionExpires } from '@/lib/http';
import { useAuth } from '@/stores/auth';
import { useFlow } from '@/stores/flow';
import FlowView from '@/views/FlowView.vue';
import HomeView from '@/views/HomeView.vue';

declare module 'vue-router' {
  interface RouteMeta {
    title: string;
    open?: boolean;
    admin?: boolean;
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, from, saved) => (to.matched[0] === from.matched[0] ? undefined : (saved ?? { top: 0 })),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '', open: true } },
    { path: '/login', name: 'login', component: () => import('@/views/AccountView.vue'), meta: { title: 'Sign in', open: true } },
    { path: '/signup', name: 'signup', component: () => import('@/views/AccountView.vue'), meta: { title: 'Create account', open: true } },
    { path: '/dashboard/:id?', name: 'flow', component: FlowView, meta: { title: 'Flow' } },
    { path: '/packages/:id?', name: 'packages', component: () => import('@/views/PackagesView.vue'), meta: { title: 'Packages' } },
    { path: '/warehouses', name: 'warehouses', component: () => import('@/views/WarehousesView.vue'), meta: { title: 'Warehouses' } },
    { path: '/users', name: 'users', component: () => import('@/views/UsersView.vue'), meta: { title: 'Users', admin: true } },
    // addresses from the previous version
    { path: '/admin/:section(packages|warehouses|users)', redirect: (to) => `/${String(to.params.section)}` },
    { path: '/:rest(.*)*', name: 'missing', component: () => import('@/views/MissingView.vue'), meta: { title: 'Page not found', open: true } },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuth();
  // without an answer the page still opens, and says what happened
  await auth.restore().catch(() => {});

  if (['login', 'signup'].includes(String(to.name)) && auth.user) return { name: 'flow' };
  if (!to.meta.open && !auth.user) return { name: 'login', query: { redirect: to.fullPath } };
  if (to.meta.admin && !auth.isAdmin) return { name: 'flow' };
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | PackTrack` : 'PackTrack';
});

whenSessionExpires(() => {
  const auth = useAuth();
  const signedIn = !!auth.user;
  auth.leave();
  useFlow().clear();
  if (signedIn) void router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } });
});

export default router;
