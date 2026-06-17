import { useEffect, useState } from 'react'
import { Table, Button, Tag, Space, Popconfirm, App, Typography, Input } from 'antd'
import { PlusOutlined, DeleteOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons'
import { getTemplates, deleteTemplate } from '../api'
import TemplateFormModal from '../components/TemplateFormModal'

const { Title } = Typography

export default function TemplateList() {
  const { message } = App.useApp()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [formVisible, setFormVisible] = useState(false)
  const [editItem, setEditItem] = useState(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getTemplates()
      setData(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleDelete = async (id) => {
    await deleteTemplate(id)
    message.success('删除成功')
    fetchData()
  }

  const typeMap = { interactive: '卡片消息', text: '文本消息', rich_text: '富文本' }

  const columns = [
    { title: '模板名称', dataIndex: 'name', render: t => <span style={{ fontWeight: 500 }}>{t}</span> },
    { title: '类型', dataIndex: 'template_type', width: 100, render: v => <Tag color="blue">{typeMap[v] || v}</Tag> },
    { title: '变量', dataIndex: 'variables', width: 200, render: v => (v || []).map(x => <Tag key={x} size="small">{`{{${x}}}`}</Tag>) },
    { title: '描述', dataIndex: 'description', ellipsis: true },
    {
      title: '操作', key: 'action', width: 160,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => { setEditItem(record); setFormVisible(true) }}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <Title level={4} style={{ margin: 0 }}>消息模板</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); setFormVisible(true) }}>新建模板</Button>
      </div>
      <div className="data-table">
        <Table rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={{ pageSize: 15 }} />
      </div>
      <TemplateFormModal
        visible={formVisible}
        item={editItem}
        onClose={() => { setFormVisible(false); setEditItem(null) }}
        onSuccess={fetchData}
      />
    </div>
  )
}
