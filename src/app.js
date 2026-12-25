import { labs } from './labs/index.js'
import { initial, playbackStep } from './simulation.js'
import { dt } from './controllers.js'
import { clamp } from './kinematics.js'
import { viewport } from './renderer.js'
import { modes, setup, panel, update, icon, el } from './ui.js'

let state, variant = 'natural', running = true, accumulator = 0, last, joints = false, wire = false
const view = viewport((dx,dy) => {
	state.auto = false
	state.target.yaw = clamp(state.target.yaw + dx * 4, -45, 45)
	state.target.pitch = clamp(state.target.pitch - dy * 3, -39, 30)
})
function play(on) {
	running = on
	const label = on ? 'Pause' : 'Play'
	el('play').title = label
	el('play').setAttribute('aria-label',label)
	el('play').innerHTML = icon(label.toLowerCase())
	el('status').textContent = on ? 'Live' : 'Paused'
	el('status').parentElement.classList.toggle('paused',!on)
}
function reset(mode, far = false) {
	accumulator = 0
	state = initial(mode, far, variant)
	panel(state, action)
	update(state)
}
function action(type) {
	state.commandTick = state.ticks
	if (state.lab) {
		labs[state.mode].action(state,type)
		if (type !== 'toggle') play(true)
	} else if (state.mode === 'pick') {
		reset('pick', type === 'toggle' ? !state.pick.far : state.pick.far)
		if (type !== 'toggle') play(true)
	} else if (type === 'Nudge') {
		state.nudge = state.time
		play(true)
	} else {
		state.auto = !state.auto
	}
}
function select(mode) {
	view.reset(mode, variant)
	reset(mode)
	play(true)
}
for (const button of document.querySelectorAll('.variant button')) {
	button.onclick = () => {
		if (variant === button.id) return
		variant = button.id
		for (const id of ['natural','anime']) el(id).setAttribute('aria-pressed',variant === id)
		select(state.mode)
	}
}
function fromLink() {
	const key = location.hash.slice(1)
	select(Object.hasOwn(modes,key) ? key : 'look')
}
setup(key => {
	history.replaceState(null,'','#'+key)
	select(key)
})
window.addEventListener('hashchange',fromLink)
fromLink()
el('play').onclick = () => play(!running)
el('restart').onclick = () => reset(state.mode)
el('reset-view').onclick = () => view.reset()
el('joints').onclick = () => el('joints').setAttribute('aria-pressed', joints = !joints)
el('wire').onclick = () => el('wire').setAttribute('aria-pressed', wire = !wire)
el('expand').onclick = () => {
	const expanded = document.body.classList.toggle('expanded')
	const label = expanded ? 'Collapse view' : 'Expand view'
	el('expand').setAttribute('aria-label',label)
	el('expand').title = label
	el('expand').innerHTML = icon(expanded ? 'collapse' : 'expand')
}
window.addEventListener('keydown',e => {
	if (e.key === 'Escape' && document.body.classList.contains('expanded')) el('expand').click()
})

let lastReadout = -Infinity, dirty = true
// A paused simulator still responds to camera changes and inspection controls.
const invalidate = () => { dirty = true }
for (const event of ['pointermove','wheel','keydown','click','input']) {
	document.addEventListener(event, invalidate, { passive: true })
}
new ResizeObserver(invalidate).observe(el('robot'))
function frame(now) {
	if (!running && !dirty) {
		last = now
		requestAnimationFrame(frame)
		return
	}
	dirty = false
	if (running && last !== undefined) {
		accumulator += Math.min(.1,(now-last)/1000) * Number(el('speed').value)
		while (accumulator >= dt) {
			playbackStep(state)
			accumulator -= dt
		}
	}
	last = now
	view.draw(state,joints,wire)
	if (!running || now-lastReadout >= 50) {
		update(state)
		lastReadout = now
	}
	requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

if ('serviceWorker' in navigator) {
	navigator.serviceWorker.register('./sw.js').catch(() => {
		// Private browsing may disable persistent storage. The loaded scene still works.
	})
}
