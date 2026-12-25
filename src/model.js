import * as T from '../vendor/three-0.169.0.module.min.js'
import { rad, rigs, clamp } from './kinematics.js'
import { group, part, oval, disc, band, loft, paint } from './geometry.js'

const { headY, headZ, hipY, hinge, jawLength } = rigs.natural
const sides = [-1, 1]
const v = (x,y,z) => new T.Vector3(x,y,z)
const black = paint(0x0e0f12,.65), graphite = paint(0x27292d,.47,.22)
const titanium = paint(0x777d84,.42,.62), talon = paint(0x141418,.34)
const bill = paint(0x1a1c20,.42), iris = paint(0x211b19,.34), glass = paint(0x040508,.21)
const glint = new T.MeshBasicMaterial({ color: 0xdde7f3 })
const plumage = paint(0x21242a,.74)
const vane = paint(0x20242c,.65)
vane.side = T.DoubleSide
vane.vertexColors = true

// Seeded, lengthwise striations. All appearance data is generated locally.
function comb() {
	const n = 512, pixels = new Uint8Array(n*n*4)
	let seed = 23
	const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296
	for (let x=0; x<n; x++) {
		let f = 0
		for (let y=0; y<n; y++) {
			const i = (y*n+x)*4
			f = .84*f + (random()-.5)*41
			const g = clamp(193 + f + 31*random(),90,255)
			pixels.set([g,g,g,255],i)
		}
	}
	const map = new T.DataTexture(pixels,n,n)
	map.wrapS = map.wrapT = T.RepeatWrapping
	map.magFilter = T.LinearFilter
	map.minFilter = T.LinearMipmapLinearFilter
	map.generateMipmaps = true
	map.needsUpdate = true
	return map
}
plumage.map = comb()
plumage.bumpMap = plumage.map
plumage.bumpScale = .038
vane.map = plumage.map
vane.bumpMap = plumage.map
vane.bumpScale = .018

// Each section gives forward position, lower contour, upper contour and
// half breadth. One continuous surface runs from rump through neck to crown.
const profile = [
	[-13,7.2,7.3,.07], [-11.5,6.8,9.2,1.96], [-9,6.65,10.9,2.94],
	[-6,6.55,13.06,3.62], [-3,6.82,15.52,4.12], [-1,7.37,17.1,4.33],
	[1,8.23,18.83,4.46], [3,9.52,20.31,4.23], [5,10.98,21.99,3.81],
	[6.7,13.08,23.59,3.43], [7.8,15.86,24.48,3.25], [8.56,18.08,24.88,3.11],
	[9.35,19.33,24.96,2.96], [10.3,19.92,24.66,2.66], [11.4,20.49,23.99,1.96],
	[12.2,21.12,23.06,1.15], [12.7,21.83,22.04,.07]
]
function section(i,t) {
	return profile[i].map((b,j) => {
		const a = profile[Math.max(0,i-1)][j], c = profile[i+1][j], d = profile[Math.min(profile.length-1,i+2)][j]
		return b + .5*t*((c-a) + t*((2*a-5*b+4*c-d) + t*(3*(b-c)+d-a)))
	})
}

function contour(body) {
	const points = [], uv = [], faces = [], weights = []
	const n = 64, m = 96
	for (let j=0; j<=m; j++) {
		const k = Math.min(profile.length-2,Math.floor(j/6))
		const [z,low,high,w] = section(k,j/6-k)
		for (let i=0; i<=n; i++) {
			const a = i*Math.PI*2/n
			const y = low + (high-low)*(.5+.5*Math.cos(a))
			const x = w*Math.sin(a)*(1-.065*Math.cos(a))
			points.push(x,y,z)
			const u = clamp((y + .76*z - 18)/8.3,0,1)
			weights.push(u*u*(3-2*u))
			uv.push(i/n*1.45+.024*Math.sin(a*2+z*.09),z*.037+y*.019)
			if (j && i) {
				const q = j*(n+1)+i
				faces.push(q-n-2,q-1,q,q-n-2,q,q-n-1)
			}
		}
	}
	const geometry = new T.BufferGeometry()
	geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
	geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
	geometry.setIndex(faces)
	const mesh = part(body,geometry,plumage,0,0,0)
	mesh.frustumCulled = false
	const pos = geometry.attributes.position
	const center = v(0,headY,headZ), p = v(), local = new T.Quaternion()
	// Blend the neck rotation from the rigid face down to the shoulders.
	return rotation => {
		for (let i=0; i<pos.count; i++) {
			if (!weights[i]) continue
			local.identity().slerp(rotation,weights[i])
			p.fromArray(points,i*3).sub(center).applyQuaternion(local).add(center)
			pos.setXYZ(i,p.x,p.y,p.z)
		}
		pos.needsUpdate = true
		geometry.computeVertexNormals()
		const normal = geometry.attributes.normal
		for (let i=0; i<pos.count; i+=n+1) {
			p.fromBufferAttribute(normal,i).add(v().fromBufferAttribute(normal,i+n)).normalize()
			for (const index of [i,i+n]) normal.setXYZ(index,p.x,p.y,p.z)
		}
	}
}

function makeFace(face, joints) {
	const eyes = []
	for (const s of sides) {
		const socket = group(face, s*2.86,.69,1.06)
		socket.rotation.y = s*1.22
		socket.rotation.x = -.16
		oval(socket,black,[0,0,-.1],[.79,.695,.23])
		const eye = group(socket)
		oval(eye,iris,[0,0,.06],[.53,.53,.21])
		oval(eye,glass,[0,0,.135],[.41,.41,.18])
		oval(eye,glint,[-.128,.18,.298],[.098,.073,.024])
		oval(eye,glint,[.074,.236,.279],[.032,.024,.012])
		eyes.push(eye)
	}
	const beak = group(face,0,0,hinge)
	joints.push(beak)
	const top = group(beak), bottom = group(beak)
	loft(top,bill,[[-1.25,0,0,.36],[-.55,1.64,.67,.65],[.4,1.57,.76,.73],
		[1.45,1.23,.71,.69],[2.7,.93,.59,.58],[4.1,.61,.38,.38],[5,.32,.21,.21],
		[5.53,.085,.065,.065],[5.68,0,0,-.05]],.91)
	loft(bottom,graphite,[[-1.35,0,0,-.43],[-.65,1.61,.59,-.59],[.47,1.52,.57,-.56],
		[1.64,1.11,.49,-.49],[3.18,.74,.31,-.31],[4.95,.29,.116,-.116],[5.6,0,0,0]],.87)
	for (const s of sides) {
		const nostril = oval(top,black,[s*.96,1.057,1.93],[.2,.088,.455])
		nostril.rotation.z = -s*.62
		for (let i=0;i<6;i++) {
			const bristle = oval(top,black,[s*(.52+.133*i),1.28-.098*i,1],[.1,.074,.91-i*.04])
			bristle.rotation.x = .12
		}
	}
	const tips = [top,bottom].map(j=>group(j,0,0,jawLength))
	return { top,bottom,tips,eyes }
}

// A gently cambered feather surface, with a raised rachis, asymmetric
// vanes and an individually tapered tip. Axes come from its root and tip.
function plume(parent, base, end, width, out, tone, curvature = 0) {
	const a = v(...base), b = v(...end)
	const d = b.clone().sub(a).normalize()
	const lateral = v(...out).cross(d).normalize()
	const normal = d.clone().cross(lateral)
	const xyz = [], colors = [], uv = [], indices = []
	const n = 22
	for (let i=0; i<=n; i++) {
		const u = i/n, spine = a.clone().lerp(b,u)
		spine.addScaledVector(normal,curvature*Math.sin(Math.PI*u))
		const radius = width*Math.pow(Math.sin(u*Math.PI),.48)*(.87+.2*u)
		const bands = [-1,-.68,-.19,-.036,0,.036,.24,.7,1]
		bands.forEach((k,j) => {
			const p = spine.clone().addScaledVector(lateral,radius*k)
			p.addScaledVector(normal, radius*(.24*(1-k*k) + (k===0 ? .042 : 0)))
			const f = tone*(.68+.27*(1-Math.abs(k))+.19*Math.sin(Math.PI*u)+(k===0?.31:0))
			colors.push(f*.89,f*.95,f)
			xyz.push(p.x,p.y,p.z)
			uv.push((k+1)*.094,.75*u-.09*Math.abs(k))
			if (j && i) {
				const q = i*bands.length+j, r = q-bands.length
				indices.push(r-1,q-1,q,r-1,q,r)
			}
		})
	}
	const geo = new T.BufferGeometry()
	for (const [name,values,size] of [['position',xyz,3],['color',colors,3],['uv',uv,2]]) {
		geo.setAttribute(name,new T.Float32BufferAttribute(values,size))
	}
	geo.setIndex(indices)
	geo.computeVertexNormals()
	return part(parent,geo,vane,0,0,0)
}

function makeWing(body,s,joints) {
	const shoulder = group(body,s*3.43,15.24,3.48)
	const elbow = group(shoulder,s*.67,-2.8,-5.32)
	joints.push(shoulder,elbow)
	const root = group(shoulder,-s*3.43,-15.24,-3.48)
	const hand = group(elbow,-s*4.1,-12.44,1.84)
	const out = [s,.14,0]
	// Folded primaries reach past the rump. The overlapping inner rows
	// conceal their bases while the wing is tucked.
	for (let i=0; i<9; i++) {
		const a = i/8
		const p = plume(hand,[s*(3.75+a*.4),14.35-4*a,-1+a*3],
			[s*(1.77+1.34*a),6.61-.87*a+.16*Math.sin(4*i),-16.98+7.85*a],1.03-.14*a,out,.61+.28*a,.83)
		const pivot = v(s*(3.75+a*.4),14.35-4*a,-1+a*3)
		p.geometry.translate(-pivot.x,-pivot.y,-pivot.z)
		p.position.copy(pivot)
		p.userData.fan = a
	}
	for (let i=0;i<10;i++) {
		const a = i/9
		plume(root,[s*(3.47+a*.4),16.12-2.89*a,2.6+1.95*a],
			[s*(3.31+1.08*a),9.52-2.1*a+.11*Math.sin(i*23),-11.45+6.7*a],1.03,out,.88+.18*Math.sin(i*2),.97)
	}
	for (let row=0;row<3;row++) {
		for (let i=0;i<8;i++) {
			const a = i/7
			const x = 3.05+1.1*Math.sin(1.92*a)+.11*row
			plume(root,[s*(2.1+.95*a),17.5-3.16*a,3.94+1.36*a],
				[s*x,12.62-2.88*a+1.28*row+.13*Math.sin(i*15),-7.9+4.71*a+2.46*row+.36*Math.sin(i*7)],
				1.24-row*.1,out,.86+.09*row+.076*Math.sin(i*24),1.36-row*.105)
		}
	}
	const axis = v(.08,-s*.93,s*.36).normalize()
	return p => {
		shoulder.quaternion.setFromAxisAngle(axis,p.shoulder*rad)
		elbow.rotation.x = -p.elbow*rad
		for (const feather of hand.children) {
			feather.rotation.x = (.38-feather.userData.fan)*p.elbow*rad*.78
		}
	}
}

function makeTail(body) {
	const tail = group(body,0,9.43,-7.36)
	loft(tail,black,[[-16.16,0,0,-7.22],[-15.43,1.22,.36,-6.98],[-13.7,2.55,.65,-6.26],
		[-10,2.87,.88,-4.87],[-5,2.7,1.1,-2.89],[0,2.47,1.45,-.68],[2,0,0,0]])
	for (let i=-5;i<=5;i++) {
		const a = i/5
		plume(tail,[a*1.94,-.43*Math.abs(a),0],[a*3.42,-6.83-.65*Math.abs(a),-16.6+1.75*a*a],
			1.04,[0,1,0],.73+.09*Math.cos(i*4),.23)
	}
	return tail
}

function pivot(parent,s,point,size) {
	const g = group(parent,...point)
	disc(g,black,[0,0,0],size,1.04*size,'x')
	disc(g,graphite,[s*.52*size,0,0],size*.88,.18*size,'x')
	band(g,titanium,[s*.63*size,0,0],size*.67,size*.062,'x')
	disc(g,titanium,[s*.64*size,0,0],size*.31,.12*size,'x')
	const socket = part(g,new T.CylinderGeometry(size*.175,size*.175,size*.15,6),black,s*.68*size,0,0)
	socket.rotation.z = Math.PI/2
	return g
}

function toes(foot) {
	for (const i of [-1,0,1,2]) {
		const toe = group(foot,i===2 ? 0 : i*.22,.55,0)
		toe.rotation.y = i===2 ? Math.PI : i*.52
		const l = i===2 ? 2.54 : i ? 3.65 : 4.45
		loft(toe,graphite,[[-.25,0,0,0],[0,.35,.32,0],[.56,.29,.29,-.067],
			[l*.45,.23,.225,-.24],[l*.59,.265,.25,-.23],[l*.7,.23,.22,-.255],
			[l-.25,.197,.2,-.26],[l,.165,.16,-.22],[l+.12,0,0,-.21]])
		loft(toe,talon,[[l-.23,0,0,-.22],[l,.178,.17,-.218],[l+.31,.117,.13,-.226],
			[l+.61,.067,.08,-.329],[l+.81,0,0,-.54]])
		for (let j=0;j<4;j++) band(toe,black,[0,-.23,l*(.49+j*.125)],.209-j*.013,.029)
	}
}

const up = v(0,1,0)
function rod(parent,thick,thin,material) {
	const rod = group(parent)
	part(rod,new T.CylinderGeometry(thin,thick,1,18),material,0,.5,0)
	for (const t of [.15,.19,.78]) {
		const r = thick*(1-t)+thin*t+.025
		disc(rod,black,[0,t,0],r,.031)
	}
	return (a,b) => {
		rod.position.copy(a)
		const dir = b.clone().sub(a)
		rod.scale.y = dir.length()
		rod.quaternion.setFromUnitVectors(up,dir.normalize())
	}
}

// Fixed length shank and tarsus meet at the backward-pointing hock.
// Intersect the two link spheres in a plane biased toward the tail.
export const shank = 4.5, tarsus = 6.2
export function solveLeg(knee,ankle) {
	const line = knee.clone().sub(ankle)
	const d = line.length()
	line.normalize()
	const t = (tarsus*tarsus-shank*shank+d*d)/(2*d)
	const rear = v(0,0,-1).addScaledVector(line,line.z).normalize()
	return ankle.clone().addScaledVector(line,t).addScaledVector(rear,Math.sqrt(Math.max(0,tarsus*tarsus-t*t)))
}

function leg(base,body,s) {
	const foot = group(base,s*rigs.natural.stance,0,0)
	foot.rotation.y = s*.055
	toes(foot)
	const ankle = pivot(foot,s,[0,.78,0],.47)
	const knee = pivot(body,s,[s*2.68,8.81,.19],.74)
	const socket = group(body,s*2.68,11.9,-2.75)
	const thigh = rod(base,.65,.53,black)
	const hock = pivot(base,s,[0,0,0],.62)
	const upper = rod(base,.68,.4,black), lower = rod(base,.34,.29,graphite)
	const cover = oval(base,black,[0,0,0],[.96,1.93,.9])
	const place = p => {
		const planted = p.feet?.[s<0 ? 0 : 1]
		if (planted) foot.position.set(planted.x-p.x,planted.y,planted.z-p.z)
		else foot.position.set(s*rigs.natural.stance,s*.7*p.step,s*1.9*p.step)
		const a = base.worldToLocal(ankle.getWorldPosition(v()))
		const k = base.worldToLocal(knee.getWorldPosition(v()))
		const h = solveLeg(k,a)
		const start = base.worldToLocal(socket.getWorldPosition(v()))
		thigh(start,k)
		hock.rotation.x = Math.atan2(a.z-h.z,a.y-h.y)
		knee.rotation.x = Math.atan2(h.z-k.z,h.y-k.y)
		hock.position.copy(h)
		lower(a,h)
		upper(k,h)
		cover.position.lerpVectors(k,h,.32)
		cover.quaternion.setFromUnitVectors(up,h.clone().sub(k).normalize())
	}
	return { place, ankle, knee, hock, socket }
}

export function crow(scene) {
	const base = group(scene), hip = group(base,0,hipY,0), body = group(hip,0,-hipY,0)
	const neck = group(body,0,headY,headZ)
	const legs = sides.map(s=>leg(base,body,s))
	const joints = [legs[0].ankle,legs[1].ankle,hip,neck]
	const skin = contour(body)
	const tail = makeTail(body)
	const wings = sides.map(s=>makeWing(body,s,joints))
	const { eyes, top, bottom, tips } = makeFace(neck,joints)
	joints.push(legs[0].hock,legs[0].knee,legs[1].hock,legs[1].knee,legs[0].socket,legs[1].socket)
	const edges = [[0,9],[9,10],[10,13],[13,2],[1,11],[11,12],[12,14],[14,2],[2,3],[3,8],[4,2],[4,5],[6,2],[6,7]]
	function renderPose(p) {
		base.position.set(p.x,p.hop,p.z)
		base.rotation.y = p.heading*rad
		hip.position.y = hipY-p.crouch
		hip.rotation.z = -p.lean*rad
		neck.rotation.set(-p.pitch*rad,p.yaw*rad,p.roll*rad,'YXZ')
		skin(neck.quaternion)
		top.rotation.x = -p.jaw*rad
		bottom.rotation.x = p.jaw*rad
		for (const eye of eyes) eye.scale.y = Math.max(.025,1-p.blink)
		for (const wing of wings) wing(p)
		for (const leg of legs) leg.place(p)
		tail.rotation.x = p.crouch*.076
	}
	return { base,joints,tips,edges,renderPose }
}
