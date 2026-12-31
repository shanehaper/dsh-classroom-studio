/* DSH课堂活动工作台 — client half.
 * 单文件 client-modules bundle：由 client-parts/*.js 依序拼接而成（build-client.ps1）。
 * 业务数据在 Host 的 dshHomePath('classroom-activity-studio')，通过 /api/classroom-activity/* 读写。
 * 模型调用全部在 Host 完成；本文件不包含任何密钥。
 */
window.__ModuleLoader__.load({
  id: 'dsh-classroom-studio',
  factory: (require) => {
    var React = require('react')
    var h = React.createElement

    var API = '/api/classroom-activity'
    var STATE_API = API + '/state'
    var WRITE_API = API + '/state/write'
