import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { rad } from '../kinematics.js'

const width=14, radius=28
export function integrate(q,left,right) {
	// Local +X is right. Positive yaw turns +Z toward +X.
	const turn=(left-right)/width, half=turn/2
	const chord=(left+right)/2*(half ? Math.sin(half)/half : 1)
	q.x+=chord*Math.sin(q.a+half)
	q.z+=chord*Math.cos(q.a+half)
	q.a+=turn
}
const origin=()=>({x:-radius,z:0,a:0})
export const odometry=trial({
	title:'Odometry',topic:'Autonomy',camera:[9,52,120,127,6,0],
	icon:'<path d="M5 6h14M5 18h14M4 3h3v6H4zM17 3h3v6h-3zM4 15h3v6H4zM17 15h3v6h-3zM12 6v12"/>',
	text:'Drive one nominal circle. The encoders count turns correctly, but a wheel-radius error quietly changes the route.',
	defaults:{bias:3,resolution:48},
	sliders:[['bias','Left radius error',-5,5,.5,'%'],['resolution','Ticks per turn',8,128,8,'']],
	plot:['Position error cm','Ideal'],bounds:[0,12],
	guide:[
		'Why does a perfect encoder still drift?',
		'Set radius error to zero and compare 8 with 128 ticks per turn. The orange disc is the estimated base. The black trail follows the actual one. Watch the small jumps as encoder counts arrive.',
		'Now add 3% to the left radius. Raising resolution again cannot correct the wrong distance per turn. Compare heading error after one nominal revolution.',
		'Δθ = (ΔL − ΔR) / track width',
		'The modeled mobile base has 14 cm track width and nominal 3 cm wheels. We quantize cumulative turns before differencing counts. The pose integrator uses exact circular arcs. The wheels are represented by their ground footprint.'
	],
	start({lab:l,pose:p}) {
		Object.assign(l,{truth:origin(),estimate:origin(),counts:[0,0],trail:[],trace:[],error:0})
		p.x=-radius
	},
	advance({lab:l,pose:p}) {
		const t=l.tick*dt, rate=2*Math.PI/10
		const left=(radius+width/2)*rate, right=(radius-width/2)*rate
		integrate(l.truth,left*dt*(1+l.bias/100),right*dt)
		const pitch=2*Math.PI*3/l.resolution
		const travel=[left,right].map((v,i)=>{
			const count=Math.round(v*t/pitch), increment=count-l.counts[i]
			l.counts[i]=count
			return increment*pitch
		})
		integrate(l.estimate,...travel)
		p.x=l.truth.x
		p.z=l.truth.z
		p.heading=l.truth.a/rad
		l.error=Math.hypot(p.x-l.estimate.x,p.z-l.estimate.z)
		if(l.tick%6===0) { l.trail.push([p.x,p.z]); l.trace.push([l.estimate.x,l.estimate.z]) }
		l.done=l.tick>=1200
	},
	sample:({lab:l})=>[l.error,0],
	data:({lab:l})=>[['L / R ticks',l.counts.join(' / ')],['Heading error',((l.estimate.a-l.truth.a)/rad).toFixed(1)+'°'],['Position error',l.error.toFixed(2)+' cm']],
	draw({lab:l},{bg,at,path,dot,orange}) {
		const floor=([x,z])=>at(x,0,z)
		path(bg,l.trail.map(floor),'#292c31',2.4)
		path(bg,l.trace.map(floor),orange,2,[4,3])
		dot(bg,floor([l.estimate.x,l.estimate.z]),7,orange,'white',1.5)
		const q=l.truth
		path(bg,[-1,1].map(d=>floor([q.x+d*7*Math.cos(q.a),q.z-d*7*Math.sin(q.a)])),'#46484a',5)
	}
})
