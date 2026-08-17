# bare-native

Native application development framework for Bare. It provides a common set of UI primitives backed by the native platform UI toolkits, built on top of the Bare native addon system. This means that all native code is neatly tucked away and delivered to developers as prebuilt binaries, [no compilation required](https://xkcd.com/303/).

```
npm i bare-native
```

## Usage

```js
const { Window } = require('bare-native')

const window = new Window(400, 250)
```

The `WebView` backends expose an opaque string-message bridge:

```js
webView.on('message', (message) => console.log(message))
webView.postMessage('from-host')
webView.openExternal('https://example.com')
webView.destroy()
```

On macOS, `Window` forwards `didResize` and `willClose`. Programmatic close is
idempotent:

```js
window.on('willClose', () => console.log('closing'))
window.close()
```

Windows and macOS windows can opt into close-to-hide. `Tray` uses each
platform's native default application icon and accepts only a platform-neutral accessibility
description:

```js
const { Tray, Window } = require('bare-native')

const window = new Window(400, 250, { hidesOnClose: true })
const tray = new Tray({ accessibilityDescription: 'Network status' })
tray.addItem('open', 'Open').addSeparator().addItem('quit', 'Quit')
tray.on('select', (id) => {
  if (id === 'open') window.show()
})
```

Constructing `Tray` on a platform without a native notification-area adapter
throws `Tray is not supported on this platform`.

<https://github.com/holepunchto/bare-build> is used to package your application code alongside a Bare runtime suitable for the target platform. Either install the tool globally or as a development dependency of your project:

```
npm i [-g|-D] bare-build
```

Next, build your application for the target platform, telling `bare-build` to use the `bare-native` runtime:

```
bare-build --out <dir> --host <platform>-<arch> --runtime bare-native/runtime app.js
```

## License

Apache-2.0
