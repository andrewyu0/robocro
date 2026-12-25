import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { localize } from '../src/labs/localize.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('localize',false,variant)
	Object.assign(s.lab,settings)
	localize.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('repeated observations leave three hypotheses until the unique beacon is seen',()=>{
	const config={error:0,slip:0}
	const symmetric=run(config,1080).lab
	assert.ok(Math.abs(symmetric.bits-Math.log2(3))<1e-8)
	const unique=run({...config,enabled:true},360).lab
	assert.equal(unique.prob[5],1)
	const noisy=run({enabled:true,slip:36},850).lab
	assert.ok(Math.abs(noisy.prob.reduce((a,b)=>a+b,0)-1)<1e-8)
})
