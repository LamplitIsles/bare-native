const test = require('brittle')
const EventEmitter = require('bare-events')

class FakeWebView extends EventEmitter {
  constructor() {
    super()
    this.destroyCalls = 0
    this.messages = []
    this.externalURLs = []
  }

  loadRequest() {}
  loadHTMLString() {}

  postMessage(message) {
    this.messages.push(message)
  }

  openExternal(url) {
    this.externalURLs.push(url)
  }

  destroy() {
    this.destroyCalls++
  }
}

class FakeWindow extends EventEmitter {
  constructor(opts = {}) {
    super()
    this.closeCalls = 0
    this.contentView = null
    this.hidesOnClose = opts.hidesOnClose ?? false
    this.hideCalls = 0
    this.showCalls = 0
  }

  makeKeyWindow() {
    return this
  }

  orderFront() {
    return this
  }

  center() {
    return this
  }

  close() {
    this.closeCalls++
    return this
  }

  redClose() {
    if (!this.hidesOnClose) this.emit('willClose')
    return this
  }

  hide() {
    this.hideCalls++
    return this
  }

  show() {
    this.showCalls++
    return this
  }
}

class FakeStatusItem extends EventEmitter {
  constructor(opts) {
    super()
    this.opts = opts
    this.calls = []
    this.destroyCalls = 0
  }

  addItem(...args) {
    this.calls.push(['addItem', ...args])
    return this
  }

  addSeparator() {
    this.calls.push(['addSeparator'])
    return this
  }

  updateItem(...args) {
    this.calls.push(['updateItem', ...args])
    return this
  }

  destroy() {
    this.destroyCalls++
  }
}

FakeWindow.STYLE_MASK = {
  TITLED: 1,
  CLOSABLE: 2,
  MINIATURIZABLE: 4,
  RESIZABLE: 8
}

const webKitPath = require.resolve('bare-web-kit')
const appKitPath = require.resolve('bare-app-kit')

require.cache[webKitPath] = {
  id: webKitPath,
  filename: webKitPath,
  loaded: true,
  exports: { WebView: FakeWebView }
}
require.cache[appKitPath] = {
  id: appKitPath,
  filename: appKitPath,
  loaded: true,
  exports: { Window: FakeWindow, StatusItem: FakeStatusItem }
}

const NativeWebView = require('./lib/web-view/apple')
const NativeWindow = require('./lib/window/darwin')
const Tray = require('./lib/tray/darwin')
const UnsupportedTray = require('./lib/tray/unsupported')

test('forwards WebView messages in both directions', (t) => {
  const view = new NativeWebView()
  let received = null

  view.on('message', (message) => {
    received = message
  })
  view.native.emit('message', 'from-page')

  t.is(received, 'from-page')
  t.is(typeof view.postMessage, 'function')
  if (typeof view.postMessage === 'function') view.postMessage('from-host')
  t.alike(view.native.messages, ['from-host'])
})

test('destroys a WebView once', (t) => {
  const view = new NativeWebView()

  t.is(typeof view.destroy, 'function')
  if (typeof view.destroy !== 'function') return

  view.destroy()
  view.destroy()

  t.is(view.native.destroyCalls, 1)
})

test('opens a URL through the native WebView adapter', (t) => {
  const view = new NativeWebView()

  t.is(typeof view.openExternal, 'function')
  if (typeof view.openExternal !== 'function') return

  view.openExternal('http://forgejo.localhost:17480/')
  t.alike(view.native.externalURLs, ['http://forgejo.localhost:17480/'])
})

test('forwards window lifecycle and closes once', (t) => {
  const window = new NativeWindow(420, 240)
  let willClose = 0
  let didResize = 0

  window.on('willClose', () => willClose++)
  window.on('didResize', () => didResize++)
  window.native.emit('didResize')
  window.native.emit('willClose')

  t.is(willClose, 1)
  t.is(didResize, 1)
  t.is(typeof window.close, 'function')
  if (typeof window.close !== 'function') return

  window.close()
  window.close()

  t.is(window.native.closeCalls, 0)
})

test('closes a window programmatically once', (t) => {
  const window = new NativeWindow(420, 240)
  let willClose = 0

  window.on('willClose', () => willClose++)
  window.close()
  window.close()
  window.native.emit('willClose')

  t.is(window.native.closeCalls, 1)
  t.is(willClose, 1)
})

test('builds a Darwin tray and forwards selection', (t) => {
  const tray = new Tray({ systemImageName: 'network', accessibilityDescription: 'Kepos' })
  let selected = null
  tray.on('select', (id) => {
    selected = id
  })
  tray.addItem('status', 'Starting', { enabled: false })
  tray.addSeparator().addItem('quit', 'Quit')
  tray.updateItem('status', { title: 'Online' })
  tray.native.emit('select', 'quit')

  t.is(selected, 'quit')
  t.alike(tray.native.calls, [
    ['addItem', 'status', 'Starting', { enabled: false }],
    ['addSeparator'],
    ['addItem', 'quit', 'Quit', { enabled: true }],
    ['updateItem', 'status', { title: 'Online' }]
  ])
})

test('validates and destroys a Darwin tray once', async (t) => {
  const tray = new Tray({ systemImageName: 'network' })
  tray.addItem('status', 'Starting')
  const count = tray.native.calls.length
  await t.exception.all(() => tray.addItem('status', 'Again'), /unique/)
  await t.exception.all(() => tray.updateItem('missing', { title: 'x' }), /Unknown/)
  await t.exception.all(() => tray.addItem(1, 'Bad'), /string/)
  await t.exception.all(() => tray.addItem('bad-title', 1), /string/)
  await t.exception.all(() => tray.addItem('bad-enabled', 'Bad', { enabled: 'yes' }), /boolean/)
  await t.exception.all(() => tray.addItem('nul\0id', 'Bad'), /NUL/)
  await t.exception.all(() => tray.addItem('nul-title', 'Bad\0title'), /NUL/)
  await t.exception.all(() => tray.updateItem('status', { title: 1 }), /string/)
  await t.exception.all(() => tray.updateItem('status', { enabled: 'yes' }), /boolean/)
  await t.exception.all(() => tray.updateItem('status', { title: 'Bad\0title' }), /NUL/)
  t.is(tray.native.calls.length, count)
  let lateSelections = 0
  tray.on('select', () => lateSelections++)
  tray.destroy()
  tray.destroy()
  t.is(tray.native.destroyCalls, 1)
  tray.native.emit('select', 'late')
  t.is(lateSelections, 0)
  await t.exception.all(() => tray.addSeparator(), /Tray is destroyed/)
})

test('rejects tray construction off macOS', async (t) => {
  await t.exception.all(() => new UnsupportedTray(), /only supported on macOS/)
})

test('forwards close-to-hide window controls', (t) => {
  const window = new NativeWindow(420, 240, { hidesOnClose: true })
  let willClose = 0
  window.on('willClose', () => willClose++)
  window.native.redClose()
  window.hide().show()
  t.is(window.native.hidesOnClose, true)
  t.is(willClose, 0)
  t.is(window.native.hideCalls, 1)
  t.is(window.native.showCalls, 1)
  window.close()
  window.native.emit('willClose')
  t.is(window.native.closeCalls, 1)
  t.is(willClose, 1)
})

test('fails clearly when app-kit lacks StatusItem capability', async (t) => {
  const trayPath = require.resolve('./lib/tray/darwin')
  const windowPath = require.resolve('./lib/window/darwin')
  const webViewPath = require.resolve('./lib/web-view/apple')
  const appKitModule = require.cache[appKitPath]
  const completeExports = appKitModule.exports
  appKitModule.exports = { Window: FakeWindow }
  delete require.cache[trayPath]
  delete require.cache[windowPath]
  delete require.cache[webViewPath]
  const MissingCapabilityTray = require('./lib/tray/darwin')
  const FreshWindow = require('./lib/window/darwin')
  const FreshWebView = require('./lib/web-view/apple')

  await t.exception.all(
    () => new MissingCapabilityTray({ systemImageName: 'network' }),
    /requires bare-app-kit with StatusItem support/
  )
  t.ok(new FreshWindow(420, 240))
  t.ok(new FreshWebView())

  appKitModule.exports = completeExports
  delete require.cache[trayPath]
  delete require.cache[windowPath]
  delete require.cache[webViewPath]
})
