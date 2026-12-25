import { trial } from './trial.js'
import { camera,gate,start,goal,wall,place,floor,shortest,length } from './grid.js'

const route=(i,blocked)=>shortest(i,goal,j=>wall(j)||(blocked&&j===gate)?Infinity:1)
function choose(l) {
	l.closed=l.trail.length>=3
	const distance=length(l.here,gate)
	if(l.closed && l.detected===null && distance<=l.sight) l.detected=l.trail.length
	if(l.detected!==null && !l.repaired && l.trail.length-l.detected>=l.delay) {
		l.route=route(l.here,true)
		l.repaired=true
	}
	l.done=l.here===goal || (l.closed && l.route[1]===gate)
	l.state=l.here===goal?'Arrived':l.done?'Late · stopped':l.repaired?'Rerouted':l.detected!==null?'Processing':'Following'
}
export const replan=trial({
	title:'Replan',topic:'Maps',camera,
	icon:'<path d="M3 19h4V6h10v13h4M3 12h5m8 0h5m-11-2 4 4m-4 0 4-4"/>',
	text:'A gate closes after the second move. Can the crow detect it and replace its route before the next command would enter a wall?',
	defaults:{sight:5,delay:2},sliders:[['sight','Detection range',1,7,1,' cells'],['delay','Processing lag',0,6,1,' moves']],
	plot:['Moves left','Gate known'],bounds:[0,32],
	guide:[
		'How much notice does the planner need?',
		'The dashed line is the original route. The red gate is physical truth. The orange route changes only when the observation reaches the planner.',
		'Use a range of 3 cells and a lag of 2 moves. Then increase lag to 3. The second run reaches the safety stop before a replacement path is ready.',
		'usable moves = detection range − lag',
		'The controller senses at cell boundaries and reruns shortest-path search on the amended map. An independent check vetoes a move into the closed gate. Lag counts full moves and there is no braking model.'
	],
	start({lab:l,pose:p}) {
		Object.assign(l,{here:start,trail:[start],route:route(start,false),detected:null,repaired:false})
		place(p,start)
		choose(l)
	},
	advance({lab:l,pose:p}) {
		const t=((l.tick-1)%30+1)/30
		place(p,l.here,l.route[1],t)
		if(t===1) {
			l.route.shift()
			l.here=l.route[0]
			l.trail.push(l.here)
			choose(l)
		}
	},
	sample:({lab:l})=>[l.route.length-1,l.repaired?1:0],
	data:({lab:l})=>[['Controller',l.state],['Gate',!l.closed?'Open':l.detected===null?'Unseen':'Detected'],['Moves taken',String(l.trail.length-1)]],
	draw({lab:l},d) {
		const f=floor(d,i=>wall(i)?'#282b30':l.closed&&i===gate?'#b62417':'#fff')
		f.line([start,goal],'#7e8387',[4,4])
		f.line(l.trail,'#3c4447'); f.line(l.route)
		f.mark(goal)
		if(l.closed) d.dot(d.bg,f.point(gate),7,null,'#bd321c',2)
	}
})
