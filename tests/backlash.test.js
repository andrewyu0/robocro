import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { backlash } from '../src/labs/backlash.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('backlash',false,variant)
	Object.assign(s.lab,settings)
	backlash.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { transmit } from '../src/labs/backlash.js'
test('backlash retains memory on reversal and absorbs small commands',()=>{
	assert.equal(transmit(8,9,4),8)
	assert.equal(transmit(8,5,4),7)
	assert.equal(run({sweep:5,gap:12}).lab.peak,0)
	assert.equal(run({sweep:5,gap:0}).lab.peak,5)
})
