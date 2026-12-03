const {chromium}=require(process.env.STARTWORK_NODE_MODULES+'/playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env['ProgramFiles(x86)']+'/Microsoft/Edge/Application/msedge.exe',headless:true});try{
const ctx=await b.newContext(),page=await ctx.newPage(),base='http://127.0.0.1:8001';
async function api(path,data){const r=await ctx.request.post(base+'/api'+path,{headers:{'X-StartWork':'1'},data});assert(r.ok(),await r.text());return r.json();}
await api('/auth/register',{login:'layout_'+Date.now(),password:'test1234',role:'mentor',name:'Проверка'});
const course=await api('/courses',{title:'Проверка прогресса'});
for(const width of [1440,390]){
 await page.setViewportSize({width,height:1050});await page.goto(base+'/#/course/'+course.id+'/source');await page.getByRole('heading',{name:'Из чего соберём курс?'}).waitFor();
 const result=await page.evaluate(async()=>{
  const job={id:'layout-check',status:'generating',done:0,total:2,created:new Date(Date.now()-30000).toISOString(),message:'Модель изучает материал и готовит темы и задания. Часть 1 из 2.'};
  showJob(job);await new Promise(r=>setTimeout(r,800));
  const panel=document.querySelector('.generation-panel'),spinner=panel.querySelector('.spinner'),progress=panel.querySelector('progress');
  const before=panel.getBoundingClientRect();
  window.scrollTo(0,200);const scroll=window.scrollY;
  for(let i=0;i<5;i++){showJob({...job,done:i%2});await new Promise(r=>setTimeout(r,50));}
  const same=panel===document.querySelector('.generation-panel')&&spinner===panel.querySelector('.spinner')&&progress===panel.querySelector('progress');
  const after=panel.getBoundingClientRect(),afterScroll=window.scrollY;
  showJob({...job,status:'error',done:1,message:'Модель вернула некорректные задания. Повторите подготовку или отредактируйте курс вручную.'});
  const errorHeight=panel.getBoundingClientRect().height;
  return {same,beforeHeight:before.height,afterHeight:after.height,errorHeight,scroll,afterScroll,animation:getComputedStyle(panel).animationName,progress:progress.value};
 });
 assert(result.same,'progress nodes must persist');assert.equal(result.animation,'none');assert.equal(result.beforeHeight,result.afterHeight);assert.equal(result.scroll,result.afterScroll);assert.equal(result.beforeHeight,result.errorHeight,'status changes must preserve panel height');assert.equal(result.progress,1);console.log(width,result);
 await page.screenshot({path:'test-results/stable-generation-'+width+'.png'});
}
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
