import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { clearance, search, planner } from '../src/labs/planner.js'

test('clear endpoints can conceal a collision in the middle of a segment', () => {
	const a = [-5,18.9], b = [5,18.9], posts = [[0,0]]
	assert.ok(clearance(a,a,posts)>0 && clearance(b,b,posts)>0)
	assert.ok(clearance(a,b,posts)<0)
})
test('A* agrees with uniform-cost search and validates every swept edge', () => {
	for (const [gap,buffer] of [[32,3],[32,9],[32,14],[16,0],[0,14],[40,12]]) {
		const l = search(gap,buffer), oracle = search(gap,buffer,()=>0)
		assert.ok(Math.abs(oracle.length-l.length)<1e-8)
		assert.ok(l.visited.length<=oracle.visited.length)
		for (let i=1;i<l.route.length;i++) {
			assert.ok(clearance(l.route[i-1],l.route[i],l.posts)>=buffer)
		}
	}
	assert.equal(search(32,3).length,128)
	assert.ok(search(32,9).length>128)
	assert.equal(search(32,14).route.length,0)
})
test('execution respects requested clearance and stops on an infeasible replan', () => {
	const s = initial('planner')
	for (let i=0;i<900;i++) {
		step(s)
		assert.ok(s.lab.separation>=s.lab.buffer-1e-8)
	}
	assert.equal(s.pose.x,64)
	assert.ok(Math.abs(s.lab.traveled-s.lab.length)<1e-8)
	s.lab.buffer=14
	planner.change(s)
	for (let i=0;i<120;i++) step(s)
	assert.equal(s.pose.x,-64)
	assert.equal(s.lab.traveled,0)
})
