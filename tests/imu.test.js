import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { imu } from '../src/labs/imu.js'

function run(settings = {},ticks = 960,variant = 'natural') {
	const s = initial('imu',false,variant)
	Object.assign(s.lab,settings)
	imu.change(s)
	for (let i=0;i<ticks;i++) step(s)
	return s
}
test('gyro-only error integrates bias while high fusion weight follows a lateral disturbance',()=>{
	const err=s=>Math.abs(s.lab.estimate-s.pose.lean)
	assert.ok(Math.abs(err(run({blend:0},720))-12)<1e-7)
	assert.ok(err(run({},210))<2)
	assert.ok(err(run({blend:10},270))>err(run({blend:1},270))+6)
})
