import { useEffect, useState } from 'react'
import {
  Card, Table, Button, Space, Modal, Form, Input, Select, Tag, Typography,
  App, Popconfirm, Descriptions, Drawer, Row, Col, Badge, Tooltip, Empty,
} from 'antd'
import {
  PlusOutlined, DeleteOutlined, LinkOutlined, TableOutlined, EyeOutlined,
  EditOutlined, SwapOutlined,
} from '@ant-design/icons'
import {
  getBitableTables, createBitableTable, deleteBitableTable, updateBitableTable,
  getBitableTable, getBitableFields, createBitableField, deleteBitableField,
  getFieldMappings, createFieldMapping, deleteFieldMapping, batchCreateMappings,
  getModuleFieldOverview,
} from '../api'
import api from '../api'

const { Title, Text } = Typography
const { Option } = Select

const FIELD_TYPE_MAP = {
  text: { label: '文本', color: 'blue' },
  number: { label: '数字', color: 'green' },
  date: { label: '日期', color: 'orange' },
  select: { label: '单选', color: 'purple' },
  multi_select: { label: '多选', color: 'purple' },
  link: { label: '关联', color: 'cyan' },
  lookup: { label: '引用', color: 'cyan' },
  formula: { label: '公式', color: 'gold' },
  checkbox: { label: '复选框', color: 'lime' },
  phone: { label: '电话', color: 'geekblue' },
  email: { label: '邮箱', color: 'geekblue' },
  url: { label: '链接', color: 'blue' },
  currency: { label: '货币', color: 'green' },
  percent: { label: '百分比', color: 'green' },
}

const TRANSFORM_RULE_MAP = {
  direct: '直接映射',
  format: '格式转换',
  lookup: '查找引用',
  compute: '计算派生',
}

export default function BitableManager() {
  const { message } = App.useApp()
  const [tables, setTables] = useState([])
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(false)
  const [tableModalVisible, setTableModalVisible] = useState(false)
  const [fieldModalVisible, setFieldModalVisible] = useState(false)
  const [mappingModalVisible, setMappingModalVisible] = useState(false)
  const [detailDrawerVisible, setDetailDrawerVisible] = useState(false)
  const [currentTable, setCurrentTable] = useState(null)
  const [currentFields, setCurrentFields] = useState([])
  const [currentMappings, setCurrentMappings] = useState([])
  const [editingTable, setEditingTable] = useState(null)
  const [selectedModuleCode, setSelectedModuleCode] = useState(null)
  const [moduleOverview, setModuleOverview] = useState(null)

  const [tableForm] = Form.useForm()
  const [fieldForm] = Form.useForm()
  const [mappingForm] = Form.useForm()

  useEffect(() => {
    loadTables()
    loadModules()
  }, [])

  const loadTables = async () => {
    setLoading(true)
    try {
      const res = await getBitableTables()
      setTables(res.data || [])
    } catch (e) {
      message.error('加载表格列表失败')
    }
    setLoading(false)
  }

  const loadModules = async () => {
    try {
      const res = await api.get('/platform/modules')
      setModules(res.data || [])
    } catch (e) {
      console.error(e)
    }
  }

  // 查看表格详情
  const openDetail = async (table) => {
    try {
      const res = await getBitableTable(table.id)
      const detail = res.data
      setCurrentTable(detail)
      setCurrentFields(detail.fields || [])
      // 加载该表格字段的映射
      const mapRes = await getFieldMappings({ table_id: table.id })
      setCurrentMappings(mapRes.data || [])
      setDetailDrawerVisible(true)
    } catch (e) {
      message.error('加载详情失败')
    }
  }

  // 创建/编辑表格
  const handleTableSubmit = async () => {
    try {
      const values = await tableForm.validateFields()
      if (editingTable) {
        await updateBitableTable(editingTable.id, values)
        message.success('更新成功')
      } else {
        await createBitableTable(values)
        message.success('创建成功')
      }
      setTableModalVisible(false)
      tableForm.resetFields()
      setEditingTable(null)
      loadTables()
    } catch (e) {
      if (e.errorFields) return
      message.error('操作失败')
    }
  }

  // 删除表格
  const handleDeleteTable = async (id) => {
    try {
      await deleteBitableTable(id)
      message.success('已删除')
      loadTables()
    } catch (e) {
      message.error('删除失败')
    }
  }

  // 添加字段
  const handleFieldSubmit = async () => {
    try {
      const values = await fieldForm.validateFields()
      await createBitableField(currentTable.id, values)
      message.success('字段添加成功')
      setFieldModalVisible(false)
      fieldForm.resetFields()
      // 刷新详情
      openDetail(currentTable)
    } catch (e) {
      if (e.errorFields) return
      message.error('添加失败')
    }
  }

  // 删除字段
  const handleDeleteField = async (id) => {
    try {
      await deleteBitableField(id)
      message.success('已删除')
      openDetail(currentTable)
    } catch (e) {
      message.error('删除失败')
    }
  }

  // 创建映射
  const handleMappingSubmit = async () => {
    try {
      const values = await mappingForm.validateFields()
      await createFieldMapping(values)
      message.success('关联映射创建成功')
      setMappingModalVisible(false)
      mappingForm.resetFields()
      openDetail(currentTable)
    } catch (e) {
      if (e.errorFields) return
      message.error('创建失败')
    }
  }

  // 删除映射
  const handleDeleteMapping = async (id) => {
    try {
      await deleteFieldMapping(id)
      message.success('已删除')
      openDetail(currentTable)
    } catch (e) {
      message.error('删除失败')
    }
  }

  // 查看模块字段关联总览
  const openModuleOverview = async (code) => {
    setSelectedModuleCode(code)
    try {
      const res = await getModuleFieldOverview(code)
      setModuleOverview(res.data)
    } catch (e) {
      message.error('加载模块总览失败')
    }
  }

  // 表格列表列定义
  const tableColumns = [
    {
      title: '表格名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Button type="link" style={{ padding: 0 }} onClick={() => openDetail(record)}>
          <TableOutlined style={{ marginRight: 6 }} />{text}
        </Button>
      ),
    },
    {
      title: 'App Token',
      dataIndex: 'app_token',
      key: 'app_token',
      width: 180,
      render: (v) => <Text copyable={{ text: v }} style={{ fontSize: 12, fontFamily: 'monospace' }}>{v ? v.slice(0, 12) + '...' : '-'}</Text>,
    },
    {
      title: 'Table ID',
      dataIndex: 'table_id',
      key: 'table_id',
      width: 140,
      render: (v) => <Text copyable={{ text: v }} style={{ fontSize: 12, fontFamily: 'monospace' }}>{v || '-'}</Text>,
    },
    {
      title: '关联模块',
      dataIndex: 'module_code',
      key: 'module_code',
      width: 140,
      render: (code) => {
        const m = modules.find(m => m.code === code)
        return m ? <Tag color={m.color}>{m.name}</Tag> : <Text type="secondary">未关联</Text>
      },
    },
    {
      title: '最后同步',
      dataIndex: 'last_sync_at',
      key: 'last_sync_at',
      width: 160,
      render: (v) => v ? new Date(v).toLocaleString('zh-CN') : <Text type="secondary">未同步</Text>,
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(record)}>详情</Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => {
            setEditingTable(record)
            tableForm.setFieldsValue(record)
            setTableModalVisible(true)
          }}>编辑</Button>
          <Popconfirm title="确认删除？" onConfirm={() => handleDeleteTable(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  // 字段列表列定义
  const fieldColumns = [
    {
      title: '字段名',
      dataIndex: 'field_name',
      key: 'field_name',
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: '字段ID',
      dataIndex: 'field_id',
      key: 'field_id',
      width: 120,
      render: (v) => <Text style={{ fontSize: 12, fontFamily: 'monospace' }}>{v || '-'}</Text>,
    },
    {
      title: '类型',
      dataIndex: 'field_type',
      key: 'field_type',
      width: 100,
      render: (type) => {
        const info = FIELD_TYPE_MAP[type] || { label: type, color: 'default' }
        return <Tag color={info.color}>{info.label}</Tag>
      },
    },
    {
      title: '关联映射',
      key: 'mappings',
      render: (_, record) => {
        const maps = currentMappings.filter(m => m.bitable_field_id === record.id)
        if (maps.length === 0) return <Text type="secondary" style={{ fontSize: 12 }}>未关联</Text>
        return maps.map(m => (
          <Tag key={m.id} color="cyan" style={{ marginBottom: 2 }}>
            {m.module_code} / {m.module_field_key}
          </Tag>
        ))
      },
    },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<LinkOutlined />} onClick={() => {
            mappingForm.setFieldsValue({
              bitable_field_id: record.id,
              module_code: currentTable?.module_code || '',
            })
            setMappingModalVisible(true)
          }}>关联</Button>
          <Popconfirm title="确认删除？" onConfirm={() => handleDeleteField(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>后台数据管理</Title>
        <Space>
          <Select
            placeholder="查看模块字段关联"
            style={{ width: 200 }}
            onChange={openModuleOverview}
            allowClear
            onClear={() => setModuleOverview(null)}
          >
            {modules.map(m => (
              <Option key={m.code} value={m.code}>{m.name}</Option>
            ))}
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => {
            setEditingTable(null)
            tableForm.resetFields()
            setTableModalVisible(true)
          }}>添加数据表</Button>
        </Space>
      </div>

      {/* 模块字段关联总览 */}
      {moduleOverview && (
        <Card style={{ marginBottom: 20 }} variant="borderless" title={
          <Space>
            <SwapOutlined />
            <span>{moduleOverview.module.name} - 字段关联总览</span>
          </Space>
        }>
          <Table
            size="small"
            pagination={false}
            dataSource={moduleOverview.fields}
            rowKey="key"
            columns={[
              { title: '模块字段', dataIndex: 'label', key: 'label', width: 140, render: (t) => <Text strong>{t}</Text> },
              { title: '字段Key', dataIndex: 'key', key: 'key', width: 120, render: (t) => <Text code style={{ fontSize: 12 }}>{t}</Text> },
              { title: '类型', dataIndex: 'type', key: 'type', width: 80, render: (t) => <Tag>{t}</Tag> },
              {
                title: '关联的数据字段',
                key: 'mappings',
                render: (_, record) => {
                  if (record.mappings.length === 0) return <Text type="secondary" style={{ fontSize: 12 }}>未关联</Text>
                  return record.mappings.map((m, i) => (
                    <div key={i} style={{ marginBottom: 4 }}>
                      <Tag color="blue">{m.bitable_table_name}</Tag>
                      <Tag color="cyan">{m.bitable_field_name}</Tag>
                      <Tag color={m.transform_rule === 'direct' ? 'green' : 'orange'}>
                        {TRANSFORM_RULE_MAP[m.transform_rule] || m.transform_rule}
                      </Tag>
                    </div>
                  ))
                },
              },
            ]}
          />
          {moduleOverview.tables.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>关联表格: </Text>
              {moduleOverview.tables.map(t => (
                <Tag key={t.id} color="blue" style={{ marginBottom: 4 }}>{t.name}</Tag>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* 数据表列表 */}
      <Card variant="borderless">
        <Table
          columns={tableColumns}
          dataSource={tables}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: <Empty description="暂无数据表，点击上方按钮添加" /> }}
        />
      </Card>

      {/* 创建/编辑表格 Modal */}
      <Modal
        title={editingTable ? '编辑数据表' : '添加数据表'}
        open={tableModalVisible}
        onOk={handleTableSubmit}
        onCancel={() => { setTableModalVisible(false); setEditingTable(null) }}
      >
        <Form form={tableForm} layout="vertical">
          <Form.Item name="name" label="表格名称" rules={[{ required: true }]}>
            <Input placeholder="如：生产进度表" />
          </Form.Item>
          <Form.Item name="app_token" label="App Token">
            <Input placeholder="数据源 App Token" />
          </Form.Item>
          <Form.Item name="table_id" label="Table ID">
            <Input placeholder="飞书表格ID" />
          </Form.Item>
          <Form.Item name="module_code" label="关联中台模块">
            <Select placeholder="选择关联模块" allowClear>
              {modules.map(m => (
                <Option key={m.code} value={m.code}>{m.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="表格用途说明" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 表格详情 Drawer */}
      <Drawer
        title={currentTable ? `${currentTable.name} - 字段管理` : '字段管理'}
        open={detailDrawerVisible}
        onClose={() => setDetailDrawerVisible(false)}
        width={720}
      >
        {currentTable && (
          <>
            <Descriptions size="small" column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="App Token">
                <Text copyable style={{ fontSize: 12, fontFamily: 'monospace' }}>{currentTable.app_token || '-'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Table ID">
                <Text copyable style={{ fontSize: 12, fontFamily: 'monospace' }}>{currentTable.table_id || '-'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="关联模块">
                {currentTable.module_code ? <Tag>{modules.find(m => m.code === currentTable.module_code)?.name || currentTable.module_code}</Tag> : '未关联'}
              </Descriptions.Item>
              <Descriptions.Item label="字段数量">
                <Badge count={currentFields.length} style={{ backgroundColor: '#5E6AD2' }} />
              </Descriptions.Item>
            </Descriptions>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text strong>字段列表</Text>
              <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => {
                fieldForm.resetFields()
                setFieldModalVisible(true)
              }}>添加字段</Button>
            </div>

            <Table
              size="small"
              columns={fieldColumns}
              dataSource={currentFields}
              rowKey="id"
              pagination={false}
              locale={{ emptyText: <Empty description="暂无字段" /> }}
            />
          </>
        )}
      </Drawer>

      {/* 添加字段 Modal */}
      <Modal
        title="添加字段"
        open={fieldModalVisible}
        onOk={handleFieldSubmit}
        onCancel={() => setFieldModalVisible(false)}
      >
        <Form form={fieldForm} layout="vertical">
          <Form.Item name="field_name" label="字段名称" rules={[{ required: true }]}>
            <Input placeholder="如：生产单号" />
          </Form.Item>
          <Form.Item name="field_id" label="字段ID">
            <Input placeholder="飞书字段ID（可选）" />
          </Form.Item>
          <Form.Item name="field_type" label="字段类型" rules={[{ required: true }]} initialValue="text">
            <Select>
              {Object.entries(FIELD_TYPE_MAP).map(([k, v]) => (
                <Option key={k} value={k}>{v.label}</Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* 创建字段关联映射 Modal */}
      <Modal
        title="创建字段关联映射"
        open={mappingModalVisible}
        onOk={handleMappingSubmit}
        onCancel={() => setMappingModalVisible(false)}
      >
        <Form form={mappingForm} layout="vertical">
          <Form.Item name="bitable_field_id" label="数据字段" rules={[{ required: true }]}>
            <Select placeholder="选择字段">
              {currentFields.map(f => (
                <Option key={f.id} value={f.id}>{f.field_name} ({FIELD_TYPE_MAP[f.field_type]?.label || f.field_type})</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="module_code" label="中台模块" rules={[{ required: true }]}>
            <Select placeholder="选择模块">
              {modules.map(m => (
                <Option key={m.code} value={m.code}>{m.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="module_field_key" label="模块字段Key" rules={[{ required: true }]}>
            <Select placeholder="选择模块字段">
              {(() => {
                const code = mappingForm.getFieldValue('module_code')
                const mod = modules.find(m => m.code === code)
                if (!mod || !mod.fields) return []
                return mod.fields.map(f => (
                  <Option key={f.key} value={f.key}>{f.label} ({f.key})</Option>
                ))
              })()}
            </Select>
          </Form.Item>
          <Form.Item name="transform_rule" label="转换规则" initialValue="direct">
            <Select>
              {Object.entries(TRANSFORM_RULE_MAP).map(([k, v]) => (
                <Option key={k} value={k}>{v}</Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
