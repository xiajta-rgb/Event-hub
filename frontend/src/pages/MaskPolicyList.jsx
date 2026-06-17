import { useEffect, useState } from 'react'
import { Card, Table, Tag, Button, Space, Typography, Modal, Form, Input, Select, App, Divider } from 'antd'
import { PlusOutlined, EyeOutlined, CopyOutlined, SafetyOutlined } from '@ant-design/icons'

const { Title, Text, Paragraph } = Typography
const { TextArea } = Input
const { Option } = Select

// 内置策略（前端同步）
const BUILTIN_POLICIES = [
  {
    id: 'strict_customer_privacy',
    name: '严格客户隐私',
    description: '遮盖手机号、邮箱、姓名等个人信息，适合对外推送',
    scope: '订单/客户数据',
    is_builtin: true,
    rules_count: 5,
  },
  {
    id: 'supplier_protection',
    name: '供应商保护',
    description: '隐藏供应商名称、成本价、报价等敏感商业信息',
    scope: '面辅料/采购数据',
    is_builtin: true,
    rules_count: 5,
  },
  {
    id: 'operation_safe',
    name: '运营安全',
    description: '隐藏成本价、供应商信息，保留销售数据',
    scope: '销售/运营数据',
    is_builtin: true,
    rules_count: 3,
  },
  {
    id: 'internal_only',
    name: '内部数据',
    description: '所有字段保留原样，适合内部群推送',
    scope: '内部数据',
    is_builtin: true,
    rules_count: 0,
  },
]

// 模块-策略绑定关系
const MODULE_BINDING = {
  'production_progress': 'supplier_protection',
  'product_plan': 'internal_only',
  'product_performance': 'operation_safe',
  'style_detail': 'operation_safe',
  'standard_bom': 'supplier_protection',
  'fabric_bom': 'supplier_protection',
  'operation_launch': 'operation_safe',
  'material_notice': 'supplier_protection',
}

export default function MaskPolicyList() {
  const { message } = App.useApp()
  const [policies, setPolicies] = useState([])
  const [detailVisible, setDetailVisible] = useState(false)
  const [selectedPolicy, setSelectedPolicy] = useState(null)

  useEffect(() => {
    // 模拟API获取
    setPolicies(BUILTIN_POLICIES)
  }, [])

  const showDetail = (policy) => {
    setSelectedPolicy(policy)
    setDetailVisible(true)
  }

  const handleUseAsTemplate = (policy) => {
    message.info(`已基于「${policy.name}」创建自定义策略`)
  }

  const columns = [
    {
      title: '策略名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <div>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>{text}</div>
          <div style={{ fontSize: 12, color: '#86909C' }}>{record.description}</div>
        </div>
      ),
    },
    {
      title: '适用场景',
      dataIndex: 'scope',
      key: 'scope',
      width: 140,
      render: (v) => <Tag color="blue">{v}</Tag>,
    },
    {
      title: '规则数',
      dataIndex: 'rules_count',
      key: 'rules_count',
      width: 90,
      align: 'center',
      render: (v) => v === 0 ? <Text type="secondary">无(全透传)</Text> : v,
    },
    {
      title: '类型',
      dataIndex: 'is_builtin',
      key: 'is_builtin',
      width: 90,
      render: (v) => v ? <Tag color="purple">系统内置</Tag> : <Tag>自定义</Tag>,
    },
    {
      title: '绑定模块',
      dataIndex: 'bound_modules',
      key: 'bound_modules',
      width: 180,
      render: (_, record) => {
        const bound = Object.entries(MODULE_BINDING)
          .filter(([_, pid]) => pid === record.id)
          .map(([code]) => code)
        if (bound.length === 0) return <Text type="secondary" style={{ fontSize: 12 }}>未绑定</Text>
        return (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {bound.map(code => (
              <Tag key={code} size="small" style={{ fontSize: 11 }}>{code}</Tag>
            ))}
          </div>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => showDetail(record)}>
            查看规则
          </Button>
          {record.is_builtin && (
            <Button type="link" size="small" icon={<CopyOutlined />} onClick={() => handleUseAsTemplate(record)}>
              另存为
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>脱敏策略库</Title>
        <Button type="primary" icon={<PlusOutlined />}>新建自定义策略</Button>
      </div>

      <Card
        style={{ marginBottom: 20 }}
        variant="borderless"
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ fontSize: 24, color: '#F5A623' }}><SafetyOutlined /></div>
          <div>
            <div style={{ fontWeight: 500, marginBottom: 4 }}>架构设计说明</div>
            <Paragraph style={{ margin: 0, color: '#4E5969' }}>
              脱敏引擎是<strong>执行链中间层</strong>，按「数据类型」→「策略」自动绑定，不需要Bot手动选择规则。
              <br />
              <code style={{ background: '#f0f2f5', padding: '2px 8px', borderRadius: 4, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
                Data Source → Processing Rules → Masking Engine → Output Template → Feishu
              </code>
            </Paragraph>
          </div>
        </div>
      </Card>

      <div className="data-table">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={policies}
          pagination={false}
        />
      </div>

      <Modal
        title="策略详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button onClick={() => setDetailVisible(false)}>关闭</Button>,
        ]}
        width={700}
      >
        {selectedPolicy && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{selectedPolicy.name}</div>
              <div style={{ color: '#86909C', marginBottom: 8 }}>{selectedPolicy.description}</div>
              <Tag color="blue">{selectedPolicy.scope}</Tag>
            </div>
            
            <Divider style={{ margin: '16px 0' }} />
            
            <div style={{ marginBottom: 8, fontWeight: 500 }}>字段规则列表</div>
            
            {selectedPolicy.id === 'strict_customer_privacy' && (
              <div style={{ background: '#f7f8fa', borderRadius: 8, padding: 16 }}>
                <RuleItem field="phone | mobile | tel" type="部分遮盖" example="138****1234" />
                <RuleItem field="email | mail" type="部分遮盖" example="zh***@example.com" />
                <RuleItem field="customer_name | buyer_name" type="部分遮盖" example="张*" />
                <RuleItem field="address | addr" type="部分遮盖" example="浙江省杭州市***" />
                <RuleItem field="id_card | identity" type="部分遮盖" example="330*******1234" />
              </div>
            )}
            
            {selectedPolicy.id === 'supplier_protection' && (
              <div style={{ background: '#f7f8fa', borderRadius: 8, padding: 16 }}>
                <RuleItem field="supplier | vendor | factory" type="部分遮盖" example="浙江**公司" />
                <RuleItem field="cost | cost_price" type="部分遮盖" example="***.99" />
                <RuleItem field="purchase_price | quote" type="部分遮盖" example="***.00" />
                <RuleItem field="contact_person | sales" type="部分遮盖" example="李*" />
                <RuleItem field="supplier_phone" type="部分遮盖" example="139****5678" />
              </div>
            )}
            
            {selectedPolicy.id === 'operation_safe' && (
              <div style={{ background: '#f7f8fa', borderRadius: 8, padding: 16 }}>
                <RuleItem field="cost | cost_price" type="全遮盖" example="***" />
                <RuleItem field="supplier | vendor" type="部分遮盖" example="供应商A" />
                <RuleItem field="factory_contact" type="部分遮盖" example="王*" />
              </div>
            )}
            
            {selectedPolicy.id === 'internal_only' && (
              <div style={{ background: '#f7f8fa', borderRadius: 8, padding: 24, textAlign: 'center', color: '#86909C' }}>
                该策略无脱敏规则，所有字段原样输出
                <div style={{ fontSize: 12, marginTop: 4 }}>适合内部可信群使用</div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

function RuleItem({ field, type, example }) {
  return (
    <div style={{ display: 'flex', padding: '8px 0', borderBottom: '1px solid #e8e8e8' }}>
      <div style={{ width: 180 }}>
        <code style={{ background: '#e8e8e8', padding: '2px 8px', borderRadius: 4, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
          {field}
        </code>
      </div>
      <div style={{ width: 80 }}>
        <Tag size="small" color={type === '全遮盖' ? 'red' : 'blue'}>{type}</Tag>
      </div>
      <div style={{ color: '#86909C', fontSize: 12 }}>
        例: <code style={{ background: '#fff', padding: '1px 4px', borderRadius: 2 }}>{example}</code>
      </div>
    </div>
  )
}
