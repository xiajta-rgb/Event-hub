import { useEffect, useState } from 'react'
import { Table, Button, Tag, Space, Modal, App, Typography, Input, Popconfirm } from 'antd'
import { PlusOutlined, DeleteOutlined, ApiOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { getDataSources, deleteDataSource, testDataSource } from '../api'
import DataSourceFormModal from '../components/DataSourceFormModal'

const { Title } = Typography

export default function DataSourceList() {
  const { message } = App.useApp()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [formVisible, setFormVisible] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [search, setSearch] = useState('')

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getDataSources()
      setData(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleTest = async (id) => {
    try {
      const res = await testDataSource(id)
      if (res.data.success) message.success('连接成功')
      else message.error(res.data.message)
    } catch (e) {
      message.error('连接测试失败')
    }
  }

  const handleDelete = async (id) => {
    await deleteDataSource(id)
    message.success('删除成功')
    fetchData()
  }

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name', render: t => <span style={{ fontWeight: 500 }}>{t}</span> },
    { title: '类型', dataIndex: 'source_type', width: 80, render: v => <Tag>{v}</Tag> },
    { title: 'API地址', dataIndex: 'api_url', ellipsis: true, width: 260 },
    { title: '方法', dataIndex: 'api_method', width: 70 },
    { title: '认证', dataIndex: 'auth_type', width: 80 },
    { title: '只读', dataIndex: 'is_readonly', width: 60, render: v => v ? <Tag color="success">是</Tag> : <Tag color="error">否</Tag> },
    {
      title: '操作', key: 'action', width: 200,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<ApiOutlined />} onClick={() => handleTest(record.id)}>测试</Button>
          <Button type="link" size="small" onClick={() => { setEditItem(record); setFormVisible(true) }}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const filtered = data.filter(d => !search || d.name.includes(search))

  return (
    <div>
      <div className="page-header">
        <Title level={4} style={{ margin: 0 }}>数据源管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); setFormVisible(true) }}>新建数据源</Button>
      </div>
      <div className="search-bar">
        <Input placeholder="搜索数据源" prefix={<SearchOutlined />} value={search} onChange={e => setSearch(e.target.value)} style={{ width: 260 }} allowClear />
        <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
      </div>
      <div className="data-table">
        <Table rowKey="id" columns={columns} dataSource={filtered} loading={loading} pagination={{ pageSize: 15 }} />
      </div>
      <DataSourceFormModal
        visible={formVisible}
        item={editItem}
        onClose={() => { setFormVisible(false); setEditItem(null) }}
        onSuccess={fetchData}
      />
    </div>
  )
}
