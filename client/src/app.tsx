import React, { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { AuthProvider } from '@client/src/contexts/AuthContext';
import { GlossaryProvider } from '@client/src/components/glossary/GlossaryContext';
import { GlossaryDrawer } from '@client/src/components/glossary/GlossaryDrawer';
import Layout from './components/Layout';
import HomePage from '@client/src/pages/Home/HomePage';
import NotFound from './pages/NotFound/NotFound';

const WarmupPage = lazy(() => import('@client/src/pages/Warmup/WarmupPage'));
const LevelPage = lazy(() => import('@client/src/pages/Level/LevelPage'));
const LeaderboardPage = lazy(() => import('@client/src/pages/Leaderboard/LeaderboardPage'));
const DailyPage = lazy(() => import('@client/src/pages/Daily/DailyPage'));
const ProfilePage = lazy(() => import('@client/src/pages/Profile/ProfilePage'));
const LoginPage = lazy(() => import('@client/src/pages/Login/LoginPage'));

const PageSkeleton: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 md:px-6 py-8 space-y-6">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-4 w-72" />
    <div className="grid gap-4 md:grid-cols-3">
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
    </div>
  </div>
);

const page = (node: React.ReactNode) => <Suspense fallback={<PageSkeleton />}>{node}</Suspense>;

const RoutesComponent: React.FC = () => {
  return (
    <AuthProvider>
      <GlossaryProvider>
        <Routes>
          <Route path="/login" element={page(<LoginPage />)} />
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="warmup" element={page(<WarmupPage />)} />
            <Route path="level/:levelId" element={page(<LevelPage />)} />
            <Route path="leaderboard" element={page(<LeaderboardPage />)} />
            <Route path="daily" element={page(<DailyPage />)} />
            <Route path="profile" element={page(<ProfilePage />)} />
            <Route path="profile/:userId" element={page(<ProfilePage />)} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
        <GlossaryDrawer />
      </GlossaryProvider>
    </AuthProvider>
  );
};

export default RoutesComponent;
