import { labs } from './labs/index.js'

const icons = {
	look: '<path d="M2 12Q12-4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.3"/>',
	track: '<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".5"/>',
	pick: '<path d="M12 2v5M6 17l-3-6 5-4h8l5 4-3 6M8 12l-2 2m10-2 2 2M9 16h6v6H9z"/>',
	follow: '<ellipse cx="7.5" cy="9.5" rx="3" ry="4.5" transform="rotate(-18 7 10)"/><path d="M7 17l4-1q1 4-1 4.5T7 17Z"/><ellipse cx="17" cy="6" rx="3" ry="4.4" transform="rotate(13 17 6)"/><path d="M14 12l4 1q-1 4-3 3.5T14 12Z"/>',
	balance: '<path d="M12 4v13M6 21h12M4 7l16-2M5 7l-3 8q3 3 6 0L5 7Zm14-2-3 8q3 3 6 0l-3-8Z"/>',
	wings: '<path d="M3 20C8 8 9 7 22 3q0 10-7 14-4 2-9 2m4-5q7-1 11-7M8 17q10-2 12-6"/>',
	view: '<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="4"/>',
	expand: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
	collapse: '<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
	pause: '<path stroke-width="3.7" d="M8.5 5v14M15.5 5v14"/>',
	play: '<path fill="currentColor" d="M6 4v16l13-8z"/>',
	restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
	chevron: '<path d="m6 9 6 6 6-6"/>',
	joints: '<path d="m6 16 4-9m4 0 4 6"/><circle cx="5" cy="18" r="2.8"/><circle cx="12" cy="5" r="2.8"/><circle cx="19" cy="16" r="2.8"/>',
	wire: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12L3 7m9 5 9-5"/>',
	signal: '<path d="M1 12h5l3-8 5 16 3-8h6"/>',
	external: '<path d="M6 18 18 6M7 6h11v11"/>'
}
export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(icons[name] ?? labs[name].icon)+'</svg>'
export const el = id => document.getElementById(id)
const deg = value => value.toFixed(1)+'°'
const cm = value => value.toFixed(1)+' cm'
export const modes = {
	look: {
		title: 'Look', toggle: 'Auto target',
		text: 'Drag the orange target. The neck turns and tilts at a limited speed. Idle motion and the automatic path are scripted.',
		data: s => [['Yaw', deg(s.pose.yaw), deg(s.target.yaw)], ['Pitch', deg(s.pose.pitch), deg(s.target.pitch)]],
		labels: ['Joint','Current','Target'], plot: ['Yaw', 'Target'], bounds: [-26,26]
	},
	track: {
		title: 'Track', toggle: 'Auto target',
		text: 'Drag the target or use its scripted path. Larger errors command faster turns. Sensor delay can cause overshoot.',
		slider: ['delay','Sensor delay',0,500,10,' ms'],
		data: s => [['Angular error', deg(s.error)],['Yaw response', deg(s.pose.yaw)],['Target yaw', deg(s.target.yaw)]],
		plot: ['Yaw','Target'], bounds: [-60,60]
	},
	pick: {
		title: 'Pick & place', button: 'Replay',
		text: 'A scripted sequence uses inverse kinematics to reach two points. The jaws can grip only within 1.8 mm of the peanut.',
		toggleParam: 'Move peanut out of reach',
		data: s => [['Phase',s.pick.phase],['Tip → '+(s.pick.far || s.time < 3.8 ? 'pickup' : 'tray'), (s.pick.error * 10).toFixed(1)+' mm'],
			['Grip',s.pick.held ? 'Holding' : s.pick.deposited ? 'Released' : 'Empty']],
		plot: ['Tip error'], bounds: [0,20]
	},
	follow: {
		title: 'Follow', toggle: 'Leader moves',
		text: 'The second crow follows a scripted route. The first measures the gap and switches between approaching, holding and backing up.',
		slider: s => ['gap','Target spacing',...s.rig.gap,1,' cm'],
		data: s => [['Distance',cm(s.follow.range)],['State',s.follow.state]],
		plot: ['Distance','Target'], bounds: [12,44]
	},
	balance: {
		title: 'Balance', button: 'Nudge',
		text: 'A nudge repeats every 4 s. A negative margin puts the projected center of mass outside the feet. This static test omits falls.',
		slider: ['lean','Body lean',-44,44,1,'°'],
		data: s => [['Actual lean',deg(s.pose.lean)],['Center offset',cm(s.stability.x)],['Stability margin',(s.stability.margin>=0?'+':'')+cm(s.stability.margin)]],
		plot: ['Margin','Boundary'], bounds: [-2,5]
	},
	wings: {
		title: 'Wings',
		text: 'A scripted cycle lifts both shoulders and unfolds the outer feathers. Change the sweep to inspect the hinges. No flight forces are modeled.',
		slider: ['amplitude','Max sweep',20,108,1,'°'],
		data: s => [['Shoulder L / R',deg(s.pose.shoulder)+' / '+deg(s.pose.shoulder)],['Elbow',deg(s.pose.elbow)],['Phase',s.phase]],
		plot: ['Shoulder','Elbow'], bounds: [0,111]
	},
	...labs
}
const lastChoice = { foundations: 'look', experiments: Object.keys(labs)[0] }
const topics = new Map()
const topicOf = key => labs[key] ? (labs[key].topic ?? 'Core') : 'Foundations'
const bankOf = key => topicOf(key) === 'Foundations' ? 'foundations' : 'experiments'
export function setup(select) {
	for (const key of Object.keys(labs)) {
		const topic = topicOf(key)
		if (topic === 'Foundations' || topics.has(topic)) continue
		topics.set(topic,key)
		const b = document.createElement('button')
		b.textContent = topic
		b.onclick = () => { if (b.getAttribute('aria-pressed') !== 'true') select(topics.get(topic)) }
		el('topics').append(b)
	}
	for (const bank of Object.keys(lastChoice)) {
		el(bank).onclick = () => {
			if (el(bank).getAttribute('aria-pressed') !== 'true') select(lastChoice[bank])
		}
	}
	document.querySelectorAll('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon))
	for (const [key, mode] of Object.entries(modes)) {
		const button = document.createElement('button')
		button.id = key
		button.innerHTML = icon(key)+mode.title
		button.onclick = () => select(key)
		el('modes').append(button)
	}
}

export function panel(s, action, edited) {
	const m = modes[s.mode], keys = Object.keys(modes)
	const bank = bankOf(s.mode)
	lastChoice[bank] = s.mode
	el('topics').hidden = bank === 'foundations'
	if (bank === 'experiments') {
		const topic = topicOf(s.mode)
		topics.set(topic,s.mode)
		for (const b of el('topics').children) b.setAttribute('aria-pressed',b.textContent === topic)
	}
	for (const id of Object.keys(lastChoice)) el(id).setAttribute('aria-pressed',id === bank)
	for (const k of keys) {
		el(k).hidden = topicOf(k) !== topicOf(s.mode)
		el(k).setAttribute('aria-pressed',s.mode === k)
	}
	const group = keys.filter(key => bankOf(key) === bank)
	el('counter').textContent = String(group.indexOf(s.mode)+1).padStart(2,'0')+' / '+group.length
	el('guide').hidden = !m.guide
	if (m.guide) {
		const [question, experiment, challenge, equation, assumptions] = m.guide
		const repo = 'https://github.com/andrewyu0/robocro/blob/main/'
		el('guide').innerHTML = `<summary>Experiment guide</summary>
			<h3>${question}</h3><p>${experiment}</p><p>${challenge}</p>
			<code>${equation}</code><p>${assumptions}</p>
			<div class="sources">
				<a href="${repo}src/labs/${s.mode}.js" target="_blank" rel="noopener">Model ${icon('external')}</a>
				<a href="${repo}tests/${s.mode}.test.js" target="_blank" rel="noopener">Tests ${icon('external')}</a>
			</div>`
	}
	el('title').textContent = m.title
	el('explain').textContent = m.text
	el('action').replaceChildren()
	el('parameter').replaceChildren()
	if (m.button || m.toggle || m.toggleParam) {
		if (m.button) {
			const b = document.createElement('button')
			b.className = 'command'
			b.textContent = m.button
			b.onclick = () => action(m.button)
			el('action').append(b)
		}
		if (m.toggle || m.toggleParam) {
			const b = document.createElement('button')
			b.className = 'switch'
			b.id = 'toggle'
			b.innerHTML = (m.toggle || m.toggleParam)+'<i></i>'
			b.onclick = () => action('toggle')
			el(m.toggle ? 'action' : 'parameter').append(b)
		}
	}
	const sliders = m.sliders ?? (m.slider ? [typeof m.slider === 'function' ? m.slider(s) : m.slider] : [])
	const params = s.lab ?? s
	sliders.forEach(([key, label, min, max, step, unit],i) => {
		const id = 'range'+(i || ''), value = 'value'+(i || '')
		el('parameter').insertAdjacentHTML('beforeend','<label for="'+id+'">'+label+'<output id="'+value+'"></output></label><input type="range" id="'+id+'">')
		const input = el(id)
		Object.assign(input,{ min, max, step, value: params[key] })
		const show = () => {
			el(value).textContent = params[key]+unit
			input.setAttribute('aria-valuetext', params[key]+unit)
		}
		input.oninput = () => {
			s.commandTick = s.ticks
			params[key] = Number(input.value)
			m.change?.(s,key)
			edited()
			show()
		}
		show()
	})
	const labels = m.labels ? '<div class="reading triple labels">'+m.labels.map(x=>'<span>'+x+'</span>').join('')+'</div>' : ''
	el('readings').innerHTML = labels + m.data(s).map(([name,...values]) =>
		'<div class="reading '+(m.labels?'triple':'')+'"><span>'+name+'</span>'+'<strong></strong>'.repeat(values.length)+'</div>').join('')
	el('legend').innerHTML = m.plot.map(l=>'<span>'+l+'</span>').join('')+'<small>6 s</small>'
}
function plot(s,m) {
	const canvas = el('plot'), ctx = canvas.getContext('2d')
	const w = canvas.clientWidth, h = canvas.clientHeight, f = Math.min(devicePixelRatio,2)
	if (canvas.width !== Math.floor(w*f) || canvas.height !== Math.floor(h*f)) {
		canvas.width = w*f
		canvas.height = h*f
	}
	ctx.setTransform(f,0,0,f,0,0)
	ctx.clearRect(0,0,w,h)
	const [lo,hi] = m.bounds, samples = s.history.flat().filter(v => v != null)
	const max = Math.max(hi,...samples), min = Math.min(lo,...samples)
	const left = s.lab ? 29 : 0
	if (left) {
		ctx.font = '10px monospace'
		ctx.fillStyle = '#64676a'
		ctx.textAlign = 'right'
		ctx.fillText(String(Number(max.toFixed(1))),left-5,9)
		ctx.fillText(String(Number(min.toFixed(1))),left-5,h-2)
	}
	ctx.strokeStyle = '#e9eae7'
	ctx.lineWidth = 1
	ctx.setLineDash([])
	ctx.beginPath()
	for (let i=0;i<=6;i++) {
		const x = left + Math.floor((w-left-1)*i/6)+.5, y = Math.floor((h-1)*i/6)+.5
		ctx.moveTo(x,0); ctx.lineTo(x,h)
		ctx.moveTo(left,y); ctx.lineTo(w,y)
	}
	ctx.stroke()
	m.plot.forEach((_,j) => {
		ctx.beginPath()
		ctx.strokeStyle = j ? '#f45219' : '#25272b'
		ctx.lineWidth = j ? 1.6 : 2
		ctx.setLineDash(j ? [4,3] : [])
		s.history.forEach((v,i) => {
			if (v[j] == null) return
			const x = left+(i+180-s.history.length)/179 * (w-left-4)+2, y = 4+(h-8)*(max-v[j])/(max-min)
			ctx.lineTo(x,y)
		})
		ctx.stroke()
	})
}
export function update(s) {
	const m = modes[s.mode]
	if (el('toggle')) el('toggle').setAttribute('aria-pressed',s.lab ? s.lab.enabled : m.toggle ? s.auto : s.pick.far)
	const format = x => String(x).padStart(2,'0')
	document.querySelector('time').textContent = format(Math.floor(s.time/60))+':'+format(Math.floor(s.time%60))+'.'+Math.floor(s.time*10)%10
	const rows = document.querySelectorAll('.reading:not(.labels)')
	m.data(s).forEach((row,i) => row.forEach((item,j) => {
		const cell = rows[i].children[j]
		if (cell.textContent !== item) cell.textContent = item
	}))
	plot(s,m)
}
