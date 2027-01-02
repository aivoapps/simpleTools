/* MIT License

Copyright (c) 2027 Fieldglass contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
function profile({csv}) {
 try {
  if(typeof csv!=='string'||csv.length>60000) throw Error('Limit the CSV to 60,000 characters.')
  const data=[]
  let row=[], field='', quoted=false, closed=false
  csv=csv.replace(/^\uFEFF/,'')
  for(let i=0;i<=csv.length;i++){
   let c=csv[i]
   if(quoted){
    if(c===undefined) throw Error('Unclosed quoted field.')
    if(c!=='"') field+=c
    else if(csv[i+1]==='"'){field+='"';i++}
    else {quoted=false;closed=true}
   } else if(c===undefined||c===','||c==='\n'||c==='\r'){
    if(row.length||field||closed||c===',') row.push(field.trim())
    field='';closed=false
    if(c!==','){
     if(row.length){
      if(row.length>100) throw Error('Up to 100 columns supported.')
      if(data.length&&row.length!==data[0].length) throw Error('Check field count in record '+(data.length+1)+'.')
      data.push(row)
     }
     row=[]
     if(c==='\r'&&csv[i+1]==='\n')i++
    }
   } else if(closed||c==='"'&&field) throw Error('Unexpected character near quote at position '+(i+1)+'.')
   else if(c==='"') quoted=true
   else field+=c
  }
  if(data.length<2) throw Error('Include a header and at least one data row.')
  const header=data.shift()
  const columns=header.map((name,i)=>{
   if(name.length>100)throw Error('Column headings must be 100 characters or fewer.')
   const values=data.map(r=>r[i]).filter(Boolean)
   const col={name:name||'Column '+(i+1),missing:data.length-values.length,distinct:new Set(values).size,type:values.length?'Text':'Empty'}
   if(values.length&&values.every(v=>/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v)&&Number.isFinite(+v))){
    const a=values.map(Number).sort((x,y)=>x-y),n=a.length,k=n>>1
    Object.assign(col,{type:'Number',min:a[0],max:a[n-1],mean:a.reduce((m,x,j)=>m*(j/(j+1))+x/(j+1),0),median:n%2?a[k]:a[k-1]/2+a[k]/2})
   }
   return col
  })
  const result={ok:true,rows:data.length,columns}
  if(new TextEncoder().encode(JSON.stringify(result)).length>60000) throw Error('Shorten the column headings.')
  return result
 }catch(e){return {ok:false,error:e.message}}
}

function analyse(input){return profile(input)}