import { useEffect } from 'react'
import { App } from 'antd'
import { bindMessage, bindModal, bindNotification } from '../utils/messageHolder'

/**
 * 必须在 <App> 内使用：把 App.useApp() 的 message/modal/notification 实例
 * 注入到 messageHolder 全局对象，供 axios 拦截器等非组件层代码使用。
 */
export default function MessageBridge() {
  const { message, modal, notification } = App.useApp()

  useEffect(() => {
    bindMessage(message)
    bindModal(modal)
    bindNotification(notification)
  }, [message, modal, notification])

  return null
}
