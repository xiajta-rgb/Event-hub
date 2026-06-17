/**
 * 全局 message/modal 持有器
 *
 * 背景：antd v5 的静态方法 message.xxx / Modal.xxx 无法消费 ConfigProvider 上下文，
 *       会触发 "Static function can not consume context" 警告。
 *
 * 解决方案：在 App.useApp() 内将 message/modal 实例挂到本模块导出的 holder 上，
 *          让 axios 拦截器、非组件层代码通过 holder 间接调用。
 */
export const messageHolder = {
  message: null,
  modal: null,
  notification: null,
}

export function bindMessage(msg) {
  messageHolder.message = msg
}
export function bindModal(m) {
  messageHolder.modal = m
}
export function bindNotification(n) {
  messageHolder.notification = n
}
