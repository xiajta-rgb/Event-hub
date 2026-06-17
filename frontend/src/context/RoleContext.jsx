import { createContext, useContext, useState, useEffect, useMemo } from 'react'

/**
 * 角色权限上下文
 * - admin: 管理员，可访问所有功能
 * - user: 普通用户，仅可访问 控制台 / Bot列表 / 消息模板
 *
 * 敏感路由（普通用户不可见）：
 *   /datasources  数据源（含连接配置/凭证）
 *   /bitable      后台数据（含 app_token 等配置）
 *   /mask-policies 脱敏策略库（含脱敏规则细节）
 *   /logs         运行日志（含原始数据快照/错误详情）
 */

export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
}

export const ROLE_LABELS = {
  [ROLES.ADMIN]: '管理员',
  [ROLES.USER]: '普通用户',
}

// 普通用户禁止访问的路由
export const RESTRICTED_ROUTES = ['/datasources', '/bitable', '/mask-policies', '/logs']

const STORAGE_KEY = 'app_user_role'

const RoleContext = createContext(null)

export function RoleProvider({ children }) {
  const [role, setRole] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || ROLES.ADMIN
    } catch {
      return ROLES.ADMIN
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, role)
    } catch {
      // ignore
    }
  }, [role])

  const value = useMemo(() => {
    const isAdmin = role === ROLES.ADMIN
    return {
      role,
      isAdmin,
      isUser: role === ROLES.USER,
      setRole,
      switchToAdmin: () => setRole(ROLES.ADMIN),
      switchToUser: () => setRole(ROLES.USER),
      toggleRole: () => setRole((r) => (r === ROLES.ADMIN ? ROLES.USER : ROLES.ADMIN)),
      // 权限判断工具
      canAccess: (path) => {
        if (isAdmin) return true
        return !RESTRICTED_ROUTES.some((r) => path === r || path.startsWith(r + '/'))
      },
    }
  }, [role])

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>
}

export function useRole() {
  const ctx = useContext(RoleContext)
  if (!ctx) {
    throw new Error('useRole 必须在 RoleProvider 内使用')
  }
  return ctx
}
