import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { grip } from '../src/labs/grip.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('grip',false,variant)
	Object.assign(s.lab,settings)
	grip.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('slip matches the analytical threshold on both beaks and extra friction holds',()=>{
	for(const v of ['natural','anime']){
		const l=run({},600,v).lab
		assert.ok(Math.abs(l.drop-Math.asin(.42/(.06*9.81))*180/Math.PI)<.17)
		assert.equal(l.object.y,.64)
		assert.equal(run({mu:.5},600,v).lab.drop,null)
	}
})
