import { useMemo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Select, Tag, Space, Typography } from 'antd';
import { PieChartOutlined, WalletOutlined, BarChartOutlined, TeamOutlined, SettingOutlined, UserOutlined, BulbOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { Currency, AssetType } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { calcAssetValueCNY } from '@/utils/assets';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const menuItems = [
  { key: '/dashboard', icon: <PieChartOutlined />, label: '资产总览' },
  { key: '/assets', icon: <WalletOutlined />, label: '资产管理' },
  { key: '/stats', icon: <BarChartOutlined />, label: '收益统计' },
  { key: '/users', icon: <TeamOutlined />, label: '家庭成员' },
  { key: '/advice', icon: <BulbOutlined />, label: 'AI 分析' },
  { key: '/settings', icon: <SettingOutlined />, label: '数据管理' },
];

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const users = useAppStore((s) => s.users);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const viewMode = useAppStore((s) => s.viewMode);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const exchangeRates = useAppStore((s) => s.exchangeRates);
  const assets = useAppStore((s) => s.assets);

  const totalValue = useMemo(() => {
    const filtered = (viewMode === 'single' && currentUserId
      ? assets.filter((a) => a.userId === currentUserId)
      : assets).filter((a) => a.includeInTotal !== false && a.includeInTotal !== 0);
    return filtered.reduce((sum, a) => sum + calcAssetValueCNY(a, exchangeRates), 0);
  }, [assets, viewMode, currentUserId, exchangeRates]);

  return (
    <Layout className="min-h-screen">
      <Sider width={200} theme="light" className="shadow-sm" style={{ borderRight: '1px solid #f0f0f0' }}>
        <div className="p-4 text-center border-b border-gray-100">
          <Text strong className="text-lg">家庭资产</Text>
          <Text className="block text-xs text-gray-400">Family Assets</Text>
        </div>
        <Menu mode="inline" selectedKeys={[location.pathname]} items={menuItems}
          onClick={({ key }) => navigate(key)} style={{ borderRight: 0 }} />
      </Sider>
      <Layout>
        <Header className="bg-white px-6 flex items-center justify-between shadow-sm" style={{ height: 56, borderBottom: '1px solid #f0f0f0' }}>
          <Space>
            <UserOutlined />
            <Select
              value={viewMode === 'combined' ? 'all' : currentUserId || undefined}
              onChange={(val) => {
                if (val === 'all') { setViewMode('combined'); }
                else { setViewMode('single'); setCurrentUser(val); }
              }}
              style={{ width: 150 }}
              options={[
                { value: 'all', label: '👨‍👩‍👧‍👦 综合查看' },
                ...users.map((u) => ({ value: u.id, label: `👤 ${u.name}` })),
              ]}
            />
          </Space>
          <Tag color="blue" className="mr-4">总资产: {formatCurrency(totalValue, Currency.CNY)}</Tag>
        </Header>
        <Content className="p-6 bg-gray-50" style={{ minHeight: 'calc(100vh - 56px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
