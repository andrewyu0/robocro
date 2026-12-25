// Cache only this simulator's runtime files, within this installation's scope.
const prefix = 'robocro-' + self.registration.scope + '-'
const version = prefix + 'v5'
const files = [
	'./', './index.html', './mark.svg', './style.css', './vendor/three-0.169.0.module.min.js',
	...['anime', 'app', 'geometry', 'camera', 'controllers', 'kinematics', 'model', 'renderer', 'simulation',
		'software', 'timeline', 'ui', 'labs/index', 'labs/sensor', 'labs/servo', 'labs/kalman',
		'labs/calibrate', 'labs/contact', 'labs/planner', 'labs/gait',
		'labs/trial', 'labs/grid', 'labs/trajectory', 'labs/jacobian', 'labs/resonance', 'labs/gearing', 'labs/grip', 'labs/recovery',
		'labs/stereo', 'labs/imu', 'labs/odometry', 'labs/localize', 'labs/mapping', 'labs/pursuit',
		'labs/frames', 'labs/reach', 'labs/backlash', 'labs/sampling', 'labs/rangefinder', 'labs/braking',
		'labs/frontier', 'labs/costmap', 'labs/replan', 'labs/particles', 'labs/scanfit', 'labs/closure'].map(name => './src/' + name + '.js')
].map(path => new URL(path, self.registration.scope).href)

self.addEventListener('install', event => {
	event.waitUntil(caches.open(version).then(cache => cache.addAll(files)))
})
self.addEventListener('activate', event => {
	event.waitUntil((async () => {
		for (const key of await caches.keys()) {
			if (key.startsWith(prefix) && key !== version) await caches.delete(key)
		}
		await self.clients.claim()
	})())
})
self.addEventListener('fetch', event => {
	// A capability fragment selects client state, but shares the same HTML.
	const resource = new URL(event.request.url)
	resource.hash = ''
	if (event.request.method !== 'GET' || !files.includes(resource.href)) return
	event.respondWith((async () => {
		const cache = await caches.open(version)
		try {
			const response = await fetch(event.request)
			if (response.ok) await cache.put(resource.href, response.clone())
			return response
		} catch {
			return cache.match(resource.href)
		}
	})())
})
