'use strict';
/* ---------- Grading rules: change thresholds only here ---------- */
function getGrade(pct){
  const scale=[[90,'A+'],[80,'A'],[70,'B+'],[60,'B'],[50,'C'],[40,'D'],[0,'F']];
  return scale.find(([min])=>pct>=min)[1];
}

/* ---------- Data layer: swap these bodies for fetch() calls to Spring Boot ---------- */
const KEY='grademate-demo';
const demo={profile:{name:'Student'},history:[],done:{},subjects:[
 {name:'Data Structures',code:'CS201',max:100,obt:82,pass:40},
 {name:'Mathematics',code:'MA201',max:100,obt:54,pass:40},
 {name:'Database Systems',code:'CS202',max:100,obt:91,pass:40},
 {name:'Operating Systems',code:'CS203',max:100,obt:68,pass:40}]};
const api={
  async load(){try{return JSON.parse(localStorage.getItem(KEY))||demo}catch{return demo}}, // GET /api/student
  async save(data){try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}}            // PUT /api/student
};

let S, editing=-1, charts=[];
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const card=(title,body)=>`<div class="card"><h3>${title}</h3>${body}</div>`;
const list=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;

/* ---------- Analysis ---------- */
function analyze(){
  const rows=S.subjects.map(s=>{const pct=s.obt/s.max*100;return{...s,pct,grade:getGrade(pct),ok:s.obt>=s.pass}});
  if(!rows.length)return null;
  const total=rows.reduce((a,r)=>a+r.obt,0), max=rows.reduce((a,r)=>a+r.max,0);
  const pct=total/max*100, avg=rows.reduce((a,r)=>a+r.pct,0)/rows.length;
  const sd=Math.sqrt(rows.reduce((a,r)=>a+(r.pct-avg)**2,0)/rows.length);
  const sorted=[...rows].sort((a,b)=>b.pct-a.pct);
  const failed=rows.filter(r=>!r.ok);
  return{rows,total,max,pct,avg,sd,failed,best:sorted[0],worst:sorted.at(-1),
    grade:getGrade(pct),
    strong:rows.filter(r=>r.pct>=75),
    weak:sorted.filter(r=>r.pct<60||!r.ok).reverse(),
    status:failed.length?'Needs attention':pct>=75?'Excellent':pct>=60?'Good':'Developing',
    consistency:sd<8?'Very consistent':sd<15?'Fairly consistent':'Uneven'};
}
const names=a=>a.map(r=>esc(r.name)).join(', ')||'none yet';
const summary=a=>`You scored ${a.pct.toFixed(1)}% (${a.grade}). ${esc(a.best.name)} is your strongest subject and ${esc(a.worst.name)} has the most room to grow. Performance is ${a.consistency.toLowerCase()}.`;
function plan(a){
  const [x,y=x]=[...a.rows].sort((p,q)=>p.pct-q.pct);
  return [`Mon and Tue: revise the ${x.name} topics where you lost marks`,
    `Wed: solve practice questions in ${x.name}`,
    `Thu: review weak areas in ${y.name}`,
    `Fri: explain one ${y.name} concept aloud without notes`,
    `Sat: take a timed mock test on ${x.name}`,
    `Sun: check mistakes and revisit ${a.best.name} briefly`];
}
const table=a=>`<table><tr><th>Subject</th><th>Code</th><th>Marks</th><th>%</th><th>Grade</th><th>Result</th></tr>${a.rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.code)}</td><td>${r.obt}/${r.max}</td><td>${r.pct.toFixed(1)}</td><td>${r.grade}</td><td>${r.ok?'Pass':'Fail'}</td></tr>`).join('')}</table>`;
const stats=o=>`<div class="stats">${Object.entries(o).map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>`;
const chartBox=(id,title)=>card(title,`<div style="height:250px"><canvas id="${id}"></canvas></div>`);
function draw(id,type,labels,data){
  if(!window.Chart||!$('#'+id))return;
  charts.push(new Chart($('#'+id),{type,data:{labels,datasets:[{label:'%',data,backgroundColor:type==='bar'?'#6d3be8':['#5b2bd9','#2563eb','#3730a3','#8b5cf6','#60a5fa','#c4b5fd','#e11d65']}]},options:{maintainAspectRatio:false,plugins:{legend:{display:type!=='bar'}},scales:type==='bar'?{y:{min:0,max:100}}:{}}}));
}

/* ---------- Pages ---------- */
const pages={
 dashboard:['fa-house','Dashboard',a=>{
  const p=S.profile;
  return `<div class="hero"><div><h2>Welcome, ${esc(p.name)}</h2><div>${esc([p.department,p.semester&&'Semester '+p.semester,p.college].filter(Boolean).join(', ')||'Complete your profile to personalise this page')}</div></div>${a?`<div><strong>${a.grade}</strong><div>${a.status}</div></div>`:''}</div>`+
  (a?card('Your result',stats({Subjects:a.rows.length,'Total marks':`${a.total}/${a.max}`,Percentage:a.pct.toFixed(1)+'%'}))+
  `<div class="grid">${chartBox('c1','Subject performance')}${card('Insights (rule-based)',`<p>${summary(a)}</p><div class="actions"><a class="btn" href="#calculator">Enter marks</a><a class="btn" href="#recommendations">View study plan</a></div>`)}</div>`:card('No marks yet','<a class="btn" href="#calculator">Add your first subject</a>'))+
  card('Recent results',S.history.length?list(S.history.map(h=>`${h.date}: ${h.pct}% (${h.grade})`)):'Save a result from the calculator to see it here.');
 }],
 profile:['fa-user','Student profile',()=>{
  const f={name:'Full name',roll:'Roll number',email:'Email',college:'College',department:'Department',year:'Academic year',semester:'Semester',class:'Class'};
  return `<h2>Student profile</h2><form class="card" id="pf"><div class="fields">${Object.entries(f).map(([k,l])=>`<label>${l}<input name="${k}" required ${k==='email'?'type="email"':k==='semester'?'type="number" min="1" max="8"':''} value="${esc(S.profile[k])}"></label>`).join('')}</div><div class="actions"><button>Save profile</button></div><div class="err" id="msg"></div></form>`;
 }],
 calculator:['fa-calculator','Grade calculator',a=>{
  const s=S.subjects[editing]||{};
  const f=[['name','Subject name'],['code','Subject code'],['max','Maximum marks'],['obt','Obtained marks'],['pass','Passing marks']];
  return `<h2>Grade calculator</h2><form class="card" id="sf" novalidate><div class="fields">${f.map(([k,l],i)=>`<label>${l}<input name="${k}" ${i>1?'type="number" step="any" min="0"':''} value="${esc(s[k])}"></label>`).join('')}</div><div class="actions"><button>${editing<0?'Add subject':'Save changes'}</button></div><div class="err" id="msg"></div></form>`+
  (a?card('Subjects',`<table><tr><th>Subject</th><th>Marks</th><th>Grade</th><th>Result</th><th></th></tr>${a.rows.map((r,i)=>`<tr><td>${esc(r.name)}</td><td>${r.obt}/${r.max}</td><td>${r.grade}</td><td>${r.ok?'Pass':'Fail'}</td><td><button class="ghost" data-edit="${i}">Edit</button> <button class="ghost" data-del="${i}">Remove</button></td></tr>`).join('')}</table>`)+
  card('Overall',stats({Total:`${a.total}/${a.max}`,Percentage:a.pct.toFixed(1)+'%','Average per subject':a.avg.toFixed(1)+'%',Grade:a.grade,Result:a.failed.length?'Fail':'Pass'})+'<div class="actions"><button id="snap">Save result</button></div>'):'');
 }],
 analyzer:['fa-chart-line','Performance analyzer',a=>a?`<h2>Performance analyzer</h2><p class="sub">These insights come from JavaScript rules, not a live AI model.</p>${card('Summary',`<p>${summary(a)}</p>`+stats({Indicator:a.status,Strongest:esc(a.best.name),Consistency:a.consistency,'Spread (std. dev.)':a.sd.toFixed(1)}))}<div class="grid">${chartBox('c1','Subject marks')}${chartBox('c2','Grade distribution')}</div><div class="grid">${card('Strengths (75% and above)',names(a.strong))}${card('Needs improvement (below 60% or failed)',names(a.weak))}</div>`:''],
 recommendations:['fa-lightbulb','Study plan',a=>a?`<h2>Study recommendations</h2><p class="sub">Updates whenever your marks change. Rule-based.</p>${card('Focus subjects',list([...a.rows].sort((x,y)=>x.pct-y.pct).slice(0,3).map(r=>`<b>${esc(r.name)}</b> (${r.pct.toFixed(0)}%): ${r.pct<60?'relearn core concepts, then do daily practice questions':r.pct<75?'revise the questions you lost marks on and solve past papers':'keep it fresh with one timed test a week'}`)))}${card('This week',plan(a).map((t,i)=>`<div><label><input type="checkbox" style="width:auto" data-task="${i}" ${S.done[t]?'checked':''}> ${esc(t)}</label></div>`).join('')+`<p><b>${plan(a).filter(t=>S.done[t]).length} of 6 done</b></p>`)}`:''],
 report:['fa-file-lines','Result report',a=>a?`<h2>Academic result report</h2><p class="sub">${esc(S.profile.name)} ${esc(S.profile.roll)}</p>${card('Marks',table(a))}${card('Outcome',stats({Total:`${a.total}/${a.max}`,Percentage:a.pct.toFixed(1)+'%',Grade:a.grade,Result:a.failed.length?'Fail':'Pass'}))}<div class="actions"><button onclick="print()">Print or save as PDF</button></div>`:'']
};

function render(){
  const id=pages[location.hash.slice(1)]?location.hash.slice(1):'dashboard', a=analyze();
  charts.forEach(c=>c.destroy());charts=[];
  $('#nav').innerHTML=Object.entries(pages).map(([k,[icon,label]])=>`<a href="#${k}" class="${k===id?'on':''}"><i class="fa-solid ${icon}"></i>${label}</a>`).join('');
  $('#view').innerHTML=pages[id][2](a)||card('No marks yet','<a class="btn" href="#calculator">Add your first subject</a>');
  if(a){
    draw('c1','bar',a.rows.map(r=>r.name),a.rows.map(r=>+r.pct.toFixed(1)));
    const count={};a.rows.forEach(r=>count[r.grade]=(count[r.grade]||0)+1);
    draw('c2','doughnut',Object.keys(count),Object.values(count));
  }
}
const commit=async()=>{await api.save(S);render()};

/* ---------- Events ---------- */
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));
  if(e.target.id==='pf'){S.profile=d;await api.save(S);$('#msg').textContent='Profile saved.';return}
  if(e.target.id==='sf'){
    const max=Number(d.max),obt=Number(d.obt),pass=Number(d.pass);
    const error=Object.values(d).some(v=>!v.trim())?'Fill in all five fields.':
      max<=0?'Maximum marks must be above 0.':obt<0||pass<0?'Marks cannot be negative.':
      obt>max?'Obtained marks cannot exceed maximum marks.':pass>max?'Passing marks cannot exceed maximum marks.':'';
    if(error){$('#msg').textContent=error;return}
    const row={name:d.name.trim(),code:d.code.trim(),max,obt,pass};
    editing<0?S.subjects.push(row):S.subjects[editing]=row;
    editing=-1;commit();
  }
  if(e.target.id==='ask')send($('#q').value);
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a');if(!b)return;
  if(b.closest('#nav'))$('#side').classList.remove('open');
  if(b.id==='menu')$('#side').classList.toggle('open');
  if(b.id==='fab')$('#chat').hidden=!$('#chat').hidden;
  if(b.dataset.edit){editing=+b.dataset.edit;render()}
  if(b.dataset.del){S.subjects.splice(+b.dataset.del,1);editing=-1;commit()}
  if(b.id==='snap'){const a=analyze();S.history=[{date:new Date().toLocaleDateString(),pct:a.pct.toFixed(1),grade:a.grade},...S.history].slice(0,5);commit()}
  if(b.dataset.ask)send(b.dataset.ask);
});
document.addEventListener('change',e=>{if(e.target.dataset.task){S.done[plan(analyze())[e.target.dataset.task]]=e.target.checked;commit()}});

/* ---------- Chatbot: replace reply() with a call to your backend AI endpoint ---------- */
async function reply(q){
  const a=analyze();if(!a)return'Add your marks in the Grade calculator first.';
  const t=q.toLowerCase();
  if(/plan|week|schedule/.test(t))return plan(a).join('\n');
  if(/strength|strong|best/.test(t))return`Your best subject is ${a.best.name} (${a.best.pct.toFixed(0)}%).`;
  if(/which|weak|subject/.test(t))return`Start with ${a.worst.name} (${a.worst.pct.toFixed(0)}%).`;
  if(/explain|grade/.test(t))return a.rows.map(r=>`${r.name}: ${r.pct.toFixed(0)}% = ${r.grade}`).join('\n');
  if(/improve|better/.test(t))return`Focus on ${a.worst.name}: list the questions you lost marks on, practise similar ones, then take a timed test.`;
  if(/analy|performance|result/.test(t))return`Overall ${a.pct.toFixed(1)}% (${a.grade}), ${a.consistency.toLowerCase()}. Best: ${a.best.name}. Weakest: ${a.worst.name}.`;
  return'I can analyse your performance, explain grades, find weak subjects or make a weekly plan.';
}
function say(text,me){const d=document.createElement('div');d.className='msg'+(me?' me':'');d.textContent=text;$('#log').append(d);$('#log').scrollTop=1e9;return d}
function send(q){
  if(!q.trim())return;
  say(q,true);$('#q').value='';
  const wait=say('Typing…');
  setTimeout(async()=>{wait.textContent=await reply(q);$('#log').scrollTop=1e9},600);
}
$('#chips').innerHTML=['Analyze my academic performance.','Which subject should I improve?','Explain my grades.','Give me a weekly study plan.','What are my academic strengths?','How can I improve my results?'].map(q=>`<button type="button" class="ghost" data-ask="${q}">${q}</button>`).join('');
addEventListener('hashchange',()=>{editing=-1;render()});
api.load().then(d=>{S=structuredClone(d);render()});
