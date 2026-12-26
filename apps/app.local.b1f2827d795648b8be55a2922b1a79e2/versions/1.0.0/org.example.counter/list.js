const output = document.querySelector('output')
output.value = localStorage.getItem('pocket-list') || '0'
document.querySelector('button').onclick = () => {
  output.value = String(Number(output.value) + 1)
  localStorage.setItem('pocket-list', output.value)
}
