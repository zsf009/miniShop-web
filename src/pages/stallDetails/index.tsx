import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button, DotLoading, Empty, ErrorBlock, NavBar } from 'antd-mobile'
import CategorySection from './components/CategorySection'
import CategoryFormPopup from './components/CategoryFormPopup'
import ProductFormPopup from './components/ProductFormPopup'
import { getStallDetails } from '../../services/stall'
import { ApiError, NetworkError } from '../../services/http'
import { readSession } from '../../utils/session'
import type {
  Product,
  ProductCategory,
  ProductCategorySummary,
  StallDetails,
} from '../../types/product'
import './index.less'

type LoadStatus = 'loading' | 'ready' | 'error'

/**
 * 店铺详情页，一页两态。
 *
 * 任意已登录角色都能进（路由守卫是 RequireLogin），编辑能力按「是否本人摊位」
 * 判定：摊位的老板本人可以新增分组和菜品，消费者和其他老板只读。
 *
 * 摊位由查询参数 stallId 指定，入口页（摊位列表 / 老板主页）负责传。
 */
export default function StallDetailsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const stallIdParam = searchParams.get('stallId')

  const [status, setStatus] = useState<LoadStatus>('loading')
  const [details, setDetails] = useState<StallDetails | null>(null)
  const [loadError, setLoadError] = useState('')
  /** 自增触发重新加载，用于加载失败后的重试 */
  const [reloadKey, setReloadKey] = useState(0)
  const [categoryPopupVisible, setCategoryPopupVisible] = useState(false)
  /** 非 null 即打开新增菜品弹层，同时携带目标分组 */
  const [productPopupTarget, setProductPopupTarget] =
    useState<ProductCategorySummary | null>(null)

  /**
   * stallId 的合法性是 URL 的纯派生值，不进 state —— 在 effect 里 setState 会
   * 触发级联渲染（react-hooks/set-state-in-effect）。
   * Number(null) 和 Number('') 都是 0、Number('abc') 是 NaN，三者都被挡住。
   */
  const parsedStallId = Number(stallIdParam)
  const stallId =
    stallIdParam !== null && Number.isInteger(parsedStallId) && parsedStallId > 0
      ? parsedStallId
      : null
  const paramError = stallId === null ? '缺少摊位参数，请从摊位列表重新进入' : ''

  useEffect(() => {
    // 参数非法时不发请求，错误提示由 paramError 直接渲染
    if (stallId === null) return

    const controller = new AbortController()

    const load = async () => {
      setStatus('loading')
      try {
        const data = await getStallDetails(stallId, controller.signal)
        if (controller.signal.aborted) return
        setDetails(data)
        setStatus('ready')
      } catch (error) {
        if (controller.signal.aborted) return
        // 加载失败绝不降级成「暂无菜品」，那会让老板以为自己的菜品丢了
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
  }, [stallId, reloadKey])

  const session = readSession()

  /**
   * 编辑权限：必须同时是老板角色、且是这个摊位的主人。
   *
   * 只看 role === 'OWNER' 是错的 —— 那样老板 A 打开老板 B 的摊位也会看到新增
   * 按钮，点下去后端按 token 把菜品加到 A 自己的摊位上，表现为「加了却不出现」。
   *
   * details !== null 放在最前：加载中和错误态时 details 为 null。
   *
   * ⚠️ 这里只决定按钮显隐，不是权限控制。绕过前端直接发请求是必然做得到的，
   * 「只能改自己摊位」必须由后端按 token 校验。
   */
  const canEdit =
    details !== null &&
    session !== null &&
    session.role === 'OWNER' &&
    session.accountId === details.stall.ownerId

  /** 新增成功后本地插入，不重新拉全量详情：接口已返回最新值，省一次请求也免闪烁 */
  const handleCategoryCreated = (category: ProductCategorySummary) => {
    setDetails(prev =>
      prev === null
        ? prev
        : { ...prev, categories: [...prev.categories, { ...category, products: [] }] },
    )
  }

  const handleProductCreated = (product: Product) => {
    setDetails(prev =>
      prev === null
        ? prev
        : {
            ...prev,
            categories: prev.categories.map(category =>
              category.id === product.categoryId
                ? { ...category, products: [...category.products, product] }
                : category,
            ),
          },
    )
  }

  const handleAddProduct = (category: ProductCategory) => {
    setProductPopupTarget(category)
  }

  // 参数非法时不会发请求，status 会一直停在 loading，所以三个分支都要先看 paramError
  const showLoading = paramError === '' && status === 'loading'
  const showError = paramError !== '' || status === 'error'
  const showContent = paramError === '' && status === 'ready' && details !== null

  return (
    <div className="stall-details-page">
      <NavBar
        className="stall-details-nav"
        back="返回"
        onBack={() => navigate(-1)}
      >
        {showContent && details !== null ? details.stall.stallName : '小店详情'}
      </NavBar>

      {showLoading && (
        <div className="stall-details-loading">
          <DotLoading color="primary" />
          <span>加载中</span>
        </div>
      )}

      {showError && (
        <ErrorBlock
          status="default"
          title="加载失败"
          description={paramError !== '' ? paramError : loadError}
        >
          {/* URL 里的参数错了重试也是同样结果，只在请求失败时给重试 */}
          {paramError === '' && (
            <Button
              color="primary"
              size="small"
              onClick={() => setReloadKey(key => key + 1)}
            >
              重试
            </Button>
          )}
        </ErrorBlock>
      )}

      {showContent && details !== null && (
        <>
          <div className="stall-details-card">
            <h1 className="stall-details-name">{details.stall.stallName}</h1>
            <p className="stall-details-business">{details.stall.mainBusiness}</p>
          </div>

          {details.categories.length === 0 ? (
            <Empty
              className="stall-details-empty"
              description={
                canEdit ? '还没有菜品，先添加一个分组吧' : '老板还没上架菜品'
              }
            />
          ) : (
            details.categories.map(category => (
              <CategorySection
                key={category.id}
                category={category}
                canEdit={canEdit}
                onAddProduct={handleAddProduct}
              />
            ))
          )}

          {canEdit && (
            <div className="stall-details-actions">
              <Button
                block
                color="primary"
                fill="outline"
                onClick={() => setCategoryPopupVisible(true)}
              >
                添加分组
              </Button>
            </div>
          )}
        </>
      )}

      <CategoryFormPopup
        visible={categoryPopupVisible}
        onClose={() => setCategoryPopupVisible(false)}
        onCreated={handleCategoryCreated}
      />
      <ProductFormPopup
        target={productPopupTarget}
        onClose={() => setProductPopupTarget(null)}
        onCreated={handleProductCreated}
      />
    </div>
  )
}
