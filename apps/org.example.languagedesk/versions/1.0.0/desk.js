'use strict'
const locale = window.Aivo.locale
let changes = -1
locale.onChange(profile => {
  document.getElementById('profile').textContent = profile.locale + ' · ' + profile.direction.toUpperCase()
  document.getElementById('count').textContent = locale.text('changes', {count: ++changes})
})
