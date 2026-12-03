/**
 * 后端统一响应结构，对应 com.example.demo.common.Result。
 * 注意：后端异常时 HTTP 状态码仍为 200，成败只能由 code 判断。
 *
 * code 语义（权威来源：01-doc/02-developer/MS-1/MS-1 miniShop-后端改动汇总与待配合事项.md 3.1 节）：
 *
 * | code | 含义 |
 * |------|------|
 * | 200  | 成功 |
 * | 400  | 入参不合法（业务校验失败；路径/查询参数类型转换失败） |
 * | 404  | 资源不存在**或接口路径不存在**（账号不存在；路径无匹配 handler），两者靠 message 区分 |
 * | 405  | 请求方法不支持（方法与路由不匹配） |
 * | 500  | 系统内部错误（未捕获异常兜底） |
 *
 * message 可直接展示给用户，不要在前端二次改写。
 */
export interface Result<T> {
  code: number
  message: string
  data: T
}
