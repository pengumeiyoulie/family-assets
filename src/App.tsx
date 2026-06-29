import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Spin, Result, Button } from 'antd';
import { useAppStore } from './store/useAppStore';
import AppLayout from './components/AppLayout';
import Dashboard from './pages/Dashboard';
import AssetList from './pages/AssetList';
import Stats from './pages/Stats';
import Users from './pages/Users';
import Settings from './pages/Settings';
import Advice from './pages/Advice';
import ErrorBoundary from './components/ErrorBoundary';
import * as api from '@/api/client';

function AppContent() {
  const loadInitialData = useAppStore((s) => s.loadInitialData);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        // 先确保有默认用户，再加载全量数据
        const defaultUser = await api.ensureDefaultUser();
        await loadInitialData();
        setCurrentUser(defaultUser.id);
        setReady(true);
      } catch (err: any) {
        console.error('Init error:', err);
        setError(err?.message || '初始化失败');
      }
    })();
  }, [loadInitialData, setCurrentUser]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Result
          status="error"
          title="初始化失败"
          subTitle={error}
          extra={<Button type="primary" onClick={() => window.location.reload()}>重试</Button>}
        />
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="assets" element={<AssetList />} />
        <Route path="stats" element={<Stats />} />
        <Route path="users" element={<Users />} />
        <Route path="settings" element={<Settings />} />
        <Route path="advice" element={<Advice />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

export default App;
