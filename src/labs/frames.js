import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { joint, rad } from '../kinematics.js'

function aim({lab:l,pose:p,rig}) {
	p.heading=l.turn*Math.sin(l.tick*dt*Math.PI/3)
	const h=p.heading*rad
	l.x=30*Math.sin(l.bearing*rad)
	l.z=30*Math.cos(l.bearing*rad)
	// Inverse rotation followed by subtraction of the neck offset in body axes.
	const side=l.x*Math.cos(h)-l.z*Math.sin(h)
	const forward=l.x*Math.sin(h)+l.z*Math.cos(h)-rig.headZ
	l.desired=Math.atan2(side,forward)/rad
	p.yaw=joint('yaw',l.enabled?l.desired:l.bearing)
	l.error=Math.abs(l.desired-p.yaw)
	l.worst=Math.max(l.worst,l.error)
	l.done=l.tick>=720
}
export const frames=trial({
	title:'Frames',topic:'Foundations',camera:[36,43,62,81,10,6],
	icon:'<path d="M4 4v16h16M1 7l3-3 3 3m10 10 3 3-3 3M4 20 18 6m-6 0h6v6"/>',
	text:'Keep the beak pointed at a fixed world target while the body turns beneath it.',
	toggleParam:'Transform to body frame',defaults:{turn:32,bearing:5,enabled:true},
	sliders:[['turn','Body rotation ±',10,80,2,'°'],['bearing','World bearing',-40,40,1,'°']],
	plot:['Joint °','Required °'],bounds:[-65,65],
	guide:[
		'Why can the right angle point the wrong way?',
		'Turn the transform off. The neck now uses a world bearing as a joint angle. The target stays fixed while the aim line swings with the body.',
		'Restore the transform and raise rotation to 80°. Even a correct transform can ask for more than the available ±60°. Compare the two models and their different neck offsets.',
		'pneck = Rᵀ pworld − neck offset',
		'Rotate a world point into the moving base frame, subtract the neck position, then use atan2(side, forward). The ideal neck takes the command instantly within its limits.'
	],
	start(s){ s.lab.worst=0; aim(s) },advance:aim,
	sample:({lab:l,pose:p})=>[p.yaw,l.desired],
	data:({lab:l,pose:p})=>[['Body yaw',p.heading.toFixed(1)+'°'],['Required yaw',l.desired.toFixed(1)+'°'],['Worst miss',l.worst.toFixed(1)+'°']],
	draw({lab:l,pose:p,rig},{fg,at,path,dot,orange}) {
		const point=(x,z)=>at(x,rig.headY,z)
		const x=rig.headZ*Math.sin(p.heading*rad),z=rig.headZ*Math.cos(p.heading*rad)
		const d=Math.hypot(l.x-x,l.z-z),a=(p.heading+p.yaw)*rad
		const tip=point(x+d*Math.sin(a),z+d*Math.cos(a))
		path(fg,[point(x,z),tip],'#6c7177',1.6,[4,3])
		dot(fg,point(l.x,l.z),6,orange,'white',1)
		dot(fg,tip,10,null,'#202327',2)
	}
})
