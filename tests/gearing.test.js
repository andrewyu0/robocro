import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { gearing } from '../src/labs/gearing.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('gearing',false,variant)
	Object.assign(s.lab,settings)
	gearing.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('stall draws current, intermediate reduction beats both extremes',()=>{
	const stalled=run({ratio:10},120)
	assert.equal(stalled.pose.heading,-45)
	assert.ok(Math.abs(stalled.lab.heat-.75)<1e-6)
	const fast=run({},1440), slow=run({ratio:80},1440)
	assert.equal(fast.pose.heading,45)
	assert.equal(slow.pose.heading,45)
	assert.ok(fast.lab.tick<slow.lab.tick)
})
