import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { trajectory } from '../src/labs/trajectory.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('trajectory',false,variant)
	Object.assign(s.lab,settings)
	trajectory.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('smooth sweep violates an average-only speed budget and recovers at twice the duration',()=>{
	const fast = run(), slow = run({duration:2})
	assert.ok(fast.lab.peak>10)
	assert.equal(fast.pose.shoulder,90)
	assert.ok(slow.lab.peak<1e-6 && slow.lab.done)
	assert.ok(run({duration:1.25,speed:120}).lab.peak<1e-6)
})
