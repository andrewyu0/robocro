import { rad, clamp, joint, direction, gripAngle, tolerance, distance, toolCentre, solvePick, canGrasp } from './kinematics.js'

export const dt = 1 / 120
const approach = (value, goal, maxStep) => value + clamp(goal - value, -maxStep, maxStep)
const ease = t => .5 - .5 * Math.cos(Math.PI * clamp(t, 0, 1))

export function gaze(s) {
	const { pose: p, time: t, target } = s
	const tracking = s.mode === 'track'
	if (s.auto) {
		if (tracking) {
			target.yaw = 31 * Math.sin(1.65 * t) + 4
			target.pitch = 12 * Math.sin(3.3 * t) - 3
		} else {
			const stops = s.variant === 'anime' ? [[5, 5], [17, 9], [3, -9], [-13, -4], [13, 6], [5, 5]]
				: [[5, -7], [18, 2], [10, -16], [-11, -7], [22, -3], [5, -7]]
			const index = Math.floor(t / 2.2) % (stops.length - 1)
			const blend = ease((t % 2.2 - 1.35) / .65)
			const [y, a] = stops[index], [ny, na] = stops[index + 1]
			target.yaw = y + blend * (ny - y)
			target.pitch = a + blend * (na - a)
			const u = (t % 11 - 7.35) / .43
			if (u > 0 && u < 1) p.hop = 1.8 * 4 * u * (1 - u)
			p.roll = 10 * Math.sin(t * 1.48 + .9) * (.65 + .35 * Math.sin(t * 2.9))
			p.jaw = (s.variant === 'anime' ? 1 : .15) + .8 * Math.max(0, Math.sin(t * 3)) ** 8
		}
	}
	if (!s.auto) p.roll = approach(p.roll, 0, 28 * dt)
	s.samples.push({ yaw: target.yaw - p.yaw, pitch: target.pitch - p.pitch })
	if (s.samples.length > 61) s.samples.shift()
	const sample = s.samples[s.samples.length - 1 - Math.round(s.delay / (dt * 1000))] ?? { yaw: 0, pitch: 0 }
	for (const j of ['yaw', 'pitch']) {
		p[j] = joint(j, tracking
			? p[j] + clamp(2.8 * sample[j], -110, 110) * dt
			: approach(p[j], target[j], 26 * dt))
	}
	const v = direction(p.yaw, p.pitch), w = direction(target.yaw, target.pitch)
	s.error = Math.acos(clamp(v.x * w.x + v.y * w.y + v.z * w.z, -1, 1)) / rad
}

export function pickState(far, rig) {
	const start = { ...rig.source, z: rig.source.z + (far ? 7 : 0) }
	return { start, nut: { ...start }, far, held: false, deposited: false, done: false,
		phase: 'Approach', error: distance(start, toolCentre({ yaw: 0, pitch: 0, crouch: 0, jaw: 1 }, rig)) }
}

export function pick(s) {
	const { pose: p, pick: k, time: t } = s
	const { rig } = s, { tray } = rig
	const a = solvePick(k.start, rig), b = solvePick(tray, rig)
	const open = 13, raised = { pitch: -17, crouch: 0 }
	const home = { yaw: 0, pitch: 0, crouch: 0, jaw: 1 }
	const lift = { ...a.pose, ...raised }, carry = { ...b.pose, ...raised }
	// A scripted joint-space path between solved waypoints. Only measured
	// contact can attach the object, and only opening the jaws releases it.
	const frames = [
		[0, home],
		[.7, { ...lift, jaw: open }, 'Approach'],
		[1.9, { ...a.pose, jaw: open }, 'Reach'],
		[2.55, a.pose, 'Close'],
		[3.8, lift, 'Lift'],
		[5.3, carry, 'Transfer'],
		[6.45, b.pose, 'Lower'],
		[7.05, { ...b.pose, jaw: open }, 'Release'],
		[8, { ...carry, jaw: open }, 'Retract'],
		[8.9, home, 'Return']
	]
	let i = frames.findIndex(([end]) => end >= t)
	if (i < 0) i = frames.length - 1
	const [from, prev] = frames[i - 1], [to, next, label] = frames[i]
	const u = ease((t - from) / (to - from))
	for (const j of Object.keys(home)) p[j] = joint(j, prev[j] + (next[j] - prev[j]) * u)
	if (!a.reachable && t >= 1.9) {
		Object.assign(p, a.pose, { jaw: open })
		k.error = distance(toolCentre(p, rig), k.start)
		k.phase = 'Out of reach'
		k.done = true
		return
	}
	const tool = toolCentre(p, rig)
	k.done = t > frames.at(-1)[0]
	k.phase = k.done ? (k.deposited ? 'Complete' : 'Missed') : label
	k.error = distance(tool, t < 3.8 ? k.start : tray)
	if (s.ticks === Math.round(2.55 / dt) && a.reachable && canGrasp(p, k.nut, rig)) k.held = true
	if (k.held && p.jaw > gripAngle(rig) + .1) {
		k.held = false
		k.deposited = distance(k.nut, tray) <= tolerance
		if (k.deposited) k.nut = { ...tray }
	}
	if (k.held) k.nut = tool
}

export function followStep(follower, leader, gap, previous) {
	const x = leader.x - follower.x, z = leader.z - follower.z
	const range = Math.hypot(x, z), error = range - gap
	const state = Math.abs(error) <= (previous === 'Hold' ? 1.4 : .45) ? 'Hold'
		: error > 0 ? 'Approach' : 'Back up'
	const travel = state === 'Hold' ? 0 : clamp(2.5 * error, -18, 24) * dt
	if (range > 1e-6) follower.heading = Math.atan2(x, z) / rad
	follower.x += Math.sin(follower.heading * rad) * travel
	follower.z += Math.cos(follower.heading * rad) * travel
	return { state, travel, range: Math.hypot(leader.x - follower.x, leader.z - follower.z) }
}

function stride(p, travel, cycle) {
	p.step = Math.sin(cycle) * Math.min(1, Math.abs(travel) / (8 * dt))
	p.hop = .7 * Math.abs(p.step)
	p.roll = 5 * p.step
}
export function follow(s) {
	const { leader, pose, time } = s
	const oldX = leader.x, oldZ = leader.z
	if (s.auto && time % 9 < 6) s.path += (s.variant === 'anime' ? .405 : .32) * dt
	leader.x = Math.cos(s.path) * s.rig.pathRadius
	leader.z = Math.sin(s.path) * s.rig.pathRadius
	leader.heading = -s.path / rad
	const result = followStep(pose, leader, s.gap, s.follow.state)
	s.follow = result
	stride(leader, Math.hypot(leader.x - oldX, leader.z - oldZ), 10 * time)
	stride(pose, result.travel, 12 * time)
}

export function wingCycle(t, amplitude) {
	const u = t % 5
	const progress = ease(u / 2) - ease((u - 2.5) / 2)
	const phase = u < 2 ? 'Extend' : u < 2.5 ? 'Open' : u < 4.5 ? 'Retract' : 'Folded'
	return { shoulder: joint('shoulder', amplitude * progress),
		elbow: joint('elbow', amplitude * .35 * progress ** 2), phase }
}

export function balance(s) {
	const impulse = s.time - s.nudge
	s.pose.lean = joint('lean', s.lean + (impulse < 2 ? (s.lean < 0 ? -1 : 1) * 43 * Math.sin(Math.PI * impulse / 2) : 0))
}
