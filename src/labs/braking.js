import { trial } from './trial.js'
import { dt } from '../controllers.js'

const decel=30, available=35
export const stopDistance=(speed,delay)=>speed*delay/1000+speed**2/(2*decel)
function motion({lab:l,pose:p}) {
	const time=l.tick*dt, since=time-20/l.speed, delay=l.delay/1000
	const braking=Math.max(0,Math.min(l.speed/decel,since-delay))
	p.x=24-available+l.speed*Math.min(since,delay)+l.speed*braking-decel*braking**2/2
	l.v=l.speed-decel*braking
	l.phase=since<0?'Approach':since<delay?'Reacting':l.v>1e-8?'Braking':'Stopped'
	if(p.x>24+1e-8) { p.x=24; l.phase='Overrun' }
	l.done=l.phase==='Overrun'||l.phase==='Stopped'
	p.step=l.done?0:Math.sin(p.x*.65)*Math.min(1,l.v/10)
	p.hop=.7*Math.abs(p.step)
}
export const braking=trial({
	title:'Braking',topic:'Foundations',camera:[11,31,74,136,8,-1],
	icon:'<path d="M2 5h13m-4-3 4 3-4 3M3 13h11M2 19h8M20 3v18"/>',
	text:'Stop the center of the base before the orange line. Separate the distance lost to latency from the distance needed to brake.',
	defaults:{speed:36,delay:250},
	sliders:[['speed','Approach speed',10,60,2,' cm/s'],['delay','Response delay',0,700,25,' ms']],
	plot:['Distance left cm','Boundary'],bounds:[0,55],
	guide:[
		'Why does doubling speed more than double stopping distance?',
		'The dashed line triggers the brake command 35 cm before the boundary. At 36 cm/s and 250 ms delay, 9 cm is spent reacting and 21.6 cm braking.',
		'Raise speed to 48 cm/s. Even zero latency cannot fit the stopping distance into 35 cm. Find the maximum speed that still works at 500 ms.',
		'dstop = vτ + v² / (2a)',
		'The base moves on level ground with a fixed deceleration of 30 cm/s². Marks refer to its center. The animation stops on crossing and reports the calculated stopping margin. No collision impulse is simulated.'
	],
	start(s) {
		s.pose.heading=90
		s.lab.margin=available-stopDistance(s.lab.speed,s.lab.delay)
		motion(s)
	},advance:motion,
	sample:({pose:p})=>[24-p.x,0],
	data:({lab:l})=>[['Phase',l.phase],['Speed',l.v.toFixed(1)+' cm/s'],['Predicted margin',l.margin.toFixed(1)+' cm']],
	draw({pose:p},{bg,fg,at,path,orange,dot}) {
		const mark=(x,color,dash=[])=>path(bg,[at(x,0,-14),at(x,0,14)],color,2,dash)
		mark(24-available,'#626569',[5,4])
		mark(24,orange)
		path(bg,[at(-31,0,0),at(24,0,0)],'#abadb0',1.4)
		dot(fg,at(p.x,0,0),5,orange,'white',1.5)
	}
})
