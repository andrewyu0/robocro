import { trial } from './trial.js'
import { clamp, rad } from '../kinematics.js'

const cols=21, rows=15, size=4, start=-30
const walls=new Set()
for(let x=4;x<=8;x++) walls.add(7*cols+x)
for(let z=6;z<=10;z++) walls.add(z*cols+14)
for(let x=8;x<=13;x++) walls.add(12*cols+x)

export function ray(yaw,range) {
	const cells=[]
	for(let r=.1;r<=range;r+=.2) {
		const x=Math.floor(r*Math.sin(yaw*rad)/size+cols/2)
		const z=Math.floor(r*Math.cos(yaw*rad)/size)
		if(z>=rows || x<0 || x>=cols) break
		const index=z*cols+x
		if(cells.at(-1)!==index) cells.push(index)
	}
	return cells
}
function scan(l,heading) {
	l.beam=[]
	// Stop at first reported return. Never mark space behind it as free.
	for(const index of ray(heading,l.range)) {
		l.seed=(Math.imul(l.seed,1664525)+1013904223)>>>0
		const hit=l.seed/4294967296 < (walls.has(index) ? .92 : l.falseRate/100)
		l.beam.push(index)
		l.grid[index]=clamp(l.grid[index]+(hit?1.4:-.65),-5,5)
		if(hit) break
	}
	l.known=l.detected=l.ghosts=0
	l.grid.forEach((v,i)=>{
		if(Math.abs(v)>=1) l.known++
		if(v>=1) {
			if(walls.has(i)) l.detected++
			else l.ghosts++
		}
	})
}
export const mapping=trial({
	title:'Mapping',topic:'Autonomy',camera:[180,63,124,127,5,-4],
	icon:'<path d="M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18"/><path d="M10 10h4v4h-4z" fill="currentColor"/>',
	text:'Build a map from the first return on each ray. Which cells are empty and which have never been seen?',
	toggleParam:'Show true walls',defaults:{range:60,falseRate:3,enabled:false},
	sliders:[['range','Sensor range',16,68,2,' cm'],['falseRate','False hit per free cell',0,20,1,'%']],
	plot:['Walls found','False cells'],bounds:[0,walls.size],
	guide:[
		'Is unseen space free?',
		'Turn on true walls. Black cells have positive evidence of occupancy. White cells have free-space evidence. Gray cells remain uncertain. Watch the shadows behind the orange wall outlines.',
		'Compare 60 cm and 24 cm at zero false hits. Then restore 60 cm and try 15% false hits. A spurious early return also blocks evidence about distant walls.',
		'L ← clip(L + ΔL, −5, 5)',
		'The grid stores bounded log odds. A hit adds 1.4. A traversed cell subtracts 0.65. Magnitudes below one remain uncertain. We sample rays every 2 mm with known base pose and a 92% return rate on walls. The toggle replays identical noise.'
	],
	start({lab:l,pose:p}) {
		Object.assign(l,{grid:Array(cols*rows).fill(0),seed:83,beam:[],known:0,detected:0,ghosts:0})
		p.z=start
		p.yaw=-52
	},
	advance({lab:l,pose:p}) {
		p.yaw=-52*Math.cos(Math.PI*l.tick/360)
		if(l.tick%5===0) scan(l,p.yaw)
		l.done=l.tick>=1440
	},
	sample:({lab:l})=>[l.detected,l.ghosts],
	data:({lab:l})=>[['Known area',(100*l.known/l.grid.length).toFixed(0)+'%'],['Wall cells',l.detected+' / '+walls.size],['False obstacles',String(l.ghosts)]],
	draw({lab:l},{bg,at,path,orange}) {
		const point=(i,dx=.5,dz=.5)=>at((i%cols+dx-cols/2)*size,0,start+(Math.floor(i/cols)+dz)*size)
		l.grid.forEach((v,i)=>{
			const square=[point(i,0,0),point(i,1,0),point(i,1,1),point(i,0,1)]
			const real=l.enabled && walls.has(i)
			path(bg,[...square,square[0]],real?orange:'#c2c5c8',real?3:1)
			bg.fillStyle=v>=1?'#272a30':v<=-1?'white':'#dadcde'
			bg.fill()
		})
		path(bg,[at(0,0,start),...l.beam.map(i=>point(i))],orange,2.5)
	}
})
