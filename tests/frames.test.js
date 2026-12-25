import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { frames } from '../src/labs/frames.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('frames',false,variant)
	Object.assign(s.lab,settings)
	frames.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('world pointing needs the body transform and respects joint saturation',()=>{
	for(const v of ['natural','anime']){
		assert.ok(run({},720,v).lab.worst<1e-8)
		assert.ok(run({enabled:false},720,v).lab.worst>30)
		assert.ok(run({turn:80},720,v).lab.worst>10)
	}
})
