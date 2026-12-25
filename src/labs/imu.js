import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { joint, rad } from '../kinematics.js'
import { gaussian } from './sensor.js'

export const imu=trial({
	title:'IMU',topic:'Autonomy',camera:[0,8,37,45,11,0],
	icon:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M7 16h10M6 8l11-3"/>',
	text:'Keep the head level on a rocking body. Mix a drifting gyro with a tilt sensor fooled by sideways acceleration.',
	defaults:{blend:1,bias:2},sliders:[['blend','Accelerometer weight',0,10,.5,'%'],['bias','Gyro bias',0,6,.5,'°/s']],
	plot:['Estimated tilt °','True tilt °'],bounds:[-16,16],
	guide:[
		'Which sensor can you trust during a shove?',
		'Set accelerometer weight to 0%. With a 2°/s bias the gyro accumulates 12° of error in six seconds. Replay at 1% and check the error before the first shove at 2 s.',
		'Try 10%. Every four seconds a 0.35 g lateral pulse lasts 0.3 s. A faster correction also lets that false tilt through. The orange line follows head roll relative to the fixed horizon.',
		'θ̂ = (1−α)(θ̂ + ωΔt) + α atan2(ax, ay)',
		'The filter runs at 120 Hz. The gyro measures angle increments plus constant bias. The accelerometer includes gravity, a lateral pulse and seeded noise. Ideal counter-rotation is capped at 18°.'
	],
	start({lab:l}) { Object.assign(l,{seed:512,estimate:0,pulse:false,accel:0}) },
	advance({lab:l,pose:p}) {
		const t=l.tick*dt, prev=p.lean
		p.lean=11*Math.sin(2.5*t)
		const predicted=l.estimate+p.lean-prev+l.bias*dt
		l.pulse=t%4>=2 && t%4<2.3
		const ax=Math.sin(p.lean*rad)+(l.pulse ? .35 : 0)+.015*gaussian(l)
		const ay=Math.cos(p.lean*rad)+.015*gaussian(l)
		l.accel=Math.atan2(ax,ay)/rad
		l.estimate=predicted+l.blend/100*(l.accel-predicted)
		p.roll=joint('roll',l.estimate)
		l.done=l.tick>=1440
	},
	sample:({lab:l,pose:p})=>[l.estimate,p.lean],
	data:({lab:l,pose:p})=>[
		['Lateral input',l.pulse?'Shove · 0.35 g':'Quiet'],
		['Tilt error',(l.estimate-p.lean).toFixed(2)+'°'],['Head roll',(p.roll-p.lean).toFixed(2)+'°']
	],
	draw({pose:p,rig},{fg,at,path,orange}) {
		const y=rig.headY, z=rig.headZ
		const line=a=>[-1,1].map(d=>at(12*d*Math.cos(a),y+12*d*Math.sin(a),z))
		path(fg,line(0),'#777a7e',1.4,[4,3])
		path(fg,line((p.roll-p.lean)*rad),orange,2)
	}
})
