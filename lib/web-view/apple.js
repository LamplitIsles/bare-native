const EventEmitter = require('bare-events')
const WebKit = require('bare-web-kit')

module.exports = class NativeWebView extends EventEmitter {
  constructor() {
    super()

    this._destroyed = false
    this._native = new WebKit.WebView()
    this._onmessage = (message) => this.emit('message', message)
    this._native.on('message', this._onmessage)
  }

  get native() {
    return this._native
  }

  loadURL(url) {
    this._native.loadRequest(url)
    return this
  }

  loadHTML(html) {
    this._native.loadHTMLString(html)
    return this
  }

  inspectable(enabled) {
    this._native.inspectable = enabled
    return this
  }

  postMessage(message) {
    this._native.postMessage(message)
    return this
  }

  openExternal(url) {
    this._native.openExternal(url)
    return this
  }

  destroy() {
    if (this._destroyed) return this

    this._destroyed = true
    this._native.off('message', this._onmessage)
    this._native.destroy()
    return this
  }

  [Symbol.for('bare.inspect')]() {
    return {
      __proto__: { constructor: NativeWebView }
    }
  }
}
