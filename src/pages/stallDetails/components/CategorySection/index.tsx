import { Button, List } from 'antd-mobile'
import ProductItem from '../ProductItem'
import type { ProductCategory } from '../../../../types/product'
import './index.less'

export interface CategorySectionProps {
  category: ProductCategory
  /** 是否显示「添加菜品」入口，由页面按「是否本人摊位」判定后传入 */
  canEdit: boolean
  /** 点「添加菜品」时回传本分组，由页面决定打开哪个弹层 */
  onAddProduct: (category: ProductCategory) => void
}

/** 单个菜品分组：分组标题 + 其下菜品列表，老板本人多一个「添加菜品」入口 */
export default function CategorySection({
  category,
  canEdit,
  onAddProduct,
}: CategorySectionProps) {
  return (
    <section className="category-section">
      <div className="category-section-header">
        <h2 className="category-section-name">{category.name}</h2>
        {canEdit && (
          <Button
            size="mini"
            color="primary"
            fill="none"
            onClick={() => {
              onAddProduct(category)
            }}
          >
            添加菜品
          </Button>
        )}
      </div>

      {category.products.length === 0 ? (
        <p className="category-section-blank">该分组还没有菜品</p>
      ) : (
        <List>
          {category.products.map(product => (
            <ProductItem key={product.id} product={product} />
          ))}
        </List>
      )}
    </section>
  )
}
