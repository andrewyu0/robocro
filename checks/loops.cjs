const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:8000/'
const foundations = ['look','track','pick','follow','balance','wings','frames','reach','backlash','sampling','rangefinder','braking']
const maps = ['frontier','costmap','replan','particles','scanfit','closure']

async function checkLoop(page, hit) {
	await page.selectOption('#speed','4')
	await page.press('#range','Home')
	await hit('#toggle')
	await hit('#guide summary')
	const view = await page.getAttribute('#robot','data-view')
	await page.press('#robot','ArrowRight')
	await page.waitForFunction(previous => document.querySelector('#robot').dataset.view !== previous, view)
	const settings = () => page.evaluate(() => [
		document.querySelector('#robot').dataset.view, document.querySelector('#speed').value,
		document.querySelector('#range').value, document.querySelector('#toggle').getAttribute('aria-pressed'),
		document.querySelector('#guide').open
	])
	// Pause on the actual last sample, even when rendering slowly at 4×.
	await page.waitForFunction(() => {
		if (document.querySelector('time').textContent !== '00:12.0') return false
		document.querySelector('#play').click()
		return true
	})
	const saved = await settings()
	assert.deepEqual(saved.slice(1),['4','16','true',true])
	const readings = await page.textContent('#readings')
	await page.waitForTimeout(650) // exceeds a 1.5 s hold at 4×
	assert.equal(await page.textContent('time'),'00:12.0')
	assert.equal(await page.textContent('#status'),'Paused')
	assert.equal(await page.textContent('#readings'),readings)
	await hit('#play')
	await page.waitForFunction(() => document.querySelector('time').textContent < '00:04.0')
	assert.equal(await page.textContent('#status'),'Live')
	assert.deepEqual(await settings(),saved)
	await hit('#guide summary')
	console.log('PASS Mapping pause, resume and auto replay with controls, guide and view intact')
}

async function exercise(browser, mobile) {
	const page = await browser.newPage(mobile ? {viewport:{width:320,height:658},isMobile:true,hasTouch:true}
		: {viewport:{width:1280,height:800}})
	const hit = s => mobile ? page.tap(s) : page.click(s)
	const errors = []
	page.on('pageerror',error => errors.push(error.message))
	page.on('response',r => { if (r.status()>=400) errors.push(r.status()+' '+r.url()) })
	await page.goto(url+'#mapping')
	await page.waitForSelector('#robot[data-view]')
	if (mobile) await hit('#anime')
	await checkLoop(page, hit)
	const visible = () => page.locator('#modes button:visible').evaluateAll(nodes => nodes.map(n=>n.id))
	assert.equal(await page.locator('#modes button').count(),36)
	await hit('#foundations')
	await hit('#track')
	assert.equal(await page.textContent('#counter'),'02 / 12')
	assert.equal(await page.isVisible('#topics'),false)
	assert.deepEqual(await visible(),foundations)
	assert.equal(await page.locator('#modes button:visible').evaluateAll(nodes => new Set(nodes.map(n=>n.offsetTop)).size),4)
	for (const ids of [foundations.slice(6),maps]) {
		if (ids === maps) {
			await hit('#experiments')
			assert.equal(page.url(),url+'#mapping')
			await hit('#topics button:text-is("Maps")')
			assert.deepEqual(await visible(),maps)
			assert.equal(await page.textContent('#counter'),'19 / 24')
		}
		for (const id of ids) {
			await hit('#'+id)
			assert.equal(page.url(),url+'#'+id)
			assert.equal(await page.getAttribute('#'+id,'aria-pressed'),'true')
			await page.press('#range','Home')
			await page.press('#range1','End')
			if (await page.isVisible('#toggle')) await hit('#toggle')
			await hit('#action button')
			if (id==='costmap') {
				await page.waitForFunction(()=>document.querySelector('#readings').textContent.includes('No route'))
				await page.press('#range1','Home')
			}
			await page.waitForFunction(()=>document.querySelector('time').textContent>='00:00.3')
			assert.doesNotMatch(await page.innerText('#readings'),/NaN|Infinity|undefined/)
			await hit('#guide summary')
			assert.ok(await page.isVisible('#guide code'))
			assert.ok((await page.getAttribute('.sources a','href')).endsWith('/'+id+'.js'))
			const overflow = await page.evaluate(() => {
				const issues = [...document.querySelectorAll('button,label,.reading,code,#legend')]
					.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.innerText)
				if (document.documentElement.scrollWidth>innerWidth) issues.push('page')
				return issues
			})
			assert.deepEqual(overflow,[],id+' layout '+JSON.stringify(overflow))
			await hit('#guide summary')
			console.log('PASS',mobile?'Anime touch':'Natural desktop',id)
		}
	}
	assert.equal(await page.textContent('#counter'),'24 / 24')
	await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
	await page.context().setOffline(true)
	await page.reload()
	await page.waitForSelector('#robot[data-view]')
	assert.equal(await page.getAttribute('#closure','aria-pressed'),'true')
	await hit('#foundations')
	assert.deepEqual(await visible(),foundations)
	assert.deepEqual(errors,[])
	await page.close()
	console.log('PASS offline Maps and all 12 Foundations')
}
async function main() {
	const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
	try {
		await exercise(browser,false)
		await exercise(browser,true)
	} finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1})
