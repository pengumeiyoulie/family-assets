import { useState, useMemo } from 'react';
import { Card, Button, Table, Modal, Form, Input, Tag, Space, Popconfirm, Typography, message, Row, Col, Statistic } from 'antd';
import { PlusOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency } from '@/utils/currency';
import { calcAssetValueCNY } from '@/utils/assets';
import { Currency, AssetType } from '@/types';

const { Title } = Typography;

export default function Users() {
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();
  const users = useAppStore((s) => s.users);
  const assets = useAppStore((s) => s.assets);
  const exchangeRates = useAppStore((s) => s.exchangeRates);
  const addUser = useAppStore((s) => s.addUser);
  const deleteUser = useAppStore((s) => s.deleteUser);
  const setCurrentUser = useAppStore((s) => s.setCurrentUser);
  const setViewMode = useAppStore((s) => s.setViewMode);

  const summaries = useMemo(() => {
    return users.map((user) => {
      const userAssets = assets.filter((a) => a.userId === user.id && a.includeInTotal !== false && a.includeInTotal !== 0);
      const totalValue = userAssets.reduce((s, a) => s + calcAssetValueCNY(a, exchangeRates), 0);
      return { user, totalValue, assetCount: userAssets.length };
    });
  }, [users, assets, exchangeRates]);

  const totalAll = useMemo(() => summaries.reduce((s, u) => s + u.totalValue, 0), [summaries]);

  const handleAdd = async () => {
    const values = await form.validateFields();
    await addUser(values.name, values.role);
    message.success('家庭成员已添加');
    setModalOpen(false);
    form.resetFields();
  };

  const columns = [
    {
      title: '姓名', dataIndex: 'name', key: 'name', sorter: (a: any, b: any) => a.name.localeCompare(b.name),
      render: (name: string) => <Space><UserOutlined /><span>{name}</span></Space>,
    },
    { title: '角色', dataIndex: 'role', key: 'role', sorter: (a: any, b: any) => (a.role || '').localeCompare(b.role || ''), render: (role: string) => <Tag>{role}</Tag> },
    {
      title: '资产数', key: 'assetCount',
      sorter: (a: any, b: any) => {
        const sa = summaries.find(s => s.user.id === a.id);
        const sb = summaries.find(s => s.user.id === b.id);
        return (sa?.assetCount||0) - (sb?.assetCount||0);
      },
      render: (_: any, record: any) => summaries.find((s) => s.user.id === record.id)?.assetCount || 0,
    },
    {
      title: '总资产', key: 'totalValue',
      sorter: (a: any, b: any) => {
        const sa = summaries.find(s => s.user.id === a.id);
        const sb = summaries.find(s => s.user.id === b.id);
        return (sa?.totalValue||0) - (sb?.totalValue||0);
      },
      render: (_: any, record: any) => formatCurrency(summaries.find((s) => s.user.id === record.id)?.totalValue || 0, Currency.CNY),
    },
    {
      title: '操作', key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button size="small" onClick={() => { setCurrentUser(record.id); setViewMode('single'); message.info(`已切换到查看 ${record.name} 的资产`); }}>查看资产</Button>
          {users.length > 1 && (
            <Popconfirm title="确认删除该成员?" onConfirm={() => deleteUser(record.id)}>
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Title level={4} className="mb-0">家庭成员管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>添加成员</Button>
      </div>

      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={24} sm={12}>
          <Card><Statistic title="家庭成员" value={users.length} suffix="人" prefix={<UserOutlined />} /></Card>
        </Col>
        <Col xs={24} sm={12}>
          <Card><Statistic title="合计总资产" value={totalAll} precision={2} prefix="¥" /></Card>
        </Col>
      </Row>

      <Card>
        <Table dataSource={users} columns={columns} rowKey="id" pagination={false} />
      </Card>

      <Modal title="添加家庭成员" open={modalOpen} onOk={handleAdd} onCancel={() => setModalOpen(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="例如：张三" />
          </Form.Item>
          <Form.Item name="role" label="角色" initialValue="家庭成员">
            <Input placeholder="例如：家长、子女" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
