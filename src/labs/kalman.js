import { dt } from '../controllers.js'
import { joint, rad } from '../kinematics.js'
import { gaussian } from './sensor.js'

// Constant angular velocity. Store the three unique entries of P.
// Q is integrated white acceleration with spectral density q.
export function predict(l,h) {
	l.angle += h*l.rate
	l.a += 2*h*l.b + h*h*l.c + l.q*h**3/3
	l.b += h*l.c + l.q*h*h/2
	l.c += l.q*h
}
export function correct(l,measurement) {
	const residual = measurement - l.angle
	const innovation = l.a + l.noise**2
	const k = l.a/innovation, v = l.b/innovation
	l.angle += k*residual
	l.rate += v*residual
	l.c -= v*l.b
	l.a *= 1-k
	l.b *= 1-k
}
const rms = (l,i) => l.errors.length
	? Math.sqrt(l.errors.reduce((sum,e) => sum+e[i]**2,0)/l.errors.length).toFixed(1)+'°' : '—'
export const kalman = {
	title: 'Kalman', camera: [22, 29, 46, 57, 12, 5],
	icon: '<path d="M2 19Q7 1 12 11T22 5"/><path d="M3 8h1m3-3h1m4 10h1m3 5h1m0-10h1m3-8h1"/>',
	text: 'The neck follows a filtered bearing. Lose the 10 Hz sensor during a turn and watch the uncertainty band widen.',
	button: 'Blind for 2 s',
	sliders: [['noise','Sensor noise σ',1,12,1,'°'],['q','Process noise q',0,600,10,' °²/s³']],
	plot: ['Estimate °','Truth °'], bounds: [-35,35],
	guide: [
		'When does a smooth estimate become misleading?',
		'The orange dot is truth, the gray dot is a noisy sample and the ring is the estimate. Compare root mean square errors over the last 50 observations. Both scores use the same timestamps.',
		'Set q to zero for two turns. The filter trusts constant velocity too much. Try 600, then cut the sensor near a reversal. Compare the angular miss with the shaded ±2σ arc.',
		'θ ← θ + ω Δt   ·   K = Pθθ / (Pθθ + σ²)',
		'The two states are bearing and angular rate. Each observation corrects both via their covariance. The band reflects the assumed model. The scripted target accelerates, so it can leave the band. Neck travel clips at ±60°.'
	],
	init() {
		return { seed: 41, angle: 0, rate: 0, a: 64, b: 0, c: 625, q: 140, noise: 6,
			truth: 0, raw: null, blind: 0, errors: [] }
	},
	action({lab:l}) { l.blind = 240; l.raw = null },
	change({lab:l}) { l.errors = [] },
	step({lab:l,pose,ticks,time}) {
		l.truth = 24 * Math.sin(time)
		predict(l,dt)
		if (ticks % 12 === 0) {
			// Draw even during dropout to preserve identical noise on matched trials.
			const measurement = l.truth + gaussian(l)*l.noise
			if (!l.blind) {
				l.raw = measurement
				correct(l,measurement)
				l.errors.push([measurement-l.truth,l.angle-l.truth])
				if (l.errors.length > 50) l.errors.shift()
			}
		}
		if (l.blind) l.blind--
		pose.yaw = joint('yaw',l.angle)
	},
	sample: ({lab:l}) => [l.angle,l.truth],
	data: ({lab:l}) => [
		['Sensor', l.blind ? 'Blind · '+(l.blind*dt).toFixed(1)+' s' : l.raw === null ? 'Waiting' : l.raw.toFixed(1)+'°'],
		['Estimate ±2σ', l.angle.toFixed(1)+'° ± '+(2*Math.sqrt(l.a)).toFixed(1)+'°'],
		['RMS raw / filtered',rms(l,0)+' / '+rms(l,1)]
	],
	draw({lab:l,rig},{fg,at,dot,path,orange}) {
		const point = a => at(22*Math.sin(a*rad),rig.headY,rig.headZ+22*Math.cos(a*rad))
		const arc = (a,b) => Array.from({length:81},(_,i)=>point(a+(b-a)*i/80))
		const band = Math.min(180,2*Math.sqrt(l.a))
		path(fg,arc(-60,60),'#9d9e9d',1,[3,4])
		path(fg,arc(l.angle-band,l.angle+band),'#fa6a2244',17)
		path(fg,[at(0,rig.headY,rig.headZ),point(l.angle)],'#414246',1.4,[4,4])
		if (l.raw !== null) dot(fg,point(l.raw),5,'#919494','white',1.5)
		dot(fg,point(l.truth),6,orange,'white',1.5)
		dot(fg,point(l.angle),11,null,'#25272b',2)
	}
}
