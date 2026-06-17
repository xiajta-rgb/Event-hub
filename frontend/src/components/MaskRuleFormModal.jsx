import { Form, Modal, Input, Select } from 'antd'
import { createMaskRule } from '../api'

const { Option } = Select

export default function MaskRuleFormModal({ visible, onClose, onSuccess }) {
  const [form] = Form.useForm()

  const handleSubmit = async () => {
    const values = await form.validateFields()
    await createMaskRule(values)
    onSuccess()
    onClose()
  }

  return (
    <Modal
      title="新建脱敏规则"
      open={visible}
      onCancel={onClose}
      onOk={handleSubmit}
      width={500}
      className="glass-modal"
    >
      <Form form={form} layout="vertical" initialValues={{ mask_type: 'custom', mask_strategy: 'partial' }}>
        <Form.Item name="name" label="规则名称" rules={[{ required: true }]}>
          <Input placeholder="如：客户手机号脱敏" />
        </Form.Item>
        <Form.Item name="field_pattern" label="匹配字段名 (正则)">
          <Input placeholder="phone|mobile|tel" />
        </Form.Item>
        <Form.Item name="mask_type" label="脱敏类型">
          <Select>
            <Option value="phone">手机号</Option>
            <Option value="email">邮箱</Option>
            <Option value="idcard">身份证</Option>
            <Option value="name">姓名</Option>
            <Option value="address">地址</Option>
            <Option value="full">全遮盖</Option>
            <Option value="hash">哈希</Option>
            <Option value="custom">自定义</Option>
          </Select>
        </Form.Item>
        <Form.Item name="mask_strategy" label="脱敏策略">
          <Select>
            <Option value="partial">部分遮盖</Option>
            <Option value="full">完全遮盖</Option>
            <Option value="hash">哈希替换</Option>
          </Select>
        </Form.Item>
        <Form.Item name="custom_pattern" label="自定义替换模式">
          <Input placeholder="如：***" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
