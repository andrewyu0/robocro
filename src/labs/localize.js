import { trial } from './trial.js'
import { rad } from '../kinematics.js'

const bins=18, angle=i=>i*2*Math.PI/bins
const marker=(i,unique)=>unique && i===5 ? 2 : i%6===0 ? 1 : 0
export function updateBelief(prior,reading,slip,error,unique) {
	const weights=prior.map((_,i)=>{
		const prev=k=>prior[(bins+i-k)%bins]
		const predicted=(1-slip)*prev(1)+slip*(prev(0)+prev(2))/2
		const likelihood=marker(i,unique)===reading ? 1-error : error/2
		return predicted*likelihood
	})
	const sum=weights.reduce((a,b)=>a+b,0)
	return weights.map(w=>w/sum)
}
export const localize=trial({
	title:'Localize',topic:'Autonomy',camera:[0,58,144,146,7,0],
	icon:'<path d="M3 20V9l5-5 6 4 7-4v11l-6 5-7-4zM8 4v12m7-8v12"/><circle cx="11" cy="12" r="2"/>',
	text:'Where on a circular track is the crow? Repeated markers leave several plausible locations. Add one distinctive landmark.',
	defaults:{enabled:false,slip:6,error:4},
	toggleParam:'Unique orange beacon',
	sliders:[['slip','Assumed slip',0,40,2,'%'],['error','Assumed misread',0,40,2,'%']],
	plot:['True cell %','Certainty %'],bounds:[0,100],
	guide:[
		'Can perfect measurements still leave ambiguity?',
		'Set both error rates to zero. The ring repeats every six cells. Three equally likely locations survive a full lap. The bars are probabilities. The crow shows ground truth.',
		'Enable the unique beacon. At cell 5 the three peaks collapse to one. Raise assumed slip to spread the next prediction. Entropy in bits measures uncertainty over all cells.',
		'P(x | z) ∝ P(z | x) Σ P(x | x′) P(x′)',
		'The 18-cell filter predicts zero, one or two steps then scores label agreement. This trial actually advances one cell and reads perfectly. Sliders alter filter assumptions. Belief updates at each arrival.'
	],
	start({lab:l,pose:p}) {
		l.prob=Array(bins).fill(1/bins)
		l.cell=0
		l.bits=Math.log2(bins)
		p.z=30
		p.heading=90
	},
	advance({lab:l,pose:p}) {
		const a=angle(l.tick/72)
		p.x=30*Math.sin(a)
		p.z=30*Math.cos(a)
		p.heading=90+a/rad
		if(l.tick%72===0) {
			l.cell=(l.cell+1)%bins
			l.prob=updateBelief(l.prob,marker(l.cell,l.enabled),l.slip/100,l.error/100,l.enabled)
			l.bits=-l.prob.reduce((s,p)=>p ? s+p*Math.log2(p) : s,0)
		}
		l.done=l.tick===72*bins
	},
	sample:({lab:l})=>[l.prob[l.cell]*100,100],
	data:({lab:l})=>[['Last cell',String(l.cell)],['True cell probability',(100*l.prob[l.cell]).toFixed(1)+'%'],['Entropy',Math.abs(l.bits).toFixed(2)+' bits']],
	draw({lab:l},{bg,at,dot,path,orange}) {
		for(let i=0;i<bins;i++) {
			const place=r=>at(r*Math.sin(angle(i)),0,r*Math.cos(angle(i)))
			const code=marker(i,l.enabled)
			dot(bg,place(30),code?7:3,code===2?orange:code?'#23262a':'#999','white',1)
			path(bg,[place(39),place(39+17*l.prob[i])],orange,6)
		}
	}
})
