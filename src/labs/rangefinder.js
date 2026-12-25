import { trial } from './trial.js'
import { rad } from '../kinematics.js'

export function firstReturn(yaw,distance,post) {
	const angle=yaw*rad, dx=Math.sin(angle), dz=Math.cos(angle)
	const wall=distance/dz
	// Intersect a unit ray with a 3 cm radius cylinder centered 14 cm ahead.
	const along=14*dz, disc=9-(14*dx)**2
	const near=post && disc>=0 ? along-Math.sqrt(disc) : Infinity
	const r=Math.min(near,wall)
	return {x:r*dx,z:r*dz,r,hit:near<wall}
}
function scan({lab:l,pose:p}) {
	p.yaw=l.sweep*Math.sin(l.tick*Math.PI/360)
	l.point=firstReturn(p.yaw,l.distance,l.enabled)
	if(l.tick%4===0) l.points.push(l.point)
	l.done=l.tick>=720
}
export const rangefinder=trial({
	title:'Range',topic:'Foundations',camera:[171,56,99,120,10,13],
	icon:'<path d="M3 20 20 3M3 14l6 6M9 3h11v11M5 6l4 4m5 5 4 4"/>',
	text:'Sweep a single range beam across a wall. Separate distance along the beam from distance straight ahead.',
	defaults:{distance:28,sweep:42,enabled:true},toggleParam:'Place a post in front',
	sliders:[['distance','Wall distance',18,34,1,' cm'],['sweep','Scan angle ±',10,55,1,'°']],
	plot:['Range cm','Wall depth cm'],bounds:[0,42],
	guide:[
		'Why does a flat wall give a curved range trace?',
		'Remove the post. At 30 cm and 45°, predict a 42.4 cm reading at each extreme. Project these samples back into the floor plane and they fall on one straight line.',
		'Restore the post. The beam returns only the nearest hit. The missing portion of wall is occluded. Can you infer what is behind the post from this viewpoint?',
		'rwall = D / cos θ · z = r cos θ',
		'The view shows a horizontal cross-section at neck height. A ray hits either a wall or a cylinder of radius 3 cm. Readings are exact and the sensor is co-located with the neck pivot.'
	],
	start(s){s.lab.points=[];scan(s)},advance:scan,
	sample:({lab:l})=>[l.point.r,l.distance],
	data:({lab:l})=>[['Hit',l.point.hit?'Post':'Wall'],['Slant range',l.point.r.toFixed(1)+' cm'],['Forward depth',l.point.z.toFixed(1)+' cm']],
	draw({lab:l,rig},{bg,fg,at,path,dot,orange}) {
		const pt=(x,z)=>at(x,0,z+rig.headZ)
		const span=l.distance*Math.tan(l.sweep*rad)+2
		path(bg,[pt(-span,l.distance),pt(span,l.distance)],'#43474a',6)
		if(l.enabled) {
			path(bg,Array.from({length:41},(_,i)=>pt(3*Math.sin(i*Math.PI/20),14+3*Math.cos(i*Math.PI/20))),'#42464a',1)
			bg.fillStyle='#5c6064';bg.fill()
		}
		for(const p of l.points) dot(bg,pt(p.x,p.z),1.8,'#fd7442')
		const hit=pt(l.point.x,l.point.z)
		path(fg,[pt(0,0),hit],orange,2)
		dot(fg,hit,5,orange,'white',1)
	}
})
