import { trial } from './trial.js'
import { clamp, rad } from '../kinematics.js'

export function transmit(previous,input,gap) {
	return clamp(previous,input-gap/2,input+gap/2)
}
export const backlash=trial({
	title:'Backlash',topic:'Foundations',camera:[18,33,43,54,12,5],
	icon:'<path d="M2 7h8v10H2m20 0h-8V7h8M3 12h5m-2-2 2 2-2 2m15-2h-5l2-2m-2 2 2 2"/>',
	text:'Reverse a neck motor. The input shaft moves before the gears engage and the head follows.',
	defaults:{gap:12,sweep:24},sliders:[['gap','Total gear play',0,30,1,'°'],['sweep','Motor sweep ±',3,40,1,'°']],
	plot:['Head °','Motor °'],bounds:[-30,30],
	guide:[
		'Can a small correction vanish inside a gearbox?',
		'The orange ring follows motor position. The dark dot shows the head direction. Pause just after a reversal, when the motor moves across the clearance between teeth.',
		'Set the motor sweep to ±5° with 12° of play. The centered output never moves. Reduce play to zero and compare the two traces.',
		'out = clamp(out_prev, in − b/2, in + b/2)',
		'The previous output is retained whenever it fits within the gap. This is a simple model of mechanical hysteresis. Both shafts are expressed in output degrees. No elasticity or inertia is included.'
	],
	start({lab:l}) { l.motor=l.peak=0 },
	advance({lab:l,pose:p}) {
		l.motor=l.sweep*Math.sin(l.tick*Math.PI/180)
		p.yaw=transmit(p.yaw,l.motor,l.gap)
		l.peak=Math.max(l.peak,Math.abs(p.yaw))
		l.done=l.tick>=720
	},
	sample:({lab:l,pose:p})=>[p.yaw,l.motor],
	data:({lab:l,pose:p})=>[['Shaft error',(l.motor-p.yaw).toFixed(1)+'°'],['Peak output',l.peak.toFixed(1)+'°'],['Gears',Math.abs(l.motor-p.yaw)+1e-8>=l.gap/2?'Engaged':'Free play']],
	draw({lab:l,pose:p,rig},{fg,at,path,dot,orange}){
		const aim=a=>at(18*Math.sin(a*rad),rig.headY,rig.headZ+18*Math.cos(a*rad))
		path(fg,[at(0,rig.headY,rig.headZ),aim(p.yaw)],'#76797a',1.5,[3,4])
		dot(fg,aim(l.motor),9,null,orange,2)
		dot(fg,aim(p.yaw),5,'#282a2f','white',1)
	}
})
