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
  constructor() {
    super()
    this.closeCalls = 0
    this.contentView = null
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
  exports: { Window: FakeWindow }
}

const NativeWebView = require('./lib/web-view/apple')
const NativeWindow = require('./lib/window/darwin')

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
