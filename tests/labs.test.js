import test from 'node:test'
import assert from 'node:assert/strict'
import { labs } from '../src/labs/index.js'
import { initial, step } from '../src/simulation.js'

test('both rigs replay every experiment, including noise, from a clean state', () => {
	for (const variant of ['natural','anime']) for (const id of Object.keys(labs)) {
		const run = () => {
			const s = initial(id,false,variant)
			for (let i=0;i<1320;i++) step(s)
			return s
		}
		const s = run()
		assert.deepEqual(s,run())
		assert.ok(s.history.length>0 && s.history.length<=180)
		assert.ok(s.history.flat().every(v=>v===null || Number.isFinite(v)))
		assert.ok(labs[id].data(s).every(row=>row.every(v=>!(/NaN|Infinity|undefined/.test(v)))))
	}
})
test('completed experiments retain their last reading until the next trial', () => {
	for (const id of ['calibrate','gait','planner']) {
		const s = initial(id), lab = labs[id]
		for (let i=0;i<1200;i++) step(s)
		assert.ok(lab.complete(s))
		const trial = s.history.slice()
		assert.deepEqual(trial.at(-1),lab.sample(s))
		for (let i=0;i<1200;i++) step(s)
		assert.deepEqual(s.history,trial)
		lab.action(s)
		assert.equal(s.history.length,0)
		assert.ok(!lab.complete(s))
	}
})
