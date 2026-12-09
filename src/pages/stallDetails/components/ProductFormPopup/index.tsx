import { useState } from 'react'
import { Button, Input, Popup, Switch, Toast } from 'antd-mobile'
import { createProduct } from '../../../../services/product'
import { ApiError, NetworkError } from '../../../../services/http'
import type { Product, ProductCategorySummary } from '../../../../types/product'
import './index.less'

export interface ProductFormPopupProps {
  /** 非 null 即展开，同时就是目标分组。null 表示关闭 */
  target: ProductCategorySummary | null
  onClose: () => void
  /** 新增成功后把后端返回的菜品交给页面插入对应分组 */
  onCreated: (product: Product) => void
}

/** 菜品名称长度上限，与后端一致（UTF-16 码元数，中文一个字算 1） */
const MAX_NAME_LEN = 20

/**
 * 价格格式：整数部分 0~9999，小数部分最多两位。
 * 用正则校验字符串而不是 parseFloat 比较大小 —— 转浮点会把 "0.005" 判成合法后
 * 再被后端拒绝，也与「前端不碰浮点」的约定冲突。
 */
const PRICE_PATTERN = /^(0|[1-9]\d{0,3})(\.\d{1,2})?$/

/**
 * 上面的正则会放行 "0"、"0.0"、"0.00"，而最低价是 0.01，所以再要求字符串里
 * 存在一位非零数字。判定只看字符，不转数值。
 */
const isValidPrice = (value: string) => PRICE_PATTERN.test(value) && /[1-9]/.test(value)

interface FieldErrors {
  name?: string
  price?: string
}

/** 新增菜品弹层。表单 state 由本组件持有，destroyOnClose 卸载时自然重置 */
export default function ProductFormPopup({
  target,
  onClose,
  onCreated,
}: ProductFormPopupProps) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [available, setAvailable] = useState(true)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)

  const handleSubmit = async () => {
    // 弹层展开时 target 一定非 null，这层判断是为了把类型收窄
    if (target === null) return

    const trimmedName = name.trim()
    const trimmedPrice = price.trim()

    // 多个字段同时不合法时多条提示一起显示，与登录页、老板主页一致
    const errors: FieldErrors = {}
    if (trimmedName === '') errors.name = '请填写菜品名称'
    else if (trimmedName.length > MAX_NAME_LEN) {
      errors.name = `菜品名称不能超过 ${MAX_NAME_LEN} 个字`
    }
    if (!isValidPrice(trimmedPrice)) {
      errors.price = '请输入 0.01 ~ 9999.99 之间的价格，最多两位小数'
    }
    setFieldErrors(errors)
    if (errors.name || errors.price) return

    setSaving(true)
    try {
      const created = await createProduct({
        categoryId: target.id,
        name: trimmedName,
        price: trimmedPrice,
        available,
      })
      Toast.show({ icon: 'success', content: '菜品已添加' })
      onCreated(created)
      onClose()
    } catch (error) {
      Toast.show({
        content:
          error instanceof NetworkError
            ? '网络或服务异常，内容已保留，请重试'
            : error instanceof ApiError
              ? error.message
              : '保存失败，请重试',
      })
      setSaving(false)
    }
  }

  return (
    <Popup
      visible={target !== null}
      position="bottom"
      destroyOnClose
      closeOnMaskClick={!saving}
      onMaskClick={onClose}
    >
      <div className="product-form-popup">
        <h2 className="product-form-popup-title">添加菜品</h2>
        {target !== null && (
          <p className="product-form-popup-sub">分组：{target.name}</p>
        )}

        <div className="product-form-popup-field">
          <label className="product-form-popup-label">菜品名称</label>
          <Input placeholder="例如：鸡蛋灌饼" value={name} onChange={setName} />
          {fieldErrors.name && (
            <p className="product-form-popup-error">{fieldErrors.name}</p>
          )}
        </div>

        <div className="product-form-popup-field">
          <label className="product-form-popup-label">价格</label>
          {/* inputMode 唤起数字键盘。不用 Stepper：小数步长控制困难 */}
          <Input
            placeholder="例如：8.00"
            inputMode="decimal"
            value={price}
            onChange={setPrice}
          />
          {fieldErrors.price && (
            <p className="product-form-popup-error">{fieldErrors.price}</p>
          )}
        </div>

        <div className="product-form-popup-switch">
          <span className="product-form-popup-label">是否可售</span>
          <Switch checked={available} onChange={setAvailable} />
        </div>

        <Button
          block
          color="primary"
          size="large"
          loading={saving}
          disabled={saving}
          onClick={() => {
            void handleSubmit()
          }}
        >
          保存
        </Button>
      </div>
    </Popup>
  )
}
