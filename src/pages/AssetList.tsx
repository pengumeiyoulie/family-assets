import { useState, useMemo } from 'react';
import { Table, Button, Tag, Space, Typography, Popconfirm, message, Select, Input } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, HistoryOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { AssetType, Currency } from '@/types';
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS } from '@/types/constants';
import { formatCurrency, formatPercent } from '@/utils/currency';
import { calcAssetValueCNY, calcAssetCostCNY } from '@/utils/assets';
import type { Asset } from '@/types';
import AssetFormModal from '@/components/AssetFormModal';
import TransactionModal from '@/components/TransactionModal';

const { Title } = Typography;

export default function AssetList() {
  const [formOpen, setFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txAssetId, setTxAssetId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState('');

  const assets = useAppStore((s) => s.assets);
  const viewMode = useAppStore((s) => s.viewMode);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const users = useAppStore((s) => s.users);
  const exchangeRates = useAppStore((s) => s.exchangeRates);

  const deleteAsset = useAppStore((s) => s.deleteAsset);

  const displayData = useMemo(() => {
    let filtered = viewMode === 'single' && currentUserId
      ? assets.filter((a) => a.userId === currentUserId)
      : assets;
    if (typeFilter !== 'all') {
      filtered = filtered.filter((a) => a.type === typeFilter);
    }
    if (searchText) {
      filtered = filtered.filter((a) =>
        a.name.toLowerCase().includes(searchText.toLowerCase()) ||
        a.code?.toLowerCase().includes(searchText.toLowerCase())
      );
    }
    return filtered.map((a) => {
      const curVal = calcAssetValueCNY(a, exchangeRates);
      const costVal = calcAssetCostCNY(a, exchangeRates);
      return { ...a, currentTotalValue: curVal, costTotalValue: costVal, profit: curVal - costVal, profitRate: costVal > 0 ? (curVal - costVal) / costVal : 0 };
    });
  }, [assets, typeFilter, searchText, viewMode, currentUserId]);

  const handleEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    await deleteAsset(id);
    message.success('已删除');
  };

  const handleAddTx = (assetId: string) => {
    setTxAssetId(assetId);
    setTxModalOpen(true);
  };

  const columns = [
    {
      title: '名称', dataIndex: 'name', key: 'name', sorter: (a: any, b: any) => a.name.localeCompare(b.name),
      render: (name: any, record: any) => (
        <div>
          <span className="font-medium">{record.name}</span>
          {record.code && <Tag className="ml-2 text-xs">{record.code}</Tag>}
        </div>
      ),
    },
    {
      title: '类型', key: 'tagType', width: 100, sorter: (a: any, b: any) => a.type.localeCompare(b.type),
      render: (_: any, record: any) => <Tag color={ASSET_TYPE_COLORS[record.type]}>{ASSET_TYPE_LABELS[record.type]}</Tag>,
    },
    {
      title: '所属', dataIndex: 'userId', key: 'userId', width: 80, sorter: (a: any, b: any) => (a.userId || '').localeCompare(b.userId || ''),
      render: (uid: string) => <Tag>{users.find((u) => u.id === uid)?.name || '-'}</Tag>,
    },
    {
      title: '持有量', key: 'holdings', width: 160, sorter: (a: any, b: any) => a.amount - b.amount,
      render: (_: any, record: any) => {
        const pendingFunds = record.type === AssetType.Fund && record.totalInvested && record.holdingProfit !== undefined && record.holdingProfit !== null
          ? Math.max(0, record.totalInvested - record.amount * (record.costPrice || 0) - record.holdingProfit) : 0;
        const pendingStr = pendingFunds > 0 ? ` (¥${pendingFunds.toFixed(2)}待确认)` : '';
        if (record.type === AssetType.Stock) return `${record.amount.toFixed(2)} 股`;
        if (record.type === AssetType.Fund) return `${record.amount.toFixed(2)} 份${pendingStr}`;
        if (record.type === AssetType.Gold) return `${record.amount.toFixed(2)} 克`;
        return formatCurrency(record.amount, record.currency);
      },
    },
    {
      title: '当前市值', dataIndex: 'currentTotalValue', key: 'currentTotalValue', width: 150,
      sorter: (a: any, b: any) => a.currentTotalValue - b.currentTotalValue,
      render: (val: number, record: any) => {
        if ((record.type === AssetType.Stock || record.type === AssetType.Fund) && (!record.currentPrice || record.currentPrice <= 0)) {
          return <span className="text-gray-400">待更新</span>;
        }
        return <span className="font-mono">{formatCurrency(record.currentTotalValue, record.currency)}</span>;
      },
    },
    {
      title: '累计投入', key: 'totalInvested', width: 130,
      render: (_: any, record: any) => {
        if (record.type !== AssetType.Fund || record.totalInvested === undefined || record.totalInvested === null) {
          return <span className="text-gray-400">-</span>;
        }
        return <span className="font-mono">{formatCurrency(record.totalInvested, Currency.CNY)}</span>;
      },
    },
    {
      title: '持有收益', key: 'holdingProfit', width: 130,
      render: (_: any, record: any) => {
        if (record.type !== AssetType.Fund || record.holdingProfit === undefined || record.holdingProfit === null) {
          return <span className="text-gray-400">-</span>;
        }
        return <span className={record.holdingProfit >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(record.holdingProfit, Currency.CNY)}</span>;
      },
    },
    {
      title: '盈亏', key: 'profit', width: 160,
      sorter: (a: any, b: any) => a.profit - b.profit,
      render: (_: any, record: any) => (
        <div>
          <div className={record.profit >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(record.profit, record.currency)}</div>
          {record.profitRate !== 0 && <div className={`text-xs ${record.profitRate >= 0 ? 'text-green-500' : 'text-red-500'}`}>{formatPercent(record.profitRate)}</div>}
        </div>
      ),
    },
    {
      title: '操作', key: 'actions', width: 180,
      render: (_: any, record: any) => (
        <Space>
          <Button size="small" icon={<HistoryOutlined />} onClick={() => handleAddTx(record.id)}>交易</Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Title level={4} className="mb-0">资产管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingAsset(null); setFormOpen(true); }}>添加资产</Button>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <Select value={typeFilter} onChange={setTypeFilter} style={{ width: 150 }}
          options={[{ value: 'all', label: '全部分类' }, ...Object.entries(ASSET_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }))]} />
        <Input.Search placeholder="搜索名称或代码..." allowClear value={searchText} onChange={(e) => setSearchText(e.target.value)} style={{ width: 250 }} />
      </div>

      <Table dataSource={displayData} columns={columns} rowKey="id" pagination={false} size="middle" />

      <AssetFormModal open={formOpen} editingAsset={editingAsset} onClose={() => { setFormOpen(false); setEditingAsset(null); }} />
      <TransactionModal open={txModalOpen} assetId={txAssetId} onClose={() => { setTxModalOpen(false); setTxAssetId(null); }} />
    </div>
  );
}
