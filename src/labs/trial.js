// Controlled comparisons always start from the same pose and noise seed.
// Mutate the parameter object in place so slider bindings survive replay.
import { rest } from '../kinematics.js'

function reset(s,start) {
	const experiment = s.lab
	Object.assign(s.pose,rest())
	s.history.length = 0
	s.ticks = s.time = 0
	experiment.tick = 0
	experiment.done = false
	start(s)
}
export function trial(spec) {
	function restart(s,type) {
		if (type === 'toggle') s.lab.enabled = !s.lab.enabled
		reset(s,spec.start)
	}
	return {
		topic:'Motion', button:'Replay', ...spec,
		init(s) {
			s.lab = { ...spec.defaults }
			reset(s,spec.start)
			return s.lab
		},
		change: restart, action: restart, complete: s => s.lab.done,
		step(s) { s.lab.tick++; spec.advance(s) }
	}
}
