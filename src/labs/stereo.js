import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { clamp, rad } from '../kinematics.js'

function measure({lab:l,pose:p}) {
	const fb=l.focal*l.baseline
	l.depth=12+48*Math.min(1,l.tick*dt/5)
	l.pixels=Math.round(fb/l.depth)
	l.estimate=l.pixels ? fb/l.pixels : null
	l.near=fb/(l.pixels+.5)
	l.far=l.pixels ? fb/(l.pixels-.5) : Infinity
	p.yaw=Math.atan2(3,l.depth)/rad
	l.done=l.depth===60
}
export const stereo=trial({
	title:'Stereo',topic:'Autonomy',camera:[49,23,62,105,11,21],
	icon:'<path d="M3 17 12 3l9 14M3 17h18"/><circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/>',
	text:'Triangulate a receding marker with two cameras. Watch depth estimates jump even as the target glides smoothly.',
	defaults:{baseline:2,focal:60},
	sliders:[['baseline','Camera spacing',.5,6,.5,' cm'],['focal','Focal length',40,160,10,' px']],
	plot:['Estimate cm','Truth cm'],bounds:[0,65],
	guide:[
		'What does a single pixel cost in depth?',
		'The orange marker moves from 12 to 60 cm. The dark ring is reconstructed depth and the shaded segment spans depths consistent with one rounded disparity. Watch the steps grow farther apart.',
		'Set spacing to 0.5 cm and focal length to 40 px. Below half a pixel the measured disparity rounds to zero. Increase spacing to 6 cm and compare the far-end interval.',
		'Z = fB / d · d = round(fB / Ztrue)',
		'The parallel camera pair is fixed in the body frame. Its baseline B is independent of the eye meshes. The neck points at the true marker. Matching is perfect and disparity alone is quantized. Zero disparity gives only a lower bound.'
	],
	start:measure,advance:measure,
	sample:({lab:l})=>[l.estimate,l.depth],
	data:({lab:l})=>[
		['Disparity',l.pixels+' px'],
		['Estimate / truth',(l.estimate?.toFixed(1) ?? '—')+' / '+l.depth.toFixed(1)+' cm'],
		['Depth interval',l.near.toFixed(1)+' – '+(l.pixels?l.far.toFixed(1):'∞')+' cm']
	],
	draw({lab:l,rig},{at,path,dot,fg,orange}) {
		const mark=z=>at(3,rig.headY,rig.headZ+z)
		const goal=mark(l.depth)
		for(const sign of [-1,1]){
			const camera=at(sign*l.baseline/2,rig.headY,rig.headZ)
			path(fg,[camera,goal],'#67696c',1.5,[3,3])
			dot(fg,camera,4,'#34363b','white',1)
		}
		path(fg,[mark(l.near),mark(clamp(l.far,0,85))],'#f4521940',14)
		dot(fg,goal,6,orange,'white',1.5)
		if(l.pixels) dot(fg,mark(l.estimate),11,null,'#17191c',2)
	}
})
