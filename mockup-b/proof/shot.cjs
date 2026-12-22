const { chromium } = require("playwright");(async()=>{
const b=await chromium.launch({channel:"chrome"}); const out="proof/08-screenshots/"
for(const [tag,w,h] of [["mobile-390",390,844],["desktop-1440",1440,900]]){
  const p=await b.newPage({viewport:{width:w,height:h}}); await p.goto("http://localhost:5182"); await p.waitForTimeout(1500)
  await p.screenshot({path:`${out}${tag}-home.png`,fullPage:true})
  for(const [lbl,f] of [["الأعراس","event"],["المصاريف","expenses"]]){ await p.getByRole("button",{name:lbl,exact:true}).locator("visible=true").first().click(); await p.waitForTimeout(300)
    if(f==="expenses") await p.locator("main button").first().click()
    await p.screenshot({path:`${out}${tag}-${f}.png`,fullPage:true}) }
}
await b.close()
})()
