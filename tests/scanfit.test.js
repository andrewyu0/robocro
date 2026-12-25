import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { scanfit } from '../src/labs/scanfit.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('scanfit',false,variant)
	Object.assign(s.lab,settings)
	scanfit.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('known correspondences recover both pose and cloud while nearest matches can be wrong',()=>{
	const fixed=run({shift:4,angle:19,enabled:true},40).lab
	assert.ok(fixed.rms<1e-8 && fixed.miss<1e-8)
	const s=initial('scanfit')
	let error=s.lab.rms
	for(let i=0;i<400;i++) {
		step(s)
		assert.ok(s.lab.rms<=error+1e-8)
		error=s.lab.rms
	}
	assert.ok(run({shift:.5,angle:0}).lab.miss<1e-8)
	assert.ok(run({shift:6,angle:0}).lab.miss>5)
})
