import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from '../vendor/three-0.169.0.module.min.js'
import { rigs, limits, joint, solvePick, toolCentre, canGrasp, distance, nutRadius, tolerance,
	stability, signedMargin, rest } from '../src/kinematics.js'
import { dt, followStep, wingCycle } from '../src/controllers.js'
import { initial, step } from '../src/simulation.js'
import { crow } from '../src/model.js'

const { source, tray } = rigs.natural
const modes = ['look', 'track', 'pick', 'follow', 'balance', 'wings']
const near = (a, b, epsilon = 1e-7) => assert.ok(Math.abs(a-b) <= epsilon, a+' vs '+b)
const run = (s, seconds) => {
	for (let i = 0; i < Math.round(seconds/dt); i++) step(s)
	return s
}

test('every commanded joint stays bounded through two cycles and extreme inputs', () => {
	for (const [key, [lo, hi]] of Object.entries(limits)) {
		assert.equal(joint(key, -1000), lo)
		assert.equal(joint(key, 1000), hi)
	}
	for (const mode of modes) {
		const s = initial(mode)
		Object.assign(s, { delay: 500, amplitude: 108, lean: 44, nudge: 0 })
		for (let i = 0; i < 22/dt; i++) {
			step(s)
			for (const [key, [lo, hi]] of Object.entries(limits)) {
				assert.ok(s.pose[key] >= lo && s.pose[key] <= hi, mode+' '+key)
			}
		}
	}
})

test('look slews both axes at 26 degrees/s and stops exactly on target', () => {
	const s = initial()
	s.auto = false
	s.target = { yaw: -35, pitch: 25 }
	run(s, .5)
	near(s.pose.yaw, -8)
	near(s.pose.pitch, 6)
	run(s, 1.5)
	near(s.pose.yaw, -35)
	near(s.pose.pitch, 25)
	near(s.error, 0, .00001)
})

test('IK round trips pickup and tray through the forward model', () => {
	for (const point of [source, tray]) {
		const solution = solvePick(point)
		assert.ok(solution.reachable)
		near(distance(toolCentre(solution.pose), point), 0)
	}
})

test('IK rejects excess radius, behind-head and too-low targets', () => {
	for (const point of [{ ...source, z: 20 }, { ...source, z: -6 }, { ...source, y: 1 }]) {
		const { reachable, error, pose } = solvePick(point)
		assert.equal(reachable, false)
		assert.ok(error > tolerance)
		assert.equal(canGrasp(pose, point), false)
	}
})

test('grasp requires both position tolerance and a fitted jaw aperture', () => {
	const { pose } = solvePick(source)
	const offset = d => ({ ...source, x: source.x+d })
	assert.ok(canGrasp(pose, offset(tolerance - .0001)))
	assert.ok(!canGrasp(pose, offset(tolerance + .0001)))
	for (const jaw of [1, 18]) assert.ok(!canGrasp({ ...pose, jaw }, source))
})

test('actual 3D jaw transforms agree with tool position and carried object', () => {
	const s = initial('pick')
	const model = crow(new Scene())
	for (let i = 0; i < 9/dt; i++) {
		step(s)
		model.renderPose(s.pose)
		const [a,b] = model.tips.map(t => t.getWorldPosition(new Vector3()))
		if (s.pick.held) near(a.distanceTo(b), nutRadius*2, .024)
		const center = a.lerp(b, .5)
		near(distance(center, toolCentre(s.pose)), 0)
		if (s.pick.held) near(distance(center, s.pick.nut), 0)
	}
})

test('pick attaches only at contact, releases into tray, and leaves nut there', () => {
	const s = run(initial('pick'), 2.5)
	assert.ok(!s.pick.held)
	run(s,.05)
	assert.ok(s.pick.held && canGrasp(s.pose, s.pick.nut))
	run(s,2)
	assert.ok(s.pick.held && s.pick.nut.y > source.y + 3)
	run(s,2)
	assert.ok(!s.pick.held && s.pick.deposited)
	run(s,4)
	assert.deepEqual(s.pick.nut, tray)
	assert.equal(s.pick.phase, 'Complete')
})

test('unreachable trial never moves the peanut or reports a grasp', () => {
	const s = initial('pick', true)
	for (let i=0; i<10/dt; i++) {
		step(s)
		assert.deepEqual(s.pick.nut, s.pick.start)
		assert.ok(!s.pick.held && !s.pick.deposited)
	}
	assert.equal(s.pick.phase, 'Out of reach')
})

test('tracking error decays under proportional feedback without delay', () => {
	const s = initial('track')
	s.auto = false
	s.delay = 0
	s.target = { yaw: 30, pitch: -15 }
	let error = 180
	for (let i=0; i<3/dt; i++) {
		step(s)
		assert.ok(s.error < error)
		error = s.error
	}
	assert.ok(error < .01)
})

test('300 ms feedback delay postpones the step response and creates overshoot', () => {
	const s = initial('track')
	s.auto = false
	s.delay = 300
	s.target = { yaw: 30, pitch: 0 }
	run(s,.3)
	near(s.pose.yaw, 0)
	near(s.error, 30)
	run(s,.7)
	assert.ok(s.pose.yaw > 38)
	run(s,5)
	assert.ok(s.error < .1)
})

test('local spacing correction advances, retreats and holds inside hysteresis', () => {
	for (const [z, first] of [[41,'Approach'],[15,'Back up']]) {
		const f = rest(), leader = { x: 0, z }
		let result = followStep(f, leader, 24)
		assert.equal(result.state, first)
		for (let i=0; i<4/dt; i++) result = followStep(f, leader, 24, result.state)
		assert.equal(result.state, 'Hold')
		near(result.range,24,.45)
		assert.equal(followStep(f, leader, 24.8, 'Hold').travel, 0)
	}
})

test('follower keeps clearance through moving loops and settles at a stopped leader', () => {
	for (const gap of [40,44,49]) {
		const s = initial('follow')
		s.gap = gap
		for (let i=0; i<40/dt; i++) {
			step(s)
			assert.ok(s.follow.range >= gap - 1.5 && s.follow.range < 61)
		}
		s.auto = false
		run(s,3)
		near(s.follow.range,gap,.45)
		assert.equal(s.follow.state,'Hold')
	}
})

test('support margin is positive inside, zero on the edge, negative outside', () => {
	assert.ok(stability(0).margin > 3)
	near(signedMargin(5.2,2),0)
	near(signedMargin(8.2,8.4),-5)
	assert.ok(stability(44).margin < 0)
	near(stability(44).margin,stability(-44).margin)
	const s = initial('balance')
	s.nudge = 0
	assert.ok(run(s,1).stability.margin < 0)
	near(run(s,1).stability.x,0)
})

test('mirrored wing stroke stays in bounds through extend, hold and retraction', () => {
	const phases = new Set()
	for (let i=0; i<=5/dt; i++) {
		const w = wingCycle(i*dt,108)
		phases.add(w.phase)
		assert.ok(w.shoulder >= 0 && w.shoulder <= 108 && w.elbow >= 0 && w.elbow <= 38)
	}
	assert.deepEqual([...phases],['Extend','Open','Retract','Folded'])
	near(wingCycle(2.2,108).shoulder,108)
	near(wingCycle(4.8,108).elbow,0)
	assert.deepEqual(wingCycle(5,100),wingCycle(0,100))
})

test('fixed-step reset reproduces state and six seconds of telemetry in every mode', () => {
	for (const mode of modes) {
		const s = run(initial(mode), 8)
		assert.equal(s.history.length, 180)
		assert.deepEqual(s,run(initial(mode),8))
	}
})

test('Natural leg link lengths stay fixed and toes stay planted through a pickup', async () => {
	const { shank, tarsus } = await import('../src/model.js')
	const model = crow(new Scene())
	const s = initial('pick')
	const bends = []
	for (let i=0;i<9*120;i++) {
		step(s)
		if (i%6) continue
		model.renderPose(s.pose)
		const world = i => model.joints[i].getWorldPosition(new Vector3())
		for (const [foot, lower, upper] of [[0,9,10],[1,11,12]]) {
			const a = world(foot), h = world(lower), k = world(upper)
			near(a.y,.78)
			near(a.z,0)
			near(Math.abs(a.x),2.86)
			near(h.distanceTo(a),tarsus)
			near(h.distanceTo(k),shank)
			assert.ok(h.z < a.z)
			bends.push(a.sub(h).angleTo(k.sub(h)))
		}
	}
	assert.ok(Math.max(...bends)-Math.min(...bends) > .45)
})

test('Anime uses its own geometry for IK, grip, release and missed trials', async () => {
	const { crow: anime } = await import('../src/anime.js')
	const model = anime(new Scene())
	const s = initial('pick',false,'anime')
	const { rig } = s
	assert.ok(solvePick(rig.source,rig).reachable)
	assert.ok(!solvePick(rig.source,rigs.natural).reachable)
	for (let i=0;i<9/dt;i++) {
		step(s)
		model.renderPose(s.pose)
		const [a,b] = model.tips.map(t => t.getWorldPosition(new Vector3()))
		if (s.pick.held) near(a.distanceTo(b),nutRadius*2,.024)
		const mid = a.lerp(b,.5)
		near(distance(mid,toolCentre(s.pose,rig)),0)
		if (s.pick.held) near(distance(mid,s.pick.nut),0)
	}
	assert.equal(s.pick.deposited,true)
	assert.deepEqual(s.pick.nut,rig.tray)
	assert.equal(run(initial('pick',true,'anime'),9).pick.phase,'Out of reach')
})

test('both rigs reproduce all six controllers from a clean state', () => {
	for (const variant of Object.keys(rigs)) {
		for (const mode of modes) {
			const a = run(initial(mode,false,variant),4)
			assert.deepEqual(a,run(initial(mode,false,variant),4))
			if (mode === 'follow') {
				a.auto = false
				run(a,3)
				near(a.follow.range,a.gap,.45)
			}
			if (mode === 'balance') {
				a.lean = -44
				step(a)
				assert.ok(a.stability.margin < 0)
			}
		}
	}
})
