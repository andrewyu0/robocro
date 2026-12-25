// Exercise the published interface, without importing or replacing the app.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:8000/'
const failures = []

async function open(browser, width, height, cpu = false) {
	const touch = width < 600
	const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch })
	if (cpu) await page.addInitScript(() => {
		const context = HTMLCanvasElement.prototype.getContext
		HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
			return kind === 'webgl2' ? null : context.call(this, kind, ...args)
		}
	})
	page.on('pageerror', e => failures.push(e.message))
	const assets = new Set()
	page.on('response', res => {
		if (res.status() >= 400 || !res.url().startsWith(url)) failures.push(res.status()+' '+res.url())
		assets.add(res.url().slice(url.length))
	})
	const response = await page.goto(url)
	assert.equal(response.status(),200)
	assert.equal(page.url(),url)
	await page.waitForSelector('#robot[data-view]')
	assert.equal(await page.locator('#robot').getAttribute('data-renderer'),cpu ? 'cpu' : 'webgl2')
	for (const asset of ['style.css','mark.svg','src/app.js','src/controllers.js','vendor/three-0.169.0.module.min.js']) {
		assert.ok(assets.has(asset),asset)
	}
	await fits(page)
	console.log('PASS',width+'×'+height,cpu ? 'CPU' : 'WebGL2',assets.size,'runtime responses',url)
	return page
}
async function fits(page) {
	const issues = await page.evaluate(() => {
		const issues = []
		if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal scroll')
		for (const el of document.querySelectorAll('button,select,.transport,.reading')) {
			const r = el.getBoundingClientRect()
			if (r.left < 0 || r.right > innerWidth || el.scrollWidth > el.clientWidth+1) issues.push(el.outerHTML.slice(0,60))
		}
		return issues
	})
	assert.deepEqual(issues,[])
}
async function camera(page, touch) {
	const canvas = page.locator('#robot')
	const box = await canvas.boundingBox()
	const view = async () => (await canvas.getAttribute('data-view')).split(',').map(Number)
	const target = async () => (await canvas.getAttribute('data-target')).split(',').map(Number)
	const home = await view()
	const reset = async () => {
		await page.click('#reset-view')
		await page.waitForFunction(v => document.querySelector('#robot').dataset.view === v,home.map(x=>x.toFixed(4)).join(','))
	}
	const x = Math.floor(box.x+box.width*.53), y = Math.floor(box.y+box.height*.49)
	const tick = () => page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
	if (!touch) {
		await page.mouse.move(x,y)
		await page.mouse.down()
		await page.mouse.move(x+80,y-35,{steps:4})
		await page.mouse.up()
		await tick()
		const rotated = await view()
		for (const i of [0,1,2]) assert.notEqual(rotated[i],home[i])
		await reset()
		const [tx,ty] = await target()
		await page.mouse.move(box.x+tx,box.y+ty)
		await page.mouse.wheel(0,-180)
		await page.waitForFunction(s => Number(document.querySelector('#robot').dataset.view.split(',')[3]) > s,home[3])
		const [ux,uy] = await target()
		assert.ok(Math.hypot(tx-ux,ty-uy)<1,'zoom anchored at cursor')
		await reset()
		await page.mouse.move(box.x+tx,box.y+ty)
		await page.mouse.down()
		await page.mouse.move(box.x+tx+60,box.y+ty+55,{steps:5})
		await page.mouse.up()
		await tick()
		assert.equal(await page.getAttribute('#toggle','aria-pressed'),'false')
		const [mx,my] = await target()
		assert.ok(mx > tx && my > ty)
		assert.deepEqual(await view(),home)
		console.log('PASS orbit on two axes, reset, anchored zoom, target drag')
	} else {
		const cdp = await page.context().newCDPSession(page)
		const send = (type,...points) => cdp.send('Input.dispatchTouchEvent',{
			type, touchPoints:points.map(([x,y],id)=>({x,y,id}))
		})
		await send('touchStart',[x,y])
		await send('touchMove',[x+40,y+36])
		await send('touchEnd')
		await tick()
		assert.notEqual((await view())[1],home[1])
		await reset()
		await send('touchStart',[x-45,y],[x+45,y])
		await send('touchMove',[x-64,y],[x+64,y])
		await tick()
		const zoom = await view()
		assert.ok(zoom[3] > home[3]*1.3)
		await send('touchMove',[x-44,y+25],[x+84,y+25])
		await send('touchEnd')
		await tick()
		const pan = await view()
		assert.ok(Math.abs(pan[3]-zoom[3])<.01)
		assert.notEqual(pan[1],zoom[1])
		await reset()
		const [a,b] = await target()
		await send('touchStart',[box.x+a,box.y+b])
		await send('touchMove',[box.x+a+35,box.y+b+25])
		await send('touchEnd')
		await tick()
		assert.equal(await page.getAttribute('#toggle','aria-pressed'),'false')
		assert.ok((await target())[0]>a)
		await cdp.detach()
		console.log('PASS touch orbit, pinch, two-finger pan, reset, target drag')
	}
}
async function exercise(page,touch) {
	const hit = selector => touch ? page.tap(selector) : page.click(selector)
	const reading = text => page.waitForFunction(value =>
		[...document.querySelectorAll('.reading strong')].some(node => node.textContent === value),
		text, { timeout: 18000, polling: 'raf' })
	const timer = () => page.locator('time').textContent()
	const mode = async key => {
		await hit('#'+key)
		assert.equal(await page.getAttribute('#'+key,'aria-pressed'),'true')
		await fits(page)
	}
	await hit('#play')
	await page.waitForTimeout(200)
	const frozen = await timer()
	await page.waitForTimeout(250)
	assert.equal(await timer(),frozen)
	await camera(page,touch)
	await hit('#restart')
	assert.equal(await timer(),'00:00.0')
	await page.selectOption('#speed',{label:'4×'})
	assert.equal(await page.inputValue('#speed'),'4')
	await hit('#play')
	await page.waitForFunction(()=>document.querySelector('time').textContent >= '00:00.6')
	await page.selectOption('#speed','2')
	for (const key of ['joints','wire']) {
		await hit('#'+key)
		assert.equal(await page.getAttribute('#'+key,'aria-pressed'),'true')
		if (key === 'joints' && await page.getAttribute('#robot','data-variant') === 'natural') {
			await page.waitForFunction(()=>document.querySelector('#hinges').textContent.includes('Hock'))
		}
		await hit('#'+key)
	}
	await hit('#expand')
	await page.waitForFunction(()=>document.querySelector('#robot').clientWidth >= innerWidth-1)
	await hit('#expand')
	console.log('PASS pause, restart, play, speed, joints, wireframe, expand')
	await mode('track')
	await page.locator('#range').press('End')
	assert.equal(await page.textContent('#value'),'500 ms')
	await page.waitForFunction(()=>parseFloat(document.querySelector('.reading strong').textContent)>4)
	await hit('#toggle')
	await page.locator('#range').press('Home')
	await page.waitForFunction(()=>parseFloat(document.querySelector('.reading strong').textContent)<.1)
	console.log('PASS track delay and settling')
	await mode('pick')
	await reading('Holding')
	await reading('Released')
	await reading('Complete')
	await hit('#toggle')
	await reading('Out of reach')
	await reading('Empty')
	await hit('#action button')
	await reading('Approach')
	console.log('PASS pick, release, out-of-reach trial, replay')
	await mode('follow')
	await hit('#toggle')
	await page.locator('#range').press('Home')
	await reading('Hold')
	// Slow the brief retreat so it remains observable on software-rendered frames.
	await page.selectOption('#speed','.5')
	await page.locator('#range').press('End')
	await reading('Back up')
	await page.selectOption('#speed','2')
	await reading('Hold')
	console.log('PASS follower spacing, retreat and hold')
	await mode('balance')
	await page.locator('#range').press('End')
	await reading('44.0°')
	assert.ok(parseFloat(await page.locator('.reading strong').last().textContent())<0)
	await hit('#restart')
	await hit('#action button')
	await page.waitForFunction(()=>parseFloat(document.querySelector('.reading strong').textContent)>30)
	await page.selectOption('#speed','1')
	await mode('wings')
	await page.locator('#range').press('Home')
	await reading('Open')
	await reading('20.0° / 20.0°')
	await reading('Retract')
	await mode('look')
	console.log('PASS negative margin, nudge, wing sweep and phases, look')
}
async function main() {
	const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
	console.log('Chrome',browser.version())
	try {
		for (const [width,height] of [[1366,820],[390,844]]) {
			const page = await open(browser,width,height)
			assert.equal(await page.getAttribute('#robot','data-variant'),'natural')
			await exercise(page,width<600)
			await page.locator('#anime')[width<600?'tap':'click']()
			await page.waitForSelector('#robot[data-variant="anime"]')
			if (width>600) {
				await exercise(page,false)
			} else {
				await page.tap('#pick')
				await page.selectOption('#speed','2')
				await page.waitForFunction(()=>document.querySelector('#readings').textContent.includes('Released'))
			}
			await page.click('#natural')
			await page.waitForSelector('#robot[data-variant="natural"]')
			console.log('PASS Natural to Anime and back')
			if (width === 390) {
				await page.setViewportSize({width:320,height:658})
				await fits(page)
				console.log('PASS 320px layout')
			}
			await page.close()
		}
		const fallback = await open(browser,940,720,true)
		await fallback.click('#track')
		await fallback.waitForFunction(()=>parseFloat(document.querySelector('.reading strong').textContent)>4)
		await fallback.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
		await fallback.context().setOffline(true)
		await fallback.reload()
		await fallback.waitForSelector('#robot[data-view]')
		await fallback.click('#wings')
		await fallback.locator('#readings').getByText('Open',{exact:true}).waitFor()
		console.log('PASS software rendering and offline reload with active controls')
		assert.deepEqual(failures,[])
		console.log('PASS no page exceptions or unexpected HTTP responses')
	} finally { await browser.close() }
}
main().catch(error=>{console.error(error,failures);process.exitCode=1})
