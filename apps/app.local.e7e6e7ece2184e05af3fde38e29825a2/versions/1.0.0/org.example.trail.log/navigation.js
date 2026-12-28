// Common application navigation v1. Each host supplies its own session-bound adapter.
(() => {
  'use strict'
  const namespace = window.Aivo ??= {}
  if (namespace.navigation) return
  const fail = code => { throw Object.assign(new Error(code), {code}) }
  const host = () => window.aivoNavigationHost || fail('unavailable')
  namespace.navigation = Object.freeze({
    async open(pluginId) {
      if (typeof pluginId !== 'string' || pluginId.length > 128 ||
          !/^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/.test(pluginId)) fail('denied')
      return host().open(pluginId)
    },
    async back() { return host().back() }
  })
})()
