import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, playbackStep } from '../src/simulation.js'
import { timeline } from '../src/timeline.js'
import { labs } from '../src/labs/index.js'
import { modes } from '../src/ui.js'

const run = (s,n) => { for (let i=0;i<n;i++) playbackStep(s) }
for (const variant of ['natural','anime']) {
	test(variant+' scrubs every capability in both directions and resumes at the exact sample',()=>{
		for (const id of Object.keys(modes)) {
			const s=initial(id,false,variant), params=s.lab, tape=timeline(s)
			assert.equal(tape.position,0,id)
			assert.ok(tape.length>0 && tape.length<3600,id)
			for (const value of [.637,.25,0,1]) {
				const expected=initial(id,false,variant)
				const ticks=Math.round(value*tape.length)
				run(expected,ticks)
				tape.seek(value)
				assert.equal(tape.position,ticks/tape.length,id)
				assert.equal(s.lab,params,id+' slider binding')
				assert.deepEqual(s,expected,id+' at '+value)
				if (value===1 && labs[id]?.complete && id!=='resonance') assert.ok(labs[id].complete(s),id)
				for (let i=0;i<26;i++) tape.advance()
				run(expected,26)
				assert.deepEqual(s,expected,id+' after resume')
			}
		}
	})
}

test('seeking within a later continuous window retains filter state, manual commands and the clock',()=>{
	const s=initial('kalman'), tape=timeline(s)
	for (let i=0;i<tape.length*2+30;i++) tape.advance()
	const current=structuredClone(s)
	tape.seek(1)
	tape.seek(30/tape.length)
	assert.deepEqual(s,current)
	labs.kalman.action(s)
	tape.begin()
	const blind=structuredClone(s)
	tape.seek(1)
	tape.seek(0)
	assert.deepEqual(s,blind)
	assert.equal(s.lab.blind,240)
})

test('edited trials have their own endpoints, even when there is no route',()=>{
	const s=initial('braking'), tape=timeline(s)
	const before=tape.length
	tape.seek(.5)
	s.lab.speed=60
	labs.braking.change(s)
	tape.begin()
	assert.notEqual(tape.length,before)
	tape.seek(1)
	assert.equal(s.lab.phase,'Overrun')
	assert.equal(s.lab.speed,60)
	const p=initial('planner'), path=timeline(p)
	p.lab.buffer=14
	labs.planner.change(p)
	path.begin()
	assert.equal(path.length,0)
	path.advance()
	path.seek(.5)
	assert.equal(path.position,1)
	assert.equal(p.ticks,0)
})

test('a held result can rewind and return to the same endpoint across automatic loops',()=>{
	const s=initial('mapping'), tape=timeline(s)
	tape.seek(1)
	const final=structuredClone(s)
	for (let i=0;i<181;i++) tape.advance()
	assert.equal(s.ticks,1)
	tape.seek(.5)
	assert.equal(s.time,6)
	tape.seek(1)
	assert.deepEqual(s,final)
	const pick=initial('pick',true), short=timeline(pick)
	short.seek(1)
	assert.equal(pick.pick.phase,'Out of reach')
	assert.ok(pick.time<2)
})
