const $ = selector => document.querySelector(selector);
const paths = {
  settings:'M4 7H8M14 7H20M4 17H10M16 17H20M14 7A3 3 0 1 1 8 7A3 3 0 1 1 14 7M16 17A3 3 0 1 1 10 17A3 3 0 1 1 16 17',
  exit:'M10 3H4V21H10M9 12H21M16 7L21 12L16 17',
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  inbox:'M2 14 6 4H18L22 14V20H2ZM2 14H8L10 17H14L16 14H22',
  chart:'M4 20V12M11 20V4M18 20V8',
  sync:'M20 10A8 8 0 1 0 19 17M20 4V10H14',
  plus:'M12 4V20M4 12H20', arrow:'M4 12H20M14 6L20 12 14 18',
  out:'M5 19 19 5M6 5H19V18',
  search:'M17 10A7 7 0 1 0 3 10A7 7 0 1 0 17 10M15 15 21 21',
  mountain:'M2 20 10 4 15 13 18 8 23 20ZM7 10 10 12 12 9',
  pin:'M19 10C19 15 12 22 12 22S5 15 5 10A7 7 0 0 1 19 10ZM14 10A2 2 0 1 1 10 10A2 2 0 1 1 14 10',
  pulse:'M1 12H7L10 4 14 20 17 12H23',
  globe:'M22 12A10 10 0 1 0 2 12A10 10 0 1 0 22 12M2 12H22M12 2C6 7 6 17 12 22C18 17 18 7 12 2',
  web:'M2 4H22V20H2ZM2 9H22M6 6.5H7',
  video:'M3 4H21V20H3ZM10 8V16L16 12Z',
  book:'M2 4Q8 3 12 6Q16 3 22 4V20Q16 19 12 22Q8 19 2 20ZM12 6V22',
  bag:'M3 7H21V21H3ZM8 7V3H16V7M3 12Q12 16 21 12',
  train:'M5 17V6Q5 2 12 2T19 6V17ZM5 11H19M8 17L4 22M16 17L20 22',
  chat:'M3 4H21V18H9L3 22ZM8 9H16M8 13H13'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));
const themes = [
  ['mountain','#aa483b','#fae6df','Projet'],
  ['pin','#315ca2','#e1eafa','Projet'],
  ['pulse','#9b601d','#f9ecd4','Projet'],
  ['globe','#237467','#dceee7','Projet'],
  ['web','#765697','#eee6f6','Projet'],
  ['video','#a65139','#f8e6db','Projet'],
  ['book','#3068a0','#deedf8','Projet'],
  ['bag','#567039','#e8efd9','Projet'],
  ['train','#9d512d','#fae6d9','Projet'],
  ['chat','#67599c','#eae5f9','Projet']
];
let data = {projects:{},issues:[]};
let page = 'Accueil';
const date = new Intl.DateTimeFormat('fr-FR',{dateStyle:'full'}).format(new Date());
$('#date').textContent = date[0].toUpperCase()+date.slice(1);

function element(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
const repository = 'IlyasHammouti/HUB';
let access = '';
async function github(path, method='GET', value) {
  const response = await fetch('https://api.github.com/repos/'+repository+'/'+path, {
    method, redirect:'error', cache:'no-store', credentials:'omit',
    headers:{Authorization:'Bearer '+access, Accept:'application/vnd.github+json'},
    body:value ? JSON.stringify(value) : undefined
  });
  if (!response.ok) {
    const error = Error(response.status===403 ? 'Vérifie les autorisations du HUB.' : 'Accès au HUB indisponible. Vérifie le jeton et le dépôt sélectionné.');
    error.status = response.status;
    throw error;
  }
  return response.json();
}
async function documentText(path) {
  let file;
  try {
    file = await github('contents/'+path+'?ref=main');
  } catch (error) {
    if (error.status!==404) throw error;
    file = await github('contents/'+path+'?ref=codex%2Fsocle-hub');
  }
  return new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)));
}
function parseIssue(issue) {
  const parts = issue.title.match(/^\[([^\]]+)\] (.*)$/);
  return {number:issue.number,status:parts?.[1] || 'À préciser',title:parts?.[2] || issue.title,
    body:issue.body || '',url:issue.html_url};
}
async function api(url, payload) {
  if (url==='/data') {
    const [directory, budget] = await Promise.all([
      documentText('interface/projects.json'),
      documentText('budget/TOKENS.md').catch(()=>null)
    ]);
    const projects=JSON.parse(directory);
    const section = budget?.split(/^### Lot en cours\s*$/m)[1]?.split(/^#{1,3} /m)[0] || '';
    const links = section.matchAll(/\[([^\]]+)\]\(https:\/\/github\.com\/IlyasHammouti\/HUB\/issues\/(\d+)\)/gi);
    const batch = Array.from(links,match=>({title:match[1],number:Number(match[2])}));
    const issues=[];
    for (let page=1;;page++) {
      const items=await github('issues?state=open&per_page=100&page='+page);
      issues.push(...items.filter(item=>!item.pull_request).map(parseIssue));
      if (items.length<100) break;
    }
    return {projects,issues,batch,budgetAvailable:budget!==null,statuses:['À préciser','Prêt','En cours','Bloqué','En revue','Terminé']};
  }
  if (url.startsWith('/project/')) return documentText('projets/'+encodeURIComponent(url.slice(9))+'/STATE.md');
  if (url==='/ideas') {
    const project=data.projects[payload.project]?.[0] || 'HUB';
    return parseIssue(await github('issues','POST',{title:'[À préciser] '+payload.title.trim(),body:'Projet · '+project+'\n\n'+payload.body}));
  }
  if (url==='/status') {
    const path='issues/'+payload.number;
    const issue=await github(path);
    const prior=parseIssue(issue);
    if (issue.pull_request || issue.state!=='open' || prior.title!==payload.title || prior.status!==payload.previous || prior.body!==payload.body)
      throw Error('Cette demande a changé. Actualise la page.');
    const changes = {title:'['+payload.status+'] '+prior.title};
    if (payload.verdict) {
      const date = new Date().toLocaleDateString('fr-FR');
      changes.body = prior.body + '\n\n## Revue du ' + date + ' · ' + payload.status;
      if (payload.note) changes.body += '\n' + payload.note;
    }
    return parseIssue(await github(path,'PATCH',changes));
  }
}
function link(text, url) {
  const a = element('a',text);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function documentView(node, content) {
  node.replaceChildren();
  for (const paragraph of content.split('\n\n')) {
    if (paragraph.startsWith('# ')) continue;
    if (paragraph.startsWith('|')) {
      for (const row of paragraph.split('\n').slice(2)) {
        const [,date,product,hours,week,source] = row.split('|').map(value=>value.trim());
        node.append(element('strong',product),element('p','5 h · '+hours+'   /   Semaine · '+week),element('small',date+' · '+source));
      }
      continue;
    }
    if (paragraph.startsWith('[Contexte](CONTEXT.md)')) continue;
    if (paragraph.startsWith('## ') && paragraph.includes('\n')) {
      const [heading,...lines] = paragraph.split('\n');
      node.append(element('h4',heading.slice(3)));
      const remainder = element('div','');
      documentView(remainder,lines.join('\n'));
      node.append(remainder);
      continue;
    }
    const block = element(paragraph.startsWith('##')?'h4':'p','');
    const parts = paragraph.replace(/^#+ /,'').replaceAll('`','').split(/(\[[^\]]+\]\(https:\/\/[^)]+\))/g);
    for (const part of parts) {
      const match = part.match(/^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/);
      block.append(match ? link(match[1],match[2]) : part.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'));
    }
    node.append(block);
  }
}
let savedScroll = null;
function openDialog(dialog) {
  if (dialog.open) return;
  if (savedScroll === null) savedScroll = window.scrollY;
  document.body.style.setProperty('--page-offset',-savedScroll+'px');
  dialog.showModal();
}

for (const dialog of document.querySelectorAll('dialog')) {
  function outside(event) {
    const bounds = dialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right ||
           event.clientY < bounds.top || event.clientY > bounds.bottom;
  }
  let startedOutside = false;
  dialog.addEventListener('pointerdown',event=>{
    startedOutside = event.target===dialog && outside(event);
  });
  dialog.addEventListener('click',event=>{
    if (startedOutside && event.target===dialog && outside(event)) dialog.close();
    startedOutside = false;
  });
  dialog.addEventListener('close',()=>{
    if (document.querySelector('dialog[open]') || savedScroll===null) return;
    document.body.style.removeProperty('--page-offset');
    window.scrollTo(0,savedScroll);
    savedScroll = null;
  });
}
function modal(title) {
  const content = element('div','');
  $('#detail').replaceChildren(element('h3',title),content);
  openDialog($('#modal'));
  $('#detail').scrollTop = 0;
  return content;
}
async function projectView(id) {
  const [name,repo] = data.projects[id];
  const content = modal(name);
  content.textContent = 'Lecture de l’état…';
  try {
    documentView(content,await api('/project/'+id));
  } catch (error) { content.textContent = error.message; }
  const add = element('button','Nouvelle demande','primary');
  add.disabled = !!data.offline;
  add.onclick = () => {$('#modal').close(); newIdea(id);};
  content.append(add);
  if (repo) content.append('  ',link('Voir le dépôt','https://github.com/IlyasHammouti/'+repo));
}
function issueView(item,confirmation='') {
  const content = modal(item.title);
  const badge = element('span',item.status,'badge');
  if (confirmation) {
    const notice = element('small',confirmation);
    notice.setAttribute('role','status');
    content.append(notice);
  }
  const notes = element('div','','notes');
  documentView(notes,item.body);
  const controls = element('div','','review');
  const message = element('small','');
  message.setAttribute('role','status');
  const technical = element('details','','technical');
  const picker = element('select','');
  picker.setAttribute('aria-label','Statut de la demande');
  const choices = data.statuses.slice(0,-1);
  if (!choices.includes(item.status)) choices.unshift(item.status);
  choices.forEach(status => picker.add(new Option(status,status,false,item.status===status)));
  const save = element('button','Enregistrer le statut','primary');
  save.disabled = true;
  picker.onchange = () => save.disabled = picker.value===item.status;
  save.onclick = () => update(picker.value);
  technical.append(element('summary','Modifier le statut manuellement'),picker,save);
  const approve = element('button','Je valide','primary');
  const correct = element('button','À corriger','secondary');
  const feedback = element('form','','feedback');
  const input = element('textarea','');
  input.required = true;
  input.maxLength = 2000;
  input.rows = 3;
  const label = element('label','Que faut-il corriger ?');
  label.append(input);
  const submit = element('button','Envoyer le retour','primary');
  const cancel = element('button','Annuler');
  cancel.type = 'button';
  feedback.append(label,submit,cancel);
  feedback.hidden = true;
  const actions = element('div','','verdicts');
  actions.append(approve,correct);
  const help = element('small','Ton avis est enregistré dans le ticket. La fusion reste une étape séparée.');
  if (item.status==='En revue') controls.append(actions,feedback,help);
  controls.append(message);
  content.append(badge,notes,technical,link('Ouvrir sur GitHub',item.url),controls);
  correct.onclick = () => {
    feedback.hidden = false;
    actions.hidden = true;
    input.focus();
    feedback.scrollIntoView({block:'nearest'});
  };
  cancel.onclick = () => {
    feedback.hidden = true;
    actions.hidden = false;
    correct.focus();
  };
  approve.onclick = () => update('Validé',true);
  feedback.onsubmit = event => {
    event.preventDefault();
    if (!input.value.trim()) {
      message.textContent = 'Indique la correction souhaitée.';
      input.focus();
      return;
    }
    update('À corriger',true,input.value.trim());
  };

  async function update(status,verdict=false,note='') {
    const fields = [picker,save,approve,correct,input,submit,cancel];
    fields.forEach(field=>field.disabled=true);
    message.textContent = 'Enregistrement…';
    try {
      const result = await api('/status',{number:item.number,title:item.title,previous:item.status,
        body:item.body,status,verdict,note});
      Object.assign(item,result);
      render();
      if (!content.isConnected || !$('#modal').open) return;
      issueView(item,verdict ? 'Avis enregistré sur GitHub.' : 'Statut enregistré sur GitHub.');
    } catch (error) {
      message.textContent = error.message;
      fields.forEach(field=>field.disabled=false);
      save.disabled = picker.value===item.status;
    }
  }
}
function showProjects() {
  const grid = $('#grid');
  grid.replaceChildren();
  Object.entries(data.projects).forEach(([id,[name]],index) => {
    if (!name.toLowerCase().includes($('#query').value.trim().toLowerCase())) return;
    const [image,color,background,description] = themes[index] || ['grid','#205749','#deeae2','Projet'];
    const card = element('button','','card');
    const symbol = element('span','','symbol');
    symbol.style.color = color;
    symbol.style.background = background;
    symbol.innerHTML = icon(image);
    const arrow = element('i','');
    arrow.innerHTML = icon('out');
    card.append(symbol,arrow,element('strong',name),element('small',description));
    card.onclick = () => projectView(id);
    grid.append(card);
  });
  $('#total').textContent = grid.childElementCount;
  if (!grid.childElementCount) grid.textContent = 'Aucun projet trouvé.';
}
function render() {
  showProjects();
  $('#count').textContent = data.issues.length;
  const active = data.batch.map(entry=>data.issues.find(item=>item.number===entry.number)).filter(Boolean);
  const relay = active[0];
  const multiple = active.length>1;
  $('#hero h2').textContent = multiple ? active.length+' demandes' : relay?.title || 'Demandes';
  $('#subtitle').textContent = relay ? (multiple ? 'Lot en cours' : relay.status) :
    (data.budgetAvailable ? 'Aucun relais ouvert' : 'Lot indisponible');
  $('#relay').disabled = false;
  $('#relay').firstChild.textContent = relay && !multiple ? 'Voir le relais ' : 'Voir les demandes ';
  $('#relay').onclick = () => relay && !multiple ? issueView(relay) : navigate('Demandes');
  $('#list').replaceChildren();
  const ordered = [...active,...data.issues.filter(item=>!active.includes(item))];
  for (const item of ordered) {
    const row = element('button',item.title,'request');
    const prefix = active.includes(item) ? 'Lot actif · ' : '';
    row.append(element('small',prefix+item.status));
    row.onclick = () => issueView(item);
    $('#list').append(row);
  }
  if (!data.issues.length) $('#list').textContent = 'Aucune demande ouverte.';
}
const providers = [
  ['claude','Claude Code','#c66840','https://claude.ai/settings/usage'],
  ['codex','Codex','#176553','https://chatgpt.com/codex/settings/usage']
];

function localTime(seconds) {
  return new Date(seconds*1000).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
}

function quotaGauge(title, sample, color) {
  const box = element('div','','gauge');
  const expired = sample && sample.reset*1000<=Date.now();
  const valid = sample && !expired && Number.isFinite(sample.remaining) &&
    sample.remaining>=0 && sample.remaining<=100 && Number.isFinite(sample.reset);
  const percent = valid ? Math.floor(sample.remaining) : 0;
  const ring = element('div','','ring');
  ring.style.setProperty('--arc',percent+'%');
  ring.style.setProperty('--tone',color);
  ring.append(element('strong',valid ? percent+' %' : '—'));
  const detail = valid ? 'Recharge le '+localTime(sample.reset) : expired ? 'Relevé expiré' : 'En attente';
  box.append(element('strong',title),ring,element('small',detail));
  return box;
}

async function refreshQuotas() {
  const button = $('#refreshQuota');
  if (button.disabled) return;
  button.disabled = true;
  $('#quotaTime').textContent = 'Lecture du HUB…';
  const cards = await Promise.all(providers.map(async ([id,name,color,url])=>{
    let report = {};
    let note = 'Aucun relevé';
    try {
      const file = await github('contents/budget/'+id+'.json?ref=main');
      report = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
      note = 'Relevé du '+localTime(report.measured);
    } catch (error) {
      if (error.status!==404) note = 'Lecture indisponible';
    }
    const card = element('article','','paper');
    const gauges = element('div','','gauges');
    gauges.append(quotaGauge('5 heures',report.short,color),quotaGauge('7 jours',report.week,color));
    card.append(element('h3',name),element('small',note),gauges,link('Voir le compteur ↗',url));
    return card;
  }));
  $('#budget').replaceChildren(...cards);
  $('#quotaTime').textContent = 'Quota restant · HUB consulté à '+new Date().toLocaleTimeString('fr-FR');
  button.disabled = false;
}
$('#refreshQuota').onclick = refreshQuotas;

function refreshVisibleQuotas() {
  if (page==='Quotas' && !document.hidden && access) refreshQuotas();
}
window.setInterval(refreshVisibleQuotas, 5 * 60 * 1000);
document.addEventListener('visibilitychange',refreshVisibleQuotas);

async function navigate(next) {
  page = next;
  $('#crumb').textContent = page;
  document.querySelectorAll('nav button').forEach(button=>button.classList.toggle('selected',button.dataset.page===page));
  $('#welcome').hidden = page!=='Accueil';
  $('#projects').hidden = !['Accueil','Projets'].includes(page);
  $('#requests').hidden = page!=='Demandes';
  $('#quotas').hidden = page!=='Quotas';
  $('#settings').hidden = page!=='Paramètres';
  $('main').scrollTop = 0;
  window.scrollTo(0,0);
  if (page==='Quotas') await refreshQuotas();
}
function newIdea(id) {
  $('#project').value = id;
  $('#notice').textContent = '';
  openDialog($('#editor'));
}
$('#editor form').onsubmit = async event => {
  event.preventDefault();
  const button = $('#editor form button');
  button.disabled = true;
  try {
    const item = await api('/ideas',{project:$('#project').value,title:$('#title').value,body:$('#body').value});
    data.issues.unshift(item);
    render();
    savedScroll = 0;
    $('#editor').close();
    $('#editor form').reset();
    navigate('Demandes');
  } catch (error) {$('#notice').textContent = error.message;}
  finally {button.disabled = false;}
};
$('#add').onclick = () => newIdea('hub');
$('#close').onclick = () => $('#modal').close();
$('#cancel').onclick = () => $('#editor').close();
document.querySelectorAll('nav button').forEach(button=>button.onclick=()=>navigate(button.dataset.page));
$('#sync').onclick = refresh;
async function refresh() {
  $('#sync').disabled = true;
  $('#add').disabled = true;
  $('#relay').disabled = true;
  $('#error').textContent = '';
  try {
    data = await api('/data');
    if (data.offline) $('#error').textContent = 'Lecture seule · Copie locale. Connexion GitHub indisponible.';
    $('#project').replaceChildren(new Option('HUB','hub'));
    for (const [id,[name]] of Object.entries(data.projects)) $('#project').add(new Option(name,id));
    render();
    if (page==='Quotas') navigate(page);
  } catch (error) {$('#error').textContent = error.message; $('#loginError').textContent = error.message;}
  finally {$('#sync').disabled = false; $('#add').disabled = !data.statuses || !!data.offline;}
}
$('#connect').onsubmit = async event => {
  event.preventDefault();
  access = $('#key').value.trim();
  $('#key').value = '';
  $('#connect button').disabled = true;
  try {
    await refresh();
    if (data.statuses) {
      $('#gate').hidden=true;
      $('aside').hidden=false;
      $('main').hidden=false;
    } else access='';
  } catch (error) {
    $('#loginError').textContent='Connexion indisponible.';
    access='';
  } finally {$('#connect button').disabled=false;}
};
$('#logout').onclick=()=>{
  access = '';
  location.reload();
};
window.addEventListener('pagehide',()=>{access='';});
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});


function landscape() {
  const canvas = $('canvas');
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = w*2;
  canvas.height = h*2;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  const sunX=w*.806, sunY=h*.34;
  ctx.fillStyle='#ffae71';
  ctx.beginPath();
  ctx.arc(sunX,sunY,Math.min(w*.067,53),0,Math.PI*2);
  ctx.fill();
  for (let layer=0;layer<3;layer++) {
    for(let line=0;line<55;line++) {
      ctx.beginPath();
      for(let x=0;x<=w+2;x+=2) {
        const t=x/w, shift=line*.0016;
        const peak=(p,width)=>Math.exp(-(((t-p+shift)/width)**2));
        const ridge = [
          .82-.47*peak(.67,.092)-.19*peak(.87,.1)-.37*peak(1,.08),
          .99-.44*peak(.94,.15)-.28*peak(.57,.11),
          1.1-.35*peak(.74,.13)-.31*peak(1.07,.15)
        ][layer];
        const ripple=Math.sin(47*t+line*.065)+.55*Math.cos(88*t-line*.04)+.27*Math.sin(165*t+layer);
        const y=h*ridge+line*4.8+ripple*4;
        ctx.lineTo(x,y);
      }
      ctx.strokeStyle=['#7ca78a','#a7c39b','#d2dba1'][layer];
      ctx.lineWidth=.85;
      ctx.stroke();
      if(line===0) {
        ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();
        ctx.fillStyle=['#174f40','#104638','#103d34'][layer];ctx.fill();
      }
    }
  }
  const fade=ctx.createLinearGradient(w*.25,0,w*.68,0);
  fade.addColorStop(0,'#103f36');fade.addColorStop(1,'#103f3600');
  ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
}
new ResizeObserver(landscape).observe($('canvas'));
