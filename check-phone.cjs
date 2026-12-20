const {chromium,devices}=require("playwright-core");
(async()=>{const b=await chromium.launch({channel:"msedge"});try{
for(let fallback of [false,true]){
let p=await b.newPage({...devices["iPhone 13"],viewport:{width:fallback?320:390,height:844}})
p.setDefaultTimeout(14000)
p.on('pageerror',e=>console.log("ERR",e.message))
p.on('response',r=>{if(r.url().includes("prices.json"))console.log("price",r.status(),r.url())})
if(fallback)await p.route('https://raw.githubusercontent.com/**',r=>r.abort())
const r=await p.goto('https://rrasa-pangan-ai.vercel.app/',{timeout:35000})
console.log(r.status(),p.url(),await p.innerText(".price"),await p.innerText(".dateline"))
await p.locator('.tabs button').last().tap();await p.locator('.item').nth(1).tap();await p.locator('select').first().selectOption({label:'Jawa Timur'})
for(let j=0;j<4;j++){await p.locator('nav button').nth(j).tap();await p.waitForTimeout(300);console.log(await p.innerText("h1"),await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,Array.from(document.images).filter(x=>!x.naturalWidth).length]))
if(j===0&&!fallback)await p.screenshot({path:'../Pangan-AI-HP.png'})
if(j===1)await p.locator('.rank button').first().tap()
if(j===2)await p.locator('.qty button').nth(1).tap()
if(j===3)await p.getByText("Lihat residual").tap()
}
await p.close()
}}finally{await b.close()}})()
