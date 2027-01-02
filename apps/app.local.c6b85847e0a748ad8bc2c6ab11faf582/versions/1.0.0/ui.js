const $=s=>document.querySelector(s)
const sample='Region,Product,Units,Revenue,Discount\nEast,"Tea, green",12,120,5\nWest,Coffee,8,96,\nEast,Coffee,16,192,10\nNorth,Cocoa,4,40,\nWest,Cocoa,10,100,5'
let current=0
function add(parent,tag,value){
 const el=document.createElement(tag)
 el.textContent=value
 parent.append(el)
 return el
}
async function run(file){
 const ticket=++current,status=$('#status')
 $('article').hidden=true
 $('#drop').hidden=false
 status.className=''
 status.textContent='Analysing locally…'
 try{
  if(file?.size>65536)throw Error('File too large. Select a smaller CSV.')
  let csv=sample
  if(file){
   try{csv=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
   catch{throw Error('Could not read this file. Choose a UTF-8 CSV.')}
  }
  if(csv.length>60000||new TextEncoder().encode(JSON.stringify({csv})).length>65536)throw Error('CSV exceeds the request limit. Choose a smaller file.')
  const result=await analyse({csv})
  if(ticket!==current)return
  if(!result.ok)throw Error(result.error)
  const {rows,columns}=result, cards=$('#cards'),body=$('tbody')
  cards.replaceChildren()
  body.replaceChildren()
  for(const [label,value] of Object.entries({Rows:rows,Columns:columns.length,Numeric:columns.filter(c=>c.type==='Number').length,'Missing cells':columns.reduce((n,c)=>n+c.missing,0)})){
   const card=add(cards,'div','')
   card.className='card'
   add(card,'small',label.toUpperCase())
   add(card,'b',value.toLocaleString())
  }
  for(const c of columns){
   const tr=add(body,'tr','')
   for(const v of [c.name,c.type,c.distinct,c.missing])add(tr,'td',v).dir='auto'
   const td=add(tr,'td',''),fraction=1-c.missing/rows
   add(td,'progress','').value=fraction
   td.append((fraction*100).toFixed(1)+'%')
   for(const key of ['min','mean','median','max'])add(tr,'td',c[key]==null?'—':c[key].toLocaleString(undefined,{maximumSignificantDigits:9}))
  }
  status.textContent=file?.name||'Sample · Store sales.csv'
  $('#drop').hidden=true
  $('article').hidden=false
 }catch(e){if(ticket===current){status.className='bad';status.textContent=e.message}}
}
$('#demo').onclick=()=>run()
$('#submit').onclick=()=>run(new File([$('#csv').value],'Pasted CSV.csv',{type:'text/csv'}))
$('#clear').onclick=()=>{$('#csv').value='';$('#csv').focus()}
$('#pick').onclick=()=>$('#file').click()
$('#file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)run(f)}
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files.length)run(e.dataTransfer.files[0])}
