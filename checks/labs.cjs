// Public UI only. Trigger each experiment's failure case and its recovery.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:8000/'
const ids = ['servo','kalman','calibrate','contact','planner','gait']
const errors = []

async function run(browser, mobile) {
	const page = await browser.newPage(mobile
		? { viewport:{width:320,height:658},isMobile:true,hasTouch:true }
		: { viewport:{width:1366,height:820} })
	const hit = selector => mobile ? page.tap(selector) : page.click(selector)
	const read = text => page.waitForFunction(t=>document.querySelector('#readings').textContent.includes(t),text)
	const range = (i,key) => page.locator(i ? '#range1' : '#range').press(key)
	const act = () => hit('#action .command')
	page.on('pageerror',e=>errors.push(e.message))
	page.on('response',res=>{ if (!res.ok() || !res.url().startsWith(url)) errors.push(res.status()+' '+res.url()) })
	await page.goto(url+'#servo')
	await page.waitForSelector('#robot[data-view]')
	assert.equal(await page.getAttribute('#servo','aria-pressed'),'true')
	assert.equal(await page.locator('#topics button[aria-pressed=true]').innerText(),'Core')
	await hit('#foundations')
	assert.equal(await page.getAttribute('#look','aria-pressed'),'true')
	await hit('#experiments')
	assert.equal(await page.locator('#modes button:visible').count(),6)
	if (mobile) await hit('#anime')
	await page.selectOption('#speed','4')
	const model = mobile ? 'anime' : 'natural'
	await page.waitForSelector('#robot[data-variant="'+model+'"]')
	for (const key of ids) {
		await hit('#'+key)
		assert.equal(page.url(),url+'#'+key)
		assert.equal(await page.getAttribute('#'+key,'aria-pressed'),'true')
		assert.equal(await page.locator('#parameter input').count(),2)
		await hit('#guide summary')
		assert.ok(await page.isVisible('#guide code'))
		assert.equal(await page.locator('#guide p').count(),3)
		const overflow = await page.evaluate(()=> {
			const issues = [...document.querySelectorAll('button, .reading, label, code, .transport, #legend')]
				.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText)
			if (document.documentElement.scrollWidth>innerWidth) issues.push('page width')
			return issues
		})
		assert.deepEqual(overflow,[],key+' overflow '+JSON.stringify(overflow))
		await hit('#guide summary')
		switch (key) {
			case 'servo':
				await act()
				await read('/ 18°')
				await hit('#toggle')
				await range(1,'Home')
				await read('Limited')
				await range(1,'End')
				await read('18.0° / 18°')
				break
			case 'kalman':
				await read('±')
				await page.selectOption('#speed','1')
				await act()
				await read('Blind')
				await page.selectOption('#speed','4')
				await page.waitForFunction(()=>!document.querySelector('#readings').textContent.includes('Blind'))
				break
			case 'calibrate':
				await range(0,'Home')
				await read('Rank deficient')
				await range(0,'End')
				await range(1,'Home')
				await act()
				await read('41 / 41')
				await read('510.0 / 313.0 px')
				break
			case 'contact':
				await range(0,'End')
				await read('3.00 / 1.00 N')
				await hit('#toggle')
				await read('1.00 / 1.00 N')
				await range(0,'Home')
				await read('Stroke limit')
				break
			case 'planner':
				await range(1,'End')
				await read('No route')
				await range(1,'Home')
				await read('128 cm')
				await act()
				await read('Arrived')
				break
			case 'gait':
				await range(0,'Home')
				await page.waitForFunction(()=>parseFloat(document.querySelector('.reading:last-child strong').textContent)<0)
				await hit('#restart')
				await read('Settled')
				assert.ok(parseFloat(await page.locator('.reading:last-child strong').textContent())>0)
		}
		assert.doesNotMatch(await page.innerText('#readings'), /NaN|undefined|Infinity/)
		console.log('PASS',model,key)
	}
	await hit('#foundations')
	await hit('#experiments')
	assert.equal(await page.getAttribute('#gait','aria-pressed'),'true')
	await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
	await page.context().setOffline(true)
	await page.reload()
	await page.waitForSelector('#robot[data-view]')
	assert.equal(await page.getAttribute('#gait','aria-pressed'),'true')
	await hit('#planner')
	await read('Moving')
	console.log('PASS',model,'selection, links and offline labs')
	await page.close()
}
async function main() {
	const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
	try {
		await run(browser,false)
		await run(browser,true)
		assert.deepEqual(errors,[])
	} finally { await browser.close() }
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
