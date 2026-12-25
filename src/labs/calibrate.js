import { rad } from '../kinematics.js'
import { dt } from '../controllers.js'
import { gaussian } from './sensor.js'

// A surveyed point lies straight ahead. The camera rotates around its optical
// centre. Its true intrinsics are used to generate and score observations only.
const focal = 510, centre = 313, check = Math.tan(30*rad)
const pixel = u => centre + focal*u
export function fit(points) {
	const n = points.length
	if (n < 2) return null
	const x = points.reduce((sum,p) => sum+p.x,0)/n
	const y = points.reduce((sum,p) => sum+p.y,0)/n
	let xx = 0, xy = 0
	for (const p of points) {
		xx += (p.x-x)**2
		xy += (p.x-x)*(p.y-y)
	}
	if (xx < 1e-10) return null
	const f = xy/xx, c = y-f*x
	const residual = points.reduce((sum,p) => sum + (p.y-f*p.x-c)**2,0)
	return { f,c,rms: Math.sqrt(residual/n) }
}
function restart(s) {
	Object.assign(s.lab,{ seed: 115, tick: 0, points: [], solution: null, miss: null })
	s.history.length = 0
	s.pose.yaw = -s.lab.span
}
export const calibrate = {
	title: 'Calibrate', camera: [61, 22, 43, 67, 12, 7],
	icon: '<path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/>',
	text: 'Sweep a camera past a fixed marker. Can a good pixel fit still give you a bad prediction at 30°?',
	button: 'Rescan',
	sliders: [['span','Yaw sweep ±',0,26,1,'°'],['noise','Pixel noise σ',0,10,1,' px']],
	plot: ['Measured px','Fitted px'], bounds: [0,640],
	guide: [
		'Which observations identify a camera?',
		'Set the sweep to 0°. All 41 samples see one bearing. The intercept is observable but the focal length is not. The fit reports the missing rank.',
		'At 5 px noise, compare ±1° and ±24° after each four-second scan. Check the fit residual and the independent 30° prediction error. A wider baseline constrains the slope. Rescan repeats the same noise.',
		'u = f tan(−yaw) + c',
		'Least squares fits focal length f and principal point c in pixels. The virtual 640 px sensor uses f = 510 and c = 313. The orange dot is a sample on the rotating image strip. This one-axis pinhole model assumes exact yaw and zero lens distortion.'
	],
	init(s) {
		s.pose.yaw = -24
		return { span: 24, noise: 5, seed: 115, tick: 0, points: [], solution: null, miss: null }
	},
	change: restart, action: restart,
	step({pose,lab:l}) {
		if (l.tick > 480) return
		pose.yaw = -l.span*Math.cos(Math.PI*l.tick*dt/4)
		if (l.tick++ % 12 !== 0) return
		const x = Math.tan(-pose.yaw*rad)
		l.points.push({x,y:pixel(x)+gaussian(l)*l.noise})
		const solution = l.solution = fit(l.points)
		if (solution) l.miss = Math.abs(solution.c + solution.f*check - pixel(check))
	},
	complete: ({lab:l}) => l.tick > 480,
	sample({lab:l}) {
		const p = l.points.at(-1), fit = l.solution
		return [p?.y ?? null,fit ? fit.c + fit.f*p.x : null]
	},
	data({lab:l}) {
		const fit = l.solution
		return [
			['Samples',l.points.length+' / 41'],
			['Focal / center',fit ? fit.f.toFixed(1)+' / '+fit.c.toFixed(1)+' px' : l.points.length < 2 ? 'Collecting' : 'Rank deficient'],
			['Fit RMS / 30° miss',fit ? fit.rms.toFixed(1)+' / '+l.miss.toFixed(1)+' px' : '—']
		]
	},
	draw({pose,lab:l,rig},{fg,bg,at,dot,path,orange}) {
		const a = pose.yaw*rad, y = rig.headY, z = rig.headZ
		const marker = at(0,y,z+26)
		path(bg,[marker,at(0,0,z+26)],'#8d9193',3)
		// The calibration target is a stationary checkerboard.
		for (let i=-2;i<2;i++) for (let j=-2;j<2;j++) {
			const corner = (u,v) => at(1.4*(i+u),y+1.4*(j+v),z+26)
			const square = [corner(0,0),corner(1,0),corner(1,1),corner(0,1)]
			path(bg,[...square,square[0]],'#737578',.5)
			bg.fillStyle = (i+j)%2 ? 'white' : '#272a2a'
			bg.fill()
		}
		const strip = u => {
			const offset = (u-centre)*14/focal
			return at(14*Math.sin(a)+offset*Math.cos(a),y,z+14*Math.cos(a)-offset*Math.sin(a))
		}
		const origin = at(0,y,z)
		path(fg,[strip(0),origin,strip(640)],'#939698',1,[3,3])
		path(fg,[strip(0),strip(640)],'#303438',3)
		path(fg,[origin,marker],orange,1.5,[5,4])
		dot(fg,marker,4,orange,'white',1)
		if (l.points.length) dot(fg,strip(l.points.at(-1).y),6,orange,'white',1.5)
	}
}
