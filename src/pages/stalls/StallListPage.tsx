import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, DotLoading, Empty, ErrorBlock, List, NavBar } from 'antd-mobile'
import { getStallList } from '../../services/stall'
import { ApiError, NetworkError } from '../../services/http'
import { clearSession } from '../../utils/session'
import type { Stall } from '../../types/stall'
import './StallListPage.css'

type LoadStatus = 'loading' | 'ready' | 'error'

export default function StallListPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [stalls, setStalls] = useState<Stall[]>([])
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      setStatus('loading')
      try {
        // 后端已按更新时间倒序返回，前端不再排序
        const list = await getStallList(controller.signal)
        if (controller.signal.aborted) return
        setStalls(list)
        setStatus('ready')
      } catch (error) {
        if (controller.signal.aborted) return
        // 加载失败绝不降级成空态：显示「暂无摊位」会让人误判平台没有商家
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
  }, [reloadKey])

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }
  /**
   * 进店铺详情。
   * 必须带上 stallId —— 详情页按它查数据，缺了直接进错误态。
   * 用 push 而不是 replace：replace 会吃掉列表这一条历史，详情页按返回键回不到列表。
   */
  const handleStallDetails = (stall: Stall) => {
    navigate(`/stallDetails?stallId=${stall.id}`)
  }

  return (
    <div className="stalls-page">
      <NavBar
        className="stalls-nav"
        back={null}
        right={
          <span className="stalls-logout" onClick={handleLogout}>
            退出登录
          </span>
        }
      >
        选择摊位
      </NavBar>

      {status === 'loading' && (
        <div className="stalls-loading">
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

      {status === 'ready' && stalls.length === 0 && (
        <Empty
          className="stalls-empty"
          description="暂无摊位，等老板们上线吧。还没有老板填写摊位信息。"
        />
      )}

      {status === 'ready' && stalls.length > 0 && (
        <div className="stalls-list">
          <List>
            {stalls.map(stall => (
              <List.Item
                key={stall.id}
                clickable
                onClick={() => handleStallDetails(stall)}
              >
                <div className="stalls-name">{stall.stallName}</div>
                <div className="stalls-business">{stall.mainBusiness}</div>
              </List.Item>
            ))}
          </List>
        </div>
      )}
    </div>
  )
}
