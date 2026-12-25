import * as T from '../vendor/three-0.169.0.module.min.js'
import { rad, rigs } from './kinematics.js'
import { group, part, oval, disc, band, link, loft, paint } from './geometry.js'
const { hipY, headY, headZ, jawLength, hinge } = rigs.anime
const ink = paint(0x101218), shell = paint(0x343740), belly = paint(0x464952)
const cap = paint(0x272a31), dark = paint(0x191b21), feather = paint(0x24272e)
const steel = paint(0x929599, .36, .62), gunmetal = paint(0x50545c, .33, .55)
const rubber = paint(0x141519, .84), glass = paint(0x060810, .19, .23)
export const accent = paint(0xff531e, .42, .12)
const glow = new T.MeshBasicMaterial({ color: 0xfffef6 })
const sides = [-1, 1]

function makeHead(neck, joints) {
	const face = group(neck)
	const geo = new T.SphereGeometry(1, 64, 44)
	const v = geo.attributes.position
	for (let i = 0; i < v.count; i++) {
		const y = v.getY(i), f = (1 - y * .076) * (1 + .095 * y * y)
		v.setXYZ(i, v.getX(i) * f, Math.sign(y) * Math.abs(y) ** .93, v.getZ(i) * f)
	}
	geo.computeVertexNormals()
	oval(face, cap, [0, .05, 0], [7.3, 6.35, 6.85], geo)
	// Inset collar, crown feathers and a fine service seam.
	disc(face, rubber, [0, -5.65, -.22], 3.9, .78)
	band(face, gunmetal, [0, -5.55, -.22], 3.98, .1, 'y')
	const seam = band(face, ink, [0, -.29, -1.58], 7.14, .062)
	seam.scale.y = .87
	for (const s of sides) {
		const tuft = group(face, s * .88, 5.46, -.7)
		tuft.rotation.y = -.14 * s
		loft(tuft, cap, [[-4.4, 0, 0, .38], [-3.9, .43, .22, .41], [-2.6, 1, .48, .41],
			[-1, 1.24, .68, .03], [.6, .76, .3, -.35], [1, 0, 0, -.7]])

		const side = group(face, s * 6.8, -.84, -1.58)
		side.rotation.y = s * .25
		side.rotation.z = -s * .064
		disc(side, ink, [0, 0, 0], 1.58, .52, 'x')
		disc(side, gunmetal, [s * .28, 0, 0], 1.38, .11, 'x')
		disc(side, dark, [s * .35, 0, 0], 1.22, .1, 'x')
		for (let i = -1; i <= 1; i++) {
			disc(side, ink, [s * .41, 0, i * .48], .13, .06, 'x')
		}
		band(side, cap, [s * .4, 0, 0], 1.12, .065, 'x')
	}

	const eyes = sides.map(s => {
		const socket = group(face, s * 4.32, .62, 5.43)
		socket.rotation.y = s * .61
		socket.rotation.x = -.09
		oval(socket, ink, [0, 0, -.06], [1.8, 1.94, .57])
		oval(socket, gunmetal, [0, 0, .11], [1.59, 1.72, .49])
		oval(socket, glass, [0, 0, .22], [1.51, 1.63, .57])
		const eye = group(socket, -s * .14, .05, .75)
		oval(eye, glow, [0, 0, 0], [.65, .79, .19])
		oval(socket, glow, [-.65, .91, .62], [.156, .156, .08])
		return eye
	})
	const beak = group(face, 0, 0, hinge)
	joints.push(beak)
	const top = group(beak), bottom = group(beak)
	loft(top, ink, [[-.95, 0, 0, .85], [-.1, 2.35, 1, .9], [.83, 2.32, .98, .92],
		[2.3, 1.88, .86, .83], [4.3, 1.08, .57, .55], [5.35, .54, .32, .3],
		[jawLength, .2, .12, .12], [jawLength + .04, 0, 0, .08]], .78)
	loft(bottom, rubber, [[-.95, 0, 0, -.65], [0, 2.27, .77, -.78], [1.2, 2.14, .72, -.73],
		[3, 1.58, .56, -.56], [4.7, .92, .33, -.33], [jawLength, .2, .09, -.09],
		[jawLength + .025, 0, 0, -.07]], .75)
	for (const s of sides) {
		oval(top, glass, [s * 1.31, 1.62, 1.55], [.22, .095, .52]).rotation.z = -s * .33
	}
	const tips = [top, bottom].map(j => group(j, 0, 0, jawLength))
	return { face, eyes, top, bottom, tips }
}

function makeWing(body, s, joints) {
	const shoulder = group(body, s * 5.52, 12.76, .35)
	joints.push(shoulder)
	const panel = group(shoulder, 0, -.34, -1)
	panel.rotation.x = -.38
	// A curved shield over three overlapping primary feathers.
	loft(panel, shell, [[-7.2, 0, 0, -.95], [-6.4, .52, 1.02, -.8], [-5, 1.17, 1.96, -.42],
		[-2.4, 1.86, 3.21, -.33], [0, 2.12, 3.72, -.36], [2, 1.85, 3.34, -.51],
		[3.63, 1, 2.1, -.59], [4.2, .55, 1.16, -.66], [4.44, 0, 0, -.72]], .9)
	const elbow = group(panel, 0, -1.75, -.34)
	joints.push(elbow)
	for (let i = 0; i < 3; i++) {
		const f = group(elbow, s * (.36 - .27 * i), .63 - .94 * i, .17 + i * 1.14)
		f.rotation.x = -.055 - .08 * i
		loft(f, [feather, dark, feather][i], [[-9.5, 0, 0, -.78], [-9, .42, .53, -.86],
			[-7.7, .91, 1.03, -.78], [-4.9, 1.47, 1.42, -.62], [-1, 1.7, 1.44, -.2], [1, 1.2, 1, .02], [1.9, 0, 0, .04]])
	}
	disc(panel, ink, [s * 2, 0, .33], 1.22, .22, 'x')
	disc(panel, gunmetal, [s * 2.14, 0, .33], 1.04, .16, 'x')
	disc(panel, dark, [s * 2.24, 0, .33], .9, .08, 'x')
	disc(panel, accent, [s * 2.31, 0, .33], .52, .12, 'x')
	disc(panel, ink, [s * 2.4, 0, .33], .21, .09, 'x')
	for (let i = 0; i < 3; i++) {
		const z = -2.25 - i * .52
		link(panel, dark, [s * (1.9 - .09 * i), .26, z], [s * (1.86 - .09 * i), -.65, z - .25], .098)
	}
	return { shoulder, elbow, s }
}

function leg(base, s, joints) {
	const foot = group(base, s * rigs.anime.stance, 0, 0)
	foot.rotation.y = s * .08
	oval(foot, rubber, [0, .78, .06], [1.65, .79, 1.83])
	for (const d of [-1, 0, 1]) {
		const toe = group(foot, d * .51, 0, .42)
		toe.rotation.y = d * .3
		const end = d === 0 ? 4.24 : 3.68
		link(toe, rubber, [0, .62, .22], [0, .57, end], .54)
		link(toe, feather, [0, .81, .48], [0, .69, end * .52], .62)
		link(toe, feather, [0, .64, end * .52 + .76], [0, .6, end - .08], .55)
		band(toe, ink, [0, .65, end * .52 + .43], .51, .086)
	}
	link(foot, rubber, [0, .72, 0], [0, .52, -2.65], .52)
	disc(foot, gunmetal, [0, 1.55, 0], .85, .79)
	disc(foot, ink, [0, 2.1, 0], .7, .52)
	disc(foot, steel, [0, 3.66, 0], .48, 3)
	disc(foot, dark, [0, 2.48, 0], .95, 1.7, 'x')
	disc(foot, gunmetal, [s * .89, 2.48, 0], .69, .19, 'x')
	disc(foot, ink, [s * 1.01, 2.48, 0], .41, .08, 'x')
	const ankle = group(foot, 0, 2.48, 0)
	joints.push(ankle)
	const sleeve = group(foot, 0, 4.67, 0)
	disc(sleeve, ink, [0, 0, 0], .86, 2.3)
	band(sleeve, gunmetal, [0, -.83, 0], .86, .075, 'y')
	return { foot, sleeve, s }
}

export function crow(scene) {
	const base = group(scene), joints = []
	const legs = sides.map(s => leg(base, s, joints))
	const hip = group(base, 0, hipY, 0)
	const body = group(hip, 0, -hipY, 0)
	const neck = group(body, 0, headY, headZ)
	joints.push(hip, neck)
	const trunk = new T.SphereGeometry(1,56,40)
	oval(body, shell, [0, 10.4, -.6], [6.54, 6.75, 7.17], trunk)
	oval(body, belly, [0, 10.65, 1.14], [6.07, 6.24, 5.98], trunk)
	disc(body, ink, [0, 15, 1], 4.18, 1.35)
	for (let i = -1; i <= 1; i++) {
		const z = 7.075 - i * i * .04
		link(body, cap, [i * .48, 9.65, z], [i * .48, 10.33, z + .05], .103)
		const plume = group(body, i * 1.6, 9.6, -4.9)
		plume.rotation.y = -i * .19
		plume.rotation.x = .17
		loft(plume, feather, [[-7.5 + Math.abs(i), 0, 0, 0], [-6, .98, .41, -.04],
			[-3.5, 1.36, .72, 0], [-1, 1.33, .94, 0], [1.5, 0, 0, 0]])
	}
	const wings = sides.map(s => makeWing(body, s, joints))
	const { face, eyes, top, bottom, tips } = makeHead(neck, joints)
	const sockets = sides.map(s => {
		const socket = group(body, s * 3.05, 6.48, 0)
		oval(socket, dark, [0, 0, 0], [1.4, 1.64, 1.45])
		return socket
	})
	const struts = legs.map(({ foot }) => disc(foot, gunmetal, [0, 0, 0], .72, 1))
	const up = new T.Vector3(0,1,0)
	const renderPose = p => {
		base.position.set(p.x, p.hop, p.z)
		base.rotation.y = p.heading * rad
		hip.position.y = hipY - p.crouch
		hip.rotation.z = -p.lean * rad
		neck.rotation.set(-p.pitch * rad, p.yaw * rad, 0, 'YXZ')
		face.rotation.z = p.roll * rad
		eyes.forEach(eye => eye.scale.y = Math.max(.06, 1 - p.blink))
		top.rotation.x = -p.jaw * rad
		bottom.rotation.x = p.jaw * rad
		for (const { shoulder, elbow, s } of wings) {
			shoulder.rotation.z = s * p.shoulder * rad
			elbow.rotation.x = -p.elbow * rad
		}
		legs.forEach(({ foot, sleeve, s }, i) => {
			const planted = p.feet?.[i]
			if (planted) foot.position.set(planted.x-p.x,planted.y,planted.z-p.z)
			else foot.position.set(s*rigs.anime.stance,s*p.step*.7,1.7*s*p.step)
			sleeve.position.y = 4.67 - p.crouch * .45
			const from = new T.Vector3(0, 3.32, 0)
			const to = foot.worldToLocal(sockets[i].getWorldPosition(new T.Vector3()))
			const link = struts[i]
			link.position.lerpVectors(from, to, .5)
			link.scale.y = from.distanceTo(to)
			link.quaternion.setFromUnitVectors(up, to.sub(from).normalize())
			sleeve.visible = !p.feet && Math.abs(p.lean) < 8 && Math.abs(p.step) < .18
		})
	}
	return { base, renderPose, joints, tips }
}
