import { useState } from 'react';
import { Card, Button, Typography, message, Tag } from 'antd';
import { BulbOutlined, RobotOutlined, ApiOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { AssetType } from '@/types';
import { ASSET_TYPE_LABELS } from '@/types/constants';

const { Title, Text } = Typography;

export default function Advice() {
  const assets = useAppStore((s) => s.assets);
  const exchangeRates = useAppStore((s) => s.exchangeRates);
  const [advice, setAdvice] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const buildAssetSummary = () => {
    const allWithVal = assets.map((a) => {
      let curVal = a.amount;
      if ([AssetType.Stock, AssetType.Fund].includes(a.type) && a.amount > 0) {
        curVal = (a.currentPrice || 0) * a.amount;
      }
      if (a.currency === 'USD') curVal *= (exchangeRates['USD_CNY'] || 7.25);
      else if (a.currency === 'HKD') curVal *= (exchangeRates['HKD_CNY'] || 0.93);
      return { ...a, currentTotalValue: curVal };
    });

    const total = allWithVal.reduce((s, a) => s + a.currentTotalValue, 0);

    const byType: Record<string, { value: number; count: number }> = {};
    allWithVal.forEach((a) => {
      if (!byType[a.type]) byType[a.type] = { value: 0, count: 0 };
      byType[a.type].value += a.currentTotalValue;
      byType[a.type].count += 1;
    });

    const typeLines = Object.entries(byType)
      .sort((a, b) => b[1].value - a[1].value)
      .map(([type, data]) => {
        const pct = ((data.value / total) * 100).toFixed(1);
        return `- ${ASSET_TYPE_LABELS[type] || type}: ¥${data.value.toFixed(2)} (${pct}%, ${data.count}项)`;
      });

    const stockFund = allWithVal.filter((a) => a.type === AssetType.Stock || a.type === AssetType.Fund);
    const profitLines = stockFund
      .filter((a) => a.costPrice && a.amount > 0)
      .map((a) => {
        const profit = a.currentTotalValue - (a.costPrice || 0) * a.amount;
        const rate = ((profit / ((a.costPrice || 0) * a.amount)) * 100).toFixed(2);
        return `- ${a.name}: 收益 ¥${profit.toFixed(2)} (${rate}%)`;
      });

    return [
      `## 资产概况`,
      `总资产: ¥${total.toFixed(2)}`,
      ``,
      `### 资产类别分布`,
      ...typeLines,
      ``,
      `### 股票/基金收益情况`,
      ...(profitLines.length > 0 ? profitLines : ['（无股票/基金持仓）']),
      ``,
      `### 汇率参考`,
      `USD/CNY: ${exchangeRates['USD_CNY'] || 7.25}`,
      `HKD/CNY: ${exchangeRates['HKD_CNY'] || 0.93}`,
    ].join('\n');
  };

  const handleAnalyze = async () => {
    const summary = buildAssetSummary();
    setAdvice('');
    setLoading(true);

    try {
      const res = await fetch('/api/advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetSummary: summary }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`请求失败: ${text}`);
      }

      const data = await res.json();
      setAdvice(data.advice || '未获取到分析结果');
    } catch (err: any) {
      message.error(`分析失败: ${err.message}`);
      setAdvice(`⚠️ 无法连接 AI 服务。以下为资产摘要，可复制后手动询问 AI：\n\n${summary}`);
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Title level={4} className="mb-0">
          <BulbOutlined className="mr-2" />
          AI 资产分析
        </Title>
      </div>

      <Card className="mb-4">
        <div className="flex items-center gap-4 flex-wrap">
          <Tag color="blue">DeepSeek</Tag>
          <Button
            type="primary"
            icon={<RobotOutlined />}
            onClick={handleAnalyze}
            loading={loading}
            size="large"
          >
            {loading ? '分析中...' : '开始分析'}
          </Button>
          <Text type="secondary">需要先在「数据管理」中配置 DeepSeek API Key 和模型名</Text>
        </div>
      </Card>

      {advice && (
        <Card title="分析结果">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed m-0">
            {advice}
          </pre>
        </Card>
      )}

      {!advice && !loading && (
        <Card>
          <div className="text-center py-12 text-gray-400">
            <ApiOutlined style={{ fontSize: 48 }} className="block mb-4" />
            <Text type="secondary">点击"开始分析"，DeepSeek 将根据当前资产数据给出评价与优化建议</Text>
          </div>
        </Card>
      )}
    </div>
  );
}
