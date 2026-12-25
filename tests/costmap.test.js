import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { costmap } from '../src/labs/costmap.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('costmap',false,variant)
	Object.assign(s.lab,settings)
	costmap.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { gate } from '../src/labs/grid.js'
test('a soft cost changes the route, a hard constraint can eliminate all routes',()=>{
	const direct=run({weight:0}).lab, cautious=run({weight:15}).lab
	assert.equal(direct.route.length,19)
	assert.ok(direct.route.includes(gate))
	assert.ok(cautious.route.length>direct.route.length && cautious.minimum>direct.minimum)
	assert.ok(run({buffer:1,weight:0}).lab.minimum>=1)
	assert.equal(run({buffer:2}).lab.route.length,0)
})
