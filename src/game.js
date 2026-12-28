{
/* This one page is both versions. The website loads net.js first, which sets ClatterNet; inside Claude it is absent. */
const WEB=!!window.ClatterNet;
/* ---------- basics ---------- */
const app=document.getElementById('app'),say=document.getElementById('say');
const $=(s,r=app)=>r.querySelector(s),$$=(s,r=app)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const box=(st)=>({get(k,d){try{return JSON.parse(st().getItem('clatter.'+k))??d}catch{return d}},set(k,v){try{st().setItem('clatter.'+k,JSON.stringify(v))}catch{}}});
const store=box(()=>localStorage),tab=box(()=>sessionStorage);
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const DEF={n:8,secs:120,mix:'all',tricky:false,same:'cancel',special:true,alli:true,plate:true,rush:false,match:'open'};
let cfg={...DEF,...store.get('cfg',{})},muted=store.get('mute',false);
const PTS=10,SHARE=5,ALLI=5,PLATE=10,MAXLEN=40;
const RUDE=/fuck|shit|cunt|nigg|\bfag|kike|\bspic\b|wetback|\brape|slut|whore|twat|gook|\bcoon\b|bitch|retard|\bcock\b|\btits?\b|\bcum\b|\bchink/i;

/* ---------- the deal: a letter, categories, and which one is the special ---------- */
const EASY=[...'ABCDEFGHIJKLMNOPRSTW'],TRICKY=[...'QUVXYZ'];
function rng(str){let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* letters and categories this phone has dealt lately come up last */
const fresh=(k,list,n,keep)=>{const old=store.get(k,[]),a=shuffle(list),out=[...a.filter(x=>!old.includes(x)),...a.filter(x=>old.includes(x)).sort((x,y)=>old.indexOf(x)-old.indexOf(y))].slice(0,n);store.set(k,[...old.filter(x=>!out.includes(x)),...out].slice(-keep));return out};
const deal=c=>({l:fresh('letters',c.tricky?[...EASY,...TRICKY]:EASY,1,12)[0],cats:shuffle(fresh('cats',c.mix==='every'?EVERY:c.mix==='silly'?SILLY:[...EVERY,...SILLY],c.n,c.mix==='silly'?30:110)),hot:c.special?Math.random()*c.n|0:-1});
const dailyDeal=day=>{const r=rng('clatter-'+day),a=shuffle(EVERY,r).slice(0,6),b=shuffle(SILLY,r).slice(0,2);return{l:EASY[r()*EASY.length|0],cats:shuffle([...a,...b],r),hot:r()*8|0}};
const catName=q=>q.replace(/^\*/,'');
const okDeal=d=>d&&/^[A-Z]$/.test(d.l)&&Array.isArray(d.cats)&&d.cats.length>0&&d.cats.length<=12&&d.cats.every(q=>typeof q==='string');

/* ---------- scoring ---------- */
const wordsOf=t=>{let w=String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’.]/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean);if(w.length>1&&/^(the|a|an)$/.test(w[0]))w=w.slice(1);return w};
/* two spellings of one answer: doubled letters and a final s don't matter */
const keyOf=w=>{const k=w.join('').replace(/(.)\1+/g,'$1');return k.length>3?k.replace(/s$/,''):k};
const fits=(w,l,person)=>w.length>0&&(person?w.some(x=>x[0]===l):w[0][0]===l);
/* players: [{id,name,a:[answers],out:bits of answers thrown out}] -> rows, best first, each with one cell per category */
function judge(d,players,c){const l=d.l.toLowerCase(),rows=players.map(p=>{const used=new Set();return{id:p.id,name:p.name,extra:[],cells:d.cats.map((q,i)=>{const t=String(p.a?.[i]??'').trim().slice(0,MAXLEN),w=wordsOf(t),k=keyOf(w);let st='ok';
  if(!t)st='none';else if(!fits(w,l,q[0]==='*'))st='letter';else if(p.out>>i&1)st='out';else if(used.has(k))st='twice';else used.add(k);return{t,w,k,st,pts:0}})}});
 d.cats.forEach((_,i)=>{const n={};for(const r of rows){const x=r.cells[i];if(x.st==='ok')n[x.k]=(n[x.k]||0)+1}
  for(const r of rows){const x=r.cells[i];if(x.st!=='ok')continue;if(n[x.k]>1){x.st='same';x.pts=c.same==='half'?SHARE:0}else{x.more=c.alli?Math.min(2,new Set(x.w.filter(w=>w[0]===l)).size-1):0;x.pts=PTS+ALLI*x.more}if(i===d.hot)x.pts*=2}});
 for(const r of rows){if(c.plate&&r.cells.every(x=>x.st==='ok'||x.st==='same'))r.extra.push(['Clean plate',PLATE]);r.pts=r.cells.reduce((s,x)=>s+x.pts,0)+r.extra.reduce((s,x)=>s+x[1],0);r.ok=r.cells.filter(x=>x.st==='ok').length;r.dup=r.cells.filter(x=>x.st==='same').length}
 return rows.sort((a,b)=>b.pts-a.pts)}
const TIMES=[60,90,120,180],SIZES=[5,8,12];
const MATCH={open:'No set end. Play as many rounds as you like, with a running total.',b3:'The first to win 2 rounds takes the match. Tied rounds don’t count.',b5:'The first to win 3 rounds takes the match. Tied rounds don’t count.',t3:'Most points after 3 rounds wins. A tie goes to an extra round.',t5:'Most points after 5 rounds wins. A tie goes to an extra round.'};
const score=(o,names)=>Object.keys(names).map(id=>[names[id],o[id]||0]).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', ');
function standing(m,wins,tot,n,names){if(!m||m==='open')return'';const left=m[1]-n;return m[0]==='b'?`Match so far: ${score(wins,names)}.`:left>0?`${plural(left,'round')} to go.`:'Tied, so play an extra round.'}
function matchWinner(m,wins,tot,n){if(!m||m==='open')return null;if(m[0]==='b')return Object.keys(wins).find(k=>wins[k]>m[1]/2)||null;if(n<+m[1])return null;const e=Object.entries(tot).sort((a,b)=>b[1]-a[1]);return e.length<2||e[0][1]===e[1][1]?null:e[0][0]}
const final=(m,wins,tot,names)=>m[0]==='b'?`Rounds won: ${score(wins,names)}.`:`Final total: ${score(tot,names)}.`;
const addWin=(wins,rows)=>{const o={...wins},w=rows.filter(r=>r.pts===rows[0].pts);if(rows.length>1&&w.length===1)o[w[0].id]=(o[w[0].id]||0)+1;return o};
const roundTitle=(rows,n)=>{const w=rows.filter(r=>r.pts===rows[0]?.pts);return w.length===1?`${w[0].name} takes round ${n}`:`Round ${n} is a tie`};

/* ---------- sound ---------- */
let ac;const wake=()=>{try{ac??=new(window.AudioContext||webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}};
addEventListener('pointerdown',wake);
function beep(f,d=.08,t='triangle',v=.12,at=0){if(muted||!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+at;o.type=t;o.frequency.value=f;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d)}
const snd={spin:()=>beep(700+Math.random()*900,.04,'square',.03),land:()=>[0,1,2].forEach(i=>beep([1568,2093,2637][i],.3,'triangle',.12,i*.05)),tick:()=>beep(880,.05,'square',.04),end:()=>[0,1].forEach(i=>beep(2093,.5,'triangle',.14,i*.22))};

/* ---------- drawing helpers ---------- */
const plateIn=l=>`<ellipse cx="103" cy="110" rx="93" ry="90" fill="#0004"/><circle cx="100" cy="100" r="92" fill="#fffdf5"/><path d="M100 8a92 92 0 0 1 0 184a100 100 0 0 0 0-184" fill="#e9ddca"/><circle cx="100" cy="100" r="80" fill="none" stroke="#9fe3d2" stroke-width="7"/><circle cx="100" cy="100" r="61" fill="#f3e9d8"/><circle cx="102" cy="102.500" r="58" fill="#fffdf5"/><text class="lt" x="100" y="133" text-anchor="middle" font-size="94" fill="#c92a1b">${esc(l)}</text>`;
const plate=l=>`<svg class="plate" viewBox="0 0 200 204" role="img" aria-label="Letter ${esc(l)}">${plateIn(l)}</svg>`;
const SCENE=`<svg class="scene" viewBox="0 0 400 430" role="img" aria-label="A plate with the letter B between a fork and a knife, over an order ticket with three answers starting with B">
<g transform="translate(76 0) scale(1.24)">${plateIn('B')}</g>
<g fill="#d9dfe0"><path d="M22 34q-3 48 6 60q6 8 6 16l-3 118a9 9 0 0 0 18 0l-3-118q0-8 6-16q9-12 6-60h-6v44h-5V34h-6v44h-5V34h-6v44h-5V34z"/><path d="M352 30q30 8 30 74v28q0 10-10 10h-4l3 86a9 9 0 0 1-19 0z"/></g><path d="M43 110l3 118a9 9 0 0 1-5 8zM368 142h4q10 0 10-10v-28q0-40-12-60q6 40 1 88z" fill="#a9b4b6"/>
<g transform="rotate(-3 200 330)"><path d="M54 240h292v176l-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-4-3z" fill="#0003" transform="translate(5 6)"/><path d="M54 240h292v176l-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-12-9-12 9-4-3z" fill="#fffdf5"/>
<g font-size="15" fill="#6d5247">${[['A pizza topping','Bacon bits','+15'],['Something that floats','Boat','same'],['A name for a mean goose','Big Bad Barbara','+20']].map(([q,a,n],i)=>`<g transform="translate(74 ${268+i*48})"><text style="font-family:Figtree,sans-serif;font-weight:600">${q}</text><text class="hand" y="23" font-size="24" fill="#2a1712"${n==='same'?' text-decoration="line-through" opacity=".6"':''}>${a}</text><text x="252" y="20" text-anchor="end" font-size="${n==='same'?17:22}" fill="${n==='same'?'#6d5247':'#0b6b57'}">${n}</text></g>`).join('')}</g></g></svg>`;
const seg=(k,label,list,v)=>`<fieldset class="opt"><legend>${label}</legend><div class="seg">${list.map(([x,t])=>`<button id="o-${k}-${x}" data-set="${k}" data-v='${JSON.stringify(x)}' aria-pressed="${x===v}">${t}</button>`).join('')}</div></fieldset>`;
const check=(k,on,t,about,b='')=>`<button class="check" id="o-${k}" role="checkbox" data-set="${k}" data-v="${!on}" aria-checked="${!!on}"><i></i><span>${t}<small>${about}</small></span>${b?`<b>${b}</b>`:''}</button>`;
const options=(c,multi,live)=>`<div class="opts">${seg('n','Categories per round',SIZES.map(n=>[n,n]),c.n)}${seg('secs','Seconds per round',TIMES.map(t=>[t,t]),c.secs)}${seg('mix','Kind of categories',[['every','Everyday'],['silly','Silly'],['all','Both']],c.mix)}
 ${multi?seg('same','When two of you write the same answer',[['cancel','It cancels out'],['half',`${SHARE} points each`]],c.same):''}
 <fieldset class="opt"><legend>Extras, in any mix</legend>${check('special',c.special,'Today’s special','One category each round scores double.','×2')}${check('alli',c.alli,'Extra helping','Each extra word that starts with the letter scores more, up to two. Big Blue Bus is 20.','+'+ALLI)}${check('plate',c.plate,'Clean plate','A bonus for an answer that stands in every category.','+'+PLATE)}${check('tricky',c.tricky,'Tricky letters','Adds Q, U, V, X, Y and Z.')}${live?check('rush',c.rush,'Order up','Once someone fills every category and taps Done, everyone else has 10 seconds.'):''}</fieldset>
 ${multi?seg('match','Match length',[['open','No limit'],['b3','Best of 3'],['b5','Best of 5'],['t3','Total of 3'],['t5','Total of 5']],c.match)+`<p class="soft">${MATCH[c.match]||MATCH.open}</p>`:''}</div>`;
const cfgText=c=>`${+c.n} categories, ${+c.secs} seconds. ${c.same==='half'?`Matching answers score ${SHARE} each.`:'Matching answers cancel out.'}${c.special?' One category scores double.':''}${c.alli?` Extra words with the letter are +${ALLI}.`:''}${c.plate?` An answer that stands in every category is +${PLATE}.`:''}${c.rush?' When someone finishes, everyone else gets 10 seconds.':''} ${MATCH[c.match]||''}`;
const wireOpts=redraw=>$$('[data-set]').forEach(b=>b.onclick=()=>{cfg={...cfg,[b.dataset.set]:JSON.parse(b.dataset.v)};store.set('cfg',cfg);redraw()});
const top=(t='')=>`<div class="top"><button class="btn" id="back">Leave</button><span class="sp"></span><span class="soft">${t}</span><button class="btn" id="mute" aria-pressed="${muted}">Sound ${muted?'off':'on'}</button></div>`;
function wireTop(back){$('#back').onclick=back;$('#mute').onclick=e=>{muted=!muted;store.set('mute',muted);e.target.textContent='Sound '+(muted?'off':'on');e.target.setAttribute('aria-pressed',muted)}}
let screen='';
/* redrawing the same screen keeps the scroll position, the focused control and what was typed */
function show(name,html){const same=screen===name,y=scrollY,f=same&&document.activeElement?.id,vals=same?$$('input[id],textarea[id]').map(e=>[e.id,e.value]):[];screen=name;app.innerHTML=html;for(const[id,v]of vals){const e=document.getElementById(id);if(e&&!e.dataset.own)e.value=v}scrollTo(0,same?y:0);if(f)document.getElementById(f)?.focus({preventScroll:true})}
const dayOf=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
const today=()=>dayOf(new Date());

/* one block per category: everyone's answer, what it scored, and in review a button to throw it out */
const WHY={letter:l=>`Doesn’t start with ${l}`,out:()=>'Thrown out',twice:()=>'Already used this round',same:(l,c)=>c.same==='half'?'Same answer, shared':'Same answer, canceled'};
function sheet(d,rows,c,btn,named=rows.length>1){const by=rows.slice().sort((a,b)=>a.id<b.id?-1:1);
 return`<div class="tick">${d.cats.map((q,i)=>`<section class="blk"><h3>${esc(catName(q))}${i===d.hot?'<em>Special ×2</em>':''}</h3>${by.map(r=>{const x=r.cells[i],note=x.st==='ok'?x.more?`+${ALLI*x.more} for extra ${d.l} words`:'':WHY[x.st]?.(d.l,c)||'';
  if(x.st==='none')return`<div class="a no"><div><small>${named?esc(r.name)+': no answer':'No answer'}</small></div><span class="n">0</span></div>`;
  const b=btn&&x.st!=='letter'?btn(r,i,x):null;return`<div class="a${x.pts?'':' no'}"><div><span class="t">${esc(x.t)}</span><small>${[named?esc(r.name):'',note,b?.note].filter(Boolean).join('. ')}</small></div><span class="n">${x.pts}</span>${b?.html||''}</div>`}).join('')}</section>`).join('')}</div>`}
const plateRow=d=>`<div class="hud"><div>${plate(d.l)}</div><div><span class="soft">The letter was</span><b>${d.l}</b></div><div></div></div>`;

/* ---------- home ---------- */
let G=null; /* the game on this phone; kept for the tab, so that a reload picks it up again */
const keepG=()=>tab.set('G',G?{G,screen,end:P?.end||0}:null);
function home(){G=null;P=null;keepG();LV.leave();
 show('home',`<div class="top"><span class="sp"></span><claude-people></claude-people><claude-share></claude-share></div>
 <div class="home"><div>${SCENE}</div><div class="side"><h1>Clatter</h1><p>One letter lands on the plate. Write something that starts with it for every category on the ticket, before time runs out. If someone else wrote the same thing, neither of you gets it.</p>
 <div class="modes"><button class="mode hot" id="live"><b>${WEB?'Play together':'Live party'}</b><span>${WEB?'Each on your own phone, no sign-in':'Each on your own phone, everyone signs in to Claude'}</span></button>
 <button class="mode" id="pass"><b>Pass the phone</b><span>One phone, 2 to 8 players, same letter each</span></button>
 <div class="two"><button class="mode" id="daily"><b>Daily ticket</b><span id="dayl">${dayLine()}</span></button><button class="mode" id="solo"><b>Solo</b><span>${store.get('best',{})[cfg.n+'-'+cfg.secs]?'Best '+store.get('best',{})[cfg.n+'-'+cfg.secs]:'Beat your best'}</span></button></div>
 <button class="mode" id="board"><b>Leaderboard</b><span id="lead">${esc(LB.line())||'All-time stats for you and whoever you play'}</span></button></div>
 <details><summary>How scoring works</summary><ul><li>An answer nobody else wrote is worth ${PTS}.</li><li>Matching answers cancel out, or score ${SHARE} each if you choose that. Small spelling differences still match.</li><li>The, A and An at the front don’t count as the first word. People count by first or last name.</li><li>Today’s special is one category a round that scores double.</li><li>Extra helping: +${ALLI} for each extra word with the letter, up to two.</li><li>Clean plate: +${PLATE} if you have an answer that stands in every category.</li><li>You can’t use one answer twice in a round.</li><li>Afterwards you go through the answers together and throw out the ones that don’t fit. When you play live, an answer goes if more than half of the other players say no. With two players, that’s just the other person.</li><li>Daily ticket: one try at the same letter and categories as everyone else, new each day. Between equal scores, the faster one is ahead.</li></ul></details>
 ${WEB&&!(navigator.standalone||matchMedia('(display-mode:standalone)').matches)?`<details><summary>Put Clatter on your home screen</summary><ul><li>Tap your browser’s Share button, then Add to Home Screen, then Add.</li><li>The app may start with an empty leaderboard. If so, tap Copy leaderboard here, then paste it into the app’s leaderboard.</li><li>Invite links open in the browser. To join from the app, tap Play together and type the code.</li></ul></details>`:''}</div></div>`);
 $('#live').onclick=()=>liveHome();$('#pass').onclick=passSetup;$('#solo').onclick=soloSetup;$('#daily').onclick=()=>dailyPage();$('#board').onclick=()=>{LB.size='all';boardPage()}}

/* ---------- solo and pass the phone ---------- */
const newGame=(mode,players)=>{G={mode,cfg:{...cfg,rush:false},round:1,turn:0,wins:{},players:players.map(p=>({...p,tot:0}))};nextDeal()};
function nextDeal(){G.deal=deal(G.cfg);G.seed=mkSeed();G.turn=0;G.scored=false;G.players.forEach(p=>{p.a=G.deal.cats.map(()=>'');p.out=0});G.mode==='pass'?handoff():turn()}
const ABC='BCDFGHJKMNPQRSTVWXZ',rand4=()=>[...crypto.getRandomValues(new Uint8Array(4))].map(x=>ABC[x%19]).join(''),mkSeed=()=>rand4()+rand4()+rand4();
function soloSetup(){show('solo',top()+`<div class="col"><h2>Solo game</h2>${options(cfg)}<button class="btn hot" id="go">Start</button></div>`);wireTop(home);wireOpts(soloSetup);$('#go').onclick=()=>newGame('solo',[{id:'me',name:'You'}])}
let names=store.get('names',['','']);
function passSetup(){show('pass',top()+`<div class="col"><h2>Who’s playing?</h2><div class="names">${names.map((n,i)=>`<div class="row"><input id="n${i}" data-own="1" aria-label="Player ${i+1} name" placeholder="Player ${i+1}" maxlength="14" autocomplete="off" value="${esc(n)}">${names.length>2?`<button class="btn" data-x="${i}" aria-label="Remove player ${i+1}">Remove</button>`:''}</div>`).join('')}</div>
 ${names.length<8?'<button class="btn" id="add">Add a player</button>':''}${options(cfg,true)}<button class="btn hot" id="go">Start</button></div>`);
 wireTop(home);wireOpts(passSetup);$$('.names input').forEach((e,i)=>e.oninput=()=>{names[i]=e.value;store.set('names',names)});
 $$('[data-x]').forEach(b=>b.onclick=()=>{names.splice(+b.dataset.x,1);store.set('names',names);passSetup()});
 if($('#add'))$('#add').onclick=()=>{names.push('');passSetup();$('#n'+(names.length-1)).focus()};
 $('#go').onclick=()=>newGame('pass',names.map((n,i)=>({id:'p'+i,name:n.trim()||'Player '+(i+1)})))}
function handoff(){const p=G.players[G.turn];show('hand',top('Round '+G.round)+`<div class="col"><p class="soft">Hand the phone to</p><h2>${esc(p.name)}</h2><p>Everyone gets the same letter and categories, so keep yours to yourself until the end.</p><button class="btn hot" id="go">I’m ${esc(p.name)}, start</button></div>`);wireTop(home);$('#go').onclick=()=>turn();keepG()}
function turn(end){const p=G.players[G.turn];play({deal:G.deal,secs:G.cfg.secs,end:end||Date.now()+3000+G.cfg.secs*1000,a:p.a,label:G.mode==='pass'?esc(p.name):'Solo',pausable:G.mode==='solo',leave:home,onChange:keepG,done(){if(G.mode==='pass'&&G.turn<G.players.length-1){G.turn++;handoff()}else review()}})}
function review(){const solo=G.mode!=='pass',rows=judge(G.deal,G.players,G.cfg);
 show('review',top(G.mode==='pass'?'Round '+G.round:'')+`<div class="col">${plateRow(G.deal)}<div><h2>${solo?'Check your answers':'Do these count?'}</h2><p class="soft">${solo?'Cross out anything that doesn’t really fit. It’s on your honor.':'Go through them together and cross out any that don’t fit.'}</p></div>
 ${sheet(G.deal,rows,G.cfg,(r,i,x)=>({html:`<button id="x-${esc(r.id)}-${i}" data-p="${esc(r.id)}" data-i="${i}" aria-pressed="${x.st==='out'}" aria-label="Cross out ${esc(x.t)}">${x.st==='out'?'Put back':'Cross out'}</button>`}))}<button class="btn hot" id="go">Score it</button></div>`);
 wireTop(home);$$('[data-p]').forEach(b=>b.onclick=()=>{G.players.find(p=>p.id===b.dataset.p).out^=1<<b.dataset.i;review()});$('#go').onclick=()=>{if(G.mode==='daily')return dailyFinish();score1();results()};keepG()}
function score1(){if(G.scored)return;G.scored=true;const rows=judge(G.deal,G.players,G.cfg);rows.forEach(r=>G.players.find(p=>p.id===r.id).tot+=r.pts);
 if(G.mode==='pass'){G.wins=addWin(G.wins,rows);if(rows.every(r=>!/^Player \d$/.test(r.name)))LB.record(G.seed,G.cfg,G.deal,rows)}
 else{const b=store.get('best',{}),k=G.cfg.n+'-'+G.cfg.secs;G.newBest=rows[0].pts>(b[k]||0);if(G.newBest)store.set('best',{...b,[k]:rows[0].pts})}}
function results(){const pass=G.mode==='pass',rows=judge(G.deal,G.players,G.cfg),tot=Object.fromEntries(G.players.map(p=>[p.id,p.tot])),who=Object.fromEntries(G.players.map(p=>[p.id,p.name])),m=G.cfg.match,champ=pass?matchWinner(m,G.wins,tot,G.round):null;
 drawResults({d:G.deal,c:G.cfg,rows,tot,multi:pass,title:champ?`${who[champ]} wins the match`:roundTitle(rows,G.round),note:pass?champ?final(m,G.wins,tot,who):standing(m,G.wins,tot,G.round,who):G.newBest?`New best for ${G.cfg.n} categories in ${G.cfg.secs} seconds.`:'',actions:`<button class="btn hot" id="next">${pass?champ?'Play again':'Next round':'New ticket'}</button>`});
 $('#next').onclick=()=>{if(pass&&!champ){G.round++;return nextDeal()}newGame(G.mode,G.players.map(p=>({id:p.id,name:p.name})))};keepG()}
function drawResults({d,c,rows,tot,multi,title,note,actions}){const ex=r=>r.extra.map(([t,n])=>`${t} +${n}`).join(', ');
 show('results',top()+`<div class="res w"><div>${multi?`<h2>${esc(title)}</h2>`:`<div><p class="big">${rows[0].pts}</p><p>points from ${plural(rows[0].ok,'answer')} out of ${d.cats.length}.${rows[0].extra.length?' '+ex(rows[0])+'.':''}</p></div>`}${note?`<p class="soft">${esc(note)}</p>`:''}
 ${multi?`<ol class="days">${[...rows].sort((a,b)=>(tot[b.id]||0)-(tot[a.id]||0)).map(r=>`<li><div><b>${esc(r.name)}</b><span class="soft">+${r.pts} this round${r.extra.length?', '+ex(r):''}</span></div><b class="n">${tot[r.id]||0}</b></li>`).join('')}</ol>`:''}<div class="wrap">${actions}</div></div>
 <div>${plateRow(d)}${sheet(d,rows,c)}</div></div>`);wireTop(home)}

/* ---------- the round itself ---------- */
let P=null,lock=null;
function play(o){P={...o,over:false,last:0};
 show('play'+o.end,top(o.label)+`<div class="ready"><p class="disp" style="font-size:26px">Order coming up</p>${plate('?')}<p class="soft">Get ready to write</p></div>
 <div class="go" hidden><div class="bar0"><div class="hud"><div>${plate(o.deal.l)}</div><div><span class="soft">Time</span><b id="time"></b></div><div><span class="soft">Filled</span><b id="cnt"></b></div></div><div class="bar"><i></i></div></div><ul class="chips" id="others"></ul>
 <form class="tick" id="f"><div class="qs">${o.deal.cats.map((q,i)=>`<div class="q"><label for="a${i}">${esc(catName(q))}${i===o.deal.hot?'<em>Special ×2</em>':''}</label><input id="a${i}" maxlength="${MAXLEN}" placeholder="${o.deal.l}…" value="${esc(o.a[i]||'')}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="${i<o.deal.cats.length-1?'next':'done'}"></div>`).join('')}</div></form><button class="btn hot" id="fin">Done</button></div>`);
 screen='play';wireTop(()=>{P=null;o.leave()});const ins=$$('.q input');
 const mark=i=>{const t=ins[i].value.trim();ins[i].parentNode.classList.toggle('bad',!!t&&!fits(wordsOf(t),o.deal.l.toLowerCase(),o.deal.cats[i][0]==='*'))},count=()=>$('#cnt').textContent=o.a.filter(x=>x.trim()).length+'/'+o.a.length;
 ins.forEach((e,i)=>{e.oninput=()=>{o.a[i]=e.value;count();if(!e.value.trim())mark(i);else e.parentNode.classList.remove('bad');o.onChange?.()};e.onblur=()=>mark(i);
  e.onkeydown=k=>{if(k.key!=='Enter'||k.isComposing)return;k.preventDefault();mark(i);const n=[...ins.slice(i+1),...ins.slice(0,i)].find(x=>!x.value.trim());n?n.focus():e.blur()}});
 $('#f').onsubmit=e=>e.preventDefault();$('#fin').onclick=()=>finish();count();
 if(WEB)navigator.wakeLock?.request('screen').then(l=>{lock?.release();lock=l}).catch(()=>{});o.onChange?.();tick()}
function finish(){if(!P||P.over)return;P.over=true;lock?.release().catch(()=>{});lock=null;const d=P.done,left=P.end-Date.now();document.activeElement?.blur();P=null;d(left)}
function tick(){if(!P||screen!=='play')return;const now=Date.now(),left=P.end-now,pre=left-P.secs*1000;
 if(pre>0){const t=$('.ready .lt');t.textContent=EASY[Math.random()*EASY.length|0];snd.spin();return}
 if(!$('.ready').hidden){$('.ready').hidden=true;$('.go').hidden=false;if(pre>-1500){snd.land();say.textContent='The letter is '+P.deal.l}$('#a0').focus()}
 const s=Math.max(0,Math.min(P.secs,Math.ceil(left/1000)));$('#time').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0');$('.bar i').style.width=Math.max(0,Math.min(100,left/P.secs/10))+'%';$('.go').classList.toggle('low',s<=10);
 if(s<=5&&s>0&&s!==P.last){P.last=s;snd.tick()}
 if(left<=0){snd.end();finish()}}
setInterval(tick,100);
document.addEventListener('visibilitychange',()=>{if(!P?.pausable)return;if(document.hidden)P.held=P.end-Date.now();else if(P.held){P.end=Date.now()+P.held;P.held=0;keepG()}});

/* ---------- daily ticket ----------
   Same letter and categories for the date everywhere, and one try: the clock keeps running if you leave.
   On the website each finished ticket is shared as {n:name, l:answers on lines, o:crossed-out bits, m:ms used, t:when},
   and every phone works out the points from the answers itself. */
const DAILY={...DEF,n:8,secs:120};
const dayBack=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);return dayOf(d)},week=()=>[0,1,2,3,4,5,6].map(dayBack);
let pid=store.get('pid','');if(!/^[0-9a-f]{12}$/.test(pid))store.set('pid',pid=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join(''));
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'),secsOf=ms=>Math.round(ms/1000)+' seconds';
const grade=(day,e)=>judge(dailyDeal(day),[{id:'x',name:e.n,a:e.l.split('\n'),out:e.o}],DAILY)[0];
const DAY={all:store.get('days',{}),net:null,state:'wait',view:'today',opened:0,
 keep(){const w=week();for(const d in this.all)if(!w.includes(d))for(const e of Object.values(this.all[d]))delete e.l;store.set('days',this.all)},
 /* true if the entry is new; for one player the earliest finish counts */
 add(day,id,e){if(!week().includes(day)||!/^[0-9a-f]{12}$/.test(id)||!e||typeof e.n!=='string'||typeof e.l!=='string'||e.l.length>600||![e.t,e.o,e.m].every(Number.isFinite))return false;
  const n=e.n.trim().slice(0,14),of=this.all[day]??={},old=of[id];if(!n||old&&old.t<=e.t||!old&&Object.keys(of).length>=300)return false;
  const x={n:RUDE.test(n)?'Player':n,l:e.l,o:e.o&255,m:Math.max(0,Math.min(DAILY.secs*1000,e.m)),t:e.t},r=grade(day,x);of[id]={...x,p:r.pts,c:r.ok};this.keep();return true},
 post(day,e){if(this.add(day,pid,e))this.net?.put(day,pid,this.wire(this.all[day][pid]))},
 wire:({n,l,o,m,t})=>({n,l,o,m,t}),
 async open(){this.opened=Date.now();if(!WEB||this.net||this.busy)return;this.busy=true;this.state='wait';
  try{this.net=await ClatterNet.store(week(),(day,id,e)=>{if(this.add(day,id,e)){clearTimeout(this.t);this.t=setTimeout(drawDays,60)}},()=>week().flatMap(d=>Object.entries(this.all[d]||{}).filter(([,e])=>typeof e.l==='string').map(([id,e])=>[d,id,this.wire(e)])));this.state='on'}catch(e){console.warn('daily',e?.code||e);this.state='off'}
  this.busy=false;drawDays()},
 close(){this.net?.close();this.net=null},
 v:e=>e.p-e.m/1e6,
 /* one line per name, best first; the same name twice in a day counts the first finish */
 table(day){const m=new Map();for(const[id,e]of Object.entries(this.all[day]||{}).sort((a,b)=>a[1].t-b[1].t)){const k=e.n.toLowerCase();if(!m.has(k))m.set(k,{...e,id})}
  const mine=(this.all[day]?.[pid]?.n||'').toLowerCase(),l=[...m].map(([k,e])=>({...e,me:k===mine})).sort((a,b)=>this.v(b)-this.v(a)||a.t-b.t);l.forEach(e=>e.at=1+l.filter(x=>this.v(x)>this.v(e)).length);return l},
 totals(){const m=new Map(),now=today();for(const d in this.all)for(const e of this.table(d)){const k=e.n.toLowerCase(),x=m.get(k)||{n:e.n,won:0,played:0,pts:0,best:0};x.won+=e.at===1&&d!==now;x.played++;x.pts+=e.p;x.best=Math.max(x.best,e.p);x.me||=e.me;m.set(k,x)}return[...m.values()].sort((a,b)=>b.won-a.won||b.pts-a.pts)}};
setInterval(()=>{if(DAY.net&&Date.now()-DAY.opened>15000&&!$('#days'))DAY.close();else if(!DAY.net&&!DAY.busy&&DAY.state==='off'&&$('#days')&&Date.now()-DAY.opened>8000)DAY.open()},3000);
const dayDone=()=>{const d=store.get('daily',null);return d?.day===today()?d:null};
const dayLine=()=>{const d=dayDone();if(!d)return store.get('dayrun',null)?.day===today()?'Finish your ticket':'Same letter for everyone';const l=DAY.table(today()),e=l.find(x=>x.me);return`You scored ${d.p}${WEB&&e?`, ${nth(e.at)} of ${l.length}`:''}`};
/* dayrun is the ticket in progress, saved as you type. One left over from an earlier day is scored as it stands. */
function settle(){const u=store.get('dayrun',null);if(u&&u.day!==today()&&Date.now()>u.end)dailySave(u)}
function dailySave(u){store.set('dayrun',null);const e={n:u.name,l:u.a.map(x=>x.replace(/\n/g,' ').trim().slice(0,MAXLEN)).join('\n'),o:u.out||0,m:u.ms??DAILY.secs*1000,t:Date.now()};store.set('daily',{day:u.day,...e,p:grade(u.day,e).pts});if(WEB)DAY.post(u.day,e)}
function dailyPlay(){let u=store.get('dayrun',null);if(!u)u={day:today(),end:Date.now()+3000+DAILY.secs*1000,a:Array(DAILY.n).fill(''),name:store.get('me','')||'Player',out:0};
 const d=dailyDeal(u.day),save=()=>store.set('dayrun',u);save();
 const check=()=>{G={mode:'daily',cfg:DAILY,deal:d,round:1,players:[{id:'me',name:'You',a:u.a,out:u.out,tot:0}]};review()};
 if(u.ms!=null||Date.now()>u.end)return check();
 play({deal:d,secs:DAILY.secs,end:u.end,a:u.a,label:'Daily ticket',leave:home,onChange:save,done(left){u.ms=Math.round(DAILY.secs*1000-Math.max(0,left));save();check()}})}
function dailyFinish(){const u=store.get('dayrun',null);if(u){u.out=G.players[0].out;dailySave(u)}G=null;keepG();dailyPage()}
function dailyPage(){settle();DAY.view='today';const run=store.get('dayrun',null),d=dayDone();G=null;
 show('daily',top()+`<div class="col">${d?`<div><p class="big">${d.p}</p><p>points in ${secsOf(d.m)}. Come back tomorrow for a new ticket.</p></div>`:`<h2>Daily ticket</h2><p>One try, ${DAILY.secs} seconds, ${DAILY.n} categories, and the same letter for everyone today. Between equal scores, the faster one is ahead.</p>${run?`<p>${run.ms!=null||Date.now()>run.end?'You still have to check your answers.':'Your clock is still running.'}</p>`:''}
 ${WEB&&!run?`<div class="opt"><label for="me"><h3>Your name</h3></label><input id="me" data-own="1" maxlength="14" autocomplete="off" placeholder="Name" value="${esc(store.get('me',''))}"><p class="soft">Your name, answers and score are shared with everyone who plays the daily.</p><p class="err" id="msg" role="status"></p></div>`:''}<button class="btn hot" id="go">${run?'Back to the ticket':'Start'}</button>`}
 ${WEB?'<div id="days" class="names"></div>':''}${d?'<h3>Your ticket</h3>'+sheet(dailyDeal(d.day),[grade(d.day,d)],DAILY)+'<button class="btn" id="tosolo">Play solo</button>':''}</div>`);
 wireTop(home);if($('#me'))$('#me').oninput=e=>store.set('me',e.target.value.trim());if($('#tosolo'))$('#tosolo').onclick=soloSetup;
 if($('#go'))$('#go').onclick=()=>{if(WEB&&!run&&!store.get('me','')){$('#msg').textContent='Add your name first, so the leaderboard knows who you are.';return $('#me').focus()}dailyPlay()};
 if(WEB){DAY.open();drawDays()}}
function drawDays(){const l=$('#dayl');if(l)l.textContent=dayLine();const el=$('#days');if(!el)return;const v=DAY.view,day=v==='yday'?dayBack(1):today(),t=v==='all'?DAY.totals():DAY.table(day),i=t.findIndex(x=>x.me),me=t[i],peek=v==='yday'||dayDone();
 const line=(a,b,c,e)=>`<li${e.me?' class="me"':''}>${a?`<span class="at">${a}</span>`:''}<div><b>${esc(e.n)}${e.me?' (you)':''}</b><span class="soft">${b}</span></div><b class="n">${c}</b></li>`,list=t.map((x,k)=>[x,k]).filter(([,k])=>k<20||k===i);
 el.innerHTML=`<h3>${v!=='all'&&me?`${v==='today'?'You’re':'You finished'} ${nth(me.at)} of ${t.length}`:'Daily leaderboard'}</h3><div class="seg">${[['today','Today'],['yday','Yesterday'],['all','All days']].map(([k,n])=>`<button data-day="${k}" aria-pressed="${k===v}">${n}</button>`).join('')}</div>
 ${t.length?`<ol class="days">${list.map(([e])=>v==='all'?line('',`${plural(e.played,'day')} played, average ${(e.pts/e.played).toFixed(1)}, best ${e.best}`,`${e.won} won`,e):line(e.at,`${plural(e.c,'answer')} in ${secsOf(e.m)}`,e.p,e)).join('')}</ol>`:`<p>${v==='yday'?'No scores from yesterday.':v==='all'?'No scores yet.':'Nobody has finished today’s ticket yet.'}</p>`}
 ${v!=='all'&&peek&&t.filter(e=>!e.me&&e.l!=null).length?`<details><summary>What everyone else wrote</summary>${sheet(dailyDeal(day),t.filter(e=>!e.me&&e.l!=null).slice(0,12).map(e=>{const r=grade(day,e);r.id=e.id;r.name=e.n;r.cells.forEach(x=>{if(RUDE.test(x.t))x.t='(hidden)'});return r}),DAILY,null,true)}</details>`:''}
 ${DAY.state==='on'?'':`<p class="soft">${DAY.state==='wait'?'Getting everyone’s scores…':'Can’t reach the leaderboard right now. Your score is saved on this phone and goes up next time you open Clatter online.'}</p>`}`;
 $$('[data-day]',el).forEach(b=>b.onclick=()=>{DAY.view=b.dataset.day;drawDays()})}

/* ---------- all-time leaderboard ----------
   One record per round: {at,l:letter,n:categories,secs,res:[{n:name,p:points,k:answers kept,x:canceled,f:clean plate}],t}.
   Kept in this browser, and inside Claude also in each signed-in person's private part of the page's database.
   {gone:1} marks a removed round, u:1 one not yet saved to the database. */
const LB={all:store.get('rounds',{}),col:null,busy:false,size:'all',
 keep(){store.set('rounds',this.all)},
 record(key,c,d,rows){if(this.all[key])return;this.all[key]={at:Date.now(),l:d.l,n:c.n,secs:c.secs,res:rows.map(r=>({n:r.name,p:r.pts,k:r.ok,x:r.dup,f:r.extra.length?1:0})),t:Date.now(),u:1};this.keep();this.push()},
 remove(key){this.all[key]={gone:1,at:this.all[key].at,t:Date.now(),u:1};this.keep();this.push()},
 valid:(k,v)=>/^[A-Z]{12}$/.test(k)&&v&&+v.at&&(v.gone||/^[A-Z]$/.test(v.l)&&SIZES.includes(v.n)&&Number.isFinite(v.secs)&&Array.isArray(v.res)&&v.res.length>1&&v.res.length<13&&v.res.every(x=>x&&typeof x.n==='string'&&x.n.length<15&&[x.p,x.k,x.x].every(Number.isFinite))),
 merge(o){let n=0;for(const[k,v]of Object.entries(o||{})){if(!this.valid(k,v))continue;const old=this.all[k];if(old&&old.t>=(v.t||v.at))continue;const{u,...d}=v;if(!v.gone)n++;this.all[k]={...d,u:1}}this.keep();this.push();return n},
 text(){return'CLATTER1:'+btoa([...new TextEncoder().encode(JSON.stringify(this.all))].map(x=>String.fromCharCode(x)).join(''))},
 shared(name){const k=name.trim().toLowerCase();return Object.entries(this.all).filter(([,v])=>v.gone||v.res.some(x=>x.n.trim().toLowerCase()===k))},
 async push(){if(!this.col||this.busy)return;this.busy=true;try{for(let k;k=Object.keys(this.all).find(k=>this.all[k].u);){const v=this.all[k],{u,...d}=v;await this.col.doc(k).set(d);if(this.all[k]===v){this.all[k]=d;this.keep()}}}catch(e){console.warn('leaderboard save',e?.code||e)}
  this.busy=false;if(this.col&&Object.values(this.all).some(v=>v.u))setTimeout(()=>this.push(),20000)},
 async connect(){try{const[db,user]=await Promise.all(['db','user'].map(n=>window.claude?.use?.(n)));const id=db&&user?await user.id():null;if(!id)return;this.col=db.collection('data/users/'+id);
   this.col.onSnapshot(q=>{let ch=false;for(const d of q.docs){const v=d.data();if(!this.valid(d.id,v)||this.all[d.id]?.u||this.all[d.id]?.t>=v.t)continue;this.all[d.id]={...v};ch=true}if(ch){this.keep();if(screen==='board')boardPage();const l=$('#lead');if(l&&this.line())l.textContent=this.line()}},e=>{console.warn('leaderboard',e.code);this.col=null});this.push()}catch(e){console.warn('leaderboard',e?.code||e)}},
 rounds(size='all'){return Object.entries(this.all).filter(([,v])=>!v.gone&&(size==='all'||v.n===size)).sort((a,b)=>b[1].at-a[1].at)},
 stats(size){const m=new Map();for(const[,v]of this.rounds(size)){const hi=Math.max(...v.res.map(x=>x.p)),tie=v.res.filter(x=>x.p===hi).length>1;
   for(const x of v.res){const k=x.n.trim().toLowerCase();if(!m.has(k))m.set(k,{n:x.n,played:0,won:0,tied:0,pts:0,best:0,k:0,x:0,f:0,of:0,streak:0,on:true,let:{}});const t=m.get(k),win=x.p===hi&&!tie;t.played++;t.won+=win;t.tied+=x.p===hi&&tie;t.pts+=x.p;t.best=Math.max(t.best,x.p);t.k+=x.k;t.x+=x.x;t.of+=v.n;t.f+=x.f?1:0;(t.let[v.l]??=[]).push(x.p/v.n);if(t.on&&win)t.streak++;else t.on=false}}
  return[...m.values()].map(p=>({...p,letter:Object.entries(p.let).map(([l,a])=>[l,a.reduce((s,x)=>s+x,0)/a.length]).sort((a,b)=>b[1]-a[1])[0][0]})).sort((a,b)=>b.won-a.won||b.pts-a.pts)},
 line(){const s=this.stats();return s.length<2?'':s.slice(0,3).map(p=>`${p.n} ${p.won}`).join(', ')+' rounds won'}};
const STATS=[['Win rate',p=>p.won/p.played,p=>Math.round(p.won/p.played*100)+'%'],['Winning streak',p=>p.streak],['Average round',p=>p.pts/p.played,p=>(p.pts/p.played).toFixed(1)],['Best round',p=>p.best],['Total points',p=>p.pts,p=>p.pts.toLocaleString()],['Answers that scored',p=>p.k/p.of,p=>Math.round(p.k/p.of*100)+'%'],['Clean plates',p=>p.f],['Best letter',null,p=>p.letter],['Matching answers',null,p=>p.x],['Rounds tied',null,p=>p.tied],['Rounds played',null,p=>p.played]];
function boardPage(msg=''){const all=LB.rounds(),size=LB.size,rs=LB.rounds(size),t=LB.stats(size).slice(0,6);
 show('board',top()+`<div class="col"><h2>Leaderboard</h2>${WEB?'<button class="btn" id="todaily">Daily leaderboard</button>':''}${all.length?`<div class="seg">${[['all','All rounds'],...SIZES.map(n=>[n,n+' categories'])].map(([x,n])=>`<button id="z-${x}" data-z="${x}" aria-pressed="${x===size}">${n}</button>`).join('')}</div>`:''}
 ${t.length?`<div class="podium">${t.map(p=>`<div><b>${p.won}</b><span>${esc(p.n)}</span></div>`).join('')}</div><p class="soft">Rounds won, out of ${rs.length} played.</p>
 <div class="scroll"><table><thead><tr><th><span class="vh">Stat</span></th>${t.map(p=>`<th>${esc(p.n)}</th>`).join('')}</tr></thead><tbody>${STATS.map(([n,v,f])=>{const hi=v?Math.max(...t.map(v)):0;return`<tr><th>${n}</th>${t.map(p=>`<td${v&&hi>0&&v(p)===hi&&t.length>1?' class="hi"':''}>${esc((f||v)(p))}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>
 <h3>Recent rounds</h3><ul class="log">${rs.slice(0,15).map(([k,v])=>`<li><div><b>${[...v.res].sort((a,b)=>b.p-a.p).map(x=>esc(x.n)+' '+esc(x.p)).join(', ')}</b><span class="soft">${esc(new Date(+v.at).toLocaleDateString(undefined,{month:'short',day:'numeric'}))}, letter ${esc(v.l)}, ${+v.n} categories, ${+v.secs} seconds</span></div><button class="btn" data-rm="${esc(k)}">Remove</button></li>`).join('')}</ul>`
 :`<p>${all.length?'No rounds of this size yet.':`No rounds yet. Every ${WEB?'round you play together':'Live party round'} counts, and so does Pass the phone when everyone has a name.`}</p>`}
 ${all.length?'<div class="opt"><h3>Copy this leaderboard</h3><p class="soft">Copies every round, so you can paste it into Clatter on another phone.</p><button class="btn" id="cplb">Copy leaderboard</button></div>':''}
 <div class="opt"><label for="old"><h3>Paste a copied leaderboard</h3></label><textarea id="old" rows="3" placeholder="Paste here"></textarea><button class="btn" id="addold">Add</button><p class="err" id="msg" role="status">${esc(msg)}</p></div>
 <p class="soft">Use the same name every time, or you’ll show up as two people. ${LB.col?'Your leaderboard is saved to your Claude account.':WEB?'It’s saved in this browser. Each time you play together, your phones also swap any rounds the other is missing.':'It’s saved in this browser only, so clearing its data erases it.'}</p></div>`);
 wireTop(home);if(WEB)$('#todaily').onclick=dailyPage;$$('[data-z]').forEach(b=>b.onclick=()=>{LB.size=b.dataset.z==='all'?'all':+b.dataset.z;boardPage()});
 $$('[data-rm]').forEach(b=>b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Sure?';return}LB.remove(b.dataset.rm);boardPage()});
 if($('#cplb'))$('#cplb').onclick=async e=>{try{await navigator.clipboard.writeText(LB.text());e.target.textContent='Copied'}catch{const i=$('#old');i.value=LB.text();i.focus();i.select();$('#msg').textContent='Copy the text in the box above.'}};
 $('#addold').onclick=()=>{const z=$('#old').value.match(/CLATTER1:([A-Za-z0-9+/=\s]+)/);let m='That isn’t a copied Clatter leaderboard.';if(z)try{const n=LB.merge(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(z[1].replace(/\s/g,'')),c=>c.charCodeAt(0)))));$('#old').value='';m=n?`Added ${plural(n,'round')}.`:'Those rounds are already here.'}catch{m='That copy is cut off. Copy it again.'}boardPage(m)}}

/* ---------- playing together: everything travels as presence in a named room ----------
   Each player publishes {id,name,c:{s:seed,n:filled},w:{s,a:answers,f:1 if full},no:{s,o:{playerId:bits they reject}}}.
   The host also publishes h, the game: {v,phase:lobby|play|review|results,cfg,round,seed,deal,left,tot,wins,rn,champ,out,rows}.
   The h with the highest v wins, so another player can take over from a host who has gone. */
let myId=tab.get('id','');if(!myId)tab.set('id',myId=crypto.randomUUID().slice(0,8));
const isPlain=o=>o&&typeof o==='object'&&!Array.isArray(o);
const LV={R:null,off:null,h:null,code:'',seed:'',end:0,lost:0,sent:0,sig:'',a:[],no:{},sentW:false,since:0,
 peers(){const seen=new Set(),o=[];for(const p of this.R?.peers()||[]){const q=p.presence;if(p.kind!=='viewer'||!q||typeof q.id!=='string'||!/^[\w-]{1,12}$/.test(q.id)||typeof q.name!=='string'||seen.has(q.id))continue;seen.add(q.id);o.push({peer:p.peer,me:p.sameTab,id:q.id,name:q.name.slice(0,14)||'Player',c:q.c,w:q.w,no:q.no,h:q.h})}return o.slice(0,12)},
 hostPeer(){return this.peers().filter(p=>isPlain(p.h)&&isPlain(p.h.cfg)&&(p.h.phase==='lobby'||okDeal(p.h.deal))).sort((a,b)=>b.h.v-a.h.v||(a.peer<b.peer?-1:1))[0]},
 host(){return!!this.hostPeer()?.me},
 pub(h){this.h=h;this.sent=Date.now();this.R?.presence({h}).catch(()=>{})},
 leave(){if(!this.R)return;const r=this.R;this.off?.();this.R=null;this.h=null;this.seed='';this.sig='';this.lost=0;tab.set('party',null);r.leave().catch(()=>{});if(WEB)try{history.replaceState(null,'',location.pathname)}catch{}},
 /* website only: send each newcomer the rounds you two have both played, 40 to a message */
 swap(){for(const p of this.peers()){if(p.me||this.met.has(p.peer))continue;this.met.add(p.peer);const l=LB.shared(p.name);for(let i=0;i<l.length;i+=40)this.R.send({lb:Object.fromEntries(l.slice(i,i+40).map(([k,{u,...v}])=>[k,v]))})}},
 async open(code,make){const room=WEB?ClatterNet:await Promise.race([window.claude?.use?window.claude.use('room'):null,new Promise(r=>setTimeout(r,12000,null))]);if(!room)throw{code:'off'};
  this.leave();const R=await room.join('clatter-'+code.toLowerCase());this.R=R;this.code=code;this.since=Date.now();
  await R.presence({id:myId,name:store.get('me','')||'Player'});
  if(WEB){R.onData(d=>{if(d&&isPlain(d.lb))LB.merge(d.lb)});this.met=new Set();try{history.replaceState(null,'','#'+code)}catch{}}
  tab.set('party',code);this.off=R.onPeers(()=>this.update(),()=>{if(this.R===R){this.R=null;liveHome('You were disconnected from the party.')}});
  if(make)this.pub({v:1,phase:'lobby',cfg:{...cfg},round:0,seed:'',tot:{}});this.update()},
 save(){tab.set('draft',{s:this.seed,a:this.a,no:this.no,sent:this.sentW,end:this.end})},
 /* a new round: start clean, or from what this tab had written if the page was reloaded */
 enter(h){if(this.seed===h.seed)return;const d=tab.get('draft',null),back=d?.s===h.seed;this.seed=h.seed;this.a=back?d.a:h.deal.cats.map(()=>'');this.no=back?d.no:{};this.sentW=back&&d.sent;this.sig='';this.end=Date.now()+(+h.left||0);this.save();if(back&&(this.sentW||h.phase!=='play'))this.submit();if(back)this.R.presence({no:{s:h.seed,o:this.no}}).catch(()=>{})},
 submit(){this.sentW=true;this.save();const a=this.a.map(x=>x.trim().slice(0,MAXLEN));this.R?.presence({c:{s:this.seed,n:a.filter(Boolean).length},w:{s:this.seed,a,f:a.every(Boolean)?1:0}}).catch(()=>{})},
 write(){const h=this.h,self=this;this.sentW=false;this.sig='';play({deal:h.deal,secs:h.cfg.secs,end:this.end,a:this.a,label:'Round '+(+h.round),leave:home,
   onChange(){self.save();const n=self.a.filter(x=>x.trim()).length;if(n!==self.n){self.n=n;self.R?.presence({c:{s:h.seed,n}}).catch(()=>{})}},done(){self.submit();self.update()}});this.n=null;P.onChange()},
 update(){if(!this.R)return;if(WEB)this.swap();const hp=this.hostPeer();
  if(!hp){if(!this.h&&Date.now()-this.since<6000)return draw('Looking for party '+this.code+'…');if(!this.h){this.leave();return liveHome('No party is using that code. Check it with the host.')}return}
  this.lost=0;const me=this.peers().find(p=>p.me);if(!hp.me&&me?.h)this.R.presence({h:null}).catch(()=>{});
  const h=hp.h,now=Date.now();this.h=h;if(h.phase!=='lobby')this.enter(h);
  if(h.phase==='play'){if(!hp.me&&now+h.left<this.end-250)this.end=now+h.left;if(P)P.end=this.end;
   if(this.sentW)waiting();else if(!P)this.end>now?this.write():this.submit();else this.strip()}
  else{if(P){P=null;this.submit()}h.phase==='lobby'?lobby():h.phase==='review'?liveReview():liveResults()}},
 strip(){const e=$('#others');if(e)e.innerHTML=this.peers().filter(p=>!p.me).map(p=>`<li class="chip">${esc(p.name)}<b>${p.w?.s===this.seed?'done':(p.c?.s===this.seed?+p.c.n||0:0)+'/'+this.h.deal.cats.length}</b></li>`).join('')},
 start(){const h=this.h,again=h.phase==='lobby'||!!h.champ,c=again?{...cfg}:h.cfg;this.pub({v:h.v,phase:'play',cfg:c,round:again?1:h.round+1,seed:mkSeed(),deal:deal(c),tot:again?{}:h.tot,wins:again?{}:h.wins||{},rn:again?{}:h.rn||{},champ:null,left:3000+c.secs*1000});this.update()},
 /* the players whose answers are in, with the bits that enough others reject; an own rejection always counts */
 players(h){const ps=this.peers().filter(p=>p.w?.s===h.seed&&Array.isArray(p.w.a)),no=(v,p)=>v.no?.s===h.seed&&isPlain(v.no.o)?v.no.o[p.id]|0:0;
  return ps.map(p=>{let out=0;const votes=h.deal.cats.map((_,i)=>ps.filter(v=>v.id!==p.id&&no(v,p)>>i&1).length);votes.forEach((n,i)=>{if(n>(ps.length-1)/2||no(p,p)>>i&1)out|=1<<i});return{id:p.id,name:p.name,me:p.me,a:p.w.a,votes,out:h.phase==='results'?(h.out?.[p.id]|0):out}})},
 finishReview(){const h=this.h,ps=this.players(h);if(!ps.length)return;const rows=judge(h.deal,ps,h.cfg),tot={...h.tot},rn={...h.rn},wins=addWin(h.wins,rows);rows.forEach(r=>{tot[r.id]=(tot[r.id]||0)+r.pts;rn[r.id]=r.name});
  this.pub({...h,phase:'results',tot,rn,wins,out:Object.fromEntries(ps.map(p=>[p.id,p.out])),rows:rows.map(r=>[r.id,r.pts]),champ:matchWinner(h.cfg.match,wins,tot,h.round)});this.update()},
 tickHost(){if(!this.R)return;const now=Date.now(),hp=this.hostPeer();
  if(!hp){if(!this.h){this.update();return}this.lost||=now;if(now-this.lost>5000){const c=this.peers().sort((a,b)=>a.peer<b.peer?-1:1)[0];if(c?.me)this.take()}return}
  const h=hp.h;if(!hp.me){if(h.phase==='play'&&this.end&&now>this.end+12000){const c=this.peers().filter(p=>p.id!==hp.id).sort((a,b)=>a.peer<b.peer?-1:1)[0];if(c?.me)this.take()}return}
  if(h.phase!=='play'||this.seed!==h.seed)return;const ps=this.peers(),wait=ps.filter(p=>p.c?.s===h.seed&&p.w?.s!==h.seed),inn=ps.filter(p=>p.w?.s===h.seed);let left=this.end-now;
  if(h.cfg.rush&&left>10500&&inn.some(p=>p.w.f)){left=10000;this.end=now+left;if(P)P.end=this.end;return this.pub({...h,left})}
  /* a player who has only just arrived has no c yet, so give the first seconds a rest before calling it finished */
  if(inn.length&&!wait.length&&(left<=-700||left<h.cfg.secs*1000-3000)||left<-6000){const n={...h,phase:'review'};delete n.left;this.pub(n);return this.update()}
  if(left>0&&now-this.sent>3000)this.pub({...h,left})},
 take(){const h=this.h;this.lost=0;const n={...h,v:h.v+1};if(h.phase==='play')n.left=Math.max(0,this.end-Date.now());this.pub(n);this.sig='';this.update()}};
setInterval(()=>LV.tickHost(),500);
function draw(t){if(LV.sig===t)return;LV.sig=t;show('wait',top()+`<div class="col"><h2>${esc(t)}</h2></div>`);wireTop(home)}
function waiting(){const on=LV.peers().filter(p=>!p.me&&p.w?.s!==LV.seed&&p.c?.s===LV.seed).map(p=>p.name),more=LV.end-Date.now()>4000,sig='W'+more+on.join();if(LV.sig===sig)return;LV.sig=sig;
 show('wait',top('Round '+(+LV.h.round))+`<div class="col"><h2>Your ticket’s in</h2><p>${on.length?'Still writing: '+esc(on.join(', '))+'.':'Collecting everyone’s answers…'}</p>${more&&on.length?'<button class="btn" id="edit">Change my answers</button>':''}</div>`);wireTop(home);
 if($('#edit'))$('#edit').onclick=()=>{LV.R.presence({w:null}).catch(()=>{});LV.write()}}
function liveHome(msg='',code=''){show('live',top()+`<div class="col"><h2>${WEB?'Play together':'Live party'}</h2><div class="opt"><label for="me"><h3>Your name</h3></label><input id="me" data-own="1" maxlength="14" autocomplete="off" placeholder="Name" value="${esc(store.get('me',''))}"></div>
 <button class="btn hot" id="make">${WEB?'Start a game':'Start a party'}</button><div class="opt"><h3>Join with a code</h3><div class="row"><input id="rcode" aria-label="Party code" placeholder="4 letters" maxlength="4" autocapitalize="characters" autocomplete="off"><button class="btn" id="join">Join</button></div></div>
 <p class="err" id="msg" role="status">${esc(msg)}</p><p class="soft">${WEB?'No sign-in. Start a game, then text the invite link to whoever’s playing.':'Everyone opens this page, signed in to Claude, after you’ve invited them with Share. No accounts? Use Pass the phone instead.'}</p></div>`);
 wireTop(home);$('#me').oninput=e=>store.set('me',e.target.value.trim());
 const go=async(code,make)=>{if(!store.get('me','')){$('#msg').textContent='Add your name first.';$('#me').focus();return}$('#make').disabled=$('#join').disabled=true;$('#msg').textContent='Connecting…';try{await LV.open(code,make)}catch(e){console.warn('party',e?.code||e);if(screen==='live'){$('#make').disabled=$('#join').disabled=false;$('#msg').textContent=['off','not_granted','not_permitted'].includes(e?.code)?'Live parties aren’t available here. Sign in to Claude and open the page from the invite, or use Pass the phone.':'Couldn’t connect. Try again in a moment.'}}};
 $('#make').onclick=()=>go(rand4(),true);$('#join').onclick=()=>{const c=$('#rcode').value.toUpperCase().replace(/[^A-Z]/g,'');c.length===4?go(c,false):$('#msg').textContent='Party codes are 4 letters.'};
 if(code){$('#rcode').value=code;if(store.get('me',''))go(code,false);else $('#msg').textContent='Add your name, then tap Join.'}}
const takeBtn='<button class="link" id="take">Host gone? Take over</button>';
function lobby(){const h=LV.h,host=LV.host(),ps=LV.peers(),sig='L'+host+JSON.stringify([h.cfg,ps.map(p=>[p.id,p.name])]);if(LV.sig===sig)return;LV.sig=sig;
 show('lobby',top()+`<div class="col"><div><p class="soft">Party code</p><p class="code">${esc(LV.code)}</p></div>${WEB?'<button class="btn" id="inv">Text the invite link</button>':''}<div><h3>${ps.length} here</h3><ul class="chips">${ps.map(p=>`<li class="chip">${esc(p.name)}${p.me?' (you)':''}</li>`).join('')}</ul></div>
 ${host?`<button class="btn hot" id="go">Start round 1</button>${options(h.cfg,true,true)}`:`<p>Waiting for the host to start. ${cfgText(h.cfg)}</p>${takeBtn}`}</div>`);
 wireTop(home);if(WEB)$('#inv').onclick=async e=>{const url=location.origin+location.pathname+'#'+LV.code;try{if(navigator.share)await navigator.share({text:'Play Clatter with me',url});else{await navigator.clipboard.writeText(url);e.target.textContent='Link copied'}}catch(x){if(x?.name!=='AbortError')e.target.textContent=url}};
 if(host){$('#go').onclick=()=>LV.start();wireOpts(()=>{LV.pub({...LV.h,cfg:{...cfg}});LV.update()})}else $('#take').onclick=()=>LV.take()}
function liveReview(){const h=LV.h,host=LV.host(),ps=LV.players(h);if(!ps.length)return draw('Collecting everyone’s answers…');const sig='V'+host+JSON.stringify([h.seed,ps,LV.no]);if(LV.sig===sig)return;LV.sig=sig;
 const rows=judge(h.deal,ps,h.cfg),need=Math.floor((ps.length-1)/2)+1;
 show('review',top('Round '+(+h.round))+`<div class="col">${plateRow(h.deal)}<div><h2>Do these count?</h2><p class="soft">Say no to any answer that doesn’t fit. ${need===1?'One no throws it out':`It takes ${need} to throw one out`}, and you can take a no back.</p></div>
 ${sheet(h.deal,rows,h.cfg,(r,i)=>{const p=ps.find(x=>x.id===r.id),on=(LV.no[r.id]|0)>>i&1,n=p.votes[i];return{note:n&&need>1?`${n} of ${need} said no`:'',html:`<button id="x-${esc(r.id)}-${i}" data-p="${esc(r.id)}" data-i="${i}" aria-pressed="${!!on}" aria-label="${p.me?'Withdraw':'Say no to'} ${esc(r.cells[i].t)}">${p.me?on?'Put back':'Withdraw':'No'}</button>`}})}
 ${host?'<button class="btn hot" id="go">Score it</button><p class="soft">Tap once everyone has had a look.</p>':`<p>The host scores the round once everyone has had a look.</p>${takeBtn}`}</div>`);
 wireTop(home);$$('[data-p]').forEach(b=>b.onclick=()=>{LV.no={...LV.no,[b.dataset.p]:(LV.no[b.dataset.p]|0)^1<<b.dataset.i};LV.save();LV.R.presence({no:{s:h.seed,o:LV.no}}).catch(()=>{});LV.update()});
 if(host)$('#go').onclick=()=>LV.finishReview();else $('#take').onclick=()=>LV.take()}
function liveResults(){const h=LV.h,host=LV.host(),ps=LV.players(h).filter(p=>h.out&&p.id in h.out);if(!ps.length)return draw('Waiting for the next round…');const sig='R'+host+JSON.stringify([h.seed,h.tot,ps]);if(LV.sig===sig)return;LV.sig=sig;
 /* the host's points are the ones that count, also if someone has left since */
 const pts=new Map(Array.isArray(h.rows)?h.rows:[]),rows=judge(h.deal,ps,h.cfg);rows.forEach(r=>r.pts=+pts.get(r.id)||0);rows.sort((a,b)=>b.pts-a.pts);const who=h.rn||{},m=h.cfg.match;
 if(rows.length>1&&rows.length===pts.size&&rows.every(r=>r.name!=='Player'))LB.record(h.seed,h.cfg,h.deal,rows);
 drawResults({d:h.deal,c:h.cfg,rows,tot:h.tot,multi:true,title:h.champ?h.champ===myId?'You win the match':(who[h.champ]||'Someone')+' wins the match':rows.length>1?roundTitle(rows,+h.round):'Round '+(+h.round),
  note:[h.champ?final(m,h.wins||{},h.tot,who):standing(m,h.wins||{},h.tot,h.round,who),LB.line()?'All time: '+LB.line()+'.':'',host?'':`The host starts the next ${h.champ?'match':'round'}.`].filter(Boolean).join(' '),
  actions:host?`<button class="btn hot" id="next">${h.champ?'Play another match':'Next round'}</button><button class="btn" id="chg">Change game</button>`:takeBtn});
 if(host){$('#next').onclick=()=>LV.start();$('#chg').onclick=()=>{LV.pub({...LV.h,phase:'lobby',cfg:{...cfg}});LV.update()}}else $('#take').onclick=()=>LV.take()}

/* ---------- start ---------- */
const saved=tab.get('G',null),party=tab.get('party',null),inv=WEB&&location.hash.match(/^#([A-Z]{4})$/i);
settle();LB.connect();home();DAY.open();
if(inv)liveHome('',inv[1].toUpperCase());
else if(party)liveHome('',party);
else if(saved?.G?.players&&okDeal(saved.G.deal)&&saved.G.mode!=='daily'){G=saved.G;if(saved.screen==='play'&&saved.end)turn(saved.end);else if(saved.screen==='hand')handoff();else if(saved.screen==='review')review();else if(saved.screen==='results')results();else home()}
}
