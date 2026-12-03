# miniShop-web

miniShop 移动端 H5 前端。配套后端仓库：`../minShop`（Spring Boot 4 + Java 17，本地跑在 8080）。

## 技术栈

| 项 | 版本 |
|----|------|
| Vite | 8.x |
| React | 19.x |
| TypeScript | 6.x |
| antd-mobile | 5.43.x |
| react-router | 7.18.x |

包管理器用 **yarn 1**，不要混用 npm。

## 启动

```bash
yarn install
yarn dev        # 开发服务器，/api 已代理到 localhost:8080
yarn build      # tsc -b && vite build
yarn lint
```

联调需要后端先在本机 8080 启动。后端没起时接口请求会抛 `NetworkError`。

## 目录结构

```
src/
├── compat/     第三方库兼容层（见下方「注意」）
├── services/   请求层与接口函数（http.ts 统一解包后端 Result）
├── styles/     主题变量（theme.css）
├── types/      与后端 DTO 对应的类型
├── App.tsx     【临时】主题预览页，首个业务需求落地时替换
└── main.tsx    入口
```

## 注意

**`src/compat/antdMobileReact19.ts` 不能删。** antd-mobile 5 的命令式组件（Toast / Dialog / Modal / ActionSheet）在 React 19 下会静默失效 —— 不报错、不崩溃，就是不显示。该文件用官方 `unstableSetRender` 注入 `createRoot` 修复，必须在 `main.tsx` 最前引入。详见文件内注释。

**接口以后端为准。** 所有请求走 `src/services/`，组件内不直接 `fetch`；代码里不要出现 `http://localhost:8080`，开发期走 Vite 代理。

**主题色改动看 `src/styles/theme.css`。** 色阶的对比度数值都是 WCAG 实测值，改色时注意交互元素需达 4.5:1。

详细架构约定见工作空间文档：`../shopAngent/01-doc/00-ai-rules/core/miniShop-前端架构与编码规范约束.md`
