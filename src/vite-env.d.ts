/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 接口基地址；开发期留空走 Vite 代理，生产非同域时在 .env 中指定 */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
