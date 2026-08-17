const EventEmitter = require('bare-events')
const WinUI = require('bare-win-ui')

const DEFAULT_ACCESSIBILITY_DESCRIPTION = 'Application'

module.exports = class NativeTray extends EventEmitter {
  constructor(opts = {}) {
    super()

    if (typeof WinUI.NotificationArea !== 'function') {
      throw new Error('Tray requires bare-win-ui with NotificationArea support')
    }

    const { accessibilityDescription = DEFAULT_ACCESSIBILITY_DESCRIPTION } = opts

    this._destroyed = false
    this._items = new Map()
    this._native = new WinUI.NotificationArea({ tooltip: accessibilityDescription })
    this._onselect = (id) => {
      if (!this._destroyed) this.emit('select', id)
    }
    this._native.on('select', this._onselect)
  }

  addItem(id, title, opts = {}) {
    this._assertLive()
    assertNativeString(id, 'Tray ID')
    assertNativeString(title, 'Tray title')
    if (this._items.has(id)) throw new Error('Tray IDs must be unique')
    const { enabled = true } = opts
    if (typeof enabled !== 'boolean') throw new TypeError('enabled must be a boolean')

    this._native.addItem(id, title, enabled)
    this._items.set(id, { title, enabled })
    return this
  }

  addSeparator() {
    this._assertLive()
    this._native.addSeparator()
    return this
  }

  updateItem(id, opts = {}) {
    this._assertLive()
    assertNativeString(id, 'Tray ID')
    const item = this._items.get(id)
    if (item === undefined) throw new Error(`Unknown Tray ID: ${id}`)
    if ('title' in opts) assertNativeString(opts.title, 'title')
    if ('enabled' in opts && typeof opts.enabled !== 'boolean') {
      throw new TypeError('enabled must be a boolean')
    }

    const next = {
      title: opts.title ?? item.title,
      enabled: opts.enabled ?? item.enabled
    }
    this._native.updateItem(id, next.title, next.enabled)
    this._items.set(id, next)
    return this
  }

  destroy() {
    if (this._destroyed) return this

    this._destroyed = true
    this._native.off('select', this._onselect)
    this._native.destroy()
    this.removeAllListeners()
    return this
  }

  _assertLive() {
    if (this._destroyed) throw new Error('Tray is destroyed')
  }
}

function assertNativeString(value, name) {
  if (typeof value !== 'string') throw new TypeError(`${name} must be a string`)
  if (value.includes('\0')) throw new TypeError(`${name} must not contain NUL`)
}
