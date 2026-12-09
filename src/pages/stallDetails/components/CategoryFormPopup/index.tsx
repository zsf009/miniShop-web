import { useState } from 'react'
import { Button, Input, Popup, Toast } from 'antd-mobile'
import { createCategory } from '../../../../services/product'
import { ApiError, NetworkError } from '../../../../services/http'
import type { ProductCategorySummary } from '../../../../types/product'
import './index.less'

export interface CategoryFormPopupProps {
  visible: boolean
  onClose: () => void
  /** 新增成功后把后端返回的分组交给页面插入列表 */
  onCreated: (category: ProductCategorySummary) => void
}

/** 分组名称长度上限，与后端一致（UTF-16 码元数，中文一个字算 1） */
const MAX_NAME_LEN = 10

/**
 * 新增分组弹层。
 *
 * 表单 state 由本组件持有，Popup 的 destroyOnClose 会在关闭时卸载内容，
 * state 随之丢弃，不需要手写清空逻辑。
 */
export default function CategoryFormPopup({
  visible,
  onClose,
  onCreated,
}: CategoryFormPopupProps) {
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async () => {
    const trimmed = name.trim()
    if (trimmed === '') {
      setNameError('请填写分组名称')
      return
    }
    if (trimmed.length > MAX_NAME_LEN) {
      setNameError(`分组名称不能超过 ${MAX_NAME_LEN} 个字`)
      return
    }
    setNameError('')

    setSaving(true)
    try {
      const created = await createCategory({ name: trimmed })
      Toast.show({ icon: 'success', content: '分组已添加' })
      onCreated(created)
      // 关闭后 destroyOnClose 会卸载本组件，这里不再 setSaving —— 对已卸载的
      // 组件 setState 是无效操作
      onClose()
    } catch (error) {
      // 失败不关闭、不清空，用户可以直接改后重试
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
      visible={visible}
      position="bottom"
      destroyOnClose
      // 提交期间不许点遮罩关闭：请求在途时卸载组件，成功回调会落空，表现为
      // 「加了却没出现在列表里」
      closeOnMaskClick={!saving}
      onMaskClick={onClose}
    >
      <div className="category-form-popup">
        <h2 className="category-form-popup-title">添加分组</h2>

        <div className="category-form-popup-field">
          <label className="category-form-popup-label">分组名称</label>
          <Input placeholder="例如：主食" value={name} onChange={setName} />
          {nameError && <p className="category-form-popup-error">{nameError}</p>}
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
