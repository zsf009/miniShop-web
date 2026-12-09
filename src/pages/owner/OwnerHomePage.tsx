import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, DotLoading, ErrorBlock, Input, NavBar, Toast } from 'antd-mobile'
import { getMyStall, saveMyStall } from '../../services/stall'
import { ApiError, NetworkError } from '../../services/http'
import { clearSession } from '../../utils/session'
import type { Stall } from '../../types/stall'
import './OwnerHomePage.css'

/** 摊位名称和主营业务的长度上限，与后端一致（UTF-16 码元数，中文 1 字算 1） */
const MAX_LEN = 20

type LoadStatus = 'loading' | 'ready' | 'error'

interface FieldErrors {
  stallName?: string
  mainBusiness?: string
}

export default function OwnerHomePage() {
  const navigate = useNavigate()

  const [status, setStatus] = useState<LoadStatus>('loading')
  const [loadError, setLoadError] = useState('')
  const [stall, setStall] = useState<Stall | null>(null)
  const [stallName, setStallName] = useState('')
  const [mainBusiness, setMainBusiness] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)
  /** 自增触发重新加载，用于加载失败后的重试 */
  const [reloadKey, setReloadKey] = useState(0)

  const fillForm = useCallback((data: Stall | null) => {
    setStall(data)
    setStallName(data?.stallName ?? '')
    setMainBusiness(data?.mainBusiness ?? '')
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      setStatus('loading')
      try {
        const data = await getMyStall(controller.signal)
        if (controller.signal.aborted) return
        // data 为 null 是正常情况：摊位还没填写
        fillForm(data)
        setStatus('ready')
      } catch (error) {
        if (controller.signal.aborted) return
        // 加载失败不能显示成「摊位未填写」，否则老板会以为数据丢了
        setStatus('error')
        setLoadError(
          error instanceof NetworkError
            ? '网络或服务异常，请确认后端服务已启动'
            : error instanceof ApiError
              ? error.message
              : '加载失败',
        )
      }
    }

    void load()
    return () => controller.abort()
  }, [reloadKey, fillForm])

  const handleSave = async () => {
    const trimmedName = stallName.trim()
    const trimmedBusiness = mainBusiness.trim()

    // 两项都为空时两条提示同时显示，与登录页一致
    const errors: FieldErrors = {}
    if (trimmedName === '') errors.stallName = '请填写摊位名称'
    else if (trimmedName.length > MAX_LEN) {
      errors.stallName = `摊位名称不能超过 ${MAX_LEN} 个字`
    }
    if (trimmedBusiness === '') errors.mainBusiness = '请填写主营业务'
    else if (trimmedBusiness.length > MAX_LEN) {
      errors.mainBusiness = `主营业务不能超过 ${MAX_LEN} 个字`
    }
    setFieldErrors(errors)
    if (errors.stallName || errors.mainBusiness) return

    setSaving(true)
    try {
      const saved = await saveMyStall({
        stallName: trimmedName,
        mainBusiness: trimmedBusiness,
      })
      // 用接口返回的最新值回填，页面显示的就是库里的值
      fillForm(saved)
      Toast.show({ icon: 'success', content: '保存成功' })
    } catch (error) {
      // 保存失败保留已填内容，不清空输入框，不提示成功
      Toast.show({
        content:
          error instanceof NetworkError
            ? '网络或服务异常，内容已保留，请重试'
            : error instanceof ApiError
              ? error.message
              : '保存失败，请重试',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  return (
    <div className="owner-page">
      <NavBar
        className="owner-nav"
        back={null}
        right={
          <span className="owner-logout" onClick={handleLogout}>
            退出登录
          </span>
        }
      >
        我的摊位
      </NavBar>

      {status === 'loading' && (
        <div className="owner-loading">
          <DotLoading color="primary" />
          <span>加载中</span>
        </div>
      )}

      {status === 'error' && (
        <ErrorBlock status="default" title="加载失败" description={loadError}>
          <Button
            color="primary"
            size="small"
            onClick={() => setReloadKey(key => key + 1)}
          >
            重试
          </Button>
        </ErrorBlock>
      )}

      {status === 'ready' && (
        <div className="owner-card">
          {stall === null && (
            <p className="owner-guide">
              请先填写摊位名称和主营业务，填好后消费者才能看到你的摊位。
            </p>
          )}

          <div className="owner-field">
            <label className="owner-label">摊位名称</label>
            <Input
              placeholder="例如：老张煎饼"
              value={stallName}
              onChange={setStallName}
            />
            {fieldErrors.stallName && (
              <p className="owner-error">{fieldErrors.stallName}</p>
            )}
          </div>

          <div className="owner-field">
            <label className="owner-label">主营业务</label>
            <Input
              placeholder="例如：煎饼果子"
              value={mainBusiness}
              onChange={setMainBusiness}
            />
            {fieldErrors.mainBusiness && (
              <p className="owner-error">{fieldErrors.mainBusiness}</p>
            )}
          </div>

          <Button
            block
            color="primary"
            size="large"
            loading={saving}
            disabled={saving}
            onClick={() => {
              void handleSave()
            }}
          >
            保存
          </Button>

          {/* 摊位没填写就没有 id，详情页查不了，所以此时不给入口 */}
          {stall !== null && (
            <Button
              block
              color="primary"
              fill="outline"
              onClick={() => {
                navigate(`/stallDetails?stallId=${stall.id}`)
              }}
            >
              管理菜品
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
