import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Input, Selector } from 'antd-mobile'
import { login } from '../../services/auth'
import { ApiError, NetworkError } from '../../services/http'
import {
  writeSession,
  homePathOf,
  readLogoutReason,
  clearLogoutReason,
} from '../../utils/session'
import type { Role } from '../../types/auth'
import './LoginPage.css'

/**
 * 登录页。
 *
 * 本期账号由平台预设，不提供注册。可用账号（仅供开发和演示查阅，
 * 不渲染到页面上）：
 *
 *   boss1 / 123456  老板
 *   boss2 / 123456  老板
 *   boss3 / 123456  老板
 *   user1 / 123456  消费者
 *   user2 / 123456  消费者
 *
 * ⚠️ 固定账号密码意味着这套代码不能部署到任何可被外部访问的环境。
 * 真实上线前必须替换为正式账号体系（注册、密码加密存储、验证码等）。
 */

const ROLE_OPTIONS: { label: string; value: Role }[] = [
  // 消费者放前面并默认选中：消费者是绝大多数用户，不该让他们多点一步
  { label: '我是消费者', value: 'CUSTOMER' },
  { label: '我是老板', value: 'OWNER' },
]

interface FieldErrors {
  account?: string
  password?: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [role, setRole] = useState<Role>('CUSTOMER')
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  // token 失效被请求层踢回登录页时，直接把失效原因作为初始错误提示
  const [formError, setFormError] = useState(() => readLogoutReason() ?? '')
  const [submitting, setSubmitting] = useState(false)

  // 只清外部存储，不碰 state —— 避免在 effect 里同步 setState 触发级联渲染
  useEffect(() => {
    clearLogoutReason()
  }, [])

  /** 切换角色时清空账号、密码和所有错误提示，避免把老板账号留在消费者入口 */
  const handleRoleChange = (selected: Role[]) => {
    // Selector 允许点击已选项取消选中，这里保持必选
    if (selected.length === 0) return
    setRole(selected[0])
    setAccount('')
    setPassword('')
    setFieldErrors({})
    setFormError('')
  }

  const handleSubmit = async () => {
    // 本地校验：两项都空时两条提示同时显示，不发请求
    const errors: FieldErrors = {}
    if (account.trim() === '') errors.account = '请输入账号'
    if (password === '') errors.password = '请输入密码'
    setFieldErrors(errors)
    setFormError('')
    if (errors.account || errors.password) return

    setSubmitting(true)
    try {
      // 账号去首尾空格在 service 层统一处理，密码原样传
      const session = await login({ account, password, role })
      writeSession(session)
      navigate(homePathOf(session.role), { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        // 后端文案可直接展示。不按文案区分「密码错」和「角色选错」——
        // 两者都是 code=400，靠文本匹配会在后端改文案时静默失效
        setFormError(error.message)
        setPassword('')
      } else if (error instanceof NetworkError) {
        // 绝不能提示「账号或密码错误」，那会让用户以为是自己填错了
        setFormError('网络或服务异常，请确认后端服务已启动后重试')
      } else {
        setFormError('登录失败，请重试')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <h1 className="login-title">miniShop</h1>
        <p className="login-subtitle">移动摊贩平台</p>
      </header>

      <div className="login-card">
        <Selector
          className="login-role"
          columns={2}
          options={ROLE_OPTIONS}
          value={[role]}
          onChange={handleRoleChange}
        />

        <div className="login-field">
          <Input
            placeholder="请输入账号"
            value={account}
            clearable
            onChange={setAccount}
          />
          {fieldErrors.account && <p className="login-error">{fieldErrors.account}</p>}
        </div>

        <div className="login-field">
          <Input
            placeholder="请输入密码"
            type="password"
            value={password}
            onChange={setPassword}
          />
          {fieldErrors.password && <p className="login-error">{fieldErrors.password}</p>}
        </div>

        {formError && <p className="login-error login-form-error">{formError}</p>}

        <Button
          block
          color="primary"
          size="large"
          loading={submitting}
          disabled={submitting}
          onClick={() => {
            void handleSubmit()
          }}
        >
          登录
        </Button>
      </div>
    </div>
  )
}
