import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { odometry } from '../src/labs/odometry.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('odometry',false,variant)
	Object.assign(s.lab,settings)
	odometry.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
import { integrate } from '../src/labs/odometry.js'
test('exact arc integration closes a circle but wheel bias dominates fine encoders',()=>{
	const q={x:0,z:0,a:0}
	integrate(q,70*Math.PI,42*Math.PI)
	assert.ok(Math.hypot(q.x,q.z)<1e-7)
	assert.ok(run({bias:0,resolution:128},1200).lab.error<.4)
	assert.ok(run({bias:3,resolution:128},1200).lab.error>8)
})
