const EventEmitter = require('bare-events')
const WinUI = require('bare-win-ui')

module.exports = class NativeWindow extends EventEmitter {
  constructor(width, height, opts = {}) {
    super()

    this._state = 'open'
    this._hidesOnClose = opts.hidesOnClose ?? false
    this._native = new WinUI.Window()
    if (opts.title !== undefined) this._native.title = opts.title
    this._oncloserequest = (event) => {
      if (this._state !== 'open' || !this._hidesOnClose) return

      event.preventDefault()
      this._native.hide()
    }
    this._onclose = () => {
      if (this._state === 'closed') return

      this._state = 'closed'
      this.emit('willClose')
      this._detachNativeListeners()
    }
    this._onresize = () => this.emit('didResize')

    this._native.on('close-request', this._oncloserequest)
    this._native.on('close', this._onclose)
    this._native.on('resize', this._onresize)
    this._native.resize(width, height).activate()
  }

  content(view) {
    this._native.content = view._native
    return this
  }

  close() {
    if (this._state !== 'open') return this

    this._state = 'closing'
    this._native.close()
    return this
  }

  hide() {
    if (this._state !== 'closed') this._native.hide()
    return this
  }

  show() {
    if (this._state !== 'closed') this._native.show()
    return this
  }

  _detachNativeListeners() {
    this._native.off('close-request', this._oncloserequest)
    this._native.off('close', this._onclose)
    this._native.off('resize', this._onresize)
  }

  [Symbol.for('bare.inspect')]() {
    return {
      __proto__: { constructor: NativeWindow }
    }
  }
}
