import { useState, useMemo } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Typography, Segmented, message, Button } from 'antd';
import { ReloadOutlined, RiseOutlined, FallOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { AssetType, Currency } from '@/types';
import { ASSET_TYPE_COLORS, ASSET_TYPE_LABELS } from '@/types/constants';
import { formatCurrency, formatPercent } from '@/utils/currency';
import { calcAssetValueCNY, calcAssetCostCNY } from '@/utils/assets';
import { fetchFundQuote } from '@/api/fund';
import { fetchQuote } from '@/api/stock';

const { Title, Text } = Typography;

export default function Stats() {
  const assets = useAppStore((s) => s.assets);
  const viewMode = useAppStore((s) => s.viewMode);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const updateAsset = useAppStore((s) => s.updateAsset);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [updating, setUpdating] = useState(false);
  const exchangeRates = useAppStore((s) => s.exchangeRates);

  const filteredAssets = (viewMode === 'single' && currentUserId
    ? assets.filter((a) => a.userId === currentUserId)
    : assets).filter((a) => a.includeInTotal !== false && a.includeInTotal !== 0);
  const stockFundAssets = filteredAssets.filter((a) => a.type === AssetType.Stock || a.type === AssetType.Fund);

  const { allAssetsWithValue, list, totalProfit, totalCost, totalAssetValue, investedCost } = useMemo(() => {
    // 所有资产统一换算为人民币
    const allWithVal = filteredAssets.map((a) => {
      let curVal: number, costVal: number;
      if (([AssetType.Stock, AssetType.Fund] as AssetType[]).includes(a.type) && a.amount > 0) {
        curVal = (a.currentPrice || 0) * a.amount;
        costVal = (a.costPrice || 0) * a.amount;
      } else {
        curVal = a.amount;
        costVal = a.amount;
      }
      if (a.currency === Currency.USD) {
        const rate = exchangeRates['USD_CNY'] || 1;
        curVal *= rate;
        costVal *= rate;
      } else if (a.currency === Currency.HKD) {
        const rate = exchangeRates['HKD_CNY'] || 1;
        curVal *= rate;
        costVal *= rate;
      }
      return { ...a, currentTotalValue: curVal, costTotalValue: costVal, profit: curVal - costVal, profitRate: costVal > 0 ? (curVal - costVal) / costVal : 0 };
    });

    const stockFundWithVal = allWithVal.filter((a) => a.type === AssetType.Stock || a.type === AssetType.Fund);

    return {
      allAssetsWithValue: allWithVal,
      list: stockFundWithVal.sort((a, b) => b.profitRate - a.profitRate),
      totalProfit: stockFundWithVal.reduce((s, a) => s + a.profit, 0),
      totalCost: stockFundWithVal.reduce((s, a) => s + a.costTotalValue, 0),
      totalAssetValue: allWithVal.reduce((s, a) => s + a.currentTotalValue, 0),
      investedCost: stockFundWithVal.reduce((s, a) => s + a.costTotalValue, 0),
    };
  }, [filteredAssets, exchangeRates]);

  const setExchangeRate = useAppStore((s) => s.setExchangeRate);

  const handleRefreshPrices = async () => {
    setUpdating(true);

    // 带超时的 fetch 包装
    const fetchWithTimeout = (url: string, timeoutMs = 8000) => {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeoutMs);
      return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(id));
    };

    // 先更新汇率
    try {
      const res = await fetchWithTimeout('/api/forex/latest?from=USD&to=CNY');
      const data = await res.json();
      if (data?.rates?.CNY) setExchangeRate('USD', 'CNY', data.rates.CNY);
    } catch { /* ignore */ }
    try {
      const res = await fetchWithTimeout('/api/forex/latest?from=HKD&to=CNY');
      const data = await res.json();
      if (data?.rates?.CNY) setExchangeRate('HKD', 'CNY', data.rates.CNY);
    } catch { /* ignore */ }

    // 并行拉取行情（最大并发 3）
    let updated = 0;
    const validAssets = stockFundAssets.filter((a) => a.code);
    const batchSize = 3;
    for (let i = 0; i < validAssets.length; i += batchSize) {
      const batch = validAssets.slice(i, i + batchSize);
      const results = await Promise.allSettled(
        batch.map(async (asset) => {
          try {
            if (asset.type === AssetType.Fund) {
              const quote = await fetchFundQuote(asset.code);
              if (quote?.estimatedNav || quote?.nav) {
                await updateAsset(asset.id, { currentPrice: quote.estimatedNav || quote.nav });
                return true;
              }
            } else if (asset.market) {
              const quote = await fetchQuote(asset.code, asset.market);
              if (quote?.price) {
                await updateAsset(asset.id, { currentPrice: quote.price });
                return true;
              }
            }
          } catch { /* skip */ }
          return false;
        })
      );
      updated += results.filter((r) => r.status === 'fulfilled' && r.value).length;
    }
    message.success(`已更新 ${updated} 项行情`);
    setUpdating(false);
  };

  const columns = [
    {
      title: '名称', dataIndex: 'name', key: 'name', sorter: (a: any, b: any) => a.name.localeCompare(b.name),
      render: (name: string, r: any) => (
        <div>
          <span>{name}</span>
          {r.code && <Tag className="ml-1">{r.code}</Tag>}
        </div>
      ),
    },
    {
      title: '类型', key: 'type', width: 100, sorter: (a: any, b: any) => a.type.localeCompare(b.type),
      render: (_: any, r: any) => <Tag color={ASSET_TYPE_COLORS[r.type]}>{ASSET_TYPE_LABELS[r.type]}</Tag>,
    },
    { title: '成本', dataIndex: 'costTotalValue', key: 'cost', sorter: (a: any, b: any) => a.costTotalValue - b.costTotalValue, render: (_: any, r: any) => formatCurrency(r.costTotalValue, Currency.CNY) },
    { title: '市值', dataIndex: 'currentTotalValue', key: 'value', sorter: (a: any, b: any) => a.currentTotalValue - b.currentTotalValue, render: (_: any, r: any) => formatCurrency(r.currentTotalValue, Currency.CNY) },
    {
      title: '收益', dataIndex: 'profit', key: 'profit', sorter: (a: any, b: any) => a.profit - b.profit,
      render: (_: any, r: any) => <span className={r.profit >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(r.profit, Currency.CNY)}</span>,
    },
    {
      title: '累计投入', key: 'totalInvested',
      render: (_: any, r: any) => {
        if (r.type !== AssetType.Fund || r.totalInvested === undefined || r.totalInvested === null) {
          return <span className="text-gray-400">-</span>;
        }
        return <span className="font-mono">{formatCurrency(r.totalInvested, Currency.CNY)}</span>;
      },
    },
    {
      title: '持有收益', key: 'holdingProfit',
      render: (_: any, r: any) => {
        if (r.type !== AssetType.Fund || r.holdingProfit === undefined || r.holdingProfit === null) {
          return <span className="text-gray-400">-</span>;
        }
        return <span className={r.holdingProfit >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(r.holdingProfit, Currency.CNY)}</span>;
      },
    },
    {
      title: '收益率', dataIndex: 'profitRate', key: 'profitRate', sorter: (a: any, b: any) => a.profitRate - b.profitRate,
      render: (_: any, r: any) => <Tag color={r.profitRate >= 0 ? 'green' : 'red'}>{formatPercent(r.profitRate)}</Tag>,
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Title level={4} className="mb-0">收益统计</Title>
        <Button icon={<ReloadOutlined />} onClick={handleRefreshPrices} loading={updating}>刷新行情</Button>
      </div>

      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="总收益" value={totalProfit} precision={2}
              prefix={totalProfit >= 0 ? <RiseOutlined /> : <FallOutlined />}
              suffix={`(${investedCost > 0 ? ((totalProfit / investedCost) * 100).toFixed(2) : 0}%)`}
              valueStyle={{ color: totalProfit >= 0 ? '#52c41a' : '#ff4d4f' }} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="投资市值" value={totalCost + totalProfit} precision={2} prefix="¥" valueStyle={{ color: '#1677ff', fontSize: 28 }} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <div className="mb-2">
              <Segmented value={timeRange} onChange={(v) => setTimeRange(v as any)}
                options={[{ value: '7d', label: '近7天' }, { value: '30d', label: '近30天' }, { value: '90d', label: '近90天' }, { value: '1y', label: '近1年' }]} />
            </div>
            <Statistic title="区间收益" value={0} precision={2} prefix="¥" valueStyle={{ color: '#8c8c8c' }} />
            <Text type="secondary" className="text-xs">需要持续收集行情数据后展示</Text>
          </Card>
        </Col>
      </Row>

      <Card title="股票/基金收益排行">
        <Table dataSource={list} columns={columns} rowKey="id" pagination={false} size="middle" />
      </Card>
    </div>
  );
}
