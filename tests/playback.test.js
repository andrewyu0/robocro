import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, playbackStep } from '../src/simulation.js'
import { labs } from '../src/labs/index.js'

function advance(s,n) {
	for(let i=0;i<n;i++) playbackStep(s)
}
function finish(s) {
	for(let i=0;i<3600;i++) {
		if(s.pick.done || labs[s.mode]?.complete?.(s)) return
		playbackStep(s)
	}
	assert.fail(s.mode+' never finished')
}
for (const variant of ['natural','anime']) {
	test(variant+' completed labs hold the trace then replay in place with current settings',()=>{
		for (const [id,lab] of Object.entries(labs)) {
			if (!lab.complete || id==='resonance') continue
			const s=initial(id,false,variant), controls=s.lab
			const [key,,,max]=lab.sliders[0]
			controls[key]=max
			lab.change(s,key)
			if (lab.toggleParam) lab.action(s,'toggle')
			const expectedToggle=controls.enabled
			advance(s,12)
			const first=structuredClone(s.history)
			for(let n=0;n<2;n++) {
				finish(s)
				const end=s.ticks, trace=s.history.slice()
				advance(s,180)
				assert.equal(s.ticks,end)
				assert.deepEqual(s.history,trace)
				advance(s,12)
				assert.equal(s.ticks,12,id)
				assert.equal(s.lab,controls)
				assert.equal(s.lab[key],max,id)
				if (lab.toggleParam) assert.equal(s.lab.enabled,expectedToggle)
				assert.deepEqual(s.history,first,id)
			}
		}
	})
	test(variant+' replays both successful and unreachable pick trials',()=>{
		for(const far of [true,false]) {
			const s=initial('pick',far,variant)
			finish(s)
			assert.equal(s.pick.deposited,!far)
			advance(s,181)
			assert.equal(s.pick.phase,'Approach')
			assert.equal(s.pick.far,far)
			assert.deepEqual(s.pick.nut,s.pick.start)
			assert.equal(s.variant,variant)
		}
	})
}
test('manual replay during the result hold gets a fresh countdown',()=>{
	const s=initial('mapping')
	finish(s)
	advance(s,90)
	labs.mapping.action(s,'Replay')
	finish(s)
	advance(s,180)
	assert.ok(s.lab.done)
	advance(s,1)
	assert.equal(s.lab.tick,1)
})

test('settling modes repeat the input without discarding their controls or traces',()=>{
	const servo=initial('servo'), contact=initial('contact'), balance=initial('balance')
	advance(servo,721)
	assert.equal(servo.lab.goal,18)
	assert.equal(servo.history.length,180)
	advance(servo,720)
	assert.equal(servo.lab.goal,76)
	advance(contact,660)
	assert.equal(contact.lab.force,0)
	advance(contact,160)
	assert.ok(contact.lab.force>0)
	advance(contact,440)
	assert.equal(contact.lab.force,0)
	advance(balance,240)
	assert.ok(balance.pose.lean>42)
	advance(balance,480)
	assert.ok(balance.pose.lean>42)
})
test('continuous modes keep running and respect manual control',()=>{
	for (const id of ['look','track','follow','wings','resonance','kalman']) {
		const s=initial(id)
		s.auto=false
		advance(s,2400)
		assert.equal(s.ticks,2400)
		assert.equal(s.history.length,180)
		assert.equal(s.auto,false)
	}
})
