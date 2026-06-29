import { useEffect, useState } from 'react';
import {
  Modal, Form, InputNumber, DatePicker, Select, Table, Tag, message, Space, Input,
} from 'antd';
import dayjs from 'dayjs';
import { useAppStore } from '@/store/useAppStore';
import { TransactionType } from '@/types';
import { formatCurrency } from '@/utils/currency';
import type { Transaction } from '@/types';
import { Currency } from '@/types';

interface Props {
  open: boolean;
  assetId: string | null;
  onClose: () => void;
}

const txTypeLabels: Record<TransactionType, string> = {
  [TransactionType.Buy]: '买入',
  [TransactionType.Sell]: '卖出',
  [TransactionType.Dividend]: '分红',
  [TransactionType.TransferIn]: '转入',
  [TransactionType.TransferOut]: '转出',
};

const txTypeColors: Record<TransactionType, string> = {
  [TransactionType.Buy]: 'green',
  [TransactionType.Sell]: 'red',
  [TransactionType.Dividend]: 'orange',
  [TransactionType.TransferIn]: 'blue',
  [TransactionType.TransferOut]: 'gray',
};

export default function TransactionModal({ open, assetId, onClose }: Props) {
  const [form] = Form.useForm();
  const { addTransaction, transactions, assets } = useAppStore();
  const asset = assets.find((a) => a.id === assetId);
  const assetTransactions = transactions.filter((t) => t.assetId === assetId);

  const handleSubmit = async () => {
    if (!assetId) return;
    const values = await form.validateFields();
    await addTransaction({
      assetId,
      userId: asset?.userId || '',
      type: values.type,
      shares: values.shares,
      price: values.price,
      amount: values.shares ? values.shares * values.price : values.price,
      fee: values.fee,
      date: values.date.toISOString(),
      notes: values.notes,
    });
    message.success('交易记录已添加');
    form.resetFields();
  };

  const txColumns = [
    { title: '日期', dataIndex: 'date', key: 'date', render: (d: string) => dayjs(d).format('YYYY-MM-DD') },
    {
      title: '类型', dataIndex: 'type', key: 'type',
      render: (t: TransactionType) => <Tag color={txTypeColors[t]}>{txTypeLabels[t]}</Tag>,
    },
    { title: '份额', dataIndex: 'shares', key: 'shares', render: (s: number) => s?.toFixed(4) || '-' },
    { title: '单价', dataIndex: 'price', key: 'price', render: (p: number) => formatCurrency(p, Currency.CNY) },
    { title: '总金额', dataIndex: 'amount', key: 'amount', render: (a: number) => formatCurrency(a, Currency.CNY) },
    { title: '手续费', dataIndex: 'fee', key: 'fee', render: (f: number) => f ? formatCurrency(f, Currency.CNY) : '-' },
    { title: '备注', dataIndex: 'notes', key: 'notes' },
  ];

  return (
    <Modal
      title={`交易记录 - ${asset?.name || ''}`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={800}
    >
      <div className="mb-4">
        <Form
          form={form}
          layout="inline"
          onFinish={handleSubmit}
          initialValues={{ date: dayjs() }}
        >
          <Form.Item name="type" rules={[{ required: true }]}>
            <Select
              style={{ width: 100 }}
              placeholder="类型"
              options={Object.entries(txTypeLabels).map(([v, l]) => ({ value: v, label: l }))}
            />
          </Form.Item>
          <Form.Item name="shares">
            <InputNumber placeholder="份额" step={0.01} style={{ width: 120 }} />
          </Form.Item>
          <Form.Item name="price" rules={[{ required: true }]}>
            <InputNumber placeholder="单价" step={0.001} style={{ width: 120 }} prefix="¥" />
          </Form.Item>
          <Form.Item name="fee">
            <InputNumber placeholder="手续费" step={0.01} style={{ width: 120 }} prefix="¥" />
          </Form.Item>
          <Form.Item name="date" rules={[{ required: true }]}>
            <DatePicker />
          </Form.Item>
          <Form.Item>
            <Space>
              <Form.Item name="notes" noStyle>
                <Input.Search placeholder="备注" onSearch={() => form.submit()} enterButton="添加" />
              </Form.Item>
            </Space>
          </Form.Item>
        </Form>
      </div>

      <Table
        dataSource={assetTransactions}
        columns={txColumns}
        rowKey="id"
        pagination={false}
        size="small"
      />
    </Modal>
  );
}
