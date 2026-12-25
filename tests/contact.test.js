import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, step } from '../src/simulation.js'
import { toolCentre } from '../src/kinematics.js'
import { contact } from '../src/labs/contact.js'

function run(s) {
	for (let t=0;t<120;t++) {
		step(s)
		const tip = toolCentre(s.pose,s.rig)
		assert.ok(s.lab.force >= 0)
		assert.ok(Math.abs(tip.z-s.lab.z)<1e-9)
		assert.ok(Math.abs(Math.min(tip.y,s.lab.restY)-s.lab.height)<1e-9)
	}
}
for (const variant of ['natural','anime']) {
	test(variant+' position overshoots on a stiff pad, force feedback adapts then releases', () => {
		const s = initial('contact',false,variant)
		s.lab.stiffness = 3
		run(s)
		assert.ok(Math.abs(s.lab.force-3)<1e-6)
		contact.action(s,'toggle')
		run(s)
		assert.ok(Math.abs(s.lab.force-1)<1e-5)
		contact.action(s,'lift')
		run(s)
		assert.equal(s.lab.force,0)
		assert.equal(s.lab.depth,0)
		assert.equal(s.pose.crouch,0)
	})
	test(variant+' soft pad respects the stroke limit', () => {
		const s = initial('contact',false,variant)
		s.lab.stiffness = .2
		contact.action(s,'toggle')
		run(s)
		run(s)
		assert.equal(s.pose.crouch,3.3)
		assert.ok(Math.abs(s.lab.force-.5)<1e-6)
	})
}
