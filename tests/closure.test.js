import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { closure } from '../src/labs/closure.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('closure',false,variant)
	Object.assign(s.lab,settings)
	closure.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('true closure fixes endpoint drift while a false loop distorts the entire trajectory',()=>{
	const good=run({},1500).lab, raw=run({enabled:false},1500).lab
	const bad=run({offset:-6},1500).lab
	assert.deepEqual(good.estimate.at(-1),good.estimate[0])
	assert.ok(good.rms<raw.rms && bad.rms>raw.rms)
	assert.deepEqual(good.raw,raw.raw)
})
