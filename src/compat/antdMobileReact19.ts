import { unstableSetRender } from 'antd-mobile'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'

/**
 * antd-mobile v5 + React 19 兼容层。
 *
 * 问题：antd-mobile 5.x 的命令式组件（Toast / Dialog / Modal / ActionSheet 等）通过
 * `renderToBody` 挂载到 document.body，默认渲染实现走 rc-util 的 ReactDOM.render，
 * 而该 API 在 React 19 已被移除。结果是组件不渲染，只在控制台打印
 * 「[Compatible] antd-mobile v5 support React is 16 ~ 18」。
 *
 * 方案：用官方逃生舱 `unstableSetRender` 注入基于 createRoot 的渲染实现。
 * 同一 container 复用同一个 Root，卸载前让出一个微任务，避免在 React 渲染过程中同步
 * unmount 触发警告。
 *
 * 副作用模块，必须在 main.tsx 中、任何命令式调用之前引入。
 *
 * 移除条件：antd-mobile 发布原生支持 React 19 的版本后删掉本文件（`unstableSetRender`
 * 被官方标记为 deprecated，下个大版本会移除）。
 */

const roots = new WeakMap<Element | DocumentFragment, Root>()

unstableSetRender((node, container) => {
  let root = roots.get(container)
  if (!root) {
    root = createRoot(container)
    roots.set(container, root)
  }
  const currentRoot = root
  currentRoot.render(node)

  return async () => {
    await Promise.resolve()
    currentRoot.unmount()
    roots.delete(container)
  }
})
