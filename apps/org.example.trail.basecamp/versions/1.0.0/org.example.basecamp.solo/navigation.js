// Common application navigation v1. Each host supplies its own session-bound adapter.
(() => {
  'use strict'
  const namespace = window.Aivo ??= {}
  if (namespace.navigation) return
  const fail = code => { throw Object.assign(new Error(code), {code}) }
  const host = () => window.aivoNavigationHost || fail('unavailable')
  const regionCall = (op,region,...args) => {
    if (typeof region !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(region)) fail('denied')
    if (!host()[op]) fail('unsupported')
    return host()[op](region,...args)
  }
  namespace.navigation = Object.freeze({
    async open(pluginId) {
      if (typeof pluginId !== 'string' || pluginId.length > 128 ||
          !/^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/.test(pluginId)) fail('denied')
      return host().open(pluginId)
    },
    async back() { return host().back() },
    async openIn(region, pluginId) {
      if (typeof pluginId !== 'string' || pluginId.length > 128 ||
          !/^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/.test(pluginId)) fail('denied')
      return regionCall('openIn',region,pluginId)
    },
    async backIn(region) { return regionCall('backIn',region) },
    async clear(region) { return regionCall('clear',region) },
    onChange(listener) {
      if (!host().onChange) fail('unsupported')
      return host().onChange(listener)
    }
  })
  // Send physical edges in ten-thousandths of the shell viewport. Both hosts
  // clip these to their own content area, independently of scaling and RTL.
  function observe() {
    const nodes = [...document.querySelectorAll('[data-aivo-region]')]
    if (!nodes.length || !window.aivoNavigationHost?.layout) return
    let last, scheduled = false
    const edge = (v,size) => Math.round(Math.max(0,Math.min(1,v/size))*10000)
    function update() {
      scheduled = false
      if (!innerWidth || !innerHeight) return
      const boxes = nodes.map(node=>{
        const r = node.getBoundingClientRect()
        const name = node.dataset.aivoRegion
        if (getComputedStyle(node).visibility !== 'visible') return [name,0,0,0,0]
        return [name,edge(r.left,innerWidth),edge(r.top,innerHeight),
          edge(r.right,innerWidth),edge(r.bottom,innerHeight)]
      })
      const key = JSON.stringify(boxes)
      if (last === key) return
      last = key
      host().layout(boxes).catch(error=>{
        if (error.code !== 'unsupported') console.warn('Region layout',error.code)
      })
    }
    function schedule() {
      if (!scheduled) requestAnimationFrame(update)
      scheduled = true
    }
    const observer = new ResizeObserver(schedule)
    for (const node of nodes) observer.observe(node)
    new MutationObserver(schedule).observe(document.documentElement,{attributes:true,subtree:true,childList:true})
    addEventListener('resize',schedule)
    addEventListener('scroll',schedule,true)
    addEventListener('transitionend',schedule)
    schedule()
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',observe)
    else observe()
  }
})()
