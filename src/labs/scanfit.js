import { trial } from './trial.js'
import { rad } from '../kinematics.js'
import { camera,cell,indices,wall,rays,xOf,zOf,place,floor } from './grid.js'

const location=cell(7,8)
const point=i=>[xOf(i),zOf(i)]
const walls=indices.filter(wall).map(point)
const hits=new Set()
rays(location,16,i=>{ if(wall(i)) hits.add(i) })
const scan=[...hits].map(point)
const sq=([x,z],[u,v])=>(x-u)**2+(z-v)**2
const average=points=>[0,1].map(k=>points.reduce((s,p)=>s+p[k],0)/points.length)
const nearest=p=>walls.reduce((best,q)=>sq(p,q)<sq(p,best)?q:best)
function rotate([x,z],a) {return [x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]}

// Orthogonal least squares in the plane. Center first, solve rotation,
// then carry the source centroid to the matched target centroid.
export function align(points,targets) {
	const [x,z]=average(points),[u,v]=average(targets)
	let cross=0,dot=0
	points.forEach(([a,b],i)=>{
		const [c,d]=targets[i]
		cross+=(a-x)*(d-v)-(b-z)*(c-u)
		dot+=(a-x)*(c-u)+(b-z)*(d-v)
	})
	const angle=Math.atan2(cross,dot)
	return p=>{
		const [dx,dz]=rotate([p[0]-x,p[1]-z],angle)
		return [u+dx,v+dz]
	}
}
function match(l) {
	l.pairs=l.enabled?scan:l.cloud.map(nearest)
	l.rms=Math.sqrt(l.cloud.reduce((s,p,i)=>s+sq(p,l.pairs[i]),0)/l.cloud.length)
	l.miss=Math.sqrt(sq(l.pose,point(location)))
}
export const scanfit=trial({
	title:'Scan fit',topic:'Maps',camera,
	icon:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M6 16l5-8 6 5"/><circle cx="11" cy="8" r="2"/>',
	text:'Fit a misaligned scan to known walls. Can the residual shrink while the estimated position stays wrong?',
	defaults:{shift:2,angle:10,enabled:false},toggleParam:'Use known matches',
	sliders:[['shift','Initial X error',-4,6,.5,' cells'],['angle','Initial rotation',-25,25,1,'°']],
	plot:['Pose miss','Fit RMS'],bounds:[0,4],
	guide:[
		'Why can scan matching get stuck?',
		'Orange returns are paired to the nearest wall cells. Each iteration finds the best rotation and translation for those pairs. The ring tracks the estimated sensor position. The crow is the ground truth.',
		'Compare 0.5 cells and 6 cells of offset at zero rotation. If local matching settles in the wrong place, enable known matches. That control gives the solver the true correspondence for each hit.',
		'minimize Σ ‖R pᵢ + t − qᵢ‖²',
		'Iterative closest point alternates correspondence and rigid alignment. Both errors are in cells. Exact cell-center returns isolate the effect of wrong matches. Real scans can also contain missing surfaces and outliers.'
	],
	start({lab:l,pose:p}) {
		place(p,location)
		l.pose=[7+l.shift,8]
		l.cloud=scan.map(([x,z])=>{
			const [u,v]=rotate([x-7,z-8],l.angle*rad)
			return [l.pose[0]+u,8+v]
		})
		l.pass=0
		match(l)
	},
	advance({lab:l,pose:p}) {
		p.yaw=32*Math.sin(l.tick*Math.PI/200)
		if(l.tick%40) return
		const transform=align(l.cloud,l.pairs)
		l.pose=transform(l.pose)
		l.cloud=l.cloud.map(transform)
		l.pass++
		match(l)
		l.done=l.pass===10
	},
	sample:({lab:l})=>[l.miss,l.rms],
	data:({lab:l})=>[['Iteration',l.pass+' / 10'],['Residual',l.rms.toFixed(2)+' cells'],['Pose miss',l.miss.toFixed(2)+' cells']],
	draw({lab:l},d) {
		const f=floor(d)
		l.cloud.forEach((p,i)=>{
			d.path(d.bg,[f.xy(p),f.xy(l.pairs[i])],'#f4521988',1.3)
			d.dot(d.bg,f.xy(p),3,d.orange,'white',.8)
		})
		d.dot(d.fg,f.xy(l.pose),9,null,d.orange,2.5)
	}
})
