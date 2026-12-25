import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { mapping } from '../src/labs/mapping.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('mapping',false,variant)
	Object.assign(s.lab,settings)
	mapping.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { ray } from '../src/labs/mapping.js'
test('short range and spurious returns deny coverage, unseen cells stay unknown',()=>{
	const clean=run({falseRate:0},1440).lab
	assert.ok(clean.detected>8 && clean.ghosts===0)
	assert.equal(clean.grid[0],0)
	assert.ok(run({range:20,falseRate:0},1440).lab.detected<clean.detected)
	const bad=run({falseRate:20},1440).lab
	assert.ok(bad.ghosts>0 && bad.detected<clean.detected)
	assert.deepEqual(ray(0,12),[10,31,52])
})
