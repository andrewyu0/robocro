import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { resonance } from '../src/labs/resonance.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('resonance',false,variant)
	Object.assign(s.lab,settings)
	resonance.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('steady resonant gain follows the analytical inverse damping ratio',()=>{
	for (const damping of [.03,.05,.25,.6]) {
		const l=run({damping},3600).lab
		assert.ok(Math.abs(l.gain*2*damping-1)<.02)
	}
	assert.ok(run({frequency:2.4},2400).lab.gain<1)
})
