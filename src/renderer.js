import { labs } from './labs/index.js'
import * as T from '../vendor/three-0.169.0.module.min.js'
import { crow } from './model.js'
import { crow as anime, accent } from './anime.js'
import { group, part, oval, disc } from './geometry.js'
import { rigs, support, direction, nutRadius } from './kinematics.js'
import { orbit } from './camera.js'
import { software } from './software.js'

function tabletop(scene,tray) {
	const props = group(scene)
	const stone = new T.MeshStandardMaterial({ color: 0xb8bab8 })
	const pad = new T.MeshStandardMaterial({ color: 0x54575b })
	const shell = new T.MeshStandardMaterial({ color: 0xd6934b })
	const height = tray.y - nutRadius
	const stand = group(props)
	disc(stand, stone, [0, height / 2, 0], 2.55, height - .02)
	disc(stand, pad, [0, height - .08, 0], 2.56, .16)
	disc(stand, accent, [0, height - .45, 0], 2.56, .1)
	const dish = group(props, tray.x, 0, tray.z)
	disc(dish, stone, [0, .35, 0], 3.4, .7)
	disc(dish, stone, [0, height / 2, 0], 1.5, height - .5)
	disc(dish, pad, [0, height - .43, 0], 3.69, .86)
	disc(dish, accent, [0, height - .05, 0], 3.78, .12)
	part(dish, new T.TorusGeometry(3.58, .28, 12, 56), stone, 0, height + .17, 0).rotation.x = Math.PI / 2
	const nut = group(props)
	oval(nut, shell, [0,0,0], [.8, nutRadius, nutRadius])
	for (const i of [-1, 1]) oval(nut, shell, [i * .72, 0, 0], [.81, nutRadius, nutRadius])
	for (const i of [-1, 1]) {
		const groove = part(nut, new T.TorusGeometry(.611, .034, 6, 24), shell, i * .48, 0, 0)
		groove.rotation.y = Math.PI / 2
	}
	return { props, stand, nut }
}
function springPad(scene) {
	const root = group(scene)
	const steel = new T.MeshStandardMaterial({ color: 0x989c9f, metalness: .32 })
	const rubber = new T.MeshStandardMaterial({ color: 0x383b3f })
	disc(root, rubber, [0,.23,0], 3.2,.46)
	const stem = disc(root, steel, [0,0,0], 1.7,1)
	const collar = disc(root, rubber, [0,0,0], 2.1,.35)
	const pad = group(root)
	disc(pad, rubber, [0,-.31,0], 2.5,.62)
	disc(pad, accent, [0,-.42,0], 2.52,.12)
	const helix = Array.from({length:101},(_,i) => {
		const a = i*Math.PI/10
		return new T.Vector3(1.45*Math.sin(a),i/100,1.45*Math.cos(a))
	})
	const spring = part(root,new T.TubeGeometry(new T.CatmullRomCurve3(helix),140,.086,6),steel,0,0,0)
	return s => {
		root.visible = s.mode === 'contact'
		if (!root.visible) return
		const {restY,height,z} = s.lab
		const base = restY-6
		root.position.z = z
		stem.position.y = base/2
		stem.scale.y = collar.position.y = spring.position.y = base
		spring.scale.y = height-base-.62
		pad.position.y = height
	}
}
function display(canvas, scene) {
	const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
	if (!gl) { canvas.dataset.renderer = 'cpu'; return software(canvas) }
	const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
	canvas.dataset.renderer = 'webgl2'
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
	renderer.shadowMap.enabled = true
	renderer.shadowMap.type = T.PCFSoftShadowMap
	const key = new T.DirectionalLight(0xfffaf1, 2.3)
	key.position.set(34, 70, 39)
	key.castShadow = true
	key.shadow.mapSize.set(1536, 1536)
	Object.assign(key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: .5, far: 150 })
	key.shadow.normalBias = .05
	key.shadow.bias = -.00025
	const rim = new T.DirectionalLight(0xe5efff, 3.4)
	rim.position.set(-14, 16, -20)
	const side = new T.DirectionalLight(0xf3f6ff, 1.09)
	side.position.set(6, 2, -8)
	scene.add(new T.HemisphereLight(0xf5f7ff, 0xf9f9ff, 1.4), key, rim, side)
	const floor = part(scene, new T.PlaneGeometry(130, 130), new T.ShadowMaterial({ opacity: .028 }), 0, 0, 0)
	floor.rotation.x = -Math.PI / 2
	floor.castShadow = false
	return { resize: (w,h) => renderer.setSize(w,h,false), render: (s,c) => renderer.render(s,c) }
}

const orange = '#f45219'
const vec = (x, y, z) => new T.Vector3(x, y, z)
const world = node => node.getWorldPosition(new T.Vector3())
function path(ctx, points, color, size = 1, dash = []) {
	ctx.beginPath()
	points.forEach(({ x,y }, i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
	ctx.strokeStyle = color
	ctx.lineWidth = size
	ctx.setLineDash(dash)
	ctx.stroke()
	ctx.setLineDash([])
}
function dot(ctx, { x,y }, radius, fill, stroke = '', size = 1) {
	ctx.beginPath()
	ctx.arc(x, y, radius, 0, Math.PI * 2)
	if (fill) { ctx.fillStyle = fill; ctx.fill() }
	if (stroke) { ctx.lineWidth = size; ctx.strokeStyle = stroke; ctx.stroke() }
}

export function viewport(moveTarget) {
	const canvas = document.querySelector('#robot')
	const hinges = document.querySelector('#hinges')
	const bg = document.querySelector('#floor').getContext('2d')
	const fg = document.querySelector('#overlay').getContext('2d')
	const scene = new T.Scene()
	const updatePad = springPad(scene)
	const models = new Map()
	function modelFor(variant) {
		if (!models.has(variant)) {
			const make = variant === 'anime' ? anime : crow
			const root = group(scene)
			const table = tabletop(root,rigs[variant].tray)
			const payload = table.nut.clone()
			root.add(payload)
			models.set(variant, { root, bird: make(root), friend: make(root), payload, ...table })
		}
		for (const [key,model] of models) model.root.visible = key === variant
		return models.get(variant)
	}
	const output = display(canvas, scene)
	let w, h, target, wires = false
	const view = orbit(canvas, (p, dx, dy) => {
		if (dx === undefined) return target && Math.hypot(p.x - target.x, p.y - target.y) < 26
		moveTarget(dx,dy)
	})
	const { project, camera } = view
	const drawing = { fg, bg, path, dot, orange, at: (x,y,z) => project(vec(x,y,z)) }
	function resize() {
		w = canvas.clientWidth
		h = canvas.clientHeight
		if (!w || !h) return
		const f = Math.min(devicePixelRatio, 2)
		for (const ctx of [bg, fg]) {
			ctx.canvas.width = w * f
			ctx.canvas.height = h * f
			ctx.setTransform(f, 0, 0, f, 0, 0)
		}
		view.resize(w,h)
		output.resize(w,h)
	}
	new ResizeObserver(resize).observe(canvas)
	resize()
	function ground() {
		bg.clearRect(0,0,w,h)
		const fade = bg.createLinearGradient(0, 0, 0, h)
		fade.addColorStop(0, 'rgba(72,76,80,0)')
		fade.addColorStop(.45, 'rgba(72,76,80,.054)')
		fade.addColorStop(1, 'rgba(72,76,80,.16)')
		const extent = 230
		for (let i = -extent; i <= extent; i += 5) {
			path(bg, [project(vec(i,0,-extent)), project(vec(i,0,extent))], fade, .85)
			path(bg, [project(vec(-extent,0,i)), project(vec(extent,0,i))], fade, .85)
		}
	}
	function shade(x,z,rx,rz,opacity) {
		const o = project(vec(x,0,z)), a = project(vec(x+rx,0,z)), b = project(vec(x,0,z+rz))
		bg.save()
		bg.transform(a.x-o.x,a.y-o.y,b.x-o.x,b.y-o.y,o.x,o.y)
		const shade = bg.createRadialGradient(0,0,0,0,0,1)
		shade.addColorStop(0, 'rgba(16,19,29,'+opacity+')')
		shade.addColorStop(.54, 'rgba(16,19,29,'+opacity*.37+')')
		shade.addColorStop(1, 'rgba(16,19,29,0)')
		bg.fillStyle = shade
		bg.fillRect(-1,-1,2,2)
		bg.restore()
	}
	function drawCrow(model, pose, inspect) {
		model.renderPose(pose)
		shade(pose.x,pose.z,12,12,.22)
		const a = pose.heading * Math.PI / 180
		if (pose.feet) {
			for (const foot of pose.feet) shade(foot.x,foot.z,4.2,5.8,.48/(1+foot.y))
		} else for (const i of [-1,1]) {
			shade(pose.x + i*3.2*Math.cos(a), pose.z - i*3.2*Math.sin(a), 4.2, 5.8, .48/(1+pose.hop))
		}
		if (inspect) {
			const pts = model.joints.map(j => project(world(j)))
			for (const [i,j] of model.edges ?? [[0,2],[1,2],[2,3],[3,8],[4,2],[4,5],[6,2],[6,7]]) {
				path(fg,[pts[i],pts[j]], '#ff7a41', 1.5)
			}
			for (const p of pts) dot(fg, p, 4.6, '#fff', orange, 2)
		}
	}
	function gazeGuide(s,bird) {
		const d = direction(s.target.yaw, s.target.pitch)
		const { headY,headZ,targetRadius:r } = s.rig
		target = project(vec(d.x*r, headY + d.y*r + s.pose.hop, headZ + d.z*r))
		const tip = world(bird.tips[0]).lerp(world(bird.tips[1]), .5)
		path(fg, [project(tip), target], orange, 1.5, [4,4])
		const radius = Math.max(11, Math.min(18, view.scale * .92))
		dot(fg, target, radius, '#ff5a1812', orange, 1.25)
		dot(fg, target, radius * .42, orange)
		for (let i=0;i<4;i++) {
			const v = i * Math.PI / 2
			const arm = r => ({ x: target.x + Math.cos(v)*r, y: target.y + Math.sin(v)*r })
			path(fg, [arm(radius-2), arm(radius+4)], orange, 1.3)
		}
		canvas.dataset.target = [target.x,target.y].join(',')
	}
	function balanceGuide(s) {
		const { x,y,z,margin } = s.stability
		const center = project(vec(x,y,z)), point = project(vec(x,0,z))
		const corners = support.map(([a,b]) => project(vec(a,0,b)))
		path(fg,[...corners, corners[0]], '#21252a', 1.6)
		fg.fillStyle = '#ff661d30'
		fg.fill()
		path(fg,[center,point],orange,2,[4,4])
		dot(fg,center,5,orange,'white',1.5)
		dot(fg,point,7,margin >= 0 ? orange : '#c91d14','white',2)
		dot(fg,point,13,null,orange,1.4)
	}
	function guides() {
		const origin = project(vec(0,0,0))
		const base = { x: w < 610 ? 39 : 44, y: w < 610 ? view.controlsTop-22 : h-48 }
		const axes = [vec(1,0,0),vec(0,1,0),vec(0,0,1)]
		fg.font = '10px monospace'
		fg.textAlign = 'center'
		fg.fillStyle = '#53565b'
		axes.forEach((v,i) => {
			const p = project(v)
			const along = d => ({ x: base.x + (p.x-origin.x)*d/view.scale, y: base.y + (p.y-origin.y)*d/view.scale })
			const end = along(21), label = along(31)
			path(fg,[base,end],'#6b6e71',1.2)
			fg.fillText('XYZ'[i],label.x,label.y+3)
		})
		dot(fg,base,2.4,'#424548')
		const cm = view.scale > 24 ? 2 : view.scale < 8 ? 10 : 5
		const x = w - 22, left = x - cm*view.scale, y = w < 610 ? view.controlsTop-13 : h-30
		path(fg,[{x:left,y:y-5},{x:left,y},{x,y},{x,y:y-5}],'#64666a',1)
		fg.fillText(cm+' cm',(left+x)/2,y-11)
	}
	function draw(s, joints, wireframe) {
		if (!w || !h) return
		const { bird, friend, payload, props, stand, nut } = modelFor(s.variant)
		const { tray } = s.rig
		if (wireframe !== wires || canvas.dataset.variant !== s.variant) {
			canvas.dataset.variant = s.variant
			wires = wireframe
			bird.base.traverse(m => { if (m.isMesh) m.material.wireframe = wires })
		}
		fg.clearRect(0,0,w,h)
		ground()
		updatePad(s)
		drawCrow(bird, s.pose, joints)
		if (joints && s.variant === 'natural') {
			const [ankle,hock,knee,hip] = [1,11,12,14].map(i=>world(bird.joints[i]))
			const angle = (a,b,c) => Math.round(a.clone().sub(b).angleTo(c.clone().sub(b))*180/Math.PI)
			hinges.textContent = 'Knee '+angle(hip,knee,hock)+'°  ·  Hock '+angle(knee,hock,ankle)+'°'
		} else if (hinges.textContent) hinges.textContent = ''
		friend.base.visible = s.mode === 'follow'
		props.visible = s.mode === 'pick'
		payload.visible = s.mode === 'grip'
		if (payload.visible) {
			const { x,y,z } = s.lab.object
			payload.position.set(x,y,z)
			shade(x,z,2.4,1.6,.26)
		}
		target = null
		if (s.mode === 'look' || s.mode === 'track') gazeGuide(s,bird)
		else delete canvas.dataset.target
		if (friend.base.visible) {
			drawCrow(friend, s.leader, joints)
			const a = [s.pose,s.leader].map(p => project(vec(p.x,0,p.z)))
			path(fg,a,orange,1.6,[5,4])
			a.forEach(p => dot(fg,p,4,orange,'white',1.5))
		}
		if (props.visible) {
			const { start, nut: n, held } = s.pick
			stand.position.set(start.x, 0, start.z)
			nut.position.set(n.x,n.y,n.z)
			nut.rotation.y = held ? s.pose.yaw * Math.PI / 180 : 0
			shade(start.x,start.z,5,5,.38)
			shade(tray.x,tray.z,6,6,.38)
		}
		if (s.mode === 'balance') balanceGuide(s)
		if (s.lab) labs[s.mode].draw?.(s,drawing)
		output.render(scene,camera)
		guides()
		canvas.dataset.view = [...camera.position.toArray(),view.scale].map(x=>x.toFixed(4)).join(',')
	}
	return { draw, reset: view.reset }
}
