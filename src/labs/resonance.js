import { trial } from './trial.js'
import { dt } from '../controllers.js'
const w = 2*Math.PI*1.6

export const resonance = trial({
	title:'Resonance', camera:[17,18,39,56,11,0],
	icon:'<path d="M2 12h2q2-16 4 0t4 0 4 0 4 0h2"/>',
	text:'A periodic disturbance flexes a wing mount. Find the frequency that turns a small input into large oscillations.',
	defaults:{frequency:1.6,damping:.05},
	sliders:[['frequency','Drive frequency',.4,3.2,.1,' Hz'],['damping','Damping ratio',.03,.6,.01,'']],
	plot:['Deflection °','Drive °'],bounds:[-8,8],
	guide:[
		'How can a 2° input produce a 20° motion?',
		'Compare 0.8, 1.6 and 2.4 Hz at a damping ratio of 0.05. Wait ten seconds at each setting. At the natural frequency, each cycle adds energy in time with the motion.',
		'Raise damping to 0.25. Predict the amplitude at 1.6 Hz from the gain 1/(2ζ). Check the measured peak over the most recent cycle.',
		'θ″ + 2ζω₀ θ′ + ω₀² θ = ω₀² u',
		'The mount has a single torsional mode at 1.6 Hz. Input is torque expressed as its equivalent static deflection. The mirrored wings show the same mode. Air loads are omitted.'
	],
	start({pose:p,lab:l}) {
		p.shoulder=45
		l.v=l.angle=l.drive=0
		l.window=[]
		l.gain=0
	},
	advance({pose:p,lab:l}) {
		for(let i=0;i<4;i++) {
			l.drive=2*Math.sin(2*Math.PI*l.frequency*(l.tick-1+i/4)*dt)
			l.v+=(w*w*(l.drive-l.angle)-2*l.damping*w*l.v)*dt/4
			l.angle+=l.v*dt/4
		}
		l.window.push(Math.abs(l.angle))
		if(l.window.length>Math.ceil(1/(dt*l.frequency))) l.window.shift()
		l.gain=Math.max(...l.window)/2
		p.shoulder=45+l.angle
	},
	sample:({lab:l})=>[l.angle,l.drive],
	data:({lab:l})=>[['Natural frequency','1.6 Hz'],['Cycle peak',(2*l.gain).toFixed(1)+'°'],['Amplitude gain',l.gain.toFixed(2)+'×']]
})
