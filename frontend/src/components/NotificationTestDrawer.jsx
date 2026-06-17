import React, { useState } from 'react'
import { Drawer, Form, Input, Button, Radio, Space, App, Typography } from 'antd'
import { SendOutlined, ExperimentOutlined } from '@ant-design/icons'
import { sendTestNotification } from '../api'

const { TextArea } = Input
const { Text } = Typography

const SAMPLE_CARD = {
  config: { wide_screen_mode: true },
  header: {
    title: { tag: 'plain_text', content: '测试通知' },
    template: 'blue',
  },
  elements: [
    { tag: 'div', text: { tag: 'lark_md', content: '**这是一条测试通知**' } },
    { tag: 'hr' },
    { tag: 'note', elements: [{ tag: 'plain_text', content: '来自飞书机器人平台' }] },
  ],
}

const SAMPLE_TEXT = { text: '这是一条测试通知消息' }

export default function NotificationTestDrawer({ open, onClose, defaultWebhook, defaultChatId }) {
  const [form] = Form.useForm()
  const { message } = App.useApp()
  const [loading, setLoading] = useState(false)
  const [outputType, setOutputType] = useState('feishu_webhook')
  const [msgType, setMsgType] = useState('interactive')

  const handleSend = async () => {
    try {
      const values = await form.validateFields()
      setLoading(true)
      const content = msgType === 'interactive' ? SAMPLE_CARD : SAMPLE_TEXT
      const res = await sendTestNotification({
        output_type: outputType,
        webhook_url: values.webhook_url,
        chat_id: values.chat_id,
        msg_type: msgType,
        content,
      })
      if (res.data?.success) {
        message.success(res.data?.message || '发送成功')
      } else {
        message.error(res.data?.message || '发送失败')
      }
    } catch (e) {
      // validateFields 抛出时不处理
    } finally {
      setLoading(false)
    }
  }

  return (
    <Drawer
      title={<Space><ExperimentOutlined />通知测试</Space>}
      placement="right"
      width={520}
      open={open}
      onClose={onClose}
      extra={
        <Button type="primary" icon={<SendOutlined />} loading={loading} onClick={handleSend}>
          发送测试
        </Button>
      }
    >
      <Form form={form} layout="vertical" initialValues={{
        webhook_url: defaultWebhook,
        chat_id: defaultChatId,
      }}>
        <Form.Item label="通知方式">
          <Radio.Group value={outputType} onChange={(e) => setOutputType(e.target.value)}>
            <Radio.Button value="feishu_webhook">群Webhook</Radio.Button>
            <Radio.Button value="feishu_cli">飞书CLI</Radio.Button>
          </Radio.Group>
        </Form.Item>

        {outputType === 'feishu_webhook' && (
          <Form.Item
            label="Webhook URL"
            name="webhook_url"
            rules={[{ required: true, message: '请输入 Webhook URL' }]}
          >
            <Input placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/xxx" />
          </Form.Item>
        )}

        {outputType === 'feishu_cli' && (
          <Form.Item
            label="群 Chat ID"
            name="chat_id"
            rules={[{ required: true, message: '请输入 Chat ID' }]}
          >
            <Input placeholder="oc_xxxxxxx" />
          </Form.Item>
        )}

        <Form.Item label="消息类型">
          <Radio.Group value={msgType} onChange={(e) => setMsgType(e.target.value)}>
            <Radio.Button value="interactive">卡片消息</Radio.Button>
            <Radio.Button value="text">文本消息</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <div style={{ marginTop: 16, padding: 12, background: '#fafafa', borderRadius: 6 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            将发送以下示例内容：
          </Text>
          <pre style={{ fontSize: 12, marginTop: 8, maxHeight: 240, overflow: 'auto' }}>
            {JSON.stringify(msgType === 'interactive' ? SAMPLE_CARD : SAMPLE_TEXT, null, 2)}
          </pre>
        </div>
      </Form>
    </Drawer>
  )
}
