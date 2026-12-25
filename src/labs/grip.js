import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { gripAngle, nutRadius, rad, toolCentre } from '../kinematics.js'

const weight=.06*9.81
function measure({lab:l,pose:p,rig}) {
	l.shear=-weight*Math.sin(p.pitch*rad)
	l.capacity=2*l.normal*l.mu
	l.object=toolCentre(p,rig)
}
export const grip = trial({
	title:'Grip',camera:[66,17,38,51,10,1],
	icon:'<path d="M3 4h5v5l-3 3 3 3v5H3m18 0h-5v-5l3-3-3-3V4h5"/><circle cx="12" cy="12" r="3"/>',
	text:'Tilt a 60 g payload toward the floor. Will the grip hold when gravity starts pulling along the beak?',
	defaults:{normal:.6,mu:.35},
	sliders:[['normal','Mean jaw force',.3,1.5,.05,' N'],['mu','Static friction μ',.1,.8,.05,'']],
	plot:['Shear N','Capacity N'],bounds:[0,.8],
	guide:[
		'Why can a successful grasp still drop its payload?',
		'At 0.6 N per jaw and μ = 0.35, the two contacts can resist 0.42 N along the beak. Predict the failure angle with arcsin(0.42 / 0.589). Compare it with the angle at release.',
		'Keep the same preload and raise μ to 0.5. Then lower preload until the object slips again. Which combinations give the same threshold?',
		'|mg sin θ| ≤ μ (N₁ + N₂)',
		'The jaws redistribute the normal component of weight at fixed total squeeze. The tilt is quasistatic. We assume immediate detachment at first slip, then integrate a vertical drop with no bounce.'
	],
	start(s) {
		s.pose.pitch=0
		s.pose.jaw=gripAngle(s.rig)
		s.lab.drop=null
		s.lab.v=0
		measure(s)
	},
	advance(s) {
		const {lab:l,pose:p}=s
		if (l.drop===null) {
			p.pitch=-Math.min(60,l.tick*dt*20)
			measure(s)
			if(l.shear>l.capacity) l.drop=-p.pitch
			else if(p.pitch===-60) l.done=true
		} else {
			p.jaw=Math.min(19,p.jaw+60*dt)
			l.v+=981*dt
			l.object.y=Math.max(nutRadius,l.object.y-l.v*dt)
			l.done=l.object.y===nutRadius
		}
	},
	sample:({lab:l})=>[l.shear,l.capacity],
	data:({lab:l,pose:p})=>[
		['Grip',l.drop===null?'Holding':'Released'],['Downward tilt',(-p.pitch).toFixed(1)+'°'],
		['Friction margin',(l.capacity-l.shear).toFixed(3)+' N']
	]
})
