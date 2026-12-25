import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { frontier } from '../src/labs/frontier.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('frontier',false,variant)
	Object.assign(s.lab,settings)
	frontier.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { wall } from '../src/labs/grid.js'
test('exploration enters only free cells and larger scans improve coverage at equal cost',()=>{
	const small=run({budget:24,range:2}).lab
	const large=run({budget:24,range:8}).lab
	assert.ok(large.percent>small.percent)
	assert.equal(small.steps,24)
	for(const i of large.trail) assert.equal(wall(i),false)
	const s=initial('frontier')
	for(let t=0;t<1000;t++) {
		if(!s.lab.done) assert.equal(s.lab.known[s.lab.path[1]],1)
		step(s)
	}
})
