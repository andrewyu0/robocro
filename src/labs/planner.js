import { dt } from '../controllers.js'
import { clamp, rad } from '../kinematics.js'

const start = [-64,0], goal = [64,0], step = 4
const halfWidth = 72, halfDepth = 56, footRadius = 9, postRadius = 10
const distance = ([x,z],[u,v]) => Math.hypot(x-u,z-v)

// Closest separation of the swept base disc from either circular obstacle.
// Project each center onto the entire segment, including diagonal moves.
export function clearance(a,b,posts) {
	const dx = b[0]-a[0], dz = b[1]-a[1], sq = dx*dx + dz*dz
	return Math.min(...posts.map(([x,z]) => {
		const t = sq ? clamp(((x-a[0])*dx+(z-a[1])*dz)/sq,0,1) : 0
		return Math.hypot(a[0]+t*dx-x,a[1]+t*dz-z)
	})) - footRadius - postRadius
}

export function search(gap,buffer,heuristic = distance) {
	const posts = [-1,1].map(sign => [0,sign*(gap/2+postRadius)])
	const frontier = [{point:start,g:0,f:heuristic(start,goal)}]
	const best = new Map([[String(start),0]]), visited = []
	const result = { posts, visited, route: [], length: 0 }
	// At most 37 × 29 grid locations. A linear minimum keeps the queue explicit.
	while (frontier.length) {
		let index = 0
		for (let i=1;i<frontier.length;i++) if (frontier[i].f < frontier[index].f) index = i
		const [node] = frontier.splice(index,1)
		if (node.g > best.get(String(node.point))) continue
		visited.push(node.point)
		if (!distance(node.point,goal)) {
			for (let n=node;n;n=n.parent) result.route.unshift(n.point)
			result.length = node.g
			break
		}
		for (const dx of [-step,0,step]) for (const dz of [-step,0,step]) {
			const x = node.point[0]+dx, z = node.point[1]+dz
			if ((!dx && !dz) || Math.abs(x)>halfWidth || Math.abs(z)>halfDepth) continue
			const point = [x,z], key = String(point), g = node.g+Math.hypot(dx,dz)
			if (g >= (best.get(key) ?? Infinity) || clearance(node.point,point,posts) < buffer) continue
			best.set(key,g)
			frontier.push({ point, g, f:g+heuristic(point,goal), parent:node })
		}
	}
	return result
}

function plan(pose,gap,buffer) {
	const result = search(gap,buffer)
	Object.assign(pose,{x:start[0],z:start[1],heading:90,step:0,hop:0})
	return { ...result, gap, buffer, next:1, traveled:0, separation:clearance(start,start,result.posts) }
}
function replay(s) {
	Object.assign(s.lab,plan(s.pose,s.lab.gap,s.lab.buffer))
	s.history.length = 0
}
const status = l => !l.route.length ? 'No route' : l.next === l.route.length ? 'Arrived' : 'Moving'
export const planner = {
	title: 'A* path', camera: [0, 58, 158, 189, 4, 0],
	icon: '<path d="M5 17V8a4 4 0 0 1 8 0v7a3 3 0 0 0 6 0V6m-3 3 3-3 3 3"/><circle cx="5" cy="19" r="2"/>',
	text: 'Find a short path between two posts. Widen the safety buffer until the crow must detour, then loses every route.',
	button: 'Replay', sliders: [['gap','Opening',0,40,2,' cm'],['buffer','Safety buffer',0,14,1,' cm']],
	plot: ['Clearance cm','Buffer cm'], bounds: [0,55],
	guide: [
		'Why does the shortest route change abruptly?',
		'Set the opening to 32 cm. Compare buffers of 3, 9 and 14 cm. The center can pass through, must go around, then has no legal crossing inside the rectangle.',
		'Gray dots mark expanded grid nodes. The tinted discs exclude the post radius, the 9 cm base radius and the buffer. Compare how many nodes A* expands before it finds a route or exhausts the search.',
		'f(n) = g(n) + h(n)',
		'Path cost g is distance traveled. Straight-line distance h never overestimates the remaining cost. A* checks full edges on an eight-neighbor 4 cm grid. The box limits the base center. The posts are low, turns are instantaneous and steps are scripted.'
	],
	init: s => plan(s.pose,32,9),
	action: replay, change: replay,
	step({lab:l,pose:p}) {
		p.step = 0
		if (l.next >= l.route.length) return
		let budget = 28*dt
		while (budget>0 && l.next<l.route.length) {
			const b = l.route[l.next], d = distance([p.x,p.z],b)
			const move = Math.min(d,budget)
			p.heading = Math.atan2(b[0]-p.x,b[1]-p.z)/rad
			p.x += (b[0]-p.x)*move/d
			p.z += (b[1]-p.z)*move/d
			l.traveled += move
			budget -= move
			if (d === move) l.next++
		}
		const current = [p.x,p.z]
		l.separation = clearance(current,current,l.posts)
		if (l.next < l.route.length) {
			p.step = Math.sin(l.traveled*.68)
			p.hop = Math.abs(p.step)*.7
		}
	},
	complete: ({lab:l}) => l.next>=l.route.length,
	sample: ({lab:l}) => [l.separation,l.buffer],
	data: ({lab:l}) => [
		['State / expanded',status(l)+' · '+l.visited.length],
		['Traveled / route',l.route.length ? l.traveled.toFixed(0)+' / '+l.length.toFixed(0)+' cm' : '—'],
		['Post clearance',l.separation.toFixed(1)+' cm']
	],
	draw({lab:l,pose:p},{bg,at,path,dot,orange}) {
		const floor = ([x,z]) => at(x,0,z)
		function disc([x,z],radius,stroke,fill) {
			const ring = Array.from({length:65},(_,i) => floor([x+radius*Math.cos(i*Math.PI/32),z+radius*Math.sin(i*Math.PI/32)]))
			path(bg,ring,stroke,1.3)
			bg.fillStyle = fill
			bg.fill()
		}
		const x = halfWidth, z = halfDepth
		path(bg,[[-x,-z],[x,-z],[x,z],[-x,z],[-x,-z]].map(floor),'#85898d',1.2)
		for (const point of l.visited) dot(bg,floor(point),1.6,'#6c717975')
		for (const post of l.posts) {
			disc(post,footRadius+postRadius+l.buffer,'#f4521980','#f452191a')
			disc(post,postRadius,'#343637','#53575b')
		}
		if (l.route.length) path(bg,l.route.map(floor),orange,2.5)
		else path(bg,[start,goal].map(floor),'#b82523',2,[3,6])
		dot(bg,floor(start),5,'white','#343637',2)
		dot(bg,floor(goal),9,'white',orange,2)
		dot(bg,floor(goal),4,orange)
		disc([p.x,p.z],footRadius,'#36383a','#ffffff55')
	}
}
