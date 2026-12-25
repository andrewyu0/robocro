// Small CPU fallback for browsers without WebGL2. Reuse the same world
// transforms and indexed meshes. Orthographic projection makes depth linear.
import * as T from '../vendor/three-0.169.0.module.min.js'

export function software(canvas) {
	const ctx = canvas.getContext('2d')
	const mat = new T.Matrix4(), normal = new T.Matrix3()
	const v = new T.Vector3(), n = new T.Vector3()
	const light = new T.Vector3(4, 7, 5).normalize()
	let width, height, buffer, depth, points = new Float32Array(0)
	function resize(w, h) {
		const f = Math.min(1, 750 / w)
		width = canvas.width = Math.round(w * f)
		height = canvas.height = Math.round(h * f)
		buffer = ctx.createImageData(width, height)
		depth = new Float32Array(width * height)
	}
	function render(scene, camera) {
		const pixels = buffer.data
		depth.fill(Infinity)
		pixels.fill(0)
		scene.updateMatrixWorld()
		const vp = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
		scene.traverseVisible(m => {
			if (!m.isMesh || m.material.isShadowMaterial) return
			const { position, normal: normals } = m.geometry.attributes
			const index = m.geometry.index
			mat.multiplyMatrices(vp, m.matrixWorld)
			normal.getNormalMatrix(m.matrixWorld)
			const base = m.material.color.clone().convertLinearToSRGB()
			if (points.length < 4 * position.count) points = new Float32Array(4 * position.count)
			for (let i = 0; i < position.count; i++) {
				v.fromBufferAttribute(position, i).applyMatrix4(mat)
				n.fromBufferAttribute(normals, i).applyNormalMatrix(normal)
				points[4*i] = (v.x + 1) * width / 2
				points[4*i+1] = (1 - v.y) * height / 2
				points[4*i+2] = v.z
				points[4*i+3] = m.material.isMeshBasicMaterial ? 1 : .71 + .69 * Math.max(0, n.dot(light))
			}
			const count = index ? index.count : position.count
			for (let i = 0; i < count; i += 3) {
				const a = (index ? index.getX(i) : i)*4, b = (index ? index.getX(i+1) : i+1)*4
				const c = (index ? index.getX(i+2) : i+2)*4
				const x = points[a], y = points[a+1], u = points[b]-x, w = points[b+1]-y
				const r = points[c]-x, t = points[c+1]-y, area = u*t-r*w
				if (area === 0 || (area > 0 && m.material.side !== T.DoubleSide)) continue
				const x0 = Math.max(0, Math.ceil(x + Math.min(0,u,r))), x1 = Math.min(width-1, x + Math.max(0,u,r))
				const y0 = Math.max(0, Math.ceil(y + Math.min(0,w,t))), y1 = Math.min(height-1, y + Math.max(0,w,t))
				for (let py = y0; py <= y1; py++) {
					for (let px = x0; px <= x1; px++) {
						const j = ((px-x)*t - (py-y)*r) / area, k = ((py-y)*u - (px-x)*w) / area, l = 1-j-k
						if (j < 0 || k < 0 || l < 0) continue
						if (m.material.wireframe && Math.min(l,j,k) > .075) continue
						const z = points[a+2]*l + points[b+2]*j + points[c+2]*k, p = py * width + px
						if (z >= depth[p]) continue
						depth[p] = z
						const f = (points[a+3]*l + points[b+3]*j + points[c+3]*k) * 255
						pixels[p*4] = base.r*f
						pixels[p*4+1] = base.g*f
						pixels[p*4+2] = base.b*f
						pixels[p*4+3] = 255
					}
				}
			}
		})
		ctx.putImageData(buffer, 0, 0)
	}
	return { resize, render }
}
