'use strict'
const solo = document.body.dataset.screen === 'solo'
let screenId = solo ? 'home' : document.body.dataset.screen
const note = document.getElementById('note')
const statusLine = document.getElementById('status')
// Deliberately use the same key across isolated group members.
const key = () => solo ? 'trail.' + screenId : 'trail.note'
function render() {
  const {text} = Aivo.locale
  document.getElementById('heading').textContent = text(screenId)
  document.getElementById('hint').textContent = text(screenId + 'Hint')
  for (const button of document.querySelectorAll('[data-page]'))
    button.hidden = button.dataset.page === screenId
}
function enter() {
  note.value = localStorage.getItem(key()) || ''
  render()
}
note.oninput = () => localStorage.setItem(key(), note.value)
for (const button of document.querySelectorAll('[data-page]')) {
  button.onclick = async () => {
    const next = button.dataset.page
    if (solo) {
      screenId = next
      enter()
      return
    }
    try {
      if (next === 'home') await Aivo.navigation.back()
      else await Aivo.navigation.open('org.example.trail.' + next)
    } catch (error) {
      statusLine.textContent = Aivo.locale.text('unavailable') + ' (' + error.code + ')'
    }
  }
}
Aivo.locale.onChange(render)
Aivo.locale.ready.then(enter)
