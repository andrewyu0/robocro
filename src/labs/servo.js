import { clamp, joint, rad } from '../kinematics.js'
import { dt } from '../controllers.js'

// One representative rotary actuator per wing. Internally use rad, s, N m.
const inertia = .002, drag = .003, load = .025, kp = .18, ki = .25
export const servo = {
	title: 'Wing servo', camera: [27, 24, 42, 60, 11, 0],
	icon: '<circle cx="12" cy="12" r="3"/><path d="M4 18a10 10 0 1 1 16 0M12 9l5-5M7 21h10"/>',
	text: 'The command reverses every 6 s. Can you eliminate the steady error without making the wings oscillate?',
	button: 'Reverse', toggleParam: 'Integral feedback',
	sliders: [
		['damping','Derivative gain',0,50,1,' mN·m·s/rad'],
		['limit','Torque limit',15,180,5,' mN·m']
	],
	plot: ['Shoulder °','Command °'], bounds: [0,108],
	guide: [
		'Why does the wing stop short?',
		'With integral feedback off, wait for the wing to settle. The 25 mN·m load leaves an error of 0.025 / 0.18 radians, about 8°. Enable integral feedback to remove it.',
		'Reverse at 0 and 35 mN·m·s/rad of derivative gain. Compare overshoot at 0.25×. Then limit torque to 15 mN·m. Even full drive cannot hold the load.',
		'τ = Kp e + Ki ∫e dt − Kd ω',
		'Each shoulder drives a lumped inertia of 0.002 kg·m² against a constant load and viscous drag. The integral pauses if it would drive the motor further into saturation. Both wings use the same solution.'
	],
	init(s) {
		s.pose.shoulder = 18
		return { goal: 76, speed: 0, integral: 0, torque: 0, damping: 21, limit: 120, enabled: false, peak: 0 }
	},
	action({ lab: l }, type) {
		if (type === 'toggle') {
			l.enabled = !l.enabled
			l.integral = 0
		} else {
			l.goal = l.goal === 76 ? 18 : 76
			l.peak = 0
		}
	},
	step({ pose: p, lab: l }) {
		const error = (l.goal - p.shoulder) * rad, cap = l.limit / 1000
		const request = kp * error + ki * l.integral - l.damping / 1000 * l.speed
		l.torque = clamp(request, -cap, cap)
		if (l.enabled && (request - l.torque) * error <= 0) l.integral += error * dt
		l.speed += dt * (l.torque - load - drag * l.speed) / inertia
		const angle = p.shoulder + dt * l.speed / rad
		p.shoulder = joint('shoulder',angle)
		if (angle !== p.shoulder) l.speed = 0
		l.peak = Math.max(l.peak, (p.shoulder - l.goal) * (l.goal === 76 ? 1 : -1))
	},
	sample: s => [s.pose.shoulder,s.lab.goal],
	data: ({ pose: p, lab: l }) => [
		['Angle / goal', p.shoulder.toFixed(1)+'° / '+l.goal+'°'],
		['Error / overshoot', (l.goal-p.shoulder).toFixed(1)+'° / '+l.peak.toFixed(1)+'°'],
		['Torque', (Math.abs(l.torque)*1000 >= l.limit ? 'Limited · ' : '')+(1000*l.torque).toFixed(1)+' mN·m']
	]
}
