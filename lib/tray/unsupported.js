module.exports = class UnsupportedTray {
  constructor() {
    throw new Error('Tray is not supported on this platform')
  }
}
