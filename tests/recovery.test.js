import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { recovery } from '../src/labs/recovery.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('recovery',false,variant)
	Object.assign(s.lab,settings)
	recovery.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('delayed capture grows exponentially, timely pressure arrests the body',()=>{
	for(const v of ['natural','anime']){
		const l=run({},500,v).lab
		assert.equal(l.state,'Captured')
		assert.ok(Math.abs(l.capture-10/l.w*Math.exp(l.w*.08))<1e-6)
		const late=run({delay:200},500,v).lab
		assert.equal(late.state,'Step needed')
		assert.equal(late.pressure,3.6)
	}
})
