import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { rad } from '../kinematics.js'

function sample({lab:l,pose:p}) {
	const t=l.tick*dt, phase=2*Math.PI*l.frequency
	l.truth=phase*t
	l.seen=phase*Math.floor(l.tick*l.rate/120)/l.rate
	l.alias=l.frequency-l.rate*Math.round(l.frequency/l.rate)
	const x=6*Math.sin(l.seen), y=6*Math.cos(l.seen)
	p.yaw=Math.atan2(x,18)/rad
	p.pitch=Math.atan2(y,Math.hypot(x,18))/rad
	l.done=l.tick>=720
}
export const sampling=trial({
	title:'Sampling',topic:'Foundations',camera:[-15,18,44,54,13,6],
	icon:'<path d="M2 12q5-16 10 0t10 0M5 6v14m7-8v8m7-2v2"/><circle cx="5" cy="6" r="2"/><circle cx="12" cy="12" r="2"/>',
	text:'A rotating target can appear to stop or reverse. The crow only sees the discrete camera samples.',
	defaults:{frequency:3,rate:4},sliders:[['frequency','Actual rotation',.5,5,.5,' Hz'],['rate','Camera rate',2,24,1,' Hz']],
	plot:['Held X cm','True X cm'],bounds:[-6,6],
	guide:[
		'Can a camera report the wrong direction?',
		'At 0.25× playback watch the orange dot circle three times per simulated second. A 4 Hz camera sees the same positions as a −1 Hz rotation. Follow the dark sample ring.',
		'Set the camera to 3 Hz to freeze the apparent target. Then try 12 Hz. At exactly twice the input frequency the direction is ambiguous.',
		'fseen = f − fs round(f / fs)',
		'The camera samples exact positions and holds each until the next reading. The displayed alias is the signed lowest-frequency interpretation. The ideal neck aims at the held position without actuator delay.'
	],
	start:sample, advance:sample,
	sample:({lab:l})=>[6*Math.sin(l.seen),6*Math.sin(l.truth)],
	data:({lab:l})=>[['Samples / turn',(l.rate/l.frequency).toFixed(2)],['Apparent rate',Math.abs(l.alias)===l.rate/2?'Ambiguous':l.alias.toFixed(1)+' Hz'],['Position miss',(12*Math.abs(Math.sin((l.truth-l.seen)/2))).toFixed(1)+' cm']],
	draw({lab:l,rig},{fg,at,path,dot,orange}) {
		const mark=a=>at(6*Math.sin(a),rig.headY+6*Math.cos(a),rig.headZ+18)
		path(fg,Array.from({length:81},(_,i)=>mark(i*Math.PI/40)),'#898b8e',1.2,[4,3])
		dot(fg,mark(l.truth),6,orange,'white',1)
		dot(fg,mark(l.seen),10,null,'#24282c',2)
	}
})
