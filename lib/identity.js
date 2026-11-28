/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（恶病质/营养不良 · 小营宝 CachexPal · CX-012）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（cachexia-main）。
 * `API_PREFIX` 必须为包名 slug（cachexia-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'cachexia-main'
export const PACKAGE_NAME = '@xyb-community/cachexia-workbench'
export const API_PREFIX = 'cachexia'
export const HOME_DIR = 'cachexia'
export const DB_FILE = 'cachexia_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7868
