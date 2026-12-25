import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { predict, correct, kalman } from '../src/labs/kalman.js'

test('constant-rate prediction and scalar innovation update position and velocity', () => {
	const l = { angle: 3, rate: 4, a: 1, b: 0, c: 2, q: 0, noise: 1 }
	predict(l,1)
	assert.deepEqual([l.angle,l.a,l.b,l.c],[7,3,2,2])
	correct(l,11)
	assert.deepEqual([l.angle,l.rate,l.a,l.b,l.c],[10,6,.75,.5,1])
})
test('filter beats the raw sensor on matched observations and retains positive covariance', () => {
	const s = initial('kalman'), l = s.lab
	let raw = 0, filtered = 0
	for (let t=1;t<=120*60;t++) {
		step(s)
		assert.ok(l.a*l.c > l.b*l.b && l.a > 0)
		if (t%12 === 0) {
			raw += (l.raw-l.truth)**2
			filtered += (l.angle-l.truth)**2
		}
	}
	assert.ok(filtered < .65 * raw)
	assert.equal(l.errors.length,50)
})
test('two-second loss grows covariance, reacquisition contracts it', () => {
	const s = initial('kalman'), l = s.lab
	for (let i=0;i<240;i++) step(s)
	const before = l.a
	kalman.action(s)
	for (let i=0;i<240;i++) step(s)
	assert.equal(l.raw,null)
	assert.ok(l.a > before*5)
	for (let i=0;i<12;i++) step(s)
	assert.ok(l.a < l.noise**2)
	assert.ok(Number.isFinite(l.raw))
})
