const EventEmitter = require('bare-events')
const WinUI = require('bare-win-ui')

module.exports = class NativeWebView extends EventEmitter {
  constructor() {
    super()

    this._destroyed = false
    this._native = new WinUI.WebView()
    this._onmessage = (message) => {
      if (!this._destroyed) this.emit('message', message)
    }
    this._native.on('message', this._onmessage)
  }

  loadURL(url) {
    this._enqueue('navigate', url)
    return this
  }

  loadHTML(html) {
    this._enqueue('navigateToString', html)
    return this
  }

  inspectable(enabled) {
    return this
  }

  postMessage(message) {
    this._enqueue('postMessage', message)
    return this
  }

  openExternal(url) {
    if (!this._destroyed) this._native.openExternal(url)
    return this
  }

  destroy() {
    if (this._destroyed) return this

    this._destroyed = true
    this._native.off('message', this._onmessage)
    this._native.destroy()
    this.removeAllListeners()
    return this
  }

  _enqueue(method, value) {
    if (this._destroyed) return

    const result = this._native[method](value)
    if (result !== undefined && typeof result.then === 'function') {
      result.catch(() => {})
    }
  }

  [Symbol.for('bare.inspect')]() {
    return {
      __proto__: { constructor: NativeWebView }
    }
  }
}
