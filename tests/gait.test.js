import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from '../vendor/three-0.169.0.module.min.js'
import { crow, tarsus, shank } from '../src/model.js'
import { crow as anime } from '../src/anime.js'
import { initial, step } from '../src/simulation.js'
import { gait } from '../src/labs/gait.js'

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
for (const variant of ['natural','anime']) {
	test(variant+' holds stance ankles fixed through alternating support', () => {
		const s = initial('gait',false,variant), phases = new Set()
		for (let i=0;i<1100;i++) {
			const previous = s.pose.feet
			step(s)
			phases.add(s.lab.phase)
			assert.ok(s.pose.feet.some(f=>f.y===0))
			s.pose.feet.forEach((f,i)=>{
				assert.ok(f.y>=0)
				if (previous[i].y===0 && f.y===0) assert.deepEqual(f,previous[i])
			})
			assert.ok(s.lab.margin>0)
		}
		assert.equal(s.lab.phase,'Settled')
		assert.equal(phases.size,4)
		assert.ok(s.pose.z>6)
	})
	test(variant+' too little transfer or premature lift produces a negative margin', () => {
		const s = initial('gait',false,variant)
		for (const [transfer,lift] of [[40,50],[100,15]]) {
			Object.assign(s.lab,{transfer,lift})
			gait.change(s)
			for (let i=0;i<1100;i++) step(s)
			assert.ok(s.lab.minimum<0)
		}
	})
	test(variant+' rendered ankles follow the world targets even at maximum shift', () => {
		const s = initial('gait',false,variant)
		s.lab.transfer=130
		const model = (variant==='natural' ? crow : anime)(new Scene())
		const joint = i => model.joints[i].getWorldPosition(new Vector3())
		for (let i=0;i<1100;i++) {
			step(s)
			if (i%23) continue
			model.renderPose(s.pose)
			s.pose.feet.forEach((f,i)=>{
				const a = joint(i)
				near(a.x,f.x)
				near(a.y,f.y+(variant==='natural' ? .78 : 2.48))
				near(a.z,f.z)
				if (variant==='natural') {
					const h = joint(9+i*2)
					near(a.distanceTo(h),tarsus)
					near(h.distanceTo(joint(10+i*2)),shank)
				}
			})
		}
	})
}
