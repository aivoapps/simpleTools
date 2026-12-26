'use strict'
const items = ['Water bottle', 'Keys', 'Wallet', 'Headphones']
const boxes = items.map(item => {
  const row = document.createElement('label')
  const box = document.createElement('input')
  box.type = 'checkbox'
  const text = document.createElement('span')
  text.textContent = item
  row.append(box, text)
  document.querySelector('section').append(row)
  box.addEventListener('change', update)
  return box
})
function update() {
  const count = boxes.filter(box => box.checked).length
  document.querySelector('progress').value = count
  document.querySelector('#progress').textContent = count === items.length
    ? 'All packed!' : count + ' of ' + items.length + ' packed'
  try {
    localStorage.setItem('pocket-list', boxes.map(box => Number(box.checked)).join(''))
  } catch {
    document.querySelector('#note').textContent = 'Storage unavailable. Changes are temporary.'
  }
}
document.querySelector('button').onclick = () => {
  boxes.forEach(box => { box.checked = false })
  update()
}
try {
  const saved = localStorage.getItem('pocket-list') || ''
  boxes.forEach((box, index) => { box.checked = saved[index] === '1' })
} catch {}
update()
