import * as T from '../vendor/three-0.169.0.module.min.js'
export const paint = (color, roughness = .53, metalness = .08) =>
	new T.MeshStandardMaterial({ color, roughness, metalness })
export function group(parent, x = 0, y = 0, z = 0) {
	const g = new T.Group()
	parent.add(g)
	g.position.set(x, y, z)
	return g
}
export function part(parent, geometry, material, x, y, z) {
	const m = new T.Mesh(geometry, material)
	m.position.set(x, y, z)
	m.castShadow = m.receiveShadow = true
	parent.add(m)
	return m
}
const sphere = new T.SphereGeometry(1, 28, 18)
export function oval(parent, material, pos, size, geometry = sphere) {
	const m = part(parent, geometry, material, ...pos)
	m.scale.set(...size)
	return m
}
export function disc(parent, material, pos, radius, depth, axis = 'y') {
	const m = part(parent, new T.CylinderGeometry(radius, radius, depth, 40), material, ...pos)
	if (axis === 'x') m.rotation.z = Math.PI / 2
	if (axis === 'z') m.rotation.x = Math.PI / 2
	return m
}
export function band(parent, material, pos, radius, width, axis = 'z') {
	const m = part(parent, new T.TorusGeometry(radius, width, 8, 48), material, ...pos)
	if (axis === 'x') m.rotation.y = Math.PI / 2
	if (axis === 'y') m.rotation.x = Math.PI / 2
	return m
}
export function link(parent, material, from, to, radius) {
	const a = new T.Vector3(...from), b = new T.Vector3(...to), d = b.clone().sub(a)
	const m = part(parent, new T.CapsuleGeometry(radius, d.length(), 5, 14), material, ...a.lerp(b, .5))
	m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
	return m
}

// Cross sections in the local XY plane, lofted along Z. Smooth the pole
// and seam normals using wrapped indices instead of duplicating vertices.
export function loft(parent, material, rings, exponent = 1) {
	const pts = [], indices = [], n = 32
	const shape = x => Math.sign(x) * Math.abs(x) ** exponent
	rings.forEach(([z, w, h, y, x = 0], j) => {
		for (let i = 0; i < n; i++) {
			const a = i * 2 * Math.PI / n
			pts.push(x + w * shape(Math.cos(a)), y + h * shape(Math.sin(a)), z)
			if (j === 0) continue
			const k = j * n + i, next = j * n + (i + 1) % n
			indices.push(k - n, next - n, k, next - n, next, k)
		}
	})
	const geo = new T.BufferGeometry()
	geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
	geo.setIndex(indices)
	geo.computeVertexNormals()
	return part(parent, geo, material, 0, 0, 0)
}
