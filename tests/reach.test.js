import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { reach } from '../src/labs/reach.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('reach',false,variant)
	Object.assign(s.lab,settings)
	reach.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('workspace is partially reachable until rail depth exceeds full reach',()=>{
	for(const v of ['natural','anime']){
		const l=run({},600,v).lab
		assert.ok(l.count>0 && l.count<41 && l.error<1e-8)
		assert.equal(run({depth:115},600,v).lab.count,0)
	}
})
