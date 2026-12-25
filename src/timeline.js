import { dt } from './controllers.js'
import { labs } from './labs/index.js'
import { clamp } from './kinematics.js'
import { playbackStep } from './simulation.js'

// Continuous controllers keep their momentum, history and clock at the seam.
// One window spans a scripted cycle, or a useful observation interval.
const seconds = {
	look:11, track:2*Math.PI/1.65, follow:9, balance:4, wings:5,
	servo:12, kalman:2*Math.PI, contact:5, resonance:12
}
const stride = Math.round(1/dt)

// Keep references held by the panel, including the original lab parameters.
function replace(target, source) {
	for (const key of Object.keys(target)) if (!Object.hasOwn(source,key)) delete target[key]
	return Object.assign(target,source)
}

export function timeline(state) {
	const continuous = Object.hasOwn(seconds,state.mode)
	const finished = s => s.pick.done || labs[s.mode]?.complete?.(s)
	let frames, length
	function begin() {
		state.holdTicks = 0
		if (!continuous) state.time = state.ticks = 0
		frames = [structuredClone(state)]
		if (continuous) {
			length = Math.round(seconds[state.mode]/dt)
			return
		}
		// Find the actual end with the current parameters, even for early
		// stops, missed grasps and timeouts. Never run ahead on the live state.
		const probe = structuredClone(state)
		while (!finished(probe) && probe.ticks < 30*stride) {
			playbackStep(probe)
			if (probe.ticks%stride === 0) frames.push(structuredClone(probe))
		}
		length = probe.ticks
	}
	begin()
	const elapsed = () => state.ticks - frames[0].ticks
	return {
		begin,
		get length() { return length },
		get position() { return length ? elapsed()/length : 1 },
		advance() {
			if (!length) return // No feasible path. Wait for the next edit.
			if (continuous && elapsed() === length) begin()
			playbackStep(state)
		},
		seek(fraction) {
			const tick = Math.round(clamp(fraction,0,1)*length)
			// Reconstruct deterministic samples, including sensor noise, held
			// objects, filter covariance and map updates. Never interpolate poses.
			const index = Math.min(Math.floor(tick/stride),frames.length-1)
			const next = structuredClone(frames[index])
			for (let i=index*stride;i<tick;i++) {
				playbackStep(next)
				if (continuous && (i+1)%stride === 0) frames.push(structuredClone(next))
			}
			if (state.lab) next.lab = replace(state.lab,next.lab)
			replace(state,next)
		}
	}
}
