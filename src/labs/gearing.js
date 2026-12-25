import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { rad } from '../kinematics.js'

const volts=1.5, resistance=3, k=.04, efficiency=.8
export const gearing = trial({
	title:'Gearing', camera:[25,24,42,55,10,0],
	icon:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
	text:'Rotate the crow on a motorized turntable. Find the quickest reduction ratio that can beat the load.',
	defaults:{ratio:30,load:240},
	sliders:[['ratio','Reduction',5,80,5,'×'],['load','Brake torque',80,400,20,' mN·m']],
	plot:['Speed °/s','No-load °/s'],bounds:[0,90],
	guide:[
		'Does a bigger gearbox always help?',
		'With a 240 mN·m brake, compare 10×, 30× and 80×. The first stalls. The last has plenty of torque but a low top speed. Compare the time for a 90° turn.',
		'A stalled motor still draws current. Calculate its heating from I²R. Try a lighter brake and predict how the best ratio shifts.',
		'I = (V − kNω)/R · τ = 0.8 NkI',
		'The motor runs at 1.5 V with R = 3 Ω and k = 0.04 in SI units. A one-way brake stops reverse motion. Reflected rotor inertia grows as N². Trials stop at the angle limit or after 12 s. Heat is cumulative copper loss.'
	],
	start({lab:l,pose:p}) { p.heading=-45; l.v=l.heat=l.current=0 },
	advance({lab:l,pose:p}) {
		const n=l.ratio
		l.current=(volts-k*n*l.v)/resistance
		const torque=efficiency*n*k*l.current-l.load/1000
		l.v=Math.max(0,l.v+dt*torque/(.01+.000004*n*n))
		l.heat+=dt*resistance*l.current**2
		p.heading=Math.min(45,p.heading+l.v*dt/rad)
		l.done=p.heading===45 || l.tick>=1440
	},
	sample:({lab:l})=>[l.v/rad,volts/(k*l.ratio*rad)],
	data:({lab:l,pose:p})=>[
		['Trial', (p.heading===45?'Arrived':l.v<1e-8?'Stall':l.done?'Timeout':'Turning')+' · '+(l.tick*dt).toFixed(2)+' s'],
		['Motor current',l.current.toFixed(3)+' A'],['Copper loss',l.heat.toFixed(2)+' J']
	],
	draw({pose:p},{at,bg,path,dot,orange}) {
		const pt = (a,r=14)=>at(r*Math.sin(a*rad),0,r*Math.cos(a*rad))
		path(bg,Array.from({length:121},(_,i)=>pt(i*3)),'#979b9b',1.2)
		bg.fillStyle='#dde0e066';bg.fill()
		for(let a=-45;a<=45;a+=15) path(bg,[pt(a),pt(a,12.8)],'#62676c',1.5)
		path(bg,[pt(p.heading,6),pt(p.heading)],orange,2)
		dot(bg,pt(45),5,orange,'white',1.5)
	}
})
