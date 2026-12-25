import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { particles } from '../src/labs/particles.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('particles',false,variant)
	Object.assign(s.lab,settings)
	particles.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { resample } from '../src/labs/particles.js'
import { wall } from '../src/labs/grid.js'
test('systematic replacement respects weights and long-range sensing reduces pose error',()=>{
	assert.deepEqual(resample([0,.25,.75,0],.5),[1,2,2,2])
	const blind=run({radius:1}).lab, sighted=run({radius:14}).lab
	assert.ok(Math.abs(blind.ess-320)<1e-6)
	assert.ok(sighted.error<blind.error && sighted.error<1)
	assert.ok(sighted.cloud.every(i=>!wall(i)))
})
