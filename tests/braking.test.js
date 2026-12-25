import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { braking } from '../src/labs/braking.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('braking',false,variant)
	Object.assign(s.lab,settings)
	braking.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { stopDistance } from '../src/labs/braking.js'
test('delay consumes linear distance and constant braking consumes quadratic distance',()=>{
	assert.equal(stopDistance(36,250),30.6)
	const stopped=run()
	assert.ok(Math.abs(24-stopped.pose.x-4.4)<1e-6)
	assert.equal(stopped.lab.phase,'Stopped')
	assert.equal(run({speed:48,delay:0}).lab.phase,'Overrun')
})
