import { Navigate } from 'react-router'
import type { ReactNode } from 'react'
import type { Role } from '../types/auth'
import { readSession, homePathOf } from '../utils/session'

interface RequireRoleProps {
  /** 允许进入的角色 */
  role: Role
  children: ReactNode
}

/**
 * 角色守卫。
 * 未登录 → /login；角色不匹配 → 跳回该账号自己的首页。
 * 一律用 replace，避免退出登录后用后退键回到首页内容。
 */
export default function RequireRole({ role, children }: RequireRoleProps) {
  const session = readSession()

  if (!session) {
    return <Navigate to="/login" replace />
  }
  if (session.role !== role) {
    return <Navigate to={homePathOf(session.role)} replace />
  }
  return <>{children}</>
}
