import { labs } from './labs/index.js'
import { rigs, rest, stability } from './kinematics.js'
import { dt, gaze, pick, pickState, follow, balance, wingCycle } from './controllers.js'

export function initial(mode = 'look', far = false, variant = 'natural') {
	const rig = rigs[variant], pitch = variant === 'anime' ? 5 : -7
	const pose = rest(), leader = rest()
	if (mode === 'look') Object.assign(pose, { yaw: 5, pitch, roll: 6 })
	if (mode === 'follow') {
		pose.x = rig.start[0]
		pose.z = rig.start[1]
		pose.heading = 44
		leader.x = rig.pathRadius
	}
	const s = { mode, rig, variant, pose, leader, ticks: 0, time: 0, holdTicks: 0, auto: true,
		target: { yaw: 5, pitch }, error: 0, samples: [], delay: 120,
		pick: pickState(far, rig), path: 0, gap: rig.gap[0] + Math.floor((rig.gap[1]-rig.gap[0])/2), follow: { range: Math.hypot(leader.x-pose.x,pose.z), state: 'Approach' },
		lean: 0, nudge: -10, stability: stability(0,rig), amplitude: 100, phase: 'Folded', history: [] }
	if (mode === 'balance') s.commandTick = -Math.round(3 / dt)
	if (labs[mode]) s.lab = labs[mode].init(s)
	return s
}

// Only interactive playback repeats. Single-trial callers can inspect the end
// state with step(). Counting simulated ticks keeps the hold tied to Pause.
const resultTicks = Math.round(1.5 / dt)
const commandSeconds = { balance:4, servo:6, contact:5 }
export function playbackStep(s) {
	const lab = labs[s.mode]
	if (s.pick.done || lab?.complete?.(s)) {
		if (++s.holdTicks <= resultTicks) return
		if (s.mode === 'pick') Object.assign(s,initial('pick',s.pick.far,s.variant))
		else {
			// Use the lab's own replay so the controls keep their bound object.
			lab.action(s,'Replay')
			s.ticks = s.time = 0
		}
	}
	s.holdTicks = 0
	// For responses that settle, repeat the stimulus without resetting the
	// plant or graph. A manual command starts a fresh observation interval.
	const interval = commandSeconds[s.mode]
	if (interval && (s.ticks - (s.commandTick ?? 0))*dt >= interval) {
		s.commandTick = s.ticks
		if (s.mode === 'balance') s.nudge = s.time
		else lab.action(s,lab.button)
	}
	step(s)
}

export function step(s) {
	s.time = ++s.ticks * dt
	const { pose: p, time: t } = s
	p.hop = 0
	p.blink = Math.max(0, 1 - Math.abs((t + 1) % 4.7 - 3.74) * 8)
	const lab = labs[s.mode]
	if (lab?.complete?.(s)) return
	switch (s.mode) {
		default: lab.step(s); break
		case 'look':
		case 'track': gaze(s); break
		case 'pick': pick(s); break
		case 'follow':
			follow(s)
			s.leader.blink = Math.max(0, 1 - Math.abs(t % 3.9 - 1) * 8)
			break
		case 'balance':
			balance(s)
			s.stability = stability(p.lean,s.rig)
			break
		case 'wings':
			const cycle = wingCycle(t, s.amplitude)
			p.shoulder = cycle.shoulder
			p.elbow = cycle.elbow
			s.phase = cycle.phase
			break
	}
	if (s.ticks % 4 === 0 || lab?.complete?.(s)) {
		const pair = {
			look: [p.yaw, s.target.yaw], track: [p.yaw, s.target.yaw],
			pick: [s.pick.error], follow: [s.follow.range, s.gap],
			balance: [s.stability.margin, 0], wings: [p.shoulder, p.elbow]
		}[s.mode] ?? lab.sample(s)
		s.history.push(pair)
		if (s.history.length > 180) s.history.shift()
	}
}
