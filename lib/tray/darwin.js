const EventEmitter = require('bare-events')
const AppKit = require('bare-app-kit')

const DEFAULT_SYSTEM_IMAGE_NAME = 'network'
const DEFAULT_ACCESSIBILITY_DESCRIPTION = 'Application'

module.exports = class NativeTray extends EventEmitter {
  constructor(opts = {}) {
    super()
    if (typeof AppKit.StatusItem !== 'function') {
      throw new Error('Tray requires bare-app-kit with StatusItem support')
    }

    const { accessibilityDescription = DEFAULT_ACCESSIBILITY_DESCRIPTION } = opts

    this._destroyed = false
    this._ids = new Set()
    this._native = new AppKit.StatusItem({
      systemImageName: DEFAULT_SYSTEM_IMAGE_NAME,
      accessibilityDescription
    })
    this._onselect = (id) => {
      if (!this._destroyed) this.emit('select', id)
    }
    this._native.on('select', this._onselect)
  }

  addItem(id, title, opts = {}) {
    this._assertLive()
    assertNativeString(id, 'Tray ID')
    assertNativeString(title, 'Tray title')
    if (this._ids.has(id)) throw new Error('Tray IDs must be unique')
    const { enabled = true } = opts
    if (typeof enabled !== 'boolean') throw new TypeError('enabled must be a boolean')

    this._native.addItem(id, title, { enabled })
    this._ids.add(id)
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
    if (!this._ids.has(id)) throw new Error(`Unknown Tray ID: ${id}`)
    if ('title' in opts) assertNativeString(opts.title, 'title')
    if ('enabled' in opts && typeof opts.enabled !== 'boolean') {
      throw new TypeError('enabled must be a boolean')
    }

    this._native.updateItem(id, opts)
    return this
  }

  destroy() {
    if (this._destroyed) return this
    this._destroyed = true
    this._native.removeListener('select', this._onselect)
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
