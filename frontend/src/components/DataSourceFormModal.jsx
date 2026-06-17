import { useEffect } from 'react'
import { Modal, Form, Input, Select, Switch, InputNumber } from 'antd'
import { createDataSource, updateDataSource } from '../api'

const { TextArea } = Input
const { Option } = Select

export default function DataSourceFormModal({ visible, item, onClose, onSuccess }) {
  const [form] = Form.useForm()
  const isEdit = !!item

  useEffect(() => {
    if (item) form.setFieldsValue(item)
    else form.resetFields()
  }, [item, visible])

  const handleSubmit = async () => {
    const values = await form.validateFields()
    if (isEdit) await updateDataSource(item.id, values)
    else await createDataSource(values)
    onSuccess()
    onClose()
  }

  return (
    <Modal
      title={isEdit ? '编辑数据源' : '新建数据源'}
      open={visible}
      onCancel={onClose}
      onOk={handleSubmit}
      width={600}
      className="glass-modal"
    >
      <Form form={form} layout="vertical" initialValues={{ source_type: 'api', api_method: 'GET', auth_type: 'bearer', is_readonly: true }}>
        <Form.Item name="name" label="数据源名称" rules={[{ required: true }]}>
          <Input placeholder="如：ERP订单API" />
        </Form.Item>
        <Form.Item name="source_type" label="类型">
          <Select>
            <Option value="api">HTTP API</Option>
            <Option value="database">数据库</Option>
          </Select>
        </Form.Item>
        <Form.Item name="api_url" label="API地址">
          <Input placeholder="https://api.example.com/v1/data" />
        </Form.Item>
        <Form.Item name="api_method" label="请求方法">
          <Select>
            <Option value="GET">GET (只读)</Option>
            <Option value="HEAD">HEAD</Option>
          </Select>
        </Form.Item>
        <Form.Item name="api_headers" label="请求头 (JSON)">
          <TextArea rows={2} placeholder='{"Content-Type": "application/json"}' />
        </Form.Item>
        <Form.Item name="api_params" label="请求参数 (JSON)">
          <TextArea rows={2} placeholder='{"page": 1, "size": 100}' />
        </Form.Item>
        <Form.Item name="auth_type" label="认证类型">
          <Select>
            <Option value="bearer">Bearer Token</Option>
            <Option value="apikey">API Key</Option>
            <Option value="none">无认证</Option>
          </Select>
        </Form.Item>
        <Form.Item name="auth_token_env" label="Token环境变量名">
          <Input placeholder="ERP_API_TOKEN (从环境变量读取，不写入配置)" />
        </Form.Item>
        <Form.Item name="is_readonly" label="只读模式" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
