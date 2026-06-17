import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Descriptions, Tag, Button, Space, Spin, Typography, Steps, Row, Col, Divider, List, Alert } from 'antd'
import { ArrowLeftOutlined, PlayCircleOutlined, PauseCircleOutlined, DatabaseOutlined, FilterOutlined, SafetyOutlined, SendOutlined, CheckCircleOutlined, BarChartOutlined, RiseOutlined, FundOutlined, SkinOutlined, FileTextOutlined, ScissorOutlined, RocketOutlined, InboxOutlined, ExclamationCircleOutlined, LockOutlined } from '@ant-design/icons'
import { getBot, toggleBot, runBotNow } from '../api'
import { useRole } from '../context/RoleContext'

const { Title, Text } = Typography
const { Step } = Steps

// 模块信息
const MODULE_INFO = {
  production_progress: { name: '生产进度', icon: <BarChartOutlined />, color: '#5E6AD2' },
  product_plan: { name: '货盘研发规划', icon: <RiseOutlined />, color: '#0DA694' },
  product_performance: { name: '产品表现分析', icon: <FundOutlined />, color: '#F5A623' },
  style_detail: { name: '款式表现明细', icon: <SkinOutlined />, color: '#FF6B6B' },
  standard_bom: { name: '标准BOM管理', icon: <FileTextOutlined />, color: '#9B59B6' },
  fabric_bom: { name: '面料BOM管理', icon: <ScissorOutlined />, color: '#E67E22' },
  operation_launch: { name: '运营上架通知', icon: <RocketOutlined />, color: '#3498DB' },
  material_notice: { name: '面辅料通知', icon: <InboxOutlined />, color: '#27AE60' },
}

// 脱敏策略映射
const POLICY_INFO = {
  strict_customer_privacy: { name: '严格客户隐私', desc: '手机号/邮箱/姓名脱敏' },
  supplier_protection: { name: '供应商保护', desc: '供应商/成本价隐藏' },
  operation_safe: { name: '运营安全', desc: '成本价隐藏' },
  internal_only: { name: '内部数据', desc: '不脱敏，全透传' },
}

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

export default function BotDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useRole()
  const [bot, setBot] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetch = async () => {
    setLoading(true)
    try {
      const res = await getBot(id)
      setBot(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetch() }, [id])

  const handleToggle = async () => {
    await toggleBot(id)
    fetch()
  }

  const handleRun = async () => {
    await runBotNow(id)
    fetch()
  }

  if (loading) return <Spin size="large" style={{ display: 'block', marginTop: 100 }} />
  if (!bot) return <div>Bot不存在</div>

  const module = MODULE_INFO[bot.platform_module] || { name: '未分类', icon: <InboxOutlined />, color: '#86909C' }
  const policy = POLICY_INFO[MODULE_BINDING[bot.platform_module] || 'operation_safe'] || POLICY_INFO.operation_safe

  return (
    <div>
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/bots')}>返回</Button>
          <Title level={4} style={{ margin: 0 }}>{bot.name}</Title>
          <StatusTag status={bot.status} />
        </Space>
        <Space>
          <Button onClick={handleToggle} icon={bot.is_active ? <PauseCircleOutlined /> : <PlayCircleOutlined />}>
            {bot.is_active ? '暂停' : '启动'}
          </Button>
          <Button type="primary" onClick={handleRun}>立即执行</Button>
          <Button>编辑配置</Button>
        </Space>
      </div>

      {/* 4层运行链路可视化 */}
      <Card style={{ marginBottom: 20 }} variant="borderless">
        <div style={{ marginBottom: 16, fontWeight: 600, fontSize: 15 }}>
          运行链路视图
          <Text type="secondary" style={{ marginLeft: 8, fontSize: 12, fontWeight: 'normal' }}>
            Data → Process → Mask → Output
          </Text>
        </div>
        
        <Steps
          direction="horizontal"
          current={4}
          labelPlacement="vertical"
          style={{ margin: '24px 0' }}
        >
          <Step
            status="finish"
            title={
              <Space>
                <DatabaseOutlined />
                数据源
              </Space>
            }
            description={
              <div style={{ fontSize: 12 }}>
                <div style={{ color: '#1D2129', fontWeight: 500 }}>{module.icon} {module.name}</div>
                <div style={{ color: '#86909C', marginTop: 2 }}>字段: {(bot.selected_fields || []).length} 个</div>
              </div>
            }
            icon={<DatabaseOutlined style={{ color: module.color }} />}
          />
          <Step
            status="finish"
            title={
              <Space>
                <FilterOutlined />
                处理规则
              </Space>
            }
            description={
              <div style={{ fontSize: 12 }}>
                <div style={{ color: '#1D2129', fontWeight: 500 }}>过滤 + 转换</div>
                <div style={{ color: '#86909C', marginTop: 2 }}>
                  条件: {(bot.filter_rules || []).length} 个
                </div>
              </div>
            }
            icon={<FilterOutlined style={{ color: '#F5A623' }} />}
          />
          <Step
            status="finish"
            title={
              <Space>
                <SafetyOutlined />
                安全策略
              </Space>
            }
            description={
              <div style={{ fontSize: 12 }}>
                <div style={{ color: '#1D2129', fontWeight: 500 }}>
                  {isAdmin ? policy.name : '已启用保护'}
                </div>
                <div style={{ color: '#86909C', marginTop: 2 }}>
                  {isAdmin ? policy.desc : '详情仅管理员可见'}
                </div>
              </div>
            }
            icon={<SafetyOutlined style={{ color: '#10B981' }} />}
          />
          <Step
            status="finish"
            title={
              <Space>
                <SendOutlined />
                输出
              </Space>
            }
            description={
              <div style={{ fontSize: 12 }}>
                <div style={{ color: '#1D2129', fontWeight: 500 }}>
                  {bot.output_type === 'feishu_cli' ? '飞书CLI推送' : 'Webhook推送'}
                </div>
                <div style={{ color: '#86909C', marginTop: 2 }}>
                  接收人: {(bot.recipients || []).length} 个
                </div>
              </div>
            }
            icon={<SendOutlined style={{ color: '#5E6AD2' }} />}
          />
        </Steps>
      </Card>

      <Row gutter={20}>
        <Col span={16}>
          {/* 基本信息 */}
          <Card style={{ marginBottom: 20 }} variant="borderless" title="基本信息">
            <Descriptions column={2} size="small">
              <Descriptions.Item label="Bot名称">{bot.name}</Descriptions.Item>
              <Descriptions.Item label="业务模块">
                <Space size={6}>
                  <span style={{ fontSize: 16 }}>{module.icon}</span>
                  {module.name}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="调度配置">
                {bot.schedule_type === 'cron' ? `Cron: ${bot.cron_expression}` : `间隔 ${bot.interval_seconds} 秒`}
              </Descriptions.Item>
              <Descriptions.Item label="推送方式">
                {bot.output_type === 'feishu_cli' ? '飞书CLI' : 'Webhook'}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>{bot.description || '-'}</Descriptions.Item>
            </Descriptions>
          </Card>

          {/* 数据配置 */}
          <Card style={{ marginBottom: 20 }} variant="borderless" title="数据配置">
            <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="数据源ID">{bot.data_source_id || '默认'}</Descriptions.Item>
            </Descriptions>
            <div style={{ marginBottom: 8, fontWeight: 500, fontSize: 13 }}>已选通知字段</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(bot.selected_fields || []).length === 0 ? (
                <Text type="secondary" style={{ fontSize: 12 }}>未配置字段</Text>
              ) : (
                bot.selected_fields.map(f => (
                  <Tag key={f} color="blue" style={{ fontSize: 12 }}>{f}</Tag>
                ))
              )}
            </div>
          </Card>

          {/* 处理规则 */}
          <Card style={{ marginBottom: 20 }} variant="borderless" title="处理规则">
            <div style={{ marginBottom: 12, fontWeight: 500, fontSize: 13 }}>过滤条件</div>
            {(bot.filter_rules || []).length === 0 ? (
              <Text type="secondary" style={{ fontSize: 12 }}>无过滤条件，推送全量数据</Text>
            ) : (
              <List
                size="small"
                dataSource={bot.filter_rules}
                renderItem={rule => (
                  <List.Item>
                    <Space>
                      <Tag color="orange">{rule.field}</Tag>
                      <Text strong>{rule.operator}</Text>
                      <Text code>{rule.value}</Text>
                    </Space>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>

        <Col span={8}>
          {/* 安全策略 */}
          <Card style={{ marginBottom: 20 }} variant="borderless" title="安全配置">
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <SafetyOutlined style={{ color: '#10B981' }} />
                <span style={{ fontWeight: 500 }}>脱敏策略</span>
              </div>
              {isAdmin ? (
                <Card size="small" style={{ background: '#f7f8fa', border: 0 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{policy.name}</div>
                  <div style={{ fontSize: 12, color: '#86909C' }}>{policy.desc}</div>
                </Card>
              ) : (
                <Card size="small" style={{ background: '#f7f8fa', border: 0 }}>
                  <Space>
                    <LockOutlined style={{ color: '#86909C' }} />
                    <Text type="secondary">已启用数据脱敏保护（策略详情仅管理员可见）</Text>
                  </Space>
                </Card>
              )}
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <CheckCircleOutlined style={{ color: '#10B981' }} />
                <span style={{ fontWeight: 500 }}>自动绑定</span>
              </div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                按业务模块智能匹配策略，无需手动选择
              </Text>
            </div>
          </Card>

          {/* 输出配置 */}
          <Card style={{ marginBottom: 20 }} variant="borderless" title="输出配置">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="推送方式">
                {bot.output_type === 'feishu_cli' ? '飞书CLI' : 'Webhook'}
              </Descriptions.Item>
              {bot.feishu_webhook_url && (
                <Descriptions.Item label="Webhook地址">
                  {isAdmin ? (
                    <Text code copyable>{bot.feishu_webhook_url.substring(0, 30)}...</Text>
                  ) : (
                    <Space>
                      <LockOutlined style={{ color: '#86909C' }} />
                      <Text type="secondary">********（仅管理员可见）</Text>
                    </Space>
                  )}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="接收人">
                {(bot.recipients || []).length} 人
              </Descriptions.Item>
              <Descriptions.Item label="消息模板">
                {bot.message_template_id || '默认卡片'}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* 运行统计 */}
          <Card variant="borderless" title="运行统计">
            <Row gutter={16}>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#1D2129' }}>{bot.run_count || 0}</div>
                  <div style={{ fontSize: 12, color: '#86909C', marginTop: 2 }}>总执行次数</div>
                </div>
              </Col>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#EF4444' }}>{bot.error_count || 0}</div>
                  <div style={{ fontSize: 12, color: '#86909C', marginTop: 2 }}>失败次数</div>
                </div>
              </Col>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#10B981' }}>
                    {bot.run_count ? Math.round((1 - (bot.error_count || 0) / bot.run_count) * 100) : 100}%
                  </div>
                  <div style={{ fontSize: 12, color: '#86909C', marginTop: 2 }}>成功率</div>
                </div>
              </Col>
            </Row>
            {bot.last_run_at && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e8e8e8', fontSize: 12, color: '#86909C', textAlign: 'center' }}>
                上次执行: {new Date(bot.last_run_at).toLocaleString('zh-CN')}
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

function StatusTag({ status }) {
  const map = {
    active: { color: 'success', text: '运行中', icon: <PlayCircleOutlined /> },
    paused: { color: 'default', text: '已暂停', icon: <PauseCircleOutlined /> },
    error: { color: 'error', text: '异常', icon: <ExclamationCircleOutlined /> },
  }
  const cfg = map[status] || map.paused
  return <Tag color={cfg.color} icon={cfg.icon}>{cfg.text}</Tag>
}
