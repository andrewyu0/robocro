import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { stereo } from '../src/labs/stereo.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('stereo',false,variant)
	Object.assign(s.lab,settings)
	stereo.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('quantization interval contains truth and zero disparity gives no point estimate',()=>{
	for(const baseline of [.5,2,6]) for(const ticks of [7,83,250,500,600]){
		const l=run({baseline,focal:40},ticks).lab
		assert.ok(l.near<=l.depth && l.depth<=l.far)
	}
	assert.equal(run({baseline:.5,focal:40}).lab.estimate,null)
	assert.equal(run({baseline:6,focal:40}).lab.estimate,60)
})
