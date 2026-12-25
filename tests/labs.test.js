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

test('Motion and Autonomy stay finite at slider corners and replay the same first trace',()=>{
	const ids=Object.keys(labs).filter(id=>labs[id].topic)
	assert.equal(ids.length,12)
	for (const variant of ['natural','anime']) for (const id of ids) {
		const spec=labs[id]
		for (let corner=0;corner<4;corner++) {
			const s=initial(id,false,variant)
			spec.sliders.forEach(([key,,min,max],i)=>{s.lab[key]=corner & (1<<i) ? max : min})
			if (spec.toggleParam) s.lab.enabled=Boolean(corner%2)
			spec.change(s)
			for(let i=0;i<120;i++) step(s)
			const trace=s.history.slice()
			for(let i=0;i<2520;i++) step(s)
			assert.ok(Object.values(s.pose).every(Number.isFinite),variant+' '+id)
			assert.ok(s.history.flat().every(v=>v===null || Number.isFinite(v)),id)
			assert.ok(spec.data(s).every(row=>!(/NaN|Infinity|undefined/.test(row.join()))),id)
			spec.action(s,'Replay')
			for(let i=0;i<120;i++) step(s)
			assert.deepEqual(s.history,trace,id)
		}
	}
})
