import { clamp, joint, toolCentre, limits } from '../kinematics.js'
import { dt } from '../controllers.js'

const gap = .8, nominal = 1, maxSpeed = 4
function sense({lab:l,pose,rig}) {
	const tip = toolCentre(pose,rig)
	l.depth = Math.max(0,l.restY-tip.y)
	l.force = l.stiffness*l.depth
	l.height = l.restY-l.depth
}
export const contact = {
	title: 'Contact', camera: [72, 12, 38, 54, 11, 0],
	icon: '<path d="M12 2v7m-4-4 4 4 4-4M3 12h18M4 21h16m-8-9-4 2 8 2-8 2 4 3"/>',
	text: 'The beak lifts every 5 s and presses again. Change its stiffness and compare a fixed depth with force feedback.',
	button: 'Lift for 1 s', toggleParam: 'Force feedback',
	sliders: [['stiffness','Pad stiffness',.2,3,.1,' N/cm'],['target','Requested force',.5,2,.1,' N']],
	plot: ['Force N','Request N'], bounds: [0,2.2],
	guide: [
		'When does position control apply too much force?',
		'Request 1 N with feedback off. The controller assumes 1 N/cm. Increase stiffness to 3 N/cm. The same 1 cm compression now produces 3 N. Enable feedback to watch the beak back off.',
		'Set stiffness to 0.2 N/cm. Only 2.5 cm of stroke is available after contact, so force tops out at 0.5 N. Lift the beak to see contact break.',
		'F = k max(0, δ)   ·   v = 5 (F* − F)',
		'The force loop commands downward velocity in cm/s from error in newtons and caps speed at 4 cm/s. The spring can push only. This ideal vertical slide neglects inertia, friction, pad damping and sensor delay.'
	],
	init({pose,rig}) {
		pose.pitch = -36
		pose.jaw = .15
		const tip = toolCentre(pose,rig), restY = tip.y-gap
		return { enabled: false, stiffness: 1.8, target: 1, restY, z: tip.z,
			height: restY, depth: 0, force: 0, lift: 0 }
	},
	action({lab:l},type) {
		if (type === 'toggle') l.enabled = !l.enabled
		else l.lift = 120
	},
	change: sense,
	step(s) {
		const {lab:l,pose} = s
		// An ideal velocity source. Use last tick's force rather than looking
		// up the spring constant in the force controller.
		const speed = l.lift ? -maxSpeed : l.enabled ? 5*(l.target-l.force)
			: (gap + l.target/nominal - pose.crouch)/dt
		pose.crouch = joint('crouch',pose.crouch+dt*clamp(speed,-maxSpeed,maxSpeed))
		if (l.lift) l.lift--
		sense(s)
	},
	sample: ({lab:l}) => [l.force,l.target],
	data: ({lab:l,pose}) => [
		['Contact',pose.crouch === limits.crouch[1] ? 'Stroke limit' : l.depth > 0 ? 'Loaded' : 'Free'],
		['Compression',(10*l.depth).toFixed(1)+' mm'],
		['Force / request',l.force.toFixed(2)+' / '+l.target.toFixed(2)+' N']
	],
	draw({lab:l},{fg,at,path,dot,orange}) {
		const base = at(0,l.height,l.z+2.5)
		path(fg,[at(-2.4,l.restY,l.z+2.5),at(2.4,l.restY,l.z+2.5)],'#555859',1.5,[3,3])
		if (!l.force) return
		const y = l.height + 2.5*l.force
		const tip = at(0,y,l.z+2.5)
		path(fg,[base,tip],orange,2.5)
		path(fg,[at(0,y-.55,l.z+2.9),tip,at(0,y-.55,l.z+2.1)],orange,2.5)
		dot(fg,base,4,orange,'white',1)
	}
}
