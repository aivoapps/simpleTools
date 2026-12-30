// AivoApps Mobile SDK v1. Include once as an ordinary deferred script.
(() => {
  'use strict'
  if (window.AivoMobile) return
  const channel = window.aivoMobileChannel
  const listeners = new Set()
  const navigationListeners = new Set()
  let dismissOverlay
  let sequence = 0
  const pending = new Map()
  const failure = code => Object.assign(new Error(code), { code })

  if (channel) channel.onmessage = event => {
    let response
    try { response = JSON.parse(event.data) } catch { return }
    if (response?.event === 'navigation.dismissOverlay') {
      dismissOverlay?.()
      return
    }
    if (response?.event === 'navigation.changed') {
      const change = Object.freeze({region:response.region, pluginId:response.pluginId})
      for (const listener of navigationListeners) {
        try { listener(change) } catch (error) { console.error(error) }
      }
      return
    }
    if (response?.event === 'localisation.changed') {
      const language = Object.freeze(response.language)
      for (const listener of listeners) {
        try { listener(language) } catch (error) { console.error(error) }
      }
      return
    }
    const request = pending.get(response?.id)
    if (!request) return
    pending.delete(response.id)
    if (response.error) request.reject(failure(response.error))
    else request.resolve(response.result)
  }

  function call(operation, fields = {}) {
    return new Promise((resolve, reject) => {
      if (!channel) return reject(failure('unavailable'))
      const id = String(++sequence)
      pending.set(id, { resolve, reject })
      try {
        channel.postMessage(JSON.stringify({ id, operation, version: 1, ...fields }))
      } catch {
        pending.delete(id)
        reject(failure('unavailable'))
      }
    })
  }

  // Host adapter for the common application SDK. Only this transport owns the channel.
  window.aivoNavigationHost = Object.freeze({
    open: pluginId => call('navigation.open', {pluginId}),
    back: () => call('navigation.back'),
    openIn: (region, pluginId) => call('navigation.openIn',{region,pluginId}),
    backIn: region => call('navigation.backIn',{region}),
    clear: region => call('navigation.clear',{region}),
    layout: (boxes,overlay) => call('navigation.layout',overlay ? {boxes,overlay:true} : {boxes}),
    onDismissOverlay(listener) { dismissOverlay = listener },
    onChange(listener) {
      navigationListeners.add(listener)
      return () => navigationListeners.delete(listener)
    }
  })

  window.AivoMobile = Object.freeze({
    localisation: Object.freeze({
      current: () => call('localisation.current'),
      onChange(listener) {
        if (typeof listener !== 'function') throw new TypeError('Expected a language listener')
        listeners.add(listener)
        // Register the verified page even if it has not requested the initial value.
        if (listeners.size === 1) call('localisation.current').catch(() => {})
        return () => listeners.delete(listener)
      }
    }),
    getRuntimeInfo: () => call('runtime.info'),
    permissionStatus: capability => call('permission.status', { capability }),
    camera: Object.freeze({ scanQr: () => call('camera.scanQr') })
  })
})()
