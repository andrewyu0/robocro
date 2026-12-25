import { trial } from './trial.js'
import { camera,start,neighbors,wall,indices,rays,place,floor } from './grid.js'

function observe(l) {
	rays(l.here,l.range,i=>{l.known[i]=wall(i)?2:1})
	l.percent=100*l.known.filter(Boolean).length/indices.length
	l.front=indices.filter(i=>l.known[i]===1 && neighbors(i).some(j=>!l.known[j]))
	// BFS over observed free cells only. Backtrack to the first move toward
	// the nearest reachable frontier, then sense and solve again.
	const queue=[l.here], seen=new Set(queue), parent=[]
	l.path=[]
	for(const i of queue) {
		if(l.front.includes(i)) {
			for(let v=i;v!==undefined;v=parent[v]) l.path.unshift(v)
			break
		}
		for(const j of neighbors(i)) if(l.known[j]===1 && !seen.has(j)) {
			seen.add(j); parent[j]=i; queue.push(j)
		}
	}
	l.done=l.steps>=l.budget || l.path.length<2
}
export const frontier=trial({
	title:'Frontier',topic:'Maps',camera,
	icon:'<path d="M12 3v18M3 12h18M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="5"/>',
	text:'Start without a floor plan. Move to the nearest edge of observed free space and scan again.',
	defaults:{range:5,budget:48},sliders:[['range','Scan radius',2,9,1,' cells'],['budget','Move budget',12,96,6,' cells']],
	plot:['Mapped %','Complete %'],bounds:[0,100],
	guide:[
		'Where should the crow go to see something new?',
		'Gray is unknown, white is confirmed free and black is blocked. Orange dots mark free cells beside the unknown. The dashed path leads to the nearest reachable one.',
		'Allow 24 moves and compare scan radii of 2 and 8. Then increase the move budget. Watch the crow revisit known corridors when two unexplored pockets are separated by walls.',
		'frontier = free cell beside an unknown cell',
		'Each scan casts 96 rays from the cell center. Breadth-first search uses only known free space. Movement is one 6 cm cell at a time. The controller knows its pose but never plans through the hidden map.'
	],
	start({lab:l,pose:p}) {
		Object.assign(l,{known:indices.map(()=>0),here:start,steps:0,trail:[start]})
		place(p,start)
		observe(l)
	},
	advance({lab:l,pose:p}) {
		const u=((l.tick-1)%24+1)/24
		place(p,l.here,l.path[1],u)
		if(u===1) {
			l.here=l.path[1]
			l.trail.push(l.here)
			l.steps++
			observe(l)
		}
	},
	sample:({lab:l})=>[l.percent,100],
	data:({lab:l})=>[['Mapped',l.percent.toFixed(1)+'%'],['Frontier cells',String(l.front.length)],['Moves',l.steps+' / '+l.budget]],
	draw({lab:l},d) {
		const f=floor(d,i=>['#d6dadc','#fff','#22262b'][l.known[i]])
		f.line(l.trail,'#808487')
		for(const i of l.front) d.dot(d.bg,f.point(i),2.6,d.orange)
		f.line(l.path,d.orange,[4,3])
	}
})
