// A 6 cm grid shared by the Maps experiments. Cell indices are row-major.
import { rad } from '../kinematics.js'

export const cols=25, rows=17, size=6
export const camera=[0,62,154,195,6,0]
export const cell=(x,z)=>x+cols*z
export const xOf=i=>i%cols, zOf=i=>Math.floor(i/cols)
export const start=cell(3,8), goal=cell(21,8), gate=cell(12,8)
export const indices=Array.from({length:cols*rows},(_,i)=>i)
export const wall=i=>{
	const x=xOf(i),z=zOf(i)
	return !x || !z || x===cols-1 || z===rows-1 ||
		(x===12 && z>=5 && z<=11 && i!==gate) ||
		(z===12 && x>=5 && x<=9) || (z===4 && x>=16 && x<=20)
}
export const free=indices.filter(i=>!wall(i))
export const neighbors=i=>[i+1,i-cols,i+cols,i-1]
export const length=(a,b)=>Math.hypot(xOf(a)-xOf(b),zOf(a)-zOf(b))
export const position=(x,z)=>[(x-12)*size,(z-8)*size]
export function place(p,a,b=a,t=0) {
	const dx=xOf(b)-xOf(a),dz=zOf(b)-zOf(a)
	const [x,z]=position(xOf(a)+t*dx,zOf(a)+t*dz)
	p.x=x
	p.z=z
	if(dx || dz) p.heading=Math.atan2(dx,dz)/rad
	p.step=Math.sin(t*Math.PI*2)
	p.hop=.7*Math.abs(p.step)
}

// Return the least-cost four-neighbor path. Infinite cost excludes a cell.
export function shortest(from,to,cost) {
	const dist=indices.map(()=>Infinity), parent=[], open=new Set([from])
	dist[from]=0
	while(open.size) {
		let u
		for(const i of open) if(u===undefined || dist[i]<dist[u]) u=i
		open.delete(u)
		if(u===to) {
			const path=[]
			for(let i=u;i!==undefined;i=parent[i]) path.unshift(i)
			return path
		}
		for(const v of neighbors(u)) {
			const d=dist[u]+cost(v)
			if(d<dist[v]) { dist[v]=d; parent[v]=u; open.add(v) }
		}
	}
	return []
}

// Each ray stops at its first wall. Distances are in cells.
export function rays(origin,radius,visit) {
	for(let beam=0;beam<96;beam++) {
		const a=beam*Math.PI/48,dx=Math.cos(a),dz=Math.sin(a)
		let prev=-1
		for(let d=0;d<=radius;d+=.2) {
			const i=cell(Math.round(xOf(origin)+d*dx),Math.round(zOf(origin)+d*dz))
			if(i===prev) continue
			visit(i)
			if(wall(i)) break
			prev=i
		}
	}
}

export function floor({bg,at,path,dot,orange},color=i=>wall(i)?'#23262b':'#fff') {
	const xy=([x,z])=>at((x-12)*size,0,(z-8)*size)
	const point=i=>xy([xOf(i),zOf(i)])
	const corners=Array.from({length:rows+1},(_,z)=>Array.from({length:cols+1},(_,x)=>xy([x-.5,z-.5])))
	for(const i of indices) {
		const x=xOf(i),z=zOf(i),a=corners[z],b=corners[z+1]
		path(bg,[a[x],a[x+1],b[x+1],b[x],a[x]],'#bfc2c4',.85)
		bg.fillStyle=color(i)
		bg.fill()
	}
	const line=(route,ink=orange,dash=[])=>path(bg,route.map(point),ink,2.5,dash)
	const mark=(i,ink=orange)=>dot(bg,point(i),6,ink,'white',1.4)
	return {point,xy,line,mark}
}
