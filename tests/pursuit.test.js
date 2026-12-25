import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { pursuit } from '../src/labs/pursuit.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('pursuit',false,variant)
	Object.assign(s.lab,settings)
	pursuit.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { curvature } from '../src/labs/pursuit.js'
test('pure pursuit curvature changes sign across center and limiting turns adds error',()=>{
	assert.equal(curvature(0,10,0),0)
	assert.equal(curvature(-4,8,0),-curvature(4,8,0))
	const slow=run({look:6,speed:16},2640).lab
	assert.ok(slow.arrived && slow.peak<1 && !slow.limited)
	assert.ok(run({look:40,speed:16},2640).lab.peak>3)
	const fast=run({look:6,speed:46},2640).lab
	assert.ok(fast.limited>0 && fast.peak>slow.peak)
})
