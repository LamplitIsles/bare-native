const { WebView, Window } = require('bare-native')

const window = new Window(420, 240)
const webView = new WebView()
const timeout = setTimeout(() => {
  console.error('Bare native bridge smoke timed out')
  webView.destroy()
  window.close()
  Bare.exit(1)
}, 5000)

window.on('willClose', () => Bare.exit(Bare.exitCode || 0))
webView.on('message', (message) => {
  if (message === 'ready') {
    webView.postMessage('from-host')
    return
  }

  if (message !== 'echo:from-host') return

  clearTimeout(timeout)
  console.log('Bare native bridge smoke passed')
  webView.destroy()
  window.close()
})

window.content(webView)
webView.loadHTML(`
  <!doctype html>
  <meta charset="utf-8">
  <title>Bare native bridge smoke</title>
  <script>
    window.addEventListener('bare-native-message', (event) => {
      window.bareNative.postMessage('echo:' + event.data)
    })
    window.bareNative.postMessage('ready')
  </script>
`)
