import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { replan } from '../src/labs/replan.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('replan',false,variant)
	Object.assign(s.lab,settings)
	replan.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { gate, goal } from '../src/labs/grid.js'
test('timely sensing reroutes and delayed sensing stops before entering the gate',()=>{
	const early=run({sight:3,delay:2},1500).lab
	const late=run({sight:3,delay:3},1500).lab
	assert.equal(early.here,goal)
	assert.ok(early.repaired && !early.trail.includes(gate))
	assert.equal(late.here,gate-1)
	assert.ok(late.done && !late.repaired)
})
