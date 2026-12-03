import { Navigate } from 'react-router'
import { readSession, homePathOf } from '../utils/session'

/** 兜底路由：按登录态把未知路径导向对应首页或登录页 */
export default function RootRedirect() {
  const session = readSession()

  return <Navigate to={session ? homePathOf(session.role) : '/login'} replace />
}
