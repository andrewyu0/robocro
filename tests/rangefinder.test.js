import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { rangefinder } from '../src/labs/rangefinder.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('rangefinder',false,variant)
	Object.assign(s.lab,settings)
	rangefinder.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { firstReturn } from '../src/labs/rangefinder.js'
test('a post occludes the center but angled rays return constant wall depth',()=>{
	assert.equal(firstReturn(0,30,true).r,11)
	assert.equal(firstReturn(0,30,false).r,30)
	assert.ok(Math.abs(firstReturn(45,30,true).r-30*Math.SQRT2)<1e-7)
	assert.ok(run({enabled:false}).lab.points.every(p=>Math.abs(p.z-28)<1e-7))
})
