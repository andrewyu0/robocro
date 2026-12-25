import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { servo } from '../src/labs/servo.js'
import { rad } from '../src/kinematics.js'

function run(s, seconds) {
	for (let i = 0; i < 120 * seconds; i++) {
		step(s)
		assert.ok(s.pose.shoulder >= 0 && s.pose.shoulder <= 108)
		assert.ok(Math.abs(s.lab.torque) <= s.lab.limit / 1000)
	}
	return s
}
test('PD servo needs a finite angle error to hold a load, integral action removes it', () => {
	const s = run(initial('servo'),5)
	assert.ok(Math.abs((s.lab.goal - s.pose.shoulder)*rad - .025/.18) < .0001)
	servo.action(s,'toggle')
	run(s,6)
	assert.ok(Math.abs(s.pose.shoulder - 76) < .01)
	servo.action(s,'Reverse')
	run(s,6)
	assert.ok(Math.abs(s.pose.shoulder - 18) < .01)
})
test('infeasible torque cannot lift, integrator recovers after saturation', () => {
	const s = initial('servo')
	servo.action(s,'toggle')
	s.lab.limit = 15
	run(s,15)
	assert.equal(s.pose.shoulder,0)
	assert.equal(s.lab.integral,0)
	s.lab.limit = 120
	run(s,6)
	assert.ok(Math.abs(s.pose.shoulder - 76) < .01)
})
test('derivative gain reduces peak overshoot', () => {
	const s = initial('servo')
	s.lab.damping = 0
	assert.ok(run(s,2).lab.peak > 10)
	s.lab.damping = 35
	servo.action(s,'Reverse')
	assert.ok(run(s,3).lab.peak < 10)
})
