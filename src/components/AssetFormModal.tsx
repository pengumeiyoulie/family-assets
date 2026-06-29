import { useEffect, useState } from 'react';
import {
  Modal, Form, Input, InputNumber, Select, DatePicker, Space, message, Button, Spin, Switch,
} from 'antd';
import dayjs from 'dayjs';
import { useAppStore } from '@/store/useAppStore';
import { AssetType, Market, Currency } from '@/types';
import { ASSET_TYPE_LABELS } from '@/types/constants';
import type { Asset } from '@/types';

interface Props {
  open: boolean;
  editingAsset?: Asset | null;
  onClose: () => void;
}

const typeOptions = Object.entries(ASSET_TYPE_LABELS).map(([value, label]) => ({ value, label }));

const marketOptions = [
  { value: Market.SH, label: '上海' },
  { value: Market.SZ, label: '深圳' },
  { value: Market.HK, label: '港股' },
  { value: Market.US, label: 'US' },
];

const currencyOptions = [
  { value: Currency.CNY, label: '人民币 (CNY)' },
  { value: Currency.USD, label: '美元 (USD)' },
  { value: Currency.HKD, label: '港币 (HKD)' },
];

// 判断是否属于证券类（有代码、份额、单价的市场化资产）
function isSecurityType(type: AssetType) {
  return type === AssetType.Stock || type === AssetType.Fund;
}

// 判断是否属于固定收益类（有金额、到期日、年化收益率）
function isFixedIncomeType(type: AssetType) {
  return type === AssetType.BankDeposit || type === AssetType.BankWealth || type === AssetType.Bond || type === AssetType.Insurance;
}

export default function AssetFormModal({ open, editingAsset, onClose }: Props) {
  const [form] = Form.useForm();
  const { addAsset, updateAsset, users, currentUserId } = useAppStore();
  const [goldLoading, setGoldLoading] = useState(false);
  const assetType: AssetType = Form.useWatch('type', form);

  useEffect(() => {
    if (editingAsset) {
      form.setFieldsValue({
        ...editingAsset,
        buyDate: editingAsset.buyDate ? dayjs(editingAsset.buyDate) : undefined,
        expireDate: editingAsset.expireDate ? dayjs(editingAsset.expireDate) : undefined,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        userId: currentUserId || users[0]?.id,
        currency: Currency.CNY,
        type: undefined,
      });
    }
  }, [editingAsset, open, form, currentUserId, users]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data: any = {
        ...values,
        buyDate: values.buyDate?.toISOString?.(),
        expireDate: values.expireDate?.toISOString?.(),
      };

      // 股票/基金自动拉行情
      if (isSecurityType(data.type) && data.code) {
        try {
          if (data.type === 'fund') {
            const { fetchFundQuote } = await import('@/api/fund');
            const quote = await fetchFundQuote(data.code);
            if (quote) data.currentPrice = quote.estimatedNav || quote.nav;
          } else if (data.market) {
            const { fetchQuote } = await import('@/api/stock');
            const quote = await fetchQuote(data.code, data.market);
            if (quote) data.currentPrice = quote.price;
          }
        } catch { /* ignore */ }
      }

      if (editingAsset) {
        await updateAsset(editingAsset.id, data);
      } else {
        await addAsset(data);
      }
      onClose();
    } catch (e: any) {
      message.error('保存失败: ' + (e.message || JSON.stringify(e)));
    }
  };

  const isSecurity = assetType && isSecurityType(assetType);
  const isFixedIncome = assetType && isFixedIncomeType(assetType);

  return (
    <Modal
      title={editingAsset ? '编辑资产' : '添加资产'}
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      width={640}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ currency: Currency.CNY, includeInTotal: true }}
      >
        {/* ====== 通用字段：成员 + 类型 + 名称 + 币种 ====== */}
        <Space style={{ display: 'flex' }} align="start" size="middle">
          <Form.Item name="userId" label="所属成员" rules={[{ required: true }]}>
            <Select style={{ width: 140 }} options={users.map((u) => ({ value: u.id, label: u.name }))} />
          </Form.Item>
          <Form.Item name="type" label="资产类型" rules={[{ required: true, message: '请选择资产类型' }]}>
            <Select style={{ width: 180 }} options={typeOptions} placeholder="选择类型" />
          </Form.Item>
          <Form.Item name="currency" label="币种" rules={[{ required: true }]}>
            <Select style={{ width: 140 }} options={currencyOptions} />
          </Form.Item>
        </Space>

        <Form.Item name="name" label="资产名称" rules={[{ required: true, message: '请输入资产名称' }]}>
          <Input placeholder={isSecurity ? '如 易方达蓝筹精选、Microsoft' : isFixedIncome ? '如 三年期大额存单、国债' : '如 家用现金、黄金饰品'} />
        </Form.Item>

        {/* ====== 股票/基金：代码 + 市场 + 份额 + 买入均价 ====== */}
        {/* ====== 基金：代码 + 份额 + 买入净值(CNY) ====== */}
        {assetType === AssetType.Fund && (
          <>
            <Space style={{ display: 'flex' }} align="start" size="middle">
              <Form.Item name="code" label="基金代码" rules={[{ required: true, message: '请输入基金代码' }]}>
                <Input placeholder="如 012922" style={{ width: 160 }} />
              </Form.Item>
              <Form.Item name="market" label="市场" initialValue={Market.SZ} hidden>
                <Select options={marketOptions} />
              </Form.Item>
            </Space>
            <Space style={{ display: 'flex' }} align="start" size="middle">
              <Form.Item name="amount" label="持有份额" rules={[{ required: true, message: '请输入份额' }]}>
                <InputNumber min={0} step={0.01} style={{ width: 180 }} placeholder="0.00" />
              </Form.Item>
              <Form.Item name="costPrice" label="买入净值（元/份）" rules={[{ required: true, message: '请输入买入净值' }]}>
                <InputNumber min={0} step={0.0001} style={{ width: 180 }} prefix="¥" placeholder="买入时单位净值" />
              </Form.Item>
            </Space>
            <Space style={{ display: 'flex' }} align="start" size="middle">
              <Form.Item name="totalInvested" label="累计投入（含收益+待确认）（元）">
                <InputNumber min={0} step={0.01} style={{ width: 220 }} prefix="¥" placeholder="总资产金额" />
              </Form.Item>
              <Form.Item name="holdingProfit" label="持有收益（元）">
                <InputNumber min={0} step={0.01} style={{ width: 220 }} prefix="¥" placeholder="正数为盈利" />
              </Form.Item>
            </Space>
            <Form.Item noStyle shouldUpdate={(prev, cur) => prev.totalInvested !== cur.totalInvested || prev.holdingProfit !== cur.holdingProfit || prev.amount !== cur.amount || prev.costPrice !== cur.costPrice}>
              {({ getFieldValue }) => {
                const totalInvested = getFieldValue('totalInvested');
                const holdingProfit = getFieldValue('holdingProfit');
                const amount = getFieldValue('amount') || 0;
                const costPrice = getFieldValue('costPrice');
                if (!totalInvested) return null;
                const marketValue = amount * (costPrice || 0);
                const pendingFunds = totalInvested - marketValue - (holdingProfit || 0);
                return (
                  <div style={{ padding: '8px 0', fontSize: 14, color: '#666' }}>
                    当前市值: <b>¥{marketValue.toFixed(2)}</b>
                    {pendingFunds > 0 && <span style={{ marginLeft: 16 }}>待确认资金: <b style={{ color: '#1677ff' }}>¥{pendingFunds.toFixed(2)}</b></span>}
                  </div>
                );
              }}
            </Form.Item>
          </>
        )}

        {/* ====== 股票：代码 + 市场 + 份额 + 买入均价 ====== */}
        {assetType === AssetType.Stock && (
          <>
            <Space style={{ display: 'flex' }} align="start" size="middle">
              <Form.Item name="code" label="股票代码" rules={[{ required: true, message: '请输入股票代码' }]}>
                <Input placeholder="如 MSFT、600519" style={{ width: 160 }} />
              </Form.Item>
              <Form.Item name="market" label="市场" rules={[{ required: true, message: '请选择市场' }]}>
                <Select style={{ width: 120 }} options={marketOptions} placeholder="选择" />
              </Form.Item>
            </Space>
            <Space style={{ display: 'flex' }} align="start" size="middle">
              <Form.Item name="amount" label="持有股数" rules={[{ required: true, message: '请输入股数' }]}>
                <InputNumber min={0} step={0.01} style={{ width: 180 }} placeholder="0.00" />
              </Form.Item>
              <Form.Item name="costPrice" label="买入均价" rules={[{ required: true, message: '请输入买入均价' }]}>
                <InputNumber min={0} step={0.0001} style={{ width: 180 }} prefix="$" placeholder="美股用USD / A股用CNY" />
              </Form.Item>
            </Space>
          </>
        )}

        {/* ====== 固定收益类（存款/理财/债券/保险）：金额 + 到期日 + 年化 ====== */}
        {isFixedIncome && (
          <>
            <Form.Item name="amount" label="本金金额（元）" rules={[{ required: true, message: '请输入金额' }]}>
              <InputNumber min={0} style={{ width: 260 }} prefix="¥" placeholder="0.00" />
            </Form.Item>
            <Space style={{ display: 'flex' }} align="start" size="middle">
              <Form.Item name="annualRate" label="年化收益率(%)">
                <InputNumber min={0} step={0.01} style={{ width: 160 }} placeholder="如 3.5" />
              </Form.Item>
              <Form.Item name="expireDate" label="到期日">
                <DatePicker />
              </Form.Item>
            </Space>
          </>
        )}

        {/* ====== 黄金：克重 + 单价(元/克) ====== */}
        {assetType === AssetType.Gold && (
          <>
            <Space style={{ display: 'flex' }} align="start" size="middle">
              <Form.Item name="amount" label="持有克重(g)" rules={[{ required: true, message: '请输入克重' }]}>
                <InputNumber min={0} step={0.01} style={{ width: 160 }} placeholder="如 100" />
              </Form.Item>
              <Form.Item name="costPrice" label="单价(元/克)" rules={[{ required: true, message: '请输入单价' }]}>
                <InputNumber min={0} step={0.01} style={{ width: 160 }} prefix="¥" placeholder="如 580" />
              </Form.Item>
              <Form.Item noStyle>
                <Button
                  size="small"
                  loading={goldLoading}
                  onClick={async () => {
                    setGoldLoading(true);
                    try {
                      // 通过 Vite 代理请求后端，后端转发到金价接口
                      const controller = new AbortController();
                      setTimeout(() => controller.abort(), 8000);
                      const res = await fetch('/api/gold-price', { signal: controller.signal });
                      const data = await res.json();
                      if (data.price && data.price > 0) {
                        form.setFieldsValue({ costPrice: data.price });
                        message.success(`Au99.99 实时金价: ¥${data.price}/克`);
                      } else {
                        message.warning('获取金价失败，请手动输入');
                      }
                    } catch {
                      message.warning('获取金价失败，请手动输入');
                    }
                    setGoldLoading(false);
                  }}
                  className="mt-1"
                >
                  {goldLoading ? <Spin size="small" /> : null}
                  获取金价
                </Button>
              </Form.Item>
              <Form.Item noStyle shouldUpdate>
                {({ getFieldValue }) => {
                  const grams = getFieldValue('amount') || 0;
                  const price = getFieldValue('costPrice') || 0;
                  const total = grams * price;
                  return total > 0 ? (
                    <div className="pt-1 text-sm text-gray-500">
                      合计: <span className="text-blue-600 font-medium">¥{total.toFixed(2)}</span>
                    </div>
                  ) : null;
                }}
              </Form.Item>
            </Space>
            <Form.Item name="notes" label="备注">
              <Input placeholder="如 投资金条、黄金饰品等" />
            </Form.Item>
          </>
        )}

        {/* ====== 数字资产/其他：金额 + 买入均价（可选） ====== */}
        {assetType && !isSecurity && !isFixedIncome && assetType !== AssetType.Housing && assetType !== AssetType.Gold && (
          <Form.Item name="amount" label="持有金额（元）" rules={[{ required: true, message: '请输入金额' }]}>
            <InputNumber min={0} style={{ width: 260 }} prefix="¥" placeholder="0.00" />
          </Form.Item>
        )}

        {/* ====== 房产：金额（估值） ====== */}
        {assetType === AssetType.Housing && (
          <Form.Item name="amount" label="房产估值（元）" rules={[{ required: true, message: '请输入估值' }]}>
            <InputNumber min={0} style={{ width: 260 }} prefix="¥" placeholder="0.00" />
          </Form.Item>
        )}

        {!isFixedIncome && assetType !== AssetType.Gold && (
          <Form.Item name="notes" label="备注">
            <Input placeholder="可选备注信息" />
          </Form.Item>
        )}

        {isFixedIncome && (
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} placeholder="产品名称、编号等备注信息" />
          </Form.Item>
        )}

        <Form.Item name="includeInTotal" label="计入总资产" valuePropName="checked" initialValue={true}>
          <Switch checkedChildren="是" unCheckedChildren="否" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
