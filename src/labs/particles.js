import { trial } from './trial.js'
import { camera,cols,start,goal,wall,indices,free,xOf,zOf,place,floor } from './grid.js'

const directions=[1,cols,-1,-cols]
const distances=indices.map(i=>directions.map(dir=>{
	let r=1
	while(!wall(i+dir*r) && !wall(i)) r++
	return r
}))
function random(l) {
	l.seed=(Math.imul(l.seed,1664525)+1013904223)>>>0
	return l.seed/4294967296
}
export function resample(weights,offset) {
	const out=[]
	let index=0, sum=weights[0]
	for(let i=0;i<weights.length;i++) {
		const u=(i+offset)/weights.length
		while(u>=sum && index<weights.length-1) sum+=weights[++index]
		out.push(index)
	}
	return out
}
function correct(l) {
	const measured=distances[l.here].map(r=>Math.min(l.radius,r))
	const scores=l.cloud.map(i=>-distances[i].reduce((s,r,j)=>
		s+(Math.min(l.radius,r)-measured[j])**2,0)/(2*l.sigma**2))
	const top=Math.max(...scores)
	const ratios=scores.map(x=>Math.exp(x-top)), total=ratios.reduce((a,b)=>a+b,0)
	const weights=ratios.map(v=>v/total)
	l.ess=1/weights.reduce((s,w)=>s+w*w,0)
	const mean=coord=>weights.reduce((s,w,j)=>s+w*coord(l.cloud[j]),0)
	l.mean=[mean(xOf),mean(zOf)]
	l.error=Math.hypot(l.mean[0]-xOf(l.here),l.mean[1]-zOf(l.here))
	l.cloud=resample(weights,random(l)).map(j=>l.cloud[j])
	l.distinct=new Set(l.cloud).size
}
export const particles=trial({
	title:'Particles',topic:'Maps',camera,
	icon:'<circle cx="7" cy="7" r="3"/><circle cx="15" cy="5" r="1"/><circle cx="6" cy="16" r="1"/><circle cx="13" cy="13" r="2"/><circle cx="18" cy="18" r="3"/>',
	text:'Track 320 possible positions as four range readings arrive. Can the swarm converge on the wrong corridor?',
	defaults:{radius:8,sigma:1},sliders:[['radius','Sensor range',1,14,1,' cells'],['sigma','Assumed noise σ',.25,4,.25,' cells']],
	plot:['Error cells','One cell'],bounds:[0,9],
	guide:[
		'Does a tight cluster mean the pose is right?',
		'Orange dots are resampled position hypotheses. The ring is the weighted mean before resampling. At one cell of range all measurements look alike. Increase range to reveal corners and doors.',
		'Compare σ = 0.25 with 4. A few particles can dominate the likelihood. Watch the effective sample size before replacement and the number of distinct cells afterward.',
		'ESS = 1 / Σ wᵢ²',
		'Each particle predicts a forward step with a 12% chance of staying put. Four cardinal ranges score each prediction using a Gaussian likelihood. Systematic resampling copies stronger hypotheses. True motion and measurements are exact. The heading is known.'
	],
	start({lab:l,pose:p}) {
		l.here=start
		l.seed=91
		l.cloud=Array.from({length:320},(_,i)=>free[i%free.length])
		place(p,start)
		p.heading=90
		correct(l)
	},
	advance({lab:l,pose:p}) {
		const t=((l.tick-1)%48+1)/48
		place(p,l.here,l.here+1,t)
		if(t===1) {
			l.here++
			l.cloud=l.cloud.map(i=>random(l)<.12||wall(i+1)?i:i+1)
			correct(l)
			l.done=l.here===goal
		}
	},
	sample:({lab:l})=>[l.error,1],
	data:({lab:l})=>[['Pose error',l.error.toFixed(2)+' cells'],['Effective count',l.ess.toFixed(1)+' / 320'],['Distinct cells',String(l.distinct)]],
	draw({lab:l},d) {
		const f=floor(d)
		l.cloud.forEach((i,j)=>d.dot(d.bg,f.xy([xOf(i)+.33*Math.cos(j*43),zOf(i)+.33*Math.sin(j*17)]),2.6,'#f4521999'))
		d.dot(d.fg,f.xy(l.mean),9,null,d.orange,2.5)
	}
})
