import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { sampling } from '../src/labs/sampling.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('sampling',false,variant)
	Object.assign(s.lab,settings)
	sampling.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('undersampling reverses or freezes the apparent rotation',()=>{
	assert.equal(run().lab.alias,-1)
	assert.equal(run({rate:3}).lab.alias,0)
	assert.equal(run({rate:12}).lab.alias,3)
	const l=run({},30).lab
	assert.ok(Math.abs(Math.sin(l.seen)+1)<1e-9)
})
