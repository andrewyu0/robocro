import { trial } from './trial.js'
import { camera,indices,start,goal,wall,xOf,zOf,shortest,place,floor } from './grid.js'

const walls=indices.filter(wall)
const clearance=indices.map(i=>Math.min(...walls.map(j=>
	Math.max(Math.abs(xOf(i)-xOf(j)),Math.abs(zOf(i)-zOf(j)))))-1)
function plan(l) {
	l.cost=indices.map(i=>{
		const gap=clearance[i]-l.buffer
		return gap<0 ? Infinity : 1+l.weight/(1+gap)**3
	})
	l.route=shortest(start,goal,i=>l.cost[i])
	l.minimum=Math.min(...l.route.map(i=>clearance[i]))
	l.total=l.route.slice(1).reduce((s,i)=>s+l.cost[i],0)
	l.here=start
	l.done=!l.route.length
}
export const costmap=trial({
	title:'Costmap',topic:'Maps',camera,
	icon:'<path d="M3 3h18v18H3zM6 6h12v12H6zM9 9h6v6H9z"/>',
	text:'Give cells near walls a higher travel cost. See when the shortest corridor stops being the cheapest route.',
	defaults:{weight:10,buffer:0},sliders:[['weight','Wall penalty',0,30,1,''],['buffer','Hard buffer',0,2,1,' cells']],
	plot:['Gap cells','Buffer'],bounds:[0,6],
	guide:[
		'How is a penalty different from a constraint?',
		'At zero penalty and zero buffer, count the 18 moves through the middle. Increase the penalty to 15. The solver can now pay less by taking a longer route.',
		'At zero penalty require one empty cell around the base. Then try two. A hard exclusion can disconnect the map. No amount of extra travel can solve that.',
		'cell cost = 1 + weight / (1 + gap)³',
		'Gap counts empty cell layers beyond the hard buffer. Gray cells are excluded, orange cells are costly. Dijkstra search minimizes summed destination costs. The model uses a square footprint and four possible moves.'
	],
	start({lab:l,pose:p}) { plan(l); place(p,start) },
	advance({lab:l,pose:p}) {
		const i=Math.floor((l.tick-1)/24), t=(l.tick-i*24)/24
		place(p,l.route[i],l.route[i+1],t)
		l.here=l.route[i+(t>=.5?1:0)]
		l.done=l.tick>=24*(l.route.length-1)
	},
	sample:({lab:l})=>[clearance[l.here],l.buffer],
	data:({lab:l})=>[['Moves',l.route.length?String(l.route.length-1):'No route'],['Min free layers',l.route.length?String(l.minimum):'—'],['Total cost',l.route.length?l.total.toFixed(1):'—']],
	draw({lab:l},d) {
		const f=floor(d,i=>wall(i)?'#282b30':!Number.isFinite(l.cost[i])?'#bfc2c6':
			'rgba(244,82,25,'+Math.min(.56,(l.cost[i]-1)*.05)+')')
		f.line(l.route,'#292e34')
		f.mark(start,'#575b62'); f.mark(goal)
	}
})
