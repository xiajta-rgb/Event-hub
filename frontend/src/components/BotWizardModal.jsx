import { useEffect, useState } from 'react'
import { Modal, Form, Input, Select, InputNumber, Button, Space, Card, Row, Col, Tag, App, Steps, Empty, Spin, Typography } from 'antd'
import {
  PlusOutlined,
  MinusCircleOutlined,
  CheckOutlined,
  RobotOutlined,
  ThunderboltOutlined,
  SafetyOutlined,
  BellOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons'
import { createBot, getDataSources, getTemplates } from '../api'
import api from '../api'
import {
  BarChartOutlined, RiseOutlined, FundOutlined, SkinOutlined,
  FileTextOutlined, ScissorOutlined, RocketOutlined, InboxOutlined,
} from '@ant-design/icons'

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
const { Title, Text } = Typography

const STEPS = [
  { title: '选择模块', icon: <RobotOutlined /> },
  { title: '基础信息', icon: <ThunderboltOutlined /> },
  { title: '字段与条件', icon: <SafetyOutlined /> },
  { title: '通知配置', icon: <BellOutlined /> },
  { title: '确认创建', icon: <CheckCircleOutlined /> },
]

export default function BotWizardModal({ visible, onClose, onSuccess }) {
  const [form] = Form.useForm()
  const { message } = App.useApp()
  const [current, setCurrent] = useState(0)
  const [modules, setModules] = useState([])
  const [templateList, setTemplateList] = useState([])
  const [recipients, setRecipients] = useState([])
  const [selectedModule, setSelectedModule] = useState(null)
  const [selectedFields, setSelectedFields] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (visible) {
      setCurrent(0)
      form.resetFields()
      setSelectedModule(null)
      setSelectedFields([])
      fetchModules()
      fetchTemplates()
      fetchUsers()
    }
  }, [visible])

  const fetchModules = async () => {
    setLoading(true)
    try {
      const res = await api.get('/platform/modules')
      setModules(res.data)
    } catch (e) {
      console.error('获取模块失败', e)
    } finally {
      setLoading(false)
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

  const handleModuleSelect = (module) => {
    setSelectedModule(module)
    form.setFieldsValue({ platform_module: module.code })
    setCurrent(1)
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
    setCurrent(1)
  }

  const toggleField = (fieldKey) => {
    const newFields = selectedFields.includes(fieldKey)
      ? selectedFields.filter(f => f !== fieldKey)
      : [...selectedFields, fieldKey]
    setSelectedFields(newFields)
    form.setFieldsValue({ selected_fields: newFields })
  }

  const next = async () => {
    // 校验当前步骤
    if (current === 0 && !selectedModule) {
      message.warning('请选择一个业务模块')
      return
    }
    if (current === 1) {
      try {
        await form.validateFields(['name', 'description'])
      } catch {
        return
      }
    }
    if (current === 2 && selectedFields.length === 0) {
      message.warning('请至少选择一个通知字段')
      return
    }
    setCurrent(Math.min(current + 1, STEPS.length - 1))
  }

  const prev = () => setCurrent(Math.max(current - 1, 0))

  const handleSubmit = async () => {
    try {
      setSubmitting(true)
      const values = await form.validateFields()
      const payload = {
        ...values,
        selected_fields: selectedFields,
        is_active: false,
        status: 'paused',
      }
      await createBot(payload)
      message.success('Bot创建成功')
      onSuccess()
      onClose()
    } catch (e) {
      console.error('创建失败', e)
    } finally {
      setSubmitting(false)
    }
  }

  // 获取表单当前值用于预览
  const formValues = form.getFieldsValue()

  return (
    <Modal
      title={<Space><RobotOutlined /> Bot创建向导</Space>}
      open={visible}
      onCancel={onClose}
      width={900}
      footer={null}
      className="glass-modal"
      destroyOnHidden
    >
      <Steps current={current} items={STEPS} style={{ marginBottom: 24 }} size="small" />

      <Spin spinning={loading}>
      <Form form={form} layout="vertical" component="div">
        {/* Step 0: 选择模块 */}
        {current === 0 && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Text strong>从行业模板快速开始</Text>
              <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>点击模板自动填充配置</Text>
            </div>
            {templateList.length > 0 && (
              <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
                {templateList.slice(0, 4).map(t => {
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
                          e.currentTarget.style.borderColor = '#5E6AD2'
                          e.currentTarget.style.background = '#F0F2FF'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e8e8e8'
                          e.currentTarget.style.background = '#f8f9fa'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 18, color: '#5E6AD2' }}>{ICON_MAP[module?.icon] || <InboxOutlined />}</span>
                          <span style={{ fontWeight: 600, color: '#1D2129' }}>{t.name}</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#86909C' }}>{t.description}</div>
                      </div>
                    </Col>
                  )
                })}
              </Row>
            )}

            <div style={{ marginBottom: 12 }}>
              <Text strong>或选择业务模块</Text>
            </div>
            <Row gutter={[12, 12]}>
              {modules.map(m => (
                <Col xs={24} sm={12} lg={8} key={m.code}>
                  <Card
                    hoverable
                    size="small"
                    onClick={() => handleModuleSelect(m)}
                    style={{
                      borderColor: selectedModule?.code === m.code ? '#5E6AD2' : '#e8e8e8',
                      borderWidth: selectedModule?.code === m.code ? 2 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 36, height: 36, borderRadius: 8,
                          background: 'linear-gradient(135deg, #5E6AD2 0%, #8B5CF6 100%)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#fff', fontSize: 16,
                        }}
                      >
                        {ICON_MAP[m.icon] || <InboxOutlined />}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#1D2129' }}>{m.name}</div>
                        <div style={{ fontSize: 11, color: '#86909C' }}>{m.description}</div>
                      </div>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>
            {modules.length === 0 && !loading && (
              <Empty description="暂无可用模块" style={{ padding: 40 }} />
            )}
          </div>
        )}

        {/* Step 1: 基础信息 */}
        {current === 1 && (
          <div>
            <Form.Item name="platform_module" hidden>
              <Input />
            </Form.Item>
            <Row gutter={20}>
              <Col span={12}>
                <Form.Item name="name" label="Bot名称" rules={[{ required: true, message: '请输入Bot名称' }]}>
                  <Input placeholder="如：运营上架提醒通知" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="data_source_id" label="数据源">
                  <Select placeholder="选择数据源（可选）" allowClear>
                    {recipients.length > 0 && recipients.map(r => (
                      <Option key={r.id} value={r.id}>{r.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="description" label="描述" rules={[{ required: true, message: '请输入描述' }]}>
              <TextArea rows={2} placeholder="描述此Bot的功能和用途" />
            </Form.Item>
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
                <Form.Item noStyle shouldUpdate={(prev, curr) => prev.schedule_type !== curr.schedule_type}>
                  {({ getFieldValue }) => {
                    const type = getFieldValue('schedule_type')
                    if (type === 'cron') {
                      return <Form.Item name="cron_expression" label="Cron表达式"><Input placeholder="0 9 * * 1-5" /></Form.Item>
                    }
                    if (type === 'interval') {
                      return <Form.Item name="interval_seconds" label="间隔(秒)"><InputNumber min={60} style={{ width: '100%' }} /></Form.Item>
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
          </div>
        )}

        {/* Step 2: 字段与条件 */}
        {current === 2 && (
          <div>
            <Card
              size="small"
              title={<span>选择通知字段 <Text type="secondary" style={{ fontSize: 12 }}>已选 {selectedFields.length} 项</Text></span>}
              style={{ marginBottom: 16 }}
              variant="borderless"
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {selectedModule?.fields?.map(f => (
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

            <Card
              size="small"
              title="触发条件（满足以下任一条件时推送）"
              style={{ marginBottom: 16 }}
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
                    <Button type="dashed" onClick={() => add({ field: '', operator: 'eq', value: '' })} block icon={<PlusOutlined />} size="small">
                      添加条件
                    </Button>
                  </>
                )}
              </Form.List>
            </Card>
          </div>
        )}

        {/* Step 3: 通知配置 */}
        {current === 3 && (
          <div>
            <Card size="small" title="通知接收人" style={{ marginBottom: 16 }} variant="borderless">
              <Form.Item name="recipients" noStyle>
                <Select mode="multiple" placeholder="选择飞书接收人" optionFilterProp="children" maxTagCount={5}>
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

            <Card size="small" title="高级配置" variant="borderless">
              <Row gutter={20}>
                <Col span={8}>
                  <Form.Item name="priority" label="通知优先级" initialValue="normal">
                    <Select>
                      <Option value="urgent">紧急</Option>
                      <Option value="high">高</Option>
                      <Option value="normal">普通</Option>
                      <Option value="low">低</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="retry_max" label="失败重试次数" initialValue={0}>
                    <InputNumber min={0} max={5} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="timeout_seconds" label="执行超时(秒)" initialValue={30}>
                    <InputNumber min={5} max={300} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={20}>
                <Col span={12}>
                  <Form.Item name="silent_start" label="静默开始时间">
                    <Input placeholder="22:00（此时间段内不推送）" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="silent_end" label="静默结束时间">
                    <Input placeholder="08:00" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>
          </div>
        )}

        {/* Step 4: 确认创建 */}
        {current === 4 && (
          <Card variant="borderless" title={<span><CheckCircleOutlined style={{ color: '#10B981' }} /> 确认Bot配置</span>}>
            <Descriptions formValues={formValues} selectedModule={selectedModule} selectedFields={selectedFields} />
          </Card>
        )}
      </Form>
      </Spin>

      {/* 底部按钮 */}
      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between' }}>
        <Button onClick={onClose}>取消</Button>
        <Space>
          {current > 0 && (
            <Button onClick={prev} icon={<ArrowLeftOutlined />}>上一步</Button>
          )}
          {current < STEPS.length - 1 ? (
            <Button type="primary" onClick={next}>
              下一步 <ArrowRightOutlined />
            </Button>
          ) : (
            <Button type="primary" onClick={handleSubmit} loading={submitting} icon={<CheckOutlined />}>
              创建Bot
            </Button>
          )}
        </Space>
      </div>
    </Modal>
  )
}

function Descriptions({ formValues, selectedModule, selectedFields }) {
  const items = [
    { label: 'Bot名称', value: formValues.name },
    { label: '所属模块', value: selectedModule?.name },
    { label: '描述', value: formValues.description },
    { label: '调度类型', value: { cron: 'Cron', interval: '间隔', once: '手动' }[formValues.schedule_type] },
    { label: '调度配置', value: formValues.schedule_type === 'cron' ? formValues.cron_expression : `${formValues.interval_seconds}秒` },
    { label: '推送方式', value: formValues.output_type === 'feishu_cli' ? '飞书CLI' : '飞书Webhook' },
    { label: '通知字段', value: selectedFields.length ? selectedFields.join(', ') : '未选择' },
    { label: '接收人', value: formValues.recipients?.length || 0 + ' 人' },
    { label: '优先级', value: formValues.priority || 'normal' },
    { label: '重试次数', value: formValues.retry_max ?? 0 },
  ]
  return (
    <div>
      {items.map((it, i) => (
        <Row key={i} style={{ padding: '8px 0', borderBottom: '1px solid #f5f5f5' }}>
          <Col span={6}><Text type="secondary">{it.label}</Text></Col>
          <Col span={18}><Text>{it.value || '-'}</Text></Col>
        </Row>
      ))}
    </div>
  )
}
