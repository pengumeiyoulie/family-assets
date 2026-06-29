import { useState, useEffect } from 'react';
import {
  Card, Button, Typography, message, Table, Space, Row, Col, InputNumber, Descriptions, Input,
} from 'antd';
import { DownloadOutlined, UploadOutlined, CameraOutlined, DeleteOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency } from '@/utils/currency';
import { Currency } from '@/types';
import type { Snapshot } from '@/types';
import * as api from '@/api/client';

const { Title, Paragraph, Text } = Typography;

export default function Settings() {
  const { snapshots, createSnapshot, deleteSnapshot, assets, exchangeRates, setExchangeRate } = useAppStore();
  const [finnhubKey, setFinnhubKey] = useState('');
  const [usdRate, setUsdRate] = useState<number>(7.25);
  const [hkdRate, setHkdRate] = useState<number>(0.93);
  const [rateUpdating, setRateUpdating] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // AI Keys
  const [deepseekKey, setDeepseekKey] = useState('');
  const [modelName, setModelName] = useState('deepseek-chat');

  useEffect(() => {
    (async () => {
      try {
        const [keyRes, usdRes, hkdRes] = await Promise.all([
          api.getSetting('finnhub_api_key'),
          api.getSetting('exchange_usd_cny'),
          api.getSetting('exchange_hkd_cny'),
        ]);
        if (keyRes.value) setFinnhubKey(keyRes.value);
        if (usdRes.value) {
          const rate = parseFloat(usdRes.value);
          if (!isNaN(rate)) {
            setUsdRate(rate);
            setExchangeRate('USD', 'CNY', rate);
          }
        }
        if (hkdRes.value) {
          const rate = parseFloat(hkdRes.value);
          if (!isNaN(rate)) {
            setHkdRate(rate);
            setExchangeRate('HKD', 'CNY', rate);
          }
        }
        const [deepseekRes, modelRes] = await Promise.all([
          api.getSetting('deepseek_api_key'),
          api.getSetting('deepseek_model'),
        ]);
        if (deepseekRes.value) setDeepseekKey(deepseekRes.value);
        if (modelRes.value) setModelName(modelRes.value);
      } catch {
        // 使用默认值
      }
      setSettingsLoaded(true);
    })();
  }, []);

  const handleSaveFinnhubKey = async () => {
    try {
      await api.setSetting('finnhub_api_key', finnhubKey);
      message.success('Finnhub API Key 已保存');
    } catch {
      message.error('保存失败');
    }
  };

  const handleSaveAiKey = async (key: string, value: string) => {
    try {
      await api.setSetting(key, value);
      message.success('API Key 已保存');
    } catch {
      message.error('保存失败');
    }
  };

  const handleTestFinnhubKey = async () => {
    const key = finnhubKey;
    if (!key) {
      message.warning('请先输入 API Key');
      return;
    }
    const hide = message.loading('正在测试 MSFT 行情...');
    try {
      const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=MSFT&token=${key}`);
      const data = await res.json();
      hide();
      if (data && data.c !== undefined && data.c !== null && data.c > 0) {
        message.success(`测试成功！MSFT 当前价: $${data.c}`);
      } else if (data.error) {
        message.error(`API 错误: ${data.error}`);
      } else {
        message.warning(`返回数据异常: ${JSON.stringify(data)}`);
      }
    } catch (err: any) {
      hide();
      message.error(`请求失败: ${err.message}`);
    }
  };

  const handleFetchRates = async () => {
    setRateUpdating(true);
    try {
      const { updateAllRates } = await import('@/api/exchange');
      const rates = await updateAllRates();
      if (rates['USD_CNY']) {
        setUsdRate(rates['USD_CNY']);
        message.success(`USD/CNY 实时汇率获取成功: ${rates['USD_CNY']}`);
      }
      if (rates['HKD_CNY']) {
        setHkdRate(rates['HKD_CNY']);
      }
    } catch {
      message.error('获取实时汇率失败，请手动输入');
    }
    setRateUpdating(false);
  };

  const handleSaveRates = async () => {
    try {
      await Promise.all([
        api.setSetting('exchange_usd_cny', String(usdRate)),
        api.setSetting('exchange_hkd_cny', String(hkdRate)),
      ]);
      setExchangeRate('USD', 'CNY', usdRate);
      setExchangeRate('HKD', 'CNY', hkdRate);
      message.success('汇率已保存');
    } catch {
      message.error('保存失败');
    }
  };

  const handleExport = () => {
    const data = { version: '1.0', exportedAt: new Date().toISOString(), assets, snapshots, exchangeRates };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-assets-${dayjs().format('YYYYMMDD')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (data.assets && Array.isArray(data.assets)) {
          for (const asset of data.assets) {
            await api.createAsset(asset);
          }
          message.success(`成功导入 ${data.assets.length} 项资产`);
          window.location.reload();
        }
      } catch {
        message.error('导入失败');
      }
    };
    input.click();
  };

  const handleCreateSnapshot = async () => {
    await createSnapshot(`手动快照 ${dayjs().format('YYYY-MM-DD HH:mm')}`);
    message.success('快照已创建');
  };

  const snapshotColumns = [
    { title: '快照日期', dataIndex: 'date', key: 'date', render: (d: string) => dayjs(d).format('YYYY-MM-DD HH:mm') },
    { title: '总资产', dataIndex: 'totalValue', key: 'totalValue', render: (v: number) => formatCurrency(v, Currency.CNY) },
    { title: '备注', dataIndex: 'note', key: 'note', render: (n: string) => n || '-' },
    {
      title: '操作', key: 'actions',
      render: (_: any, record: Snapshot) => (
        <Button size="small" danger icon={<DeleteOutlined />} onClick={() => deleteSnapshot(record.id)}>删除</Button>
      ),
    },
  ];

  if (!settingsLoaded) return null;

  return (
    <div>
      <Title level={4} className="mb-4">数据管理</Title>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="汇率设置">
            <Descriptions column={1}>
              <Descriptions.Item label="USD → CNY">
                <InputNumber value={usdRate} step={0.01} precision={4}
                  onChange={(val) => { if (val) setUsdRate(val); }}
                  addonAfter="CNY" style={{ width: 240 }} />
              </Descriptions.Item>
              <Descriptions.Item label="HKD → CNY">
                <InputNumber value={hkdRate} step={0.001} precision={4}
                  onChange={(val) => { if (val) setHkdRate(val); }}
                  addonAfter="CNY" style={{ width: 240 }} />
              </Descriptions.Item>
            </Descriptions>
            <Space className="mt-3">
              <Button icon={<ReloadOutlined />} onClick={handleFetchRates} loading={rateUpdating}>获取实时汇率</Button>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveRates}>保存汇率</Button>
            </Space>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="美股行情配置 (Finnhub)">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text>API Key</Text>
                <Input.Password
                  value={finnhubKey}
                  onChange={(e) => setFinnhubKey(e.target.value)}
                  placeholder="输入 Finnhub API Key"
                  style={{ marginTop: 4 }}
                />
              </div>
              <Space>
                <Button type="primary" onClick={handleSaveFinnhubKey}>保存 Key</Button>
                <Button onClick={handleTestFinnhubKey}>测试 Key</Button>
              </Space>
              <Paragraph type="secondary" className="mt-2 text-xs">
                前往 <a href="https://finnhub.io/register" target="_blank" rel="noreferrer">finnhub.io/register</a> 免费注册获取 API Key
              </Paragraph>
            </Space>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="mt-4">
        <Col xs={24} lg={12}>
          <Card title="AI 分析配置 (DeepSeek)">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text>API Key</Text>
                <Input.Password
                  value={deepseekKey}
                  onChange={(e) => setDeepseekKey(e.target.value)}
                  placeholder="sk-..."
                  style={{ marginTop: 4 }}
                />
                <Button size="small" className="mt-1" onClick={() => handleSaveAiKey('deepseek_api_key', deepseekKey)}>保存</Button>
              </div>
              <div className="mt-2">
                <Text>模型名</Text>
                <Input
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  placeholder="deepseek-chat"
                  style={{ marginTop: 4 }}
                />
                <Button size="small" className="mt-1" onClick={() => handleSaveAiKey('deepseek_model', modelName)}>保存</Button>
                <div className="text-xs text-gray-400 mt-1">常用: deepseek-chat, deepseek-reasoner</div>
              </div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="数据操作">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button icon={<CameraOutlined />} block onClick={handleCreateSnapshot}>创建资产快照</Button>
              <Button icon={<DownloadOutlined />} block onClick={handleExport}>导出数据 (JSON)</Button>
              <Button icon={<UploadOutlined />} block onClick={handleImport}>导入数据 (JSON)</Button>
            </Space>
          </Card>
        </Col>
      </Row>

      <Card title="资产快照历史" className="mt-4">
        <Table dataSource={[...snapshots].reverse()} columns={snapshotColumns} rowKey="id" pagination={{ pageSize: 10 }} size="small" />
      </Card>
    </div>
  );
}
