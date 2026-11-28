/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（肿瘤溶解综合征 · 小溶护宝 TlsPal · CX-014A）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（tls-main）。
 * `API_PREFIX` 必须为包名 slug（tls-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'tls-main'
export const PACKAGE_NAME = '@xyb-community/tls-workbench'
export const API_PREFIX = 'tls'
export const HOME_DIR = 'tls'
export const DB_FILE = 'tls_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7864
