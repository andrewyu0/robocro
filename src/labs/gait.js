import { clamp, signedMargin, stability } from '../kinematics.js'

const stride = 3, period = 168, steps = 6
const smooth = u => u*u*(3-2*u)
const mix = (a,b,t) => a+(b-a)*t
const cross = ([x,y],[u,v],[a,b]) => (u-x)*(b-y)-(v-y)*(a-x)
function hull(points) {
	function chain(list) {
		const out = []
		for (const p of list) {
			while (out.length>=2 && cross(out.at(-2),out.at(-1),p)<=0) out.pop()
			out.push(p)
		}
		return out.slice(0,-1)
	}
	points.sort(([x,a],[y,b]) => x-y || a-b)
	return [...chain(points),...chain(points.reverse())]
}
const contacts = ({x,y,z}) => y>0 ? [] : [[x,z-2.6],[x-1.8,z+3.2],[x+1.8,z+3.2]]

// Each step starts with weight transfer. The stance ankle is specified in
// world coordinates. A separate clock controls when the other foot lifts.
function evaluate({pose:p,rig},l) {
	const n = Math.min(steps,Math.floor(l.tick/period))
	const phase = Math.min(1,l.tick/period-n), side = n%2 ? 1 : -1
	const transfer = smooth(Math.min(1,phase*2))
	const lift = l.lift/100, done = n===steps
	const swing = done ? 0 : clamp((phase-lift)/(1-lift),0,1)
	const z = (n-steps/2)*stride, previous = n ? z-stride : z
	const feet = [-1,1].map(sign => {
		const planted = sign===side
		return {
			x:sign*rig.stance,
			y:planted ? 0 : 1.65*Math.sin(Math.PI*swing)**2,
			z:planted ? z : mix(previous,z+stride,smooth(swing))
		}
	})
	const mean = (feet[0].z + feet[1].z)/2
	// Invert the mass model: the trunk and head move with the pelvis (90%),
	// and each leg carries a 5% point mass over its ankle.
	const shift = rig.stance*l.transfer/100
	const targetX = mix(n ? -side*shift : 0,done ? 0 : side*shift,transfer)
	const targetZ = mix(previous,done ? mean : z,transfer)
	p.x = targetX/.9
	p.z = (targetZ-.1*mean)/.9
	p.crouch = .8
	p.feet = feet
	const base = stability(0,rig)
	l.x = .9*p.x
	l.z = .9*p.z + .1*mean + base.z
	l.y = base.y - .9*p.crouch + .05*(feet[0].y+feet[1].y)
	l.polygon = hull(feet.flatMap(contacts))
	l.margin = signedMargin(l.x,l.z,l.polygon)
	l.minimum = Math.min(l.minimum,l.margin)
	l.phase = done && transfer===1 ? 'Settled' : swing===0 ? 'Both feet' : side<0 ? 'Left only' : 'Right only'
	return l
}
function replay(s) {
	s.lab.tick = 0
	s.lab.minimum = Infinity
	s.history.length = 0
	evaluate(s,s.lab)
}
export const gait = {
	title: 'Gait', camera: [42, 21, 47, 58, 11, 0],
	icon: '<circle cx="11" cy="4" r="2"/><path d="m4 11 5-3 5 1 3 5 4 1M9 8l1 7-5 6m5-6 6 1-1 5"/>',
	text: 'Shift weight before lifting a foot. Can you keep the projected center of mass inside the support polygon for six steps?',
	button: 'Replay',
	sliders: [['transfer','Weight shift',0,130,5,'%'],['lift','Lift-off in step',10,70,5,'%']],
	plot: ['Margin cm','Boundary'], bounds: [-4,5],
	guide: [
		'How early can the next foot leave the ground?',
		'Start at 100% shift and 50% lift-off. The orange point should stay inside the outlined region as support changes from two feet to one. Pause at mid-step and orbit to inspect the planted foot.',
		'Reduce weight shift to 40%, then restore it and try 15% lift-off. Both can turn the point red. Use the worst margin to distinguish a brief early lift from a whole step outside the support region.',
		'CoM = 0.9 body + 0.05 L + 0.05 R',
		'The hull encloses three nominal contacts per grounded foot. Margin is the signed distance to its nearest edge. Weight transfer takes half a step. This prescribed gait tests static support only. Momentum, slip and falls are omitted.'
	],
	init: s => evaluate(s,{ tick:0, transfer:100, lift:50, minimum:Infinity }),
	action: replay, change: replay,
	step(s) {
		if (s.lab.tick>=period*(steps+.5)) return
		s.lab.tick++
		evaluate(s,s.lab)
	},
	complete: ({lab:l}) => l.tick>=period*(steps+.5),
	sample: ({lab:l}) => [l.margin,0],
	data: ({lab:l}) => [
		['Support',l.phase],['Static margin',l.margin.toFixed(2)+' cm'],['Worst margin',l.minimum.toFixed(2)+' cm']
	],
	draw({lab:l,rig},{at,fg,bg,path,dot,orange}) {
		const pts = l.polygon.map(([x,z])=>at(x,0,z))
		for (const side of [-1,1]) {
			const x = side*rig.stance
			path(bg,[at(x,0,-12),at(x,0,13)],'#86888a',1,[3,4])
		}
		const color = l.margin<0 ? '#ba201b' : orange
		path(fg,[...pts,pts[0]],color,1.8)
		fg.fillStyle = color+'2b'
		fg.fill()
		for (const p of pts) dot(fg,p,2.5,'white',color,1.3)
		const center = at(l.x,l.y,l.z), foot = at(l.x,0,l.z)
		path(fg,[center,foot],color,2,[4,4])
		dot(fg,center,4,color,'white',1.5)
		dot(fg,foot,6,color,'white',1.5)
	}
}
