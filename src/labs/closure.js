import { trial } from './trial.js'
import { camera,cell,xOf,zOf,start,place,floor } from './grid.js'

const route=[start]
for(const [x,z] of [[3,2],[21,2],[21,14],[3,14],[3,8]]) {
	while(route.at(-1)!==cell(x,z)) {
		const a=xOf(route.at(-1)),b=zOf(route.at(-1))
		route.push(cell(a+Math.sign(x-a),b+Math.sign(z-b)))
	}
}
const count=route.length-1
const variance=i=>zOf(route[i])===14?4:1
// Fix the first pose. Each edge absorbs a share of the endpoint mismatch
// proportional to its variance. One independent linear solve per axis.
export function close(raw,offset) {
	const mismatch=raw.at(-1).map((v,j)=>v-raw[0][j]-offset[j])
	const cumulative=[0]
	for(let i=1;i<raw.length;i++) cumulative.push(cumulative[i-1]+variance(i))
	return raw.map((p,i)=>p.map((v,j)=>v-mismatch[j]*cumulative[i]/cumulative.at(-1)))
}
const error=(p,i)=>Math.hypot(p[0]-xOf(route[i]),p[1]-zOf(route[i]))
export const closure=trial({
	title:'Closure',topic:'Maps',camera,
	icon:'<path d="M18 5A9 9 0 1 0 21 13M18 2v6h-6"/><circle cx="12" cy="12" r="2"/>',
	text:'Return to a familiar landmark. Watch one observation correct drift along the entire estimated route.',
	defaults:{bias:5,offset:0,enabled:true},toggleParam:'Apply loop closure',
	sliders:[['bias','Drift per step',0,7,.5,'%'],['offset','Loop match error',-6,6,1,' cells']],
	plot:['Estimate error','Raw error'],bounds:[0,7],
	guide:[
		'What if the robot recognizes the wrong place?',
		'The crow traverses a closed rectangle. Compare the dashed gray odometry trail to the orange estimate after the final observation. The bottom leg has four times the assumed motion variance and absorbs more correction.',
		'Start with a perfect match. Then set a −6 cell match error. Even an exact fit to this false constraint can make the map worse. Turn closure off to see the uncorrected baseline.',
		'δᵢ = −mismatch × varianceᵢ / Σ variance',
		'We minimize squared edge corrections weighted by inverse variance, fixing the start and endpoint separation. Odometry has an additive X bias. Heading is known. This is a translation-only pose graph with one hard loop constraint.'
	],
	start({lab:l,pose:p}) {
		const first=[[xOf(start),zOf(start)]]
		Object.assign(l,{raw:first,estimate:first,index:0,rms:0,closed:false})
		place(p,start)
	},
	advance({lab:l,pose:p}) {
		if(l.index<count) {
			const t=((l.tick-1)%18+1)/18
			place(p,route[l.index],route[l.index+1],t)
			if(t===1) {
				const i=++l.index
				l.raw.push([xOf(route[i])+i*l.bias/100,zOf(route[i])])
			} else return
		} else if(l.tick===count*18+60 && l.enabled) {
			l.estimate=close(l.raw,[l.offset,0])
			l.closed=true
		}
		l.rms=Math.sqrt(l.estimate.reduce((s,q,i)=>s+error(q,i)**2,0)/l.estimate.length)
		l.done=l.tick>=count*18+180
	},
	sample:({lab:l})=>[error(l.estimate.at(-1),l.index),error(l.raw.at(-1),l.index)],
	data:({lab:l})=>[['State',l.closed?'Corrected':l.index===count?'Returned':'Driving'],['Position miss',error(l.estimate.at(-1),l.index).toFixed(2)+' cells'],['Route RMS',l.rms.toFixed(2)+' cells']],
	draw({lab:l},d) {
		const f=floor(d)
		f.line(route,'#bbc1c5')
		d.path(d.bg,l.raw.map(f.xy),'#535a61',2,[4,3])
		d.path(d.bg,l.estimate.map(f.xy),d.orange,2.5)
		d.dot(d.fg,f.xy(l.estimate.at(-1)),7,null,d.orange,2)
	}
})
