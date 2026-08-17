const path = require('path')
const { once } = require('bare-events')
const { Window, WebView, Tray } = require('./')

// bare-win-ui documents these private binding seams for native checks. They
// are used here only to simulate OS events; the lifecycle itself uses the
// bare-native adapters above.
const binding = require(path.join(path.dirname(require.resolve('bare-win-ui')), 'binding'))

let window = null
let webView = null
let tray = null
let closeEvents = 0
let shutdownStarted = false

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function messageWithTimeout(expected) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for WebView message '${expected}'`))
    }, 10000)

    once(webView, 'message').then(([message]) => {
      clearTimeout(timer)
      if (message !== expected) {
        reject(new Error(`Expected WebView message '${expected}', got '${message}'`))
      } else {
        resolve()
      }
    }, reject)
  })
}

function shutdown(code) {
  if (shutdownStarted) return
  shutdownStarted = true

  try {
    if (webView !== null) webView.destroy().destroy()
    if (tray !== null) tray.destroy().destroy()
    if (window !== null) window.close().close()
  } catch {
    code = 1
  }

  setTimeout(() => {
    if (closeEvents !== 1) code = 1
    Bare.exit(code)
  }, 0)
}

async function main() {
  window = new Window(420, 260, { hidesOnClose: true })
  webView = new WebView()
  tray = new Tray({ accessibilityDescription: 'bare-native sample' })

  window.content(webView)
  window.on('willClose', () => closeEvents++)

  tray
    .addItem('open', 'Open')
    .addSeparator()
    .addItem('quit', 'Quit', { enabled: false })
    .updateItem('quit', { enabled: true })

  let selectedWindow = null
  tray.on('select', (id) => {
    if (id === 'open') {
      selectedWindow = window
      window.show()
    }
    if (id === 'quit') shutdown(0)
  })

  window.show()

  const pageReady = messageWithTimeout('page-ready')
  webView.loadHTML(`
    <!doctype html>
    <meta charset="utf-8">
    <title>bare-native sample</title>
    <script>
      const bridge = window.chrome.webview
      bridge.addEventListener('message', (event) => {
        if (event.data === 'host-ready') bridge.postMessage('page-ack')
      })
      bridge.postMessage('page-ready')
    </script>
  `)
  await pageReady

  const pageAck = messageWithTimeout('page-ack')
  webView.postMessage('host-ready')
  await pageAck

  binding.windowTestCloseRequest(window._native._handle)
  check(closeEvents === 0, 'user close destroyed the window')

  binding.notificationAreaTestTaskbarCreated(tray._native._handle)
  binding.notificationAreaTestSelect(tray._native._handle, 'open')
  check(selectedWindow === window, 'tray did not restore the same window')

  binding.notificationAreaTestSelect(tray._native._handle, 'quit')
}

main().catch(() => shutdown(1))
