import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import App from './App';
import './index.css';

console.log('[FamilyAssets] Loading...');

const rootEl = document.getElementById('root');
console.log('[FamilyAssets] Root element:', rootEl);

try {
  ReactDOM.createRoot(rootEl!).render(
    <React.StrictMode>
      <ConfigProvider locale={zhCN} theme={{
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 6,
        },
      }}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ConfigProvider>
    </React.StrictMode>
  );
  console.log('[FamilyAssets] Render called');
} catch (err) {
  console.error('[FamilyAssets] Render error:', err);
  document.body.innerHTML = `<div style="padding:40px;color:red;">加载失败: ${err}</div>`;
}
