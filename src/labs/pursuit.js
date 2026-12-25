import { trial } from './trial.js'
import { dt } from '../controllers.js'
import { clamp, rad } from '../kinematics.js'

const route=Array.from({length:141},(_,i)=>[i-70,22*Math.sin(Math.PI*i/70)])
function target(x,z,look) {
	let best=Infinity, index=0, fraction=0
	for(let i=0;i<route.length-1;i++) {
		const [a,b]=route[i], dz=route[i+1][1]-b
		const t=clamp((x-a+(z-b)*dz)/(1+dz*dz),0,1)
		const d=(x-a-t)**2+(z-b-t*dz)**2
		if(d<best) { best=d; index=i; fraction=t }
	}
	// Walk the polyline by arc length, then use the actual chord in the controller.
	for(let i=index;i<route.length-1;i++) {
		const [a,b]=route[i], dz=route[i+1][1]-b
		const len=Math.hypot(1,dz), left=(1-fraction)*len
		if(look<=left) {
			const u=fraction+look/len
			return {error:Math.sqrt(best),aim:[a+u,b+u*dz]}
		}
		look-=left
		fraction=0
	}
	return {error:Math.sqrt(best),aim:route.at(-1)}
}
export const curvature=(dx,dz,h)=>2*(dx*Math.cos(h)-dz*Math.sin(h))/Math.max(1e-8,dx*dx+dz*dz)

export const pursuit=trial({
	title:'Pursuit',topic:'Autonomy',camera:[0,54,127,205,6,0],
	icon:'<path d="M3 18c8 0 2-12 10-12h6m-3-3 3 3-3 3M5 20l14-4m-4-3 4 3-3 4"/>',
	text:'Steer toward a point ahead on an S-curve. How far ahead can you look before the crow starts cutting corners?',
	defaults:{look:22,speed:22},
	sliders:[['look','Lookahead',4,44,2,' cm'],['speed','Forward speed',10,46,2,' cm/s']],
	plot:['Path error cm','Tolerance cm'],bounds:[0,8],
	guide:[
		'Why can a correct plan still fail in execution?',
		'Try 6 and 40 cm lookahead at 16 cm/s. The dashed line is the route. The orange dot is the aim point. Compare the largest perpendicular miss against the 3 cm tolerance.',
		'Keep 6 cm lookahead and increase speed to 46 cm/s. The turn rate is capped at 75°/s. Slow down and check whether the crow can now make the bend.',
		'κ = 2 xside / L² · ω = vκ',
		'The aim point is one lookahead along the path from its nearest point. L is straight-line distance to that aim, xside its lateral offset in the body frame. A unicycle model drives the base. Steps are visual. A run ends within 1 cm of the goal or after 22 s.'
	],
	start({lab:l,pose:p}) {
		p.x=-70
		p.heading=Math.atan2(1,route[1][1])/rad
		Object.assign(l,target(p.x,p.z,l.look),{peak:0,trail:[route[0]],limited:0,arrived:false})
	},
	advance({lab:l,pose:p}) {
		const [x,z]=l.aim
		const turn=l.speed*curvature(x-p.x,z-p.z,p.heading*rad)/rad
		if(Math.abs(turn)>75) l.limited++
		const angle=clamp(turn,-75,75)*dt
		p.x+=dt*l.speed*Math.sin((p.heading+angle/2)*rad)
		p.z+=dt*l.speed*Math.cos((p.heading+angle/2)*rad)
		p.heading+=angle
		Object.assign(l,target(p.x,p.z,l.look))
		l.peak=Math.max(l.peak,l.error)
		l.arrived=Math.hypot(p.x-70,p.z)<1
		l.done=l.arrived || l.tick>=2640
		p.step=l.done?0:Math.sin(l.tick*dt*13)
		p.hop=Math.abs(p.step)*.7
		if(l.tick%6===0 || l.done) l.trail.push([p.x,p.z])
	},
	sample:({lab:l})=>[l.error,3],
	data:({lab:l})=>[
		['Run',l.arrived?'Arrived':l.done?'Timeout':'Steering'],
		['Worst miss',l.peak.toFixed(2)+' cm'],['At turn limit',(l.limited*dt).toFixed(2)+' s']
	],
	draw({lab:l,pose:p},{bg,fg,at,path,dot,orange}) {
		const floor=([x,z])=>at(x,0,z)
		path(bg,route.map(floor),'#626569',2,[5,4])
		path(bg,l.trail.map(floor),orange,2.5)
		path(fg,[at(p.x,0,p.z),floor(l.aim)],orange,1.5,[4,4])
		dot(fg,floor(l.aim),6,orange,'white',1)
		dot(bg,floor(route.at(-1)),9,null,'#36383a',2)
	}
})
