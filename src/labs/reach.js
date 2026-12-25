import { trial } from './trial.js'
import { gripAngle, rad, solvePick, toolCentre } from '../kinematics.js'

function solve(s) {
	const {lab:l,pose:p,rig}=s
	l.target={x:l.length*.65*Math.sin(l.tick*Math.PI/300),y:l.y,z:l.z}
	const result=solvePick(l.target,rig)
	Object.assign(p,result.pose)
	l.tip=toolCentre(p,rig)
	l.error=result.error
	l.done=l.tick>=600
}
export const reach=trial({
	title:'Reach',topic:'Foundations',camera:[34,23,40,55,11,3],
	icon:'<path d="M3 20h18M4 20a16 16 0 0 1 16-16M4 20 16 8"/><circle cx="16" cy="8" r="3"/>',
	text:'Slide a target along a rail. Find the portion the beak can reach without violating joint limits.',
	defaults:{depth:65,height:0},sliders:[['depth','Rail depth',35,115,5,'% of reach'],['height','Height offset',-4,4,.5,' cm']],
	plot:['Miss mm','Exact'],bounds:[0,12],
	guide:[
		'Where does the reachable workspace end?',
		'The orange target traverses a rail. Dark dots mark reachable samples. The ring marks the actual tip. Move the rail to 115% depth and inspect the remaining error.',
		'Return to 65% and change height. A short horizontal distance alone does not guarantee a solution. Inspect the crouch limit at 3.3 cm.',
		'error = ‖target − FK(IK(target))‖',
		'The inverse solver chooses a downward beak angle and clamps joints. Forward kinematics checks the result. Coverage counts exact solutions among 41 evenly spaced points on this rail, independent of speed.'
	],
	start(s) {
		const {rig,lab:l}=s
		l.length=rig.hinge+rig.jawLength*Math.cos(gripAngle(rig)*rad)
		l.y=rig.headY-.76*l.length-1+l.height
		l.z=rig.headZ+l.length*l.depth/100
		l.rail=Array.from({length:41},(_,i)=>{
			const x=l.length*.65*(i-20)/20
			return {x,ok:solvePick({x,y:l.y,z:l.z},rig).reachable}
		})
		l.count=l.rail.filter(p=>p.ok).length
		solve(s)
	},advance:solve,
	sample:({lab:l})=>[l.error*10,0],
	data:({lab:l,pose:p})=>[['Reachable',l.count+' / 41'],['Crouch',p.crouch.toFixed(1)+' cm'],['Tip error',(l.error*10).toFixed(1)+' mm']],
	draw({lab:l},{fg,at,dot,path,orange}) {
		const point=({x,y,z})=>at(x,y,z)
		for(const q of l.rail) dot(fg,at(q.x,l.y,l.z),2.3,q.ok?'#31363a':'#bcbec1')
		path(fg,[point(l.tip),point(l.target)],orange,2)
		dot(fg,point(l.target),5,orange,'white',1)
		dot(fg,point(l.tip),9,null,orange,1.8)
	}
})
