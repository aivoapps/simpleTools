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
for (const el of document.querySelectorAll('button')) el.onclick=async()=>{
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
