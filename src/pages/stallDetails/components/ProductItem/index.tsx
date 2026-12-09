import { List, Tag } from 'antd-mobile'
import type { Product } from '../../../../types/product'
import './index.less'

export interface ProductItemProps {
  product: Product
}

/**
 * 单条菜品：名称 + 价格。
 *
 * 售完的菜品不隐藏 —— 消费者需要知道这家有这道菜只是今天卖完了，隐藏会让人
 * 以为店里从来没有。改为名称加删除线 + 「售完」标记。
 *
 * 价格原样输出不做 toFixed：后端已保证是两位小数字符串，toFixed 会先把它转成
 * 浮点数。
 */
export default function ProductItem({ product }: ProductItemProps) {
  return (
    <List.Item
      className="product-item"
      extra={<span className="product-item-price">¥{product.price}</span>}
    >
      <span
        className={
          product.available
            ? 'product-item-name'
            : 'product-item-name product-item-name-sold-out'
        }
      >
        {product.name}
      </span>
      {!product.available && (
        <Tag className="product-item-tag" color="default">
          售完
        </Tag>
      )}
    </List.Item>
  )
}
