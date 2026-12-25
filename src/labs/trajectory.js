import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { clamp } from '../kinematics.js'

export const trajectory = trial({
	title:'Trajectory', camera:[26,23,42,61,11,0],
	icon:'<path d="M3 3v18h18M4 17c13 0 3-12 16-12"/>',
	text:'Move a wing through 80°. Can the actuator keep up with a smooth command that starts and stops at rest?',
	defaults:{ duration:1, speed:90 },
	sliders:[['duration','Move time',.4,3,.1,' s'],['speed','Rate limit',40,200,5,'°/s']],
	plot:['Angle °','Command °'], bounds:[0,95],
	guide:[
		'Why can a smooth trajectory still be infeasible?',
		'At 1 s the average is 80°/s. A 90°/s joint sounds fast enough. Look at the peak speed and maximum lag halfway through the move.',
		'Stretch the move to 2 s. Peak speed halves to 75°/s. Try to find the shortest feasible time at 120°/s before looking at the plot.',
		'θ = 10° + 80° (10u³ − 15u⁴ + 6u⁵)',
		'Normalized time u runs from 0 to 1. This minimum-jerk polynomial has zero endpoint velocity and acceleration. Its peak speed is 1.875 times the mean. Only the speed limit constrains the output.'
	],
	start({lab:l,pose:p}) { l.peak = 0; l.command = p.shoulder = 10 },
	advance({lab:l,pose:p}) {
		const u = Math.min(1,l.tick*dt/l.duration)
		l.command = 10 + 80*u**3*(10-15*u+6*u*u)
		p.shoulder += clamp(l.command-p.shoulder,-l.speed*dt,l.speed*dt)
		l.peak = Math.max(l.peak,l.command-p.shoulder)
		l.done = u===1 && p.shoulder===90
	},
	sample:({lab:l,pose:p})=>[p.shoulder,l.command],
	data:({lab:l,pose:p})=>[
		['Peak request',(150/l.duration).toFixed(1)+'°/s'],
		['Angle / command',p.shoulder.toFixed(1)+'° / '+l.command.toFixed(1)+'°'],
		['Max lag',l.peak.toFixed(1)+'°']
	]
})
