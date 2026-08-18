const test = require('brittle')
const EventEmitter = require('bare-events')

class FakeAppleWebView extends EventEmitter {
  constructor() {
    super()
    this._handle = { kind: 'web-view' }
    this.destroyCalls = 0
    this.messages = []
    this.externalURLs = []
  }

  loadRequest(url) {
    assertString(url, 'load URL')
    this.loadedURL = url
  }

  loadHTMLString(html) {
    assertString(html, 'HTML')
    this.loadedHTML = html
  }

  postMessage(message) {
    assertString(message, 'message')
    this.messages.push(message)
  }

  openExternal(url) {
    assertString(url, 'external URL')
    this.externalURLs.push(url)
  }

  destroy() {
    this.destroyCalls++
  }
}

class FakeAppleWindow extends EventEmitter {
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

  hide() {
    this.hideCalls++
    return this
  }

  show() {
    this.showCalls++
    return this
  }
}

class FakeAppleStatusItem extends EventEmitter {
  constructor(opts) {
    super()
    if (
      Object.keys(opts).length !== 1 ||
      !Object.prototype.hasOwnProperty.call(opts, 'accessibilityDescription')
    ) {
      throw new TypeError('bare-native must use the platform-neutral tray options')
    }
    if (typeof opts.accessibilityDescription !== 'string') {
      throw new TypeError('accessibilityDescription must be a string')
    }
    this.opts = opts
    this.calls = []
    this.destroyCalls = 0
  }

  addItem(id, title, opts = {}) {
    if (typeof id !== 'string' || typeof title !== 'string') {
      throw new TypeError('status item IDs and titles must be strings')
    }
    if (typeof opts.enabled !== 'undefined' && typeof opts.enabled !== 'boolean') {
      throw new TypeError('enabled must be a boolean')
    }
    this.calls.push(['addItem', id, title, opts])
    return this
  }

  addSeparator() {
    this.calls.push(['addSeparator'])
    return this
  }

  updateItem(id, opts = {}) {
    if (typeof id !== 'string' || typeof opts !== 'object') {
      throw new TypeError('status item updates have an ID and options')
    }
    this.calls.push(['updateItem', id, opts])
    return this
  }

  destroy() {
    this.destroyCalls++
  }
}

class FakeWindowsWindow extends EventEmitter {
  constructor() {
    super()
    this.closeCalls = 0
    this.hideCalls = 0
    this.activateCalls = 0
    this.resizeCalls = []
    this._content = null
    this.title = ''
  }

  get content() {
    return this._content
  }

  set content(element) {
    if (element === null || typeof element !== 'object' || !element._handle) {
      throw new TypeError('Window.content expects a WinUI element')
    }
    this._content = element
  }

  resize(width, height) {
    if (!Number.isInteger(width) || !Number.isInteger(height)) {
      throw new TypeError('Window.resize expects integer dimensions')
    }
    this.resizeCalls.push([width, height])
    return this
  }

  activate() {
    this.activateCalls++
    return this
  }

  hide() {
    this.hideCalls++
    return this
  }

  show() {
    return this.activate()
  }

  close() {
    this.closeCalls++
    return this
  }

  requestClose() {
    const event = {
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true
      }
    }
    this.emit('close-request', event)
    return event.defaultPrevented
  }

  finishClose() {
    this.emit('close')
  }
}

class FakeWindowsWebView extends EventEmitter {
  constructor() {
    super()
    this._handle = { kind: 'web-view' }
    this.destroyCalls = 0
    this.calls = []
  }

  navigate(url) {
    assertString(url, 'navigate URL')
    this.calls.push(['navigate', url])
  }

  navigateToString(html) {
    assertString(html, 'HTML')
    this.calls.push(['navigateToString', html])
  }

  postMessage(message) {
    assertString(message, 'message')
    this.calls.push(['postMessage', message])
  }

  openExternal(url) {
    assertString(url, 'external URL')
    this.calls.push(['openExternal', url])
  }

  destroy() {
    this.destroyCalls++
  }
}

class FakeWindowsNotificationArea extends EventEmitter {
  constructor(opts) {
    super()
    if (
      typeof opts !== 'object' ||
      Object.keys(opts).length !== 1 ||
      typeof opts.tooltip !== 'string'
    ) {
      throw new TypeError('NotificationArea expects exactly { tooltip }')
    }
    this.opts = opts
    this.calls = []
    this.destroyCalls = 0
  }

  addItem(id, title, enabled = true) {
    assertString(id, 'item ID')
    assertString(title, 'item title')
    if (typeof enabled !== 'boolean') throw new TypeError('enabled must be boolean')
    this.calls.push(['addItem', id, title, enabled])
    return this
  }

  addSeparator() {
    this.calls.push(['addSeparator'])
    return this
  }

  updateItem(id, title, enabled = true) {
    assertString(id, 'item ID')
    assertString(title, 'item title')
    if (typeof enabled !== 'boolean') throw new TypeError('enabled must be boolean')
    this.calls.push(['updateItem', id, title, enabled])
    return this
  }

  destroy() {
    this.destroyCalls++
  }
}

function assertString(value, name) {
  if (typeof value !== 'string') throw new TypeError(`${name} must be a string`)
}

FakeAppleWindow.STYLE_MASK = {
  TITLED: 1,
  CLOSABLE: 2,
  MINIATURIZABLE: 4,
  RESIZABLE: 8
}

const webKitPath = require.resolve('bare-web-kit')
const appKitPath = require.resolve('bare-app-kit')
const winUIPath = require.resolve('bare-win-ui')

require.cache[webKitPath] = {
  id: webKitPath,
  filename: webKitPath,
  loaded: true,
  exports: { WebView: FakeAppleWebView }
}
require.cache[appKitPath] = {
  id: appKitPath,
  filename: appKitPath,
  loaded: true,
  exports: { Window: FakeAppleWindow, StatusItem: FakeAppleStatusItem }
}
require.cache[winUIPath] = {
  id: winUIPath,
  filename: winUIPath,
  loaded: true,
  exports: {
    Window: FakeWindowsWindow,
    WebView: FakeWindowsWebView,
    NotificationArea: FakeWindowsNotificationArea
  }
}

const NativeAppleWebView = require('./lib/web-view/apple')
const NativeWindowsWebView = require('./lib/web-view/win32')
const NativeAppleWindow = require('./lib/window/darwin')
const NativeWindowsWindow = require('./lib/window/win32')
const NativeAppleTray = require('./lib/tray/darwin')
const NativeWindowsTray = require('./lib/tray/win32')

function assertTrayContract(t, Tray, expectedNativeOptions, calls) {
  const tray = new Tray({ accessibilityDescription: 'Application status' })
  let selected = null

  tray.on('select', (id) => {
    selected = id
  })
  tray.addItem('status', 'Starting', { enabled: false })
  tray.addSeparator().addItem('quit', 'Quit')
  tray.updateItem('status', { title: 'Online' })
  tray._native.emit('select', 'quit')

  t.alike(tray._native.opts, expectedNativeOptions)
  t.is(selected, 'quit')
  t.alike(tray._native.calls, calls)

  tray.destroy()
  tray.destroy()
  t.is(tray._native.destroyCalls, 1)
  tray._native.emit('select', 'late')
  t.is(selected, 'quit')
}

test('Apple WebView forwards messages, external URLs, and destroys once', (t) => {
  const view = new NativeAppleWebView()
  let received = null

  view.on('message', (message) => {
    received = message
  })
  view._native.emit('message', 'from-page')
  view.postMessage('from-host').openExternal('https://example.test')

  t.is(received, 'from-page')
  t.alike(view._native.messages, ['from-host'])
  t.alike(view._native.externalURLs, ['https://example.test'])

  view.destroy().destroy()
  view._native.emit('message', 'late')
  t.is(received, 'from-page')
  t.is(view._native.destroyCalls, 1)
})

test('Windows WebView maps the Spec 2 API and suppresses late messages', (t) => {
  const view = new NativeWindowsWebView()
  let messages = 0

  view.on('message', () => messages++)
  view.loadHTML('<p>ready</p>').postMessage('from-host').loadURL('https://example.test')
  view.openExternal('https://example.test')
  view._native.emit('message', 'from-page')

  t.alike(view._native.calls, [
    ['navigateToString', '<p>ready</p>'],
    ['postMessage', 'from-host'],
    ['navigate', 'https://example.test'],
    ['openExternal', 'https://example.test']
  ])
  t.is(messages, 1)

  view.destroy().destroy()
  view._native.emit('message', 'late')
  t.is(messages, 1)
  t.is(view._native.destroyCalls, 1)
})

test('Apple and Windows trays share the same menu contract', (t) => {
  assertTrayContract(t, NativeAppleTray, { accessibilityDescription: 'Application status' }, [
    ['addItem', 'status', 'Starting', { enabled: false }],
    ['addSeparator'],
    ['addItem', 'quit', 'Quit', { enabled: true }],
    ['updateItem', 'status', { title: 'Online' }]
  ])
  assertTrayContract(t, NativeWindowsTray, { tooltip: 'Application status' }, [
    ['addItem', 'status', 'Starting', false],
    ['addSeparator'],
    ['addItem', 'quit', 'Quit', true],
    ['updateItem', 'status', 'Online', false]
  ])
})

test('Apple window publishes terminal close once', (t) => {
  const window = new NativeAppleWindow(420, 240, { hidesOnClose: true, title: 'Test Window' })
  let willClose = 0

  window.on('willClose', () => willClose++)
  window._native.hide()
  window._native.show()
  window.close().close()
  window._native.emit('willClose')
  window._native.emit('willClose')

  t.is(window._native.title, 'Test Window')
  t.is(window._native.closeCalls, 1)
  t.is(willClose, 1)
})

test('Windows window close-to-hide and final close are distinct', (t) => {
  const window = new NativeWindowsWindow(420, 240, { hidesOnClose: true, title: 'Test Window' })
  const view = new NativeWindowsWebView()
  let willClose = 0

  window.on('willClose', () => willClose++)
  let didResize = 0
  window.on('didResize', () => didResize++)
  window.content(view)
  window._native.emit('resize', { width: 640, height: 480 })
  t.is(didResize, 1)
  t.alike(window._native.resizeCalls, [[420, 240]])
  t.is(window._native.title, 'Test Window')
  t.is(window._native.content, view._native)
  window.hide()
  t.is(window._native.hideCalls, 1)
  t.is(window._native.requestClose(), true)
  t.is(window._native.hideCalls, 2)
  t.is(willClose, 0)

  window.show().show()
  t.is(window._native.activateCalls, 3)
  window.close().close()
  t.is(window._native.closeCalls, 1)
  window._native.finishClose()
  window._native.finishClose()
  t.is(willClose, 1)
})

test('shared Windows lifecycle restores the same host and tears down once', (t) => {
  const window = new NativeWindowsWindow(420, 240, { hidesOnClose: true })
  const webView = new NativeWindowsWebView()
  const tray = new NativeWindowsTray()
  let restored = 0
  let messages = 0

  window.content(webView)
  webView.on('message', () => messages++)
  tray.addItem('open', 'Open').addItem('quit', 'Quit')
  tray.on('select', (id) => {
    if (id === 'open') {
      restored++
      window.show()
    }
  })

  window._native.requestClose()
  tray._native.emit('select', 'open')
  webView._native.emit('message', 'after-restore')

  t.is(restored, 1)
  t.is(window._native.activateCalls, 2)
  t.is(messages, 1)
  t.is(window._native.requestClose(), true)
  webView.destroy()
  tray.destroy()
  window.close()
  window._native.finishClose()
  webView.destroy()
  tray.destroy()
  window.close()

  t.is(webView._native.destroyCalls, 1)
  t.is(tray._native.destroyCalls, 1)
  t.is(window._native.closeCalls, 1)
})

test('both trays validate menu mutations before native calls', async (t) => {
  for (const Tray of [NativeAppleTray, NativeWindowsTray]) {
    const tray = new Tray()
    tray.addItem('status', 'Starting')
    const count = tray._native.calls.length

    await t.exception.all(() => tray.addItem('status', 'Again'), /unique/)
    await t.exception.all(() => tray.updateItem('missing', { title: 'x' }), /Unknown/)
    await t.exception.all(() => tray.addItem(1, 'Bad'), /string/)
    await t.exception.all(() => tray.addItem('bad-title', 1), /string/)
    await t.exception.all(() => tray.addItem('bad-enabled', 'Bad', { enabled: 'yes' }), /boolean/)
    await t.exception.all(() => tray.addItem('nul\0id', 'Bad'), /NUL/)
    await t.exception.all(() => tray.updateItem('status', { title: 1 }), /string/)
    await t.exception.all(() => tray.updateItem('status', { enabled: 'yes' }), /boolean/)

    t.is(tray._native.calls.length, count)
    tray.destroy()
  }
})

test('tray rejects mutations after teardown and suppresses callbacks', async (t) => {
  const tray = new NativeWindowsTray()
  tray.addItem('status', 'Starting')
  tray.destroy()

  tray._native.emit('select', 'status')
  await t.exception.all(() => tray.addSeparator(), /Tray is destroyed/)
  await t.exception.all(() => tray.updateItem('status', { title: 'late' }), /Tray is destroyed/)
})
