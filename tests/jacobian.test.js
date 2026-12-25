import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { jacobian } from '../src/labs/jacobian.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('jacobian',false,variant)
	Object.assign(s.lab,settings)
	jacobian.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { slope, inverseRate } from '../src/labs/jacobian.js'
test('Jacobian matches finite differences, damping bounds demand near tangency',()=>{
	const h=1e-6, a=72*Math.PI/180
	assert.ok(Math.abs(slope(8,32)-8*(Math.sin(a+h)-Math.sin(a-h))/(2*h))<1e-7)
	assert.equal(inverseRate(0,5,0),0)
	assert.ok(run().lab.peak>90)
	for (const variant of ['anime','natural']) assert.ok(run({damping:2},960,variant).lab.peak<=180/Math.PI)
})
