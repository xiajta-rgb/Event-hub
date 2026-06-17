import { useEffect } from 'react'
import { Modal, Form, Input, Select, Button, Space, App } from 'antd'
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons'
import { createTemplate, updateTemplate, previewTemplate } from '../api'

const { TextArea } = Input
const { Option } = Select

const CARD_TEMPLATE = `{
  "config": { "wide_screen_mode": true },
  "header": {
    "title": { "tag": "plain_text", "content": "{{title}}" },
    "template": "blue"
  },
  "elements": [
    { "tag": "markdown", "content": "{{content}}" }
  ]
}`

const TEXT_TEMPLATE = `{
  "text": "{{message}}"
}`

export default function TemplateFormModal({ visible, item, onClose, onSuccess }) {
  const [form] = Form.useForm()
  const { message } = App.useApp()
  const isEdit = !!item

  useEffect(() => {
    if (item) {
      form.setFieldsValue({
        ...item,
        content: typeof item.content === 'object' ? JSON.stringify(item.content, null, 2) : item.content,
        variables: (item.variables || []).join(', '),
      })
    } else {
      form.resetFields()
    }
  }, [item, visible])

  const handleSubmit = async () => {
    const values = await form.validateFields()
    try {
      const content = typeof values.content === 'string' ? JSON.parse(values.content) : values.content
      const variables = values.variables ? values.variables.split(',').map(v => v.trim()).filter(Boolean) : []
      const payload = { ...values, content, variables }
      if (isEdit) await updateTemplate(item.id, payload)
      else await createTemplate(payload)
      onSuccess()
      onClose()
    } catch (e) {
      message.error('模板内容JSON格式错误')
    }
  }

  const handleFillTemplate = (type) => {
    form.setFieldsValue({
      content: type === 'interactive' ? CARD_TEMPLATE : TEXT_TEMPLATE,
    })
  }

  return (
    <Modal
      title={isEdit ? '编辑模板' : '新建模板'}
      open={visible}
      onCancel={onClose}
      onOk={handleSubmit}
      width={700}
      className="glass-modal"
    >
      <Form form={form} layout="vertical" initialValues={{ template_type: 'interactive' }}>
        <Form.Item name="name" label="模板名称" rules={[{ required: true }]}>
          <Input placeholder="如：日报推送卡片" />
        </Form.Item>
        <Form.Item name="template_type" label="消息类型">
          <Select onChange={handleFillTemplate}>
            <Option value="interactive">卡片消息</Option>
            <Option value="text">文本消息</Option>
          </Select>
        </Form.Item>
        <Form.Item name="content" label="模板内容 (JSON)" rules={[{ required: true }]}>
          <TextArea rows={12} placeholder="飞书卡片JSON，支持 {{variable}} 变量" style={{ fontFamily: 'monospace' }} />
        </Form.Item>
        <Form.Item name="variables" label="模板变量 (逗号分隔)">
          <Input placeholder="title, content, date" />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input />
        </Form.Item>
      </Form>
    </Modal>
  )
}
