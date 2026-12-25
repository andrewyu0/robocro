import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { calibrate, fit } from '../src/labs/calibrate.js'

function scan(span,noise) {
	const s = initial('calibrate')
	Object.assign(s.lab,{span,noise})
	calibrate.change(s)
	for (let i=0;i<600;i++) step(s)
	assert.equal(s.lab.points.length,41)
	return s.lab
}
test('singular camera scans never report a focal length', () => {
	assert.equal(fit([{x:.5,y:1},{x:.5,y:2}]), null)
	assert.equal(scan(0,5).solution,null)
})
test('recovers both intrinsics without noise and predicts an unseen bearing', () => {
	const {solution:{f,c},miss} = scan(20,0)
	assert.ok(Math.abs(f-510)<1e-8 && Math.abs(c-313)<1e-8 && miss<1e-8)
})
test('similar training error can hide poor off-axis predictions', () => {
	const narrow = scan(1,5), wide = scan(24,5)
	assert.ok(Math.abs(narrow.solution.rms-wide.solution.rms)<.1)
	assert.ok(narrow.miss > 5*wide.miss)
	assert.deepEqual(scan(24,5),wide)
})
