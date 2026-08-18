const EventEmitter = require('bare-events')
const AppKit = require('bare-app-kit')

const DEFAULT_STYLE_MASK =
  AppKit.Window.STYLE_MASK.TITLED |
  AppKit.Window.STYLE_MASK.CLOSABLE |
  AppKit.Window.STYLE_MASK.MINIATURIZABLE |
  AppKit.Window.STYLE_MASK.RESIZABLE

module.exports = class NativeWindow extends EventEmitter {
  constructor(width, height, opts = {}) {
    super()

    this._state = 'open'
    const { hidesOnClose = false } = opts
    this._native = new AppKit.Window({
      width,
      height,
      styleMask: DEFAULT_STYLE_MASK,
      hidesOnClose
    })
    if (opts.title !== undefined) this._native.title = opts.title

    this._ondidresize = () => this.emit('didResize')
    this._onwillclose = () => {
      if (this._state === 'closed') return

      this._state = 'closed'
      this.emit('willClose')
      this._native.off('didResize', this._ondidresize)
      this._native.off('willClose', this._onwillclose)
    }
    this._native.on('didResize', this._ondidresize)
    this._native.on('willClose', this._onwillclose)

    this._native.makeKeyWindow().orderFront().center()
  }

  content(view) {
    this._native.contentView = view._native
    return this
  }

  close() {
    if (this._state !== 'open') return this

    this._state = 'closing'
    this._native.close()
    return this
  }

  hide() {
    this._native.hide()
    return this
  }

  show() {
    this._native.show()
    return this
  }

  [Symbol.for('bare.inspect')]() {
    return {
      __proto__: { constructor: NativeWindow }
    }
  }
}
