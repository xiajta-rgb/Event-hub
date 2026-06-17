import { useEffect, useState } from 'react'
import { Table, Button, Tag, Space, Popconfirm, App, Typography } from 'antd'
import { PlusOutlined, DeleteOutlined, SafetyOutlined } from '@ant-design/icons'
import { getMaskRules, deleteMaskRule } from '../api'
import MaskRuleFormModal from '../components/MaskRuleFormModal'

const { Title } = Typography

export default function MaskRuleList() {
  const { message } = App.useApp()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [formVisible, setFormVisible] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getMaskRules()
      setData(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleDelete = async (id) => {
    await deleteMaskRule(id)
    message.success('删除成功')
    fetchData()
  }

  const typeMap = { phone: '手机号', email: '邮箱', idcard: '身份证', name: '姓名', address: '地址', custom: '自定义', full: '全遮盖', hash: '哈希' }

  const columns = [
    { title: '规则名称', dataIndex: 'name', render: t => <span style={{ fontWeight: 500 }}>{t}</span> },
    { title: '匹配字段', dataIndex: 'field_pattern', ellipsis: true },
    { title: '脱敏类型', dataIndex: 'mask_type', width: 100, render: v => <Tag color="blue">{typeMap[v] || v}</Tag> },
    { title: '策略', dataIndex: 'mask_strategy', width: 80 },
    { title: '内置', dataIndex: 'is_builtin', width: 60, render: v => v ? <Tag color="purple">是</Tag> : <Tag>否</Tag> },
    {
      title: '操作', key: 'action', width: 100,
      render: (_, record) => record.is_builtin ? null : (
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
          <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
        </Popconfirm>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <Title level={4} style={{ margin: 0 }}>脱敏规则</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setFormVisible(true)}>新建规则</Button>
      </div>
      <div className="data-table">
        <Table rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={{ pageSize: 15 }} />
      </div>
      <MaskRuleFormModal
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        onSuccess={fetchData}
      />
    </div>
  )
}
