import { useMemo } from 'react';
import { Row, Col, Card, Statistic, Typography, Spin } from 'antd';
import { RiseOutlined, FallOutlined, BankOutlined, PieChartOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, formatPercent } from '@/utils/currency';
import { calcAssetValueCNY, calcAssetCostCNY } from '@/utils/assets';
import { Currency, AssetType } from '@/types';
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS } from '@/types/constants';
import AssetChart from '@/components/AssetChart';

const { Title } = Typography;

export default function Dashboard() {
  const assets = useAppStore((s) => s.assets);
  const viewMode = useAppStore((s) => s.viewMode);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const loading = useAppStore((s) => s.loading);
  const exchangeRates = useAppStore((s) => s.exchangeRates);

  const filteredAssets = useMemo(() => {
    if (viewMode === 'single' && currentUserId) {
      return assets.filter((a) => a.userId === currentUserId);
    }
    return assets;
  }, [assets, viewMode, currentUserId]);

  const { totalValue, totalProfit, categorySummary } = useMemo(() => {
    const countedAssets = filteredAssets.filter((a) => a.includeInTotal !== false && a.includeInTotal !== 0);
    const assetsWithValue = countedAssets.map((a) => {
      const curVal = calcAssetValueCNY(a, exchangeRates);
      const costVal = calcAssetCostCNY(a, exchangeRates);
      return { ...a, currentTotalValue: curVal, costTotalValue: costVal, profit: curVal - costVal, profitRate: costVal > 0 ? (curVal - costVal) / costVal : 0 };
    });

    const totalValue = assetsWithValue.reduce((s, a) => s + a.currentTotalValue, 0);
    const totalProfit = assetsWithValue.reduce((s, a) => s + a.profit, 0);

    const catMap = new Map<AssetType, { value: number; profit: number }>();
    assetsWithValue.forEach((a) => {
      const cur = catMap.get(a.type) || { value: 0, profit: 0 };
      cur.value += a.currentTotalValue;
      cur.profit += a.profit;
      catMap.set(a.type, cur);
    });

    const categorySummary = Array.from(catMap.entries()).map(([type, data]) => ({
      type,
      label: ASSET_TYPE_LABELS[type],
      totalValue: data.value,
      percentage: totalValue > 0 ? data.value / totalValue : 0,
      profit: data.profit,
      profitRate: data.value > 0 ? data.profit / data.value : 0,
      color: ASSET_TYPE_COLORS[type],
    }));

    return { totalValue, totalProfit, categorySummary };
  }, [filteredAssets]);

  if (loading) return <Spin size="large" className="flex justify-center mt-20" />;

  return (
    <div>
      <Title level={4} className="mb-4">资产总览 Dashboard</Title>

      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="总资产" value={totalValue} precision={2} prefix="¥" valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总收益"
              value={totalProfit}
              precision={2}
              prefix={totalProfit >= 0 ? <RiseOutlined /> : <FallOutlined />}
              suffix={`(${totalValue - totalProfit > 0 ? ((totalProfit / (totalValue - totalProfit)) * 100).toFixed(2) : 0}%)`}
              valueStyle={{ color: totalProfit >= 0 ? '#52c41a' : '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="资产类别数" value={categorySummary.length} prefix={<PieChartOutlined />} suffix="类" />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="资产总数" value={filteredAssets.filter(a => a.includeInTotal !== false && a.includeInTotal !== 0).length} prefix={<BankOutlined />} suffix="项" />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="资产分布">
            <AssetChart categorySummary={categorySummary} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="分类概览">
            {categorySummary.map((cat) => (
              <div key={cat.type} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-sm">{cat.label}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium">{formatCurrency(cat.totalValue, Currency.CNY)}</div>
                  <div className="text-xs text-gray-400">
                    {(cat.percentage * 100).toFixed(1)}%
                    {cat.profit !== 0 && (
                      <span className={cat.profit >= 0 ? 'text-green-500 ml-1' : 'text-red-500 ml-1'}>
                        {formatPercent(cat.profitRate)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
