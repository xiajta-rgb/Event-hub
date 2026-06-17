import { useEffect, useState } from 'react'
import { Card, Row, Col, Statistic, Typography, Space, Progress, List, Tag, Button, Empty, Spin } from 'antd'
import {
  RobotOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  DatabaseOutlined,
  SafetyOutlined,
  ThunderboltOutlined,
  ArrowRightOutlined,
  LineChartOutlined,
  PieChartOutlined,
  AlertOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { Line, Pie, Column } from '@ant-design/charts'
import { getDashboardStats, getBots, getLogTrend, getLogStats } from '../api'
import { getHealthColor, formatDateTime } from '../utils'

const { Title, Text } = Typography

export default function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    total_bots: 0,
    active_bots: 0,
    total_datasources: 0,
    total_logs: 0,
    success_rate: 100,
    module_distribution: [],
    trend_7d: [],
    status_distribution: [],
  })
  const [recentBots, setRecentBots] = useState([])
  const [logTrend, setLogTrend] = useState([])
  const [logStats, setLogStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([fetchStats(), fetchBots(), fetchLogTrend(), fetchLogStats()]).finally(() => setLoading(false))
  }, [])

  const fetchStats = async () => {
    try {
      const res = await getDashboardStats()
      setStats(res.data)
    } catch (e) {
      console.error('获取统计失败', e)
    }
  }

  const fetchBots = async () => {
    try {
      const res = await getBots()
      setRecentBots(res.data.slice(0, 5))
    } catch (e) {}
  }

  const fetchLogTrend = async () => {
    try {
      const res = await getLogTrend(7)
      setLogTrend(res.data?.trend || [])
    } catch (e) {}
  }

  const fetchLogStats = async () => {
    try {
      const res = await getLogStats()
      setLogStats(res.data)
    } catch (e) {}
  }

  // 趋势图配置
  const trendData = logTrend.flatMap(d => [
    { date: d.date, type: '成功', value: d.success },
    { date: d.date, type: '失败', value: d.failed },
  ])

  const trendConfig = {
    data: trendData,
    xField: 'date',
    yField: 'value',
    colorField: 'type',
    color: ['#10B981', '#EF4444'],
    smooth: true,
    height: 240,
    point: { size: 4, shape: 'circle' },
    interaction: { tooltip: { marker: true } },
    axis: {
      x: { title: false },
      y: { title: '执行次数' },
    },
    style: { lineWidth: 2 },
  }

  // 模块分布饼图
  const moduleData = (stats.module_distribution || []).map(m => ({
    type: m.name,
    value: m.count,
  }))

  const pieConfig = {
    data: moduleData,
    angleField: 'value',
    colorField: 'type',
    radius: 0.8,
    innerRadius: 0.6,
    height: 240,
    label: {
      text: 'type',
      position: 'outside',
    },
    legend: { position: 'right' },
    color: ['#5E6AD2', '#0DA694', '#F5A623', '#FF6B6B', '#9B59B6', '#E67E22', '#3498DB', '#27AE60'],
  }

  // 健康度仪表
  const healthRate = stats.success_rate || 0
  const healthStatus = healthRate >= 95 ? '健康' : healthRate >= 80 ? '一般' : '需关注'
  const healthColor = getHealthColor(healthRate)

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <Title level={4} style={{ margin: 0 }}>控制台</Title>
        <div style={{ display: 'flex', gap: 12 }}>
          <Button type="primary" onClick={() => navigate('/bots')} icon={<RobotOutlined />}>
            管理Bot
          </Button>
        </div>
      </div>

      {/* 核心统计卡片 */}
      <Row gutter={[20, 20]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card
            className="stat-card-hover"
            variant="borderless"
            onClick={() => navigate('/bots')}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <Statistic
                  title={<Text type="secondary" style={{ fontSize: 13 }}>Bot总数</Text>}
                  value={stats.total_bots}
                  valueStyle={{ fontSize: 36, fontWeight: 700, color: '#1D2129' }}
                />
                <div style={{ marginTop: 8, fontSize: 13, color: '#5E6AD2' }}>
                  <PlayCircleOutlined /> 正在运行: {stats.active_bots}
                </div>
              </div>
              <div
                style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: 'linear-gradient(135deg, #5E6AD2 0%, #8B5CF6 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 8px 16px rgba(94, 106, 210, 0.25)',
                }}
              >
                <RobotOutlined style={{ fontSize: 24, color: '#fff' }} />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card-hover" variant="borderless" style={{ cursor: 'pointer' }} onClick={() => navigate('/bots')}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <Statistic
                  title={<Text type="secondary" style={{ fontSize: 13 }}>运行中</Text>}
                  value={stats.active_bots}
                  valueStyle={{ fontSize: 36, fontWeight: 700, color: '#10B981' }}
                />
                <div style={{ marginTop: 8, fontSize: 13, color: '#86909C' }}>
                  占比: {stats.total_bots ? Math.round(stats.active_bots / stats.total_bots * 100) : 0}%
                </div>
              </div>
              <div
                style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: 'linear-gradient(135deg, #10B981 0%, #34D399 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 8px 16px rgba(16, 185, 129, 0.25)',
                }}
              >
                <ThunderboltOutlined style={{ fontSize: 24, color: '#fff' }} />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card-hover" variant="borderless" style={{ cursor: 'pointer' }} onClick={() => navigate('/datasources')}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <Statistic
                  title={<Text type="secondary" style={{ fontSize: 13 }}>数据源</Text>}
                  value={stats.total_datasources}
                  valueStyle={{ fontSize: 36, fontWeight: 700, color: '#F5A623' }}
                />
                <div style={{ marginTop: 8, fontSize: 13, color: '#86909C' }}>
                  已配置模块
                </div>
              </div>
              <div
                style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: 'linear-gradient(135deg, #F5A623 0%, #FFB84D 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 8px 16px rgba(245, 166, 35, 0.25)',
                }}
              >
                <DatabaseOutlined style={{ fontSize: 24, color: '#fff' }} />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card-hover" variant="borderless" style={{ cursor: 'pointer' }} onClick={() => navigate('/logs')}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <Statistic
                  title={<Text type="secondary" style={{ fontSize: 13 }}>执行成功率</Text>}
                  value={stats.success_rate}
                  precision={1}
                  suffix="%"
                  valueStyle={{ fontSize: 36, fontWeight: 700, color: healthColor }}
                />
                <div style={{ marginTop: 8 }}>
                  <Progress
                    percent={stats.success_rate}
                    size="small"
                    strokeColor={healthColor}
                    showInfo={false}
                    trailColor="#e8e8e8"
                  />
                </div>
              </div>
              <div
                style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: `linear-gradient(135deg, ${healthColor} 0%, ${healthColor}dd 100%)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 8px 16px ${healthColor}40`,
                }}
              >
                <CheckCircleOutlined style={{ fontSize: 24, color: '#fff' }} />
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 图表区域 */}
      <Row gutter={20} style={{ marginBottom: 20, alignItems: 'stretch' }}>
        <Col xs={24} lg={16}>
          <Card
            title={
              <Space>
                <LineChartOutlined style={{ color: '#5E6AD2' }} />
                <span style={{ fontWeight: 600 }}>近 7 天执行趋势</span>
              </Space>
            }
            variant="borderless"
            style={{ height: '100%' }}
            extra={
              <Button type="link" size="small" onClick={() => navigate('/logs')}>
                查看日志 <ArrowRightOutlined />
              </Button>
            }
          >
            {trendData.length > 0 ? (
              <Line {...trendConfig} />
            ) : (
              <Empty description="暂无执行记录" style={{ padding: '80px 0' }} />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title={
              <Space>
                <PieChartOutlined style={{ color: '#5E6AD2' }} />
                <span style={{ fontWeight: 600 }}>模块分布</span>
              </Space>
            }
            variant="borderless"
            style={{ height: '100%' }}
          >
            {moduleData.length > 0 ? (
              <Pie {...pieConfig} />
            ) : (
              <Empty description="暂无模块数据" style={{ padding: '80px 0' }} />
            )}
          </Card>
        </Col>
      </Row>

      {/* 健康度 + Bot概览 */}
      <Row gutter={20}>
        <Col xs={24} lg={8}>
          <Card
            title={
              <Space>
                <AlertOutlined style={{ color: healthColor }} />
                <span style={{ fontWeight: 600 }}>系统健康度</span>
              </Space>
            }
            variant="borderless"
            style={{ height: '100%' }}
          >
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <Progress
                type="dashboard"
                percent={healthRate}
                size={180}
                strokeColor={healthColor}
                format={(p) => `${p?.toFixed(1)}%`}
              />
              <div style={{ marginTop: 16 }}>
                <Tag color={healthRate >= 95 ? 'success' : healthRate >= 80 ? 'warning' : 'error'} style={{ fontSize: 14, padding: '4px 12px' }}>
                  {healthStatus}
                </Tag>
              </div>
              {logStats && (
                <div style={{ marginTop: 16, fontSize: 12, color: '#86909C' }}>
                  <div>总执行: {logStats.total} 次</div>
                  <div>成功: {logStats.success} · 失败: {logStats.failed}</div>
                  <div>平均耗时: {logStats.avg_duration_ms}ms</div>
                </div>
              )}
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <Card
            title={
              <Space>
                <RobotOutlined style={{ color: '#5E6AD2' }} />
                <span style={{ fontWeight: 600 }}>Bot概览</span>
              </Space>
            }
            variant="borderless"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/bots')}>
                全部 <ArrowRightOutlined />
              </Button>
            }
          >
            {recentBots.length > 0 ? (
              <List
                dataSource={recentBots}
                renderItem={item => (
                  <List.Item
                    style={{ padding: '12px 0', borderBottom: '1px solid #f5f5f5' }}
                    actions={[
                      <Button type="link" size="small" onClick={() => navigate(`/bots/${item.id}`)}>
                        查看
                      </Button>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <div
                          style={{
                            width: 40, height: 40, borderRadius: 8,
                            background: item.is_active
                              ? 'linear-gradient(135deg, #10B981 0%, #34D399 100%)'
                              : 'linear-gradient(135deg, #86909C 0%, #A9AEB8 100%)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <RobotOutlined style={{ color: '#fff', fontSize: 18 }} />
                        </div>
                      }
                      title={
                        <Space>
                          <span style={{ fontWeight: 500 }}>{item.name}</span>
                          {item.is_active && (
                            <Tag color="success" style={{ fontSize: 11 }}>运行中</Tag>
                          )}
                          {item.error_count > 0 && (
                            <Tag color="error" style={{ fontSize: 11 }}>异常 {item.error_count}</Tag>
                          )}
                        </Space>
                      }
                      description={
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {item.platform_module || '未分类模块'} · 执行 {item.run_count || 0} 次
                          {item.last_run_at && ` · 上次 ${formatDateTime(item.last_run_at)}`}
                        </Text>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty description="暂无Bot，点击右上角创建" style={{ padding: '40px 0' }} />
            )}
          </Card>
        </Col>
      </Row>

      {/* 安全策略 */}
      <Row gutter={20} style={{ marginTop: 20 }}>
        <Col xs={24}>
          <Card
            title={
              <Space>
                <SafetyOutlined style={{ color: '#5E6AD2' }} />
                <span style={{ fontWeight: 600 }}>安全策略</span>
              </Space>
            }
            variant="borderless"
            extra={
              <Button type="link" size="small" onClick={() => navigate('/mask-policies')}>
                详情 <ArrowRightOutlined />
              </Button>
            }
          >
            <Row gutter={[12, 12]}>
              <Col xs={24} sm={12} lg={6}>
                <PolicyItem name="严格客户隐私" desc="手机号、邮箱、姓名脱敏" color="#EF4444" />
              </Col>
              <Col xs={24} sm={12} lg={6}>
                <PolicyItem name="供应商保护" desc="成本价、供应商名称隐藏" color="#F5A623" />
              </Col>
              <Col xs={24} sm={12} lg={6}>
                <PolicyItem name="运营安全" desc="敏感数据过滤" color="#5E6AD2" />
              </Col>
              <Col xs={24} sm={12} lg={6}>
                <PolicyItem name="内部数据" desc="全量透传（可信群）" color="#10B981" />
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

function PolicyItem({ name, desc, color }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 14px',
        background: '#f7f8fa',
        borderRadius: 8,
        height: '100%',
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: color,
          boxShadow: `0 0 8px ${color}80`,
        }}
      />
      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: '#1D2129' }}>{name}</div>
        <div style={{ fontSize: 11, color: '#86909C', marginTop: 2 }}>{desc}</div>
      </div>
    </div>
  )
}
