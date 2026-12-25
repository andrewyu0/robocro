// Centimetres, degrees. +Y is up, +Z points out of the beak at rest.
export const rad = Math.PI / 180
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
export const limits = {
	yaw: [-60, 60], pitch: [-66, 35], roll: [-18, 18], crouch: [0, 3.3],
	jaw: [.15, 19], lean: [-44, 44], shoulder: [0, 108], elbow: [0, 38]
}
export const joint = (name, value) => clamp(value, ...limits[name])
export const nutRadius = .64
export const rigs = {
	natural: { headY: 21.55, headZ: 8.75, hipY: 6, stance: 2.86, hinge: 2.3, jawLength: 5.6, targetRadius: 14.3,
		source: {x: 3.55, y: 13.6, z: 13.1}, tray: {x: -3.8, y: 13.6, z: 13.1},
		mass: [.22, .68, 13, -2.15, 3.6], pathRadius: 54, gap: [40,49], start: [15,-44] },
	anime: { headY: 18.8, headZ: 1.8, hipY: 4.5, stance: 3.22, hinge: 6, jawLength: 5.7, targetRadius: 19.7,
		source: {x: 4.6, y: 9.25, z: 10}, tray: {x: -5, y: 9.25, z: 10},
		mass: [.48, .42, 10.4, -.6, 2.4], pathRadius: 30, gap: [21,28], start: [5,-26] }
}
export const gripAngle = rig => Math.asin(nutRadius / rig.jawLength) / rad
export const tolerance = 0.18
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
export const rest = () => ({
	yaw: 0, pitch: 0, roll: 0, jaw: 1, lean: 0, crouch: 0, hop: 0,
	shoulder: 0, elbow: 0, blink: 0, step: 0, x: 0, z: 0, heading: 0
})

export function direction(yaw, pitch) {
	const c = Math.cos(pitch * rad)
	return { x: c * Math.sin(yaw * rad), y: Math.sin(pitch * rad), z: c * Math.cos(yaw * rad) }
}

// Forward map for the stationary, level pick rig. The tool centre lies
// halfway between the two moving tips, so reach changes with jaw aperture.
export function toolCentre(pose, rig = rigs.natural) {
	const { headY, headZ, hinge, jawLength } = rig
	const d = direction(pose.yaw, pose.pitch)
	const length = hinge + jawLength * Math.cos(pose.jaw * rad)
	return { x: length * d.x, y: headY - pose.crouch + length * d.y, z: headZ + length * d.z }
}

export function solvePick(point, rig = rigs.natural) {
	const { headY, headZ, hinge, jawLength } = rig
	const jaw = gripAngle(rig)
	const z = point.z - headZ
	const radius = Math.hypot(point.x, z)
	const length = hinge + jawLength * Math.cos(jaw * rad)
	const yaw = joint('yaw', Math.atan2(point.x, z) / rad)
	const pitch = joint('pitch', -Math.acos(clamp(radius / length, 0, 1)) / rad)
	const crouch = joint('crouch', headY + length * Math.sin(pitch * rad) - point.y)
	const pose = { yaw, pitch, crouch, jaw }
	const error = distance(toolCentre(pose, rig), point)
	return { pose, error, reachable: error < 1e-6 }
}

export const canGrasp = (pose, nut, rig = rigs.natural) =>
	Math.abs(rig.jawLength * Math.sin(pose.jaw * rad) - nutRadius) < 0.02 &&
	distance(toolCentre(pose, rig), nut) <= tolerance

// Contact points on the soles, in clockwise or counterclockwise perimeter order.
export const support = [[-5.2, 4.4], [-5.2, 1], [-3.4, -2.8], [3.4, -2.8], [5.2, 1], [5.2, 4.4]]
export function signedMargin(x, z, polygon = support) {
	let margin = Infinity, inside = true
	polygon.forEach(([a, b], i) => {
		const [c, d] = polygon[(i + 1) % polygon.length]
		const dx = c - a, dz = d - b
		if (dx * (z - b) - dz * (x - a) < 0) inside = false
		const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1)
		margin = Math.min(margin, Math.hypot(x - a - dx * t, z - b - dz * t))
	})
	return inside ? margin : -margin
}

export function stability(lean, rig = rigs.natural) {
	const { hipY, headY, headZ } = rig
	// Two rotating masses plus 10% fixed in the legs.
	const [head, trunk, trunkY, trunkZ, legY] = rig.mass
	const arm = head * (headY - hipY) + trunk * (trunkY - hipY)
	const x = arm * Math.sin(lean * rad)
	const y = .9 * hipY + .1 * legY + arm * Math.cos(lean * rad)
	const z = head * headZ + trunk * trunkZ
	return { x, y, z, margin: signedMargin(x, z) }
}
