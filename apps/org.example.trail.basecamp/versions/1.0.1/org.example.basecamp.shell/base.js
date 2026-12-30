'use strict'
const nav=Aivo.navigation
const controls=[...document.querySelectorAll('[data-open]')]
const region=key=>['kit','home'].includes(key)?'plan':'journal'
const statusLine=document.querySelector('output')
let timer
nav.onChange(({region:name,pluginId})=>{
  for(const el of controls) if(region(el.dataset.open)===name)
    el.setAttribute('aria-pressed',String(pluginId==='org.example.basecamp.'+el.dataset.open))
})
const drawer=document.getElementById('trailDrawer')
const trigger=document.getElementById('showNav')
const sidebar=document.querySelector('aside')
const mobile=matchMedia('(max-width:850px)')
function adapt(){
  if (mobile.matches) drawer.append(sidebar)
  else {
    drawer.close()
    drawer.after(sidebar)
  }
}
adapt()
mobile.addEventListener('change',adapt)
trigger.onclick=()=>{
  drawer.showModal()
  trigger.setAttribute('aria-expanded','true')
}
drawer.onclose=()=>trigger.setAttribute('aria-expanded','false')
document.getElementById('hideNav').onclick=()=>drawer.close()
drawer.onclick=e=>{
  if(e.target!==drawer) return
  const r=drawer.getBoundingClientRect()
  if(e.clientX<r.left || e.clientX>=r.right) drawer.close()
}
for (const el of document.querySelectorAll('[data-open],[data-back],#back')) el.onclick=async()=>{
  if(drawer.open) drawer.close()
  statusLine.textContent=''
  const key=el.dataset.open
  try {
    if (key) await nav.openIn(region(key),'org.example.basecamp.'+key)
    else if(el.dataset.back) await nav.backIn(el.dataset.back)
    else await nav.back()
  } catch(e) {
    statusLine.textContent=Aivo.locale.text(e.code==='denied'?'start':'unavailable')
    clearTimeout(timer)
    timer=setTimeout(()=>statusLine.textContent='',2400)
  }
}
