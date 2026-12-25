import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { stability, clamp, rad } from '../kinematics.js'

const edge=3.6
export const recovery = trial({
	title:'Recovery',camera:[12,16,40,48,11,0],
	icon:'<path d="M3 20h18M12 20 6 7m6 13 6-13M3 11V5h6m-6 0 5 5"/><circle cx="18" cy="6" r="3"/>',
	text:'Give the body a sideways push. Can the feet arrest the motion before the capture point escapes?',
	defaults:{push:10,delay:80},
	sliders:[['push','Initial speed',4,24,1,' cm/s'],['delay','Response delay',0,250,10,' ms']],
	plot:['Capture cm','Limit cm'],bounds:[0,6],
	guide:[
		'Why can a robot lose balance while still above its feet?',
		'At 10 cm/s compare 80 and 200 ms of delay. The orange ring is the capture point. The black dot is the center of pressure. The ring can leave the permitted span before the body reaches its edge.',
		'Try to find the last recoverable delay. During the delay the capture point grows exponentially. Doubling push speed cuts the time budget by ln(2)/ω.',
		'ξ = x + v/ω · ω = √(g/h)',
		'After the delay the controller sets pressure to the capture point, clipped to ±3.6 cm. We solve the linear inverted pendulum at constant height h. Lean visualizes its displacement. The trial stops at the lean limit, without simulating impact.'
	],
	start({lab:l,rig}) {
		l.base=stability(0,rig)
		l.arm=stability(90,rig).x
		l.w=Math.sqrt(981/l.base.y)
		l.x=l.pressure=0
		l.v=l.push
		l.capture=l.v/l.w
		l.state='Coasting'
	},
	advance({lab:l,pose:p}) {
		const t=(l.tick-1)*dt
		// Split the time interval if feedback engages partway through this tick.
		const free=clamp(l.delay/1000-t,0,dt)
		for(const [h,active] of [[free,false],[dt-free,true]]) {
			if(h<1e-12) continue
			l.pressure=active ? clamp(l.capture,-edge,edge) : 0
			const c=Math.cosh(l.w*h), d=Math.sinh(l.w*h), dx=l.x-l.pressure
			l.x=l.pressure+c*dx+d*l.v/l.w
			l.v=d*l.w*dx+c*l.v
			l.capture=l.x+l.v/l.w
			if(active) l.state=l.capture>edge+1e-7?'Escaping':'Braking'
		}
		p.lean=Math.asin(clamp(l.x/l.arm,0,Math.sin(44*rad)))/rad
		if(l.x>=l.arm*Math.sin(44*rad)) { l.done=true; l.state='Step needed' }
		else if(Math.abs(l.v)<.01 && l.state==='Braking') { l.done=true; l.state='Captured' }
	},
	sample:({lab:l})=>[l.capture,edge],
	data:({lab:l})=>[['State',l.state],['Body / capture',l.x.toFixed(1)+' / '+l.capture.toFixed(1)+' cm'],['Capture margin',(edge-l.capture).toFixed(2)+' cm']],
	draw({lab:l},{at,path,dot,fg,orange}) {
		const floor=x=>at(x,0,l.base.z)
		path(fg,[floor(-edge),floor(edge)],'#444649',4)
		path(fg,[at(l.x,l.base.y,l.base.z),floor(l.x)],orange,2,[4,4])
		dot(fg,floor(l.pressure),5,'#202225','white',1)
		dot(fg,floor(l.capture),10,null,l.capture>edge?'#bb2311':orange,2)
	}
})
