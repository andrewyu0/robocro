import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { clamp, rad, toolCentre } from '../kinematics.js'

export const slope = (r,yaw) => r*Math.cos((yaw+40)*rad)
export const inverseRate = (j,v,d) => Math.abs(j)<1e-9 ? 0 : v*j/(j*j+d*d)

export const jacobian = trial({
	title:'Jacobian', camera:[-9,55,53,56,12,7],
	icon:'<path d="M3 20h18M4 19l5-11 9 6M9 4h11m-4-3 4 3-4 3"/><circle cx="18" cy="14" r="2"/>',
	text:'Move the beak toward an angled rail at constant speed. Near tangency, more neck rotation buys less forward motion.',
	defaults:{speed:4,damping:0},
	sliders:[['speed','Tip speed',2,8,.5,' cm/s'],['damping','Damping λ',0,4,.2,' cm/rad']],
	plot:['Tip cm/s','Request'],bounds:[0,8],
	guide:[
		'What happens when the Jacobian goes to zero?',
		'The beak moves on an arc. We care only about speed normal to the orange rail. At 50° of yaw the arc touches the rail. Turning the neck faster cannot move the beak beyond it.',
		'Compare damping of 0 and 2 at 4 cm/s. Watch the peak joint demand before the 90°/s cap. Damping trades task accuracy for a smaller joint command near the singularity.',
		'J = r cos(θ + 40°) · ω = Jv / (J² + λ²)',
		'The projected coordinate is r sin(θ + 40°). Its derivative J converts radians per second to cm/s. This is the one-dimensional damped least-squares inverse. The rail is a geometric reference.'
	],
	start(s) {
		const l = s.lab
		l.r = toolCentre(s.pose,s.rig).z-s.rig.headZ
		s.pose.yaw = -20
		l.peak = l.speedNow = 0
	},
	advance({lab:l,pose:p}) {
		const j = slope(l.r,p.yaw)
		const demand = inverseRate(j,l.speed,l.damping)/rad
		l.peak = Math.max(l.peak,demand)
		const old = Math.sin((p.yaw+40)*rad)
		p.yaw = Math.min(50,p.yaw+dt*clamp(demand,0,90))
		l.speedNow = l.r*(Math.sin((p.yaw+40)*rad)-old)/dt
		l.done = p.yaw>=49.98 || l.tick>=960
	},
	sample:({lab:l})=>[l.speedNow,l.speed],
	data:({lab:l,pose:p})=>[
		['Yaw',p.yaw.toFixed(1)+'°'],['Jacobian',slope(l.r,p.yaw).toFixed(2)+' cm/rad'],
		['Peak demand',l.peak.toFixed(0)+'°/s']
	],
	draw({lab:l,pose:p,rig},{fg,at,dot,path,orange}) {
		const pt = (x,z) => at(x,rig.headY,rig.headZ+z)
		const arc = a => pt(l.r*Math.sin(a*rad),l.r*Math.cos(a*rad))
		const rail = d => pt(l.r*Math.cos(40*rad)-d*Math.sin(40*rad),l.r*Math.sin(40*rad)+d*Math.cos(40*rad))
		path(fg,[rail(-9),rail(9)],orange,2)
		path(fg,Array.from({length:81},(_,i)=>arc(i-20)),'#848586',1.7,[3,3])
		dot(fg,arc(p.yaw),5,orange,'white',1.5)
	}
})
