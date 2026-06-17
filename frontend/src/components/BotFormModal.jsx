import { useEffect, useState } from 'react'
import { Modal, Form, Input, Select, InputNumber, Switch, Button, Space, Card, Row, Col, Tag, App } from 'antd'
import { PlusOutlined, MinusCircleOutlined, CheckOutlined } from '@ant-design/icons'
import { createBot, updateBot, getDataSources, getTemplates } from '../api'
import api from '../api'
import { BarChartOutlined, RiseOutlined, FundOutlined, SkinOutlined, FileTextOutlined, ScissorOutlined, RocketOutlined, InboxOutlined } from '@ant-design/icons'

const ICON_MAP = {
  'bar-chart': <BarChartOutlined />,
  'rise': <RiseOutlined />,
  'fund': <FundOutlined />,
  'skin': <SkinOutlined />,
  'file-text': <FileTextOutlined />,
  'scissor': <ScissorOutlined />,
  'rocket': <RocketOutlined />,
  'inbox': <InboxOutlined />,
}

const { TextArea } = Input
const { Option } = Select

export default function BotFormModal({ visible, bot, onClose, onSuccess }) {
  const [form] = Form.useForm()
  const { message } = App.useApp()
  const [dataSources, setDataSources] = useState([])
  const [templates, setTemplates] = useState([])
  const [modules, setModules] = useState([])
  const [templateList, setTemplateList] = useState([])
  const [selectedModule, setSelectedModule] = useState(null)
  const [selectedFields, setSelectedFields] = useState([])
  const [recipients, setRecipients] = useState([])
  const isEdit = !!bot

  useEffect(() => {
    if (visible) {
      getDataSources().then(res => setDataSources(res.data)).catch(() => {})
      getTemplates().then(res => setTemplates(res.data)).catch(() => {})
      fetchModules()
      fetchTemplates()
      fetchUsers()
    }
  }, [visible])

  useEffect(() => {
    if (bot) {
      form.setFieldsValue(bot)
      setSelectedFields(bot.selected_fields || [])
      setRecipients(bot.recipients || [])
    } else {
      form.resetFields()
      setSelectedFields([])
      setRecipients([])
    }
  }, [bot, visible])

  const fetchModules = async () => {
    try {
      const res = await api.get('/platform/modules')
      setModules(res.data)
    } catch (e) {
      console.error('获取模块失败', e)
    }
  }

  const fetchTemplates = async () => {
    try {
      const res = await api.get('/platform/templates')
      setTemplateList(res.data)
    } catch (e) {
        console.error('获取模板失败', e)
    }
  }

  const fetchUsers = async () => {
    try {
      const res = await api.get('/platform/feishu/users')
      setRecipients(res.data)
    } catch (e) {
      console.error('获取用户失败', e)
    }
  }

  const handleModuleChange = (code) => {
    const module = modules.find(m => m.code === code)
    setSelectedModule(module || null)
    setSelectedFields([])
    form.setFieldsValue({ selected_fields: [] })
  }

  const handleUseTemplate = (template) => {
    form.setFieldsValue({
      name: template.name,
      description: template.description,
      platform_module: template.platform_module,
      schedule_type: template.default_schedule?.type || 'cron',
      cron_expression: template.default_schedule?.cron || '',
      interval_seconds: template.default_schedule?.interval || 3600,
      selected_fields: template.default_fields || [],
      trigger_conditions: template.default_conditions || [],
    })
    const module = modules.find(m => m.code === template.platform_module)
    setSelectedModule(module || null)
    setSelectedFields(template.default_fields || [])
    message.success(`已应用模板: ${template.name}`)
  }

  const toggleField = (fieldKey) => {
    const newFields = selectedFields.includes(fieldKey)
      ? selectedFields.filter(f => f !== fieldKey)
      : [...selectedFields, fieldKey]
    setSelectedFields(newFields)
    form.setFieldsValue({ selected_fields: newFields })
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    const payload = {
      ...values,
      selected_fields: selectedFields,
    }
    if (isEdit) {
      await updateBot(bot.id, payload)
    } else {
      await createBot(payload)
    }
    onSuccess()
    onClose()
  }

  return (
    <Modal
      title={isEdit ? '编辑Bot' : '新建Bot'}
      open={visible}
      onCancel={onClose}
      onOk={handleSubmit}
      width={900}
      className="glass-modal"
    >
      <Form form={form} layout="vertical" initialValues={{ schedule_type: 'cron', interval_seconds: 3600, output_type: 'feishu_cli' }}>
        
        {/* 快速模板选择 */}
        {!isEdit && (
          <Card size="small" style={{ marginBottom: 16, border: '1px solid #e8e8e8' }} title="快速选择行业模板" variant="borderless">
            <Row gutter={[12, 12]}>
              {templateList.slice(0, 6).map(t => {
                const module = modules.find(m => m.code === t.platform_module)
                return (
                  <Col span={12} key={t.id}>
                    <div
                      onClick={() => handleUseTemplate(t)}
                      style={{
                        padding: '12px 16px',
                        borderRadius: 8,
                        background: '#f8f9fa',
                        cursor: 'pointer',
                        border: '1px solid #e8e8e8',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#5E6AD2';
                        e.currentTarget.style.background = '#F0F2FF';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e8e8e8';
                        e.currentTarget.style.background = '#f8f9fa';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 18 }}>{ICON_MAP[module?.icon] || 'BOT'}</span>
                        <span style={{ fontWeight: 600, color: '#1D2129' }}>{t.name}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#86909C' }}>{t.description}</div>
                    </div>
                  </Col>
                )
              })}
            </Row>
          </Card>
        )}

        <Row gutter={20}>
          <Col span={12}>
            <Form.Item name="name" label="Bot名称" rules={[{ required: true, message: '请输入Bot名称' }]}>
              <Input placeholder="如：运营上架提醒通知" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="platform_module" label="所属模块" rules={[{ required: true }]}>
              <Select placeholder="选择中台模块" onChange={handleModuleChange}>
                {modules.map(m => (
                  <Option key={m.code} value={m.code}>
                    <Space>
                      {ICON_MAP[m.icon] || <InboxOutlined />}
                      {m.name}
                    </Space>
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="描述">
          <TextArea rows={2} placeholder="描述此Bot的功能和用途" />
        </Form.Item>

        {/* 字段选择 */}
        {selectedModule && (
          <Card
            size="small"
            title="选择通知字段"
            style={{ marginBottom: 16, border: '1px solid #e8e8e8' }}
            variant="borderless"
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {selectedModule.fields?.map(f => (
                <Tag
                  key={f.key}
                  onClick={() => toggleField(f.key)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 13,
                    border: selectedFields.includes(f.key) ? '1px solid #5E6AD2' : '1px solid #e8e8e8',
                    background: selectedFields.includes(f.key) ? '#F0F2FF' : '#fafafa',
                    color: selectedFields.includes(f.key) ? '#5E6AD2' : '#4E5969',
                    transition: 'all 0.2s',
                  }}
                >
                  {selectedFields.includes(f.key) && <CheckOutlined style={{ marginRight: 4, fontSize: 11 }} />}
                  {f.label}
                </Tag>
              ))}
            </div>
          </Card>
        )}

        <Row gutter={20}>
          <Col span={8}>
            <Form.Item name="schedule_type" label="调度类型">
              <Select>
                <Option value="cron">Cron表达式</Option>
                <Option value="interval">固定间隔</Option>
                <Option value="once">手动触发</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              noStyle
              shouldUpdate={(prev, curr) => prev.schedule_type !== curr.schedule_type}
            >
              {({ getFieldValue }) => {
                const type = getFieldValue('schedule_type')
                if (type === 'cron') {
                  return (
                    <Form.Item name="cron_expression" label="Cron表达式">
                      <Input placeholder="0 9 * * 1-5" />
                    </Form.Item>
                  )
                }
                if (type === 'interval') {
                  return (
                    <Form.Item name="interval_seconds" label="间隔(秒)">
                      <InputNumber min={60} style={{ width: '100%' }} placeholder="3600" />
                    </Form.Item>
                  )
                }
                return null
              }}
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="output_type" label="推送方式">
              <Select>
                <Option value="feishu_cli">飞书CLI(推荐)</Option>
                <Option value="feishu_webhook">飞书Webhook</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        {/* 触发条件配置 */}
        <Card
          size="small"
          title="触发条件（满足以下任一条件时推送）"
          style={{ marginBottom: 16, border: '1px solid #e8e8e8' }}
          variant="borderless"
        >
          <Form.List name="trigger_conditions">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 8, width: '100%' }} align="baseline">
                    <Form.Item {...restField} name={[name, 'field']} style={{ width: 140, marginBottom: 0 }}>
                      <Select placeholder="字段" allowClear>
                        {selectedModule?.fields?.map(f => (
                          <Option key={f.key} value={f.key}>{f.label}</Option>
                        ))}
                      </Select>
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'operator']} style={{ width: 120, marginBottom: 0 }}>
                      <Select placeholder="条件">
                        <Option value="gt">大于</Option>
                        <Option value="gte">大于等于</Option>
                        <Option value="lt">小于</Option>
                        <Option value="lte">小于等于</Option>
                        <Option value="eq">等于</Option>
                        <Option value="neq">不等于</Option>
                        <Option value="contains">包含</Option>
                        <Option value="not_empty">非空</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'value']} style={{ width: 140, marginBottom: 0 }}>
                      <Input placeholder="值" />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} style={{ color: '#EF4444' }} />
                  </Space>
                ))}
                <Button
                  type="dashed"
                  onClick={() => add({ field: '', operator: 'eq', value: '' })}
                  block
                  icon={<PlusOutlined />}
                  size="small"
                >
                  添加条件
                </Button>
              </>
            )}
          </Form.List>
        </Card>

        {/* 通知接收人 */}
        <Card
          size="small"
          title="通知接收人"
          style={{ marginBottom: 16, border: '1px solid #e8e8e8' }}
          variant="borderless"
        >
          <Form.Item name="recipients" noStyle>
            <Select
              mode="multiple"
              placeholder="选择飞书接收人"
              optionFilterProp="children"
              maxTagCount={5}
            >
              {recipients.map(u => (
                <Option key={u.id} value={u.feishu_user_id}>
                  <Space>
                    <span style={{ width: 24, height: 24, borderRadius: '50%', background: '#5E6AD2', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>
                      {u.name?.charAt(0) || '?'}
                    </span>
                    {u.name}
                    <span style={{ color: '#86909C', fontSize: 12 }}>{u.department}</span>
                  </Space>
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Button type="link" size="small" onClick={fetchUsers} style={{ marginTop: 8, padding: 0 }}>
            同步飞书用户列表
          </Button>
        </Card>

        <Row gutter={20}>
          <Col span={12}>
            <Form.Item name="feishu_webhook_url" label="Webhook地址 (可选)">
              <Input placeholder="如使用群机器人Webhook" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="feishu_chat_id" label="群ID (可选)">
              <Input placeholder="oc_xxx" />
            </Form.Item>
          </Col>
        </Row>

      </Form>
    </Modal>
  )
}
