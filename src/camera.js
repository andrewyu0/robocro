import { labs } from './labs/index.js'
import * as T from '../vendor/three-0.169.0.module.min.js'
import { clamp, rad } from './kinematics.js'

const home = {
	look: [71, 10, 37, 56, 11.6, -.45], track: [61, 14, 40, 57, 12.3, .5],
	follow: [91, 29, 102, 158, 8, 0], pick: [48, 17, 40, 49, 11, 2],
	balance: [31, 20, 39, 51, 10.7, 0], wings: [22, 14, 39, 57, 11.9, 0]
}
const animeHome = {
	look: [42,13,37,40,11.85,3.45], track: [58,14,41,47,13.8,4],
	follow: [96,32,75,91,9.2,0], pick: [42,24,39,43,10.4,4.9],
	balance: [27,23,39,48,10.7,0], wings: [19,14,38,47,11.9,0]
}
export function orbit(element, onTarget) {
	const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 450)
	const center = new T.Vector3()
	let yaw, elevation, height, width, zoom, scale, mode, lift, controls
	let w = 1, h = 1, draggingTarget = false
	function update() {
		// Frame the work area just above the controls. Anchor to the default
		// framing so moving, orbiting or zooming never moves the scrub target.
		const fit = Math.min(w / width, Math.max(h*.55,h-82) / height)
		lift = Math.min(34,h*.11)
		const below = Math.max(10, Math.round(h/2+lift-.42*fit*height-84))
		element.parentElement.style.setProperty('--deck-bottom',below+'px')
		controls = h - below - 84
		scale = fit * zoom
		camera.left = -w / (2 * scale)
		camera.right = -camera.left
		camera.top = (h/2-lift) / scale
		camera.bottom = (-h/2-lift) / scale
		const a = yaw * rad, b = elevation * rad
		camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
		camera.position.multiplyScalar(180).add(center)
		camera.lookAt(center)
		camera.updateMatrixWorld()
		camera.updateProjectionMatrix()
	}
	let variant = 'natural'
	function reset(next = mode, model = variant) {
		variant = model
		mode = next
		const [az, el, vh, vw, y, z] = (variant === 'anime' ? animeHome : home)[mode] ?? labs[mode].camera
		yaw = az
		elevation = el
		height = vh
		width = vw
		zoom = 1
		center.set(0, y, z)
		update()
	}
	function resize(x, y) { w = x; h = y; update() }
	function project(v) {
		const p = v.clone().project(camera)
		return { x: (1 + p.x) * w / 2, y: (1 - p.y) * h / 2 }
	}
	function pan(x, y) {
		center.add(new T.Vector3(-x / scale, y / scale, 0).applyQuaternion(camera.quaternion))
	}
	function magnify(anchor, factor) {
		const old = zoom
		zoom = clamp(zoom * factor, .53, 4.5)
		pan((w / 2 - anchor.x) * (1 - old / zoom), (h / 2 - lift - anchor.y) * (1 - old / zoom))
		update()
	}
	const pointers = new Map()
	const point = e => {
		const rect = element.getBoundingClientRect()
		return { x: e.clientX - rect.left, y: e.clientY - rect.top }
	}
	const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
	const span = (a, b) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
	element.addEventListener('wheel', e => {
		e.preventDefault()
		magnify(point(e), Math.exp(-e.deltaY * (e.deltaMode ? .04 : .0018)))
	}, { passive: false })
	element.addEventListener('pointerdown', e => {
		if (pointers.size >= 2) return
		element.setPointerCapture(e.pointerId)
		pointers.set(e.pointerId, point(e))
		draggingTarget = pointers.size === 1 && onTarget(point(e))
		element.style.cursor = 'grabbing'
	})
	element.addEventListener('pointermove', e => {
		const old = pointers.get(e.pointerId), next = point(e)
		if (!old) {
			element.style.cursor = onTarget(next) ? 'move' : 'grab'
			return
		}
		pointers.set(e.pointerId, next)
		const dx = next.x - old.x, dy = next.y - old.y
		if (pointers.size === 2) {
			const other = [...pointers.values()].find(p => p !== next)
			const a = midpoint(old, other), b = midpoint(next, other)
			magnify(a, span(next, other) / span(old, other))
			pan(b.x - a.x, b.y - a.y)
		} else if (draggingTarget) {
			onTarget(next, dx / scale, dy / scale)
		} else if (e.shiftKey || e.buttons === 2) {
			pan(dx, dy)
		} else {
			yaw -= dx * .42
			elevation = clamp(elevation + dy * .38, -32, 83)
		}
		update()
	})
	const end = e => {
		pointers.delete(e.pointerId)
		element.style.cursor = 'grab'
		draggingTarget = false
	}
	for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(event, end)
	element.addEventListener('contextmenu', e => e.preventDefault())
	element.addEventListener('keydown', e => {
		if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', 'Home'].includes(e.key)) return
		e.preventDefault()
		if (e.key === 'Home') reset()
		if (e.key === 'ArrowLeft') yaw -= 5
		if (e.key === 'ArrowRight') yaw += 5
		if (e.key === 'ArrowUp') elevation = clamp(elevation + 5, -32, 83)
		if (e.key === 'ArrowDown') elevation = clamp(elevation - 5, -32, 83)
		if ('+=-'.includes(e.key)) magnify({ x: w / 2, y: h / 2 }, e.key === '-' ? .88 : 1.14)
		update()
	})
	reset('look')
	return { camera, project, reset, resize, get scale() { return scale }, get controlsTop() { return controls } }
}
