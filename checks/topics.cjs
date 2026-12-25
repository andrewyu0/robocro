const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:8000/'
const errors = []
const topics = {
	Motion:['trajectory','jacobian','resonance','gearing','grip','recovery'],
	Autonomy:['stereo','imu','odometry','localize','mapping','pursuit']
}

async function exercise(browser, mobile) {
	const page = await browser.newPage(mobile ? {viewport:{width:320,height:658},hasTouch:true,isMobile:true}
		: {viewport:{width:1280,height:800}})
	const hit = s => mobile ? page.tap(s) : page.click(s)
	page.on('pageerror',e => errors.push(e.message))
	page.on('response',r => { if (r.status()>=400) errors.push(r.status()+' '+r.url()) })
	await page.goto(url+'#recovery')
	await page.waitForSelector('#robot[data-view]')
	assert.equal(await page.getAttribute('#recovery','aria-pressed'),'true')
	if (mobile) await hit('#anime')
	await page.selectOption('#speed','4')
	for (const [topic,ids] of Object.entries(topics)) {
		await hit('#topics button:text-is("'+topic+'")')
		assert.deepEqual(await page.locator('#modes button:visible').evaluateAll(nodes=>nodes.map(b=>b.id)),ids)
		for (const id of ids) {
			await hit('#'+id)
			assert.equal(page.url(),url+'#'+id)
			const params = page.locator('#parameter input')
			assert.equal(await params.count(),2)
			await params.first().press('Home')
			await params.last().press('End')
			if (await page.locator('#toggle').count()) await hit('#toggle')
			await hit('#action button')
			// Short trials now hold the clock at the last sample (0.46 s for Trajectory).
			await page.waitForFunction(()=>document.querySelector('time').textContent>='00:00.3')
			assert.doesNotMatch(await page.innerText('#readings'),/NaN|Infinity|undefined/)
			await hit('#guide summary')
			assert.ok(await page.isVisible('#guide code'))
			assert.ok((await page.getAttribute('.sources a','href')).endsWith('/'+id+'.js'))
			const issues=await page.evaluate(()=>{
				const out=[...document.querySelectorAll('button, label, .reading, code, #legend')]
					.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.innerText)
				if(document.documentElement.scrollWidth>innerWidth) out.push('page')
				if(document.querySelector('#robot').clientHeight<230) out.push('canvas collapsed')
				return out
			})
			assert.deepEqual(issues,[],id+' layout '+JSON.stringify(issues))
			await hit('#guide summary')
			console.log('PASS',mobile?'Anime touch':'Natural desktop',id)
		}
	}
	await hit('#topics button:text-is("Motion")')
	assert.equal(page.url(),url+'#recovery')
	await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
	await page.context().setOffline(true)
	await page.reload()
	await page.waitForSelector('#robot[data-view]')
	assert.equal(await page.getAttribute('#recovery','aria-pressed'),'true')
	await hit('#topics button:text-is("Autonomy")')
	await hit('#mapping')
	await page.waitForFunction(()=>document.querySelector('#readings').textContent.includes('Known area'))
	await page.close()
	console.log('PASS topic recall and offline reload')
}
async function main(){
	const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
	try {
		await exercise(browser,false)
		await exercise(browser,true)
		assert.deepEqual(errors,[])
	} finally { await browser.close() }
}
main().catch(e=>{console.error(e,errors);process.exitCode=1})
