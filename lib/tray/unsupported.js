module.exports = class UnsupportedTray {
  constructor() {
    throw new Error('Tray is only supported on macOS')
  }
}
