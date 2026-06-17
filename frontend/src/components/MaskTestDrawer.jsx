import React, { useState, useEffect } from 'react'
import { Drawer, Form, Select, Input, Button, Tabs, Typography, Space, Tag, App } from 'antd'
import { SafetyCertificateOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { getMaskPolicies, testMaskRule } from '../api'

const { TextArea } = Input
const { Text } = Typography

const SAMPLE_DATA = {
  customer_name: '张三',
  phone: '13812345678',
  email: 'zhangsan@example.com',
  supplier: '深圳市某某供应商有限公司',
  cost_price: 99.5,
  factory_contact: '李四',
  id_card: '440301199001011234',
}

export default function MaskTestDrawer({ open, onClose, defaultModule }) {
  const [form] = Form.useForm()
  const { message } = App.useApp()
  const [policies, setPolicies] = useState([])
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [mode, setMode] = useState('module') // module | policy

  useEffect(() => {
    if (open) {
      getMaskPolicies().then((res) => setPolicies(res.data || []))
      form.setFieldsValue({
        module_code: defaultModule,
        sample_data: JSON.stringify(SAMPLE_DATA, null, 2),
      })
    }
  }, [open, defaultModule])

  const handleTest = async () => {
    try {
      const values = form.getFieldsValue()
      let data
      try {
        data = JSON.parse(values.sample_data)
      } catch (e) {
        message.error('数据格式错误，请输入有效 JSON')
        return
      }
      setLoading(true)
      const payload = { data }
      if (mode === 'module') {
        payload.module_code = values.module_code
      } else {
        payload.policy_id = values.policy_id
      }
      const res = await testMaskRule(payload)
      setResult(res.data)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Drawer
      title={<Space><SafetyCertificateOutlined />脱敏策略测试</Space>}
      placement="right"
      width={680}
      open={open}
      onClose={onClose}
      extra={
        <Button type="primary" icon={<ThunderboltOutlined />} loading={loading} onClick={handleTest}>
          执行测试
        </Button>
      }
    >
      <Form form={form} layout="vertical">
        <Form.Item label="测试模式">
          <Tabs
            activeKey={mode}
            onChange={setMode}
            items={[
              { key: 'module', label: '按模块测试' },
              { key: 'policy', label: '按策略测试' },
            ]}
          />
        </Form.Item>

        {mode === 'module' && (
          <Form.Item label="中台模块" name="module_code">
            <Select
              placeholder="选择模块，将自动应用对应脱敏策略"
              options={[
                { value: 'production_progress', label: '生产进度' },
                { value: 'product_plan', label: '货盘研发规划' },
                { value: 'inventory', label: '库存管理' },
                { value: 'order', label: '订单管理' },
                { value: 'customer', label: '客户管理' },
                { value: 'supplier', label: '供应商管理' },
                { value: 'finance', label: '财务数据' },
              ]}
            />
          </Form.Item>
        )}

        {mode === 'policy' && (
          <Form.Item label="脱敏策略" name="policy_id">
            <Select
              placeholder="选择策略"
              options={policies.map((p) => ({
                value: p.id,
                label: `${p.name} (${p.rules_count}条规则)`,
              }))}
            />
          </Form.Item>
        )}

        <Form.Item label="测试数据 (JSON)" name="sample_data">
          <TextArea rows={10} style={{ fontFamily: 'monospace', fontSize: 12 }} />
        </Form.Item>
      </Form>

      {result && (
        <div style={{ marginTop: 16 }}>
          <Space style={{ marginBottom: 8 }}>
            <Tag color="blue">{result.policy_name}</Tag>
            <Text type="secondary">脱敏后结果：</Text>
          </Space>
          <pre
            style={{
              background: '#f6ffed',
              border: '1px solid #b7eb8f',
              padding: 12,
              borderRadius: 6,
              fontSize: 12,
              maxHeight: 300,
              overflow: 'auto',
            }}
          >
            {JSON.stringify(result.masked, null, 2)}
          </pre>
        </div>
      )}
    </Drawer>
  )
}
