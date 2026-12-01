import React from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { Layout } from './components/Layout';
import { SplashPage } from './pages/SplashPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { AudiencesPage } from './pages/AudiencesPage';
import { SegmentationPage } from './pages/SegmentationPage';
import { StrategyPage } from './pages/StrategyPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { ReportsPage } from './pages/ReportsPage';

function AppRouter() {
  const { currentPage, user, authReady } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">Memuat sistem LensaAudiens...</p>
        </div>
      </div>
    );
  }

  if (currentPage === 'splash') {
    return <SplashPage />;
  }

  if (!user || currentPage === 'auth') {
    return <AuthPage />;
  }

  return (
    <Layout>
      {currentPage === 'dashboard' && <DashboardPage />}
      {currentPage === 'campaigns' && <CampaignsPage />}
      {currentPage === 'audiences' && <AudiencesPage />}
      {currentPage === 'segmentation' && <SegmentationPage />}
      {currentPage === 'strategy' && <StrategyPage />}
      {currentPage === 'monitoring' && <MonitoringPage />}
      {currentPage === 'reports' && <ReportsPage />}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
        <ToastContainer />
      </AppProvider>
    </ErrorBoundary>
  );
}
