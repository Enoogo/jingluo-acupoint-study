(function () {
  'use strict';
  const DATA = window.MERIDIAN_DATA;
  const meridians = DATA.meridians;
  const points = DATA.points;
  const byId = id => document.getElementById(id);
  const meridianOf = id => meridians.find(m => m.id === id);
  const pointOf = code => points.find(p => p.code === code);
  const storageKey = 'jingluo-study-v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch (e) { saved = {}; }
  const state = {
    meridian: saved.meridian || 'all',
    selected: saved.selected || null,
    view: '3d',
    mode: saved.mode || 'overview',
    search: '',
    region: 'all',
    tag: 'all',
    mastered: new Set(saved.mastered || []),
    favorites: new Set(saved.favorites || []),
    notes: saved.notes || {},
    quizCode: null,
    quizField: 'location',
    quizRevealed: false,
    quizCount: 0
  };
  const body3d = {yaw: -0.1, pitch: 0.02, zoom: 1, dragging: false, moved: false, lastX: 0, lastY: 0, bound: false, layer:'skin'};
  const persist = () => localStorage.setItem(storageKey, JSON.stringify({meridian:state.meridian,selected:state.selected,view:state.view,mode:state.mode,mastered:[...state.mastered],favorites:[...state.favorites],notes:state.notes}));
  const esc = value => String(value).replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));

  function filteredPoints() {
    const query = state.search.trim().toLowerCase();
    return points.filter(p => {
      if (state.meridian !== 'all' && p.meridian !== state.meridian) return false;
      if (state.region !== 'all' && p.region !== state.region) return false;
      if (state.tag !== 'all' && !p.tags.includes(state.tag)) return false;
      if (!query) return true;
      const m = meridianOf(p.meridian);
      return [p.code,p.name,p.pinyin,p.location,p.landmark,p.actions.join(' '),p.indications.join(' '),m && m.name].join(' ').toLowerCase().includes(query);
    });
  }
  function displayedPoints() {
    const list = filteredPoints();
    const cleanOverview = state.mode === 'overview' && !state.search && state.region === 'all' && state.tag === 'all';
    return cleanOverview ? list.filter(p => !p.tags.includes('标准目录')) : list;
  }

  function navButton(id, label, code, color) {
    const active = state.meridian === id ? ' active' : '';
    return `<button class="meridian-button${active}" data-meridian="${id}"><i class="meridian-swatch" style="background:${color}"></i><span class="meridian-code">${code}</span><span class="meridian-name">${label}</span></button>`;
  }
  function renderNav() {
    const primary = meridians.filter(m => m.category === 'primary');
    const extra = meridians.filter(m => m.category === 'extra');
    byId('primaryNav').innerHTML = navButton('all','全部经络','ALL','#b9a57f') + primary.map(m => navButton(m.id,m.name,m.id,m.color)).join('');
    byId('extraNav').innerHTML = extra.map(m => navButton(m.id,m.name,m.id,m.color)).join('');
    document.querySelectorAll('[data-meridian]').forEach(btn => btn.addEventListener('click', () => {
      state.meridian = btn.dataset.meridian; state.selected = null; state.search = ''; byId('globalSearch').value = ''; renderAll(); persist();
    }));
  }

  function renderProgress() {
    const pct = Math.round((state.mastered.size / points.length) * 100);
    byId('progressText').textContent = `${pct}%`;
    byId('progressBar').style.width = `${pct}%`;
    byId('masteredCount').textContent = `${state.mastered.size} 个穴位已掌握`;
    byId('totalPointCount').textContent = `${points.length} 个核心穴位`;
    byId('meridianCount').textContent = meridians.length;
  }

  function renderFilters() {
    const regions = ['all', ...DATA.regions];
    byId('regionFilters').innerHTML = regions.map(r => `<button class="filter-chip${state.region === r ? ' active' : ''}" data-region="${r}">${r === 'all' ? '全部' : r}</button>`).join('');
    const tags = ['all', ...DATA.tags];
    byId('tagFilters').innerHTML = tags.map(t => `<button class="filter-chip${state.tag === t ? ' active' : ''}" data-tag="${t}">${t === 'all' ? '全部' : t}</button>`).join('');
    document.querySelectorAll('[data-region]').forEach(btn => btn.addEventListener('click', () => { state.region = btn.dataset.region; renderAll(); }));
    document.querySelectorAll('[data-tag]').forEach(btn => btn.addEventListener('click', () => { state.tag = btn.dataset.tag; renderAll(); }));
  }

  function renderFocus() {
    const m = state.meridian === 'all' ? null : meridianOf(state.meridian);
    if (!m) {
      byId('sectionEyebrow').textContent = 'OVERVIEW · 20 VESSELS';
      byId('pageTitle').textContent = state.mode === 'points' ? '穴位库' : '经络总览';
      byId('pointsHeading').textContent = state.mode === 'points' ? '全部核心穴位' : '临床高频穴位';
      byId('meridianFocus').innerHTML = `<div><div class="focus-kicker"><i style="background:#b9a57f"></i>CORE CURRICULUM</div><div class="focus-name">二十经脉框架</div><div class="focus-pinyin">十二正经 · 任督二脉 · 其余奇经</div><p class="focus-summary">以手足阴阳、表里关系和循行主线建立全局地图。标准 361 穴位归属于十四经脉，奇经八脉用于理解交会、调节与临床联想。</p></div><div class="focus-meta"><div class="meta-chip"><span>正经</span><strong>12 条</strong></div><div class="meta-chip"><span>奇经</span><strong>8 条</strong></div><div class="meta-chip"><span>标准穴位</span><strong>${points.length} 个</strong></div><div class="meta-chip"><span>学习方式</span><strong>定位 · 主治 · 复习</strong></div></div><div class="focus-mark"></div>`;
    } else {
      byId('sectionEyebrow').textContent = `${m.id} · ${m.category === 'primary' ? 'PRIMARY MERIDIAN' : 'EXTRAORDINARY VESSEL'}`;
      byId('pageTitle').textContent = m.name;
      byId('pointsHeading').textContent = `${m.name} · 核心穴位`;
      const list = points.filter(p => p.meridian === m.id);
      byId('meridianFocus').innerHTML = `<div><div class="focus-kicker"><i style="background:${m.color}"></i>${m.yinYang} · ${m.handFoot}</div><div class="focus-name">${m.name}</div><div class="focus-pinyin">${m.pinyin}</div><p class="focus-summary">${m.summary}</p></div><div class="focus-meta"><div class="meta-chip"><span>表里关系</span><strong>${m.relation.replace('表里：','')}</strong></div><div class="meta-chip"><span>五行</span><strong>${m.element}</strong></div><div class="meta-chip"><span>核心穴位</span><strong>${list.length} 个</strong></div><div class="meta-chip"><span>临床焦点</span><strong>${m.focus.slice(0,8)}…</strong></div></div><div class="focus-mark"></div>`;
    }
  }

  function svgEl(name, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attrs || {}).forEach(([k,v]) => el.setAttribute(k, v));
    return el;
  }
  function renderBodyMap() {
    const canvas = byId('body3dCanvas');
    const hint = byId('body3dHint');
    const controls = byId('anatomyControls');
    canvas.style.display = 'block'; hint.style.display = 'block'; controls.hidden = false;
    render3D();
    return;
    const torso = svgEl('g', {});
    torso.appendChild(svgEl('circle', {cx:150,cy:54,r:24,class:'body-outline'}));
    torso.appendChild(svgEl('path', {d:'M137 76 C130 84 123 96 121 120 L117 186 C120 205 128 222 136 240 L130 328 L112 470 L128 470 L149 334 L171 470 L188 470 L170 328 L164 240 C174 222 181 205 183 186 L179 120 C177 96 170 84 163 76 Z',class:'body-outline'}));
    torso.appendChild(svgEl('path', {d:'M123 100 C107 112 94 133 86 157 L66 245 L80 250 L108 179 M177 100 C193 112 206 133 214 157 L234 245 L220 250 L192 179',class:'body-outline'}));
    torso.appendChild(svgEl('path', {d:'M145 78 L145 325 M155 78 L155 325 M126 138 C143 147 157 147 174 138 M132 242 C145 248 155 248 168 242',class:'body-outline-detail'}));
    svg.appendChild(torso);
    const visible = displayedPoints().filter(p => p.view === state.view);
    const activeId = state.meridian;
    const traces = [
      ['M150 30 C146 90 153 130 150 178 C147 230 153 280 151 330 C150 390 151 450 150 535','#b36b54'],
      ['M132 60 C125 106 115 160 118 210 C121 270 122 338 120 420','#5d8f80'],
      ['M170 60 C180 112 188 160 184 215 C180 270 191 342 196 438','#c6813c'],
      ['M151 105 C140 145 132 190 136 245 C140 300 136 370 130 520','#668d72']
    ];
    traces.forEach((t, i) => { const p = svgEl('path',{d:t[0],stroke:t[1],class:`meridian-trace${activeId !== 'all' && i === (['DU','LU','ST','LR'].indexOf(activeId)) ? ' active' : ''}`}); svg.appendChild(p); });
    visible.forEach(p => {
      const m = meridianOf(p.meridian); const g = svgEl('g',{class:`point-marker${state.selected === p.code ? ' active' : ''}`,transform:`translate(${p.x} ${p.y})`,'data-point':p.code});
      g.appendChild(svgEl('circle',{r:4,fill:m.color}));
      const text = svgEl('text',{x:7,y:2}); text.textContent = p.code; g.appendChild(text); svg.appendChild(g);
      g.addEventListener('click', () => { state.selected = p.code; renderAll(); persist(); });
    });
  }

  function render3D() {
    const canvas = byId('body3dCanvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
    const W = rect.width, H = rect.height, zoom = body3d.zoom, layer = body3d.layer;
    ctx.clearRect(0,0,W,H);
    const project = (x,y,z) => {
      const cy = Math.cos(body3d.yaw), sy = Math.sin(body3d.yaw);
      const xr = x * cy + z * sy, zr0 = -x * sy + z * cy;
      const cp = Math.cos(body3d.pitch), sp = Math.sin(body3d.pitch);
      const yr = y * cp - zr0 * sp, zr = y * sp + zr0 * cp;
      const f = 1 / (1 + zr * .30);
      return {x:W/2 + xr * W * .31 * f * zoom, y:H*.51 - yr * H * .37 * f * zoom, f, z:zr};
    };
    const ellipse = (x,y,z,rx,ry,color,alpha=1) => {
      const q = project(x,y,z); ctx.save(); ctx.globalAlpha = alpha; ctx.translate(q.x,q.y); ctx.scale(q.f, q.f); const g=ctx.createRadialGradient(-rx*W*.07,-ry*H*.06,2,0,0,Math.max(rx*W*.29,ry*H*.22)); g.addColorStop(0,'rgba(255,255,255,.72)'); g.addColorStop(.3,color); g.addColorStop(1,'rgba(24,59,54,.18)'); ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(0,0,rx*W*.29*zoom,ry*H*.22*zoom,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    };
    const ball = (x,y,z,r,color,alpha=1) => ellipse(x,y,z,r,r,color,alpha);
    const line3 = (a,b,color,width=2,alpha=1) => { const p=project(...a), q=project(...b); ctx.save(); ctx.globalAlpha=alpha; ctx.strokeStyle=color; ctx.lineWidth=width*q.f*zoom; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke(); ctx.restore(); };
    ctx.fillStyle='rgba(24,59,54,.09)'; ctx.beginPath(); ctx.ellipse(W/2,H*.91,W*.22,H*.035,0,0,Math.PI*2); ctx.fill();
    line3([-.26,1.03,0],[.26,1.03,0],'#c3d0c5',.03,1); // keeps a stable 3D origin for projection
    const skinAlpha = layer==='skin' ? 1 : .18;
    ellipse(0,1.31,0,.22,.25,'#dfe8df',skinAlpha);
    ellipse(0,.62,0,.40,.67,'#e8eee7',skinAlpha);
    ellipse(0,-.10,0,.35,.28,'#dce7df',skinAlpha);
    line3([-.31,1.02,0],[-.58,.48,.03],'#d0ddd3',.11,skinAlpha); line3([-.58,.48,.03],[-.66,-.08,.05],'#d0ddd3',.085,skinAlpha);
    line3([.31,1.02,0],[.58,.48,.03],'#d0ddd3',.11,skinAlpha); line3([.58,.48,.03],[.66,-.08,.05],'#d0ddd3',.085,skinAlpha);
    line3([-.18,-.27,0],[-.20,-.93,.02],'#d0ddd3',.15,skinAlpha); line3([-.20,-.93,.02],[-.25,-1.42,.04],'#d0ddd3',.10,skinAlpha);
    line3([.18,-.27,0],[.20,-.93,.02],'#d0ddd3',.15,skinAlpha); line3([.20,-.93,.02],[.25,-1.42,.04],'#d0ddd3',.10,skinAlpha);
    if(layer==='skin'){
      ball(-.12,1.34,.22,.025,'rgba(24,59,54,.72)'); ball(.12,1.34,.22,.025,'rgba(24,59,54,.72)');
      line3([-.06,1.24,.24],[0,1.21,.27],'rgba(24,59,54,.5)',.012); line3([0,1.21,.27],[.06,1.24,.24],'rgba(24,59,54,.5)',.012);
      line3([-.05,1.16,.24],[0,1.14,.25],'rgba(184,92,81,.7)',.012); line3([0,1.14,.25],[.05,1.16,.24],'rgba(184,92,81,.7)',.012);
      ball(-.42,.99,.06,.10,'#d7e3da'); ball(.42,.99,.06,.10,'#d7e3da');
      ball(-.58,-.08,.07,.075,'#d7e3da'); ball(.58,-.08,.07,.075,'#d7e3da');
      ball(-.25,-1.42,.10,.08,'#d7e3da'); ball(.25,-1.42,.10,.08,'#d7e3da');
    }
    if(layer==='muscle'){
      ellipse(-.18,.73,.22,.12,.42,'rgba(191,99,92,.78)'); ellipse(.18,.73,.22,.12,.42,'rgba(191,99,92,.78)');
      ellipse(-.15,.05,.2,.13,.28,'rgba(191,99,92,.72)'); ellipse(.15,.05,.2,.13,.28,'rgba(191,99,92,.72)');
      line3([-.24,-.24,.22],[-.2,-.92,.22],'rgba(191,99,92,.8)',.07); line3([.24,-.24,.22],[.2,-.92,.22],'rgba(191,99,92,.8)',.07);
    } else if(layer==='bone'){
      line3([0,1.44,.25],[0,-1.38,.25],'rgba(206,171,112,.95)',.035);
      line3([-.18,1.02,.25],[-.55,.48,.2],'rgba(206,171,112,.9)',.035); line3([.18,1.02,.25],[.55,.48,.2],'rgba(206,171,112,.9)',.035);
      line3([-.16,-.2,.25],[-.2,-1.38,.2],'rgba(206,171,112,.9)',.05); line3([.16,-.2,.25],[.2,-1.38,.2],'rgba(206,171,112,.9)',.05);
      for(let i=0;i<4;i++){const y=.78-i*.16; line3([-.28,y,.24],[.28,y,.24],'rgba(206,171,112,.55)',.018);}
    } else if(layer==='organs'){
      ellipse(-.13,.70,.28,.13,.16,'rgba(126,155,191,.9)'); ellipse(.13,.70,.28,.13,.16,'rgba(126,155,191,.9)');
      ellipse(.08,.33,.3,.18,.18,'rgba(185,103,91,.9)'); ellipse(-.14,.25,.3,.14,.10,'rgba(194,151,87,.88)');
      ellipse(-.18,-.02,.3,.09,.15,'rgba(141,120,170,.88)'); ellipse(.18,-.02,.3,.09,.15,'rgba(141,120,170,.88)');
    }
    // Subtle central meridian guide and the selected meridian trace.
    line3([0,1.5,.23],[0,-1.5,.23],'#b8c9bd',.016,.9);
    const visible = filteredPoints();
    const selectedPoints = state.meridian === 'all' ? [] : visible.filter(p=>p.meridian===state.meridian).sort((a,b)=>a.y-b.y);
    if (selectedPoints.length > 1) selectedPoints.slice(1).forEach((p,i)=>{ const a=selectedPoints[i], z1=a.view==='back' ? -.25 : .25, z2=p.view==='back' ? -.25 : .25; line3([(a.x-150)/125,(280-a.y)/190,z1],[(p.x-150)/125,(280-p.y)/190,z2],meridianOf(p.meridian).color,.035,.9); });
    const ordered = visible.map(p=>({p, q:project((p.x-150)/125,(280-p.y)/190,p.view==='back' ? -.25 : .25)})).sort((a,b)=>a.q.z-b.q.z);
    ordered.forEach(({p,q})=>{ const color=meridianOf(p.meridian).color; ctx.save(); ctx.globalAlpha=.93; ctx.fillStyle=color; ctx.beginPath(); ctx.arc(q.x,q.y,Math.max(2.4,3.5*q.f*zoom),0,Math.PI*2); ctx.fill(); if(state.selected===p.code){ctx.strokeStyle='#183b36';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x,q.y,7,0,Math.PI*2);ctx.stroke();} if(state.selected===p.code || state.meridian===p.meridian){ctx.fillStyle='#183b36';ctx.font='700 9px Segoe UI, Microsoft YaHei';ctx.fillText(p.code,q.x+7,q.y+3);} ctx.restore(); });
    if (!body3d.bound) {
      body3d.bound = true;
      canvas.addEventListener('pointerdown', e=>{body3d.dragging=true;body3d.moved=false;body3d.lastX=e.clientX;body3d.lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
      canvas.addEventListener('pointermove', e=>{if(!body3d.dragging)return;const dx=e.clientX-body3d.lastX,dy=e.clientY-body3d.lastY;if(Math.abs(dx)+Math.abs(dy)>2)body3d.moved=true;body3d.yaw+=dx*.012;body3d.pitch=Math.max(-1.35,Math.min(1.35,body3d.pitch+dy*.010));body3d.lastX=e.clientX;body3d.lastY=e.clientY;render3D();});
      canvas.addEventListener('pointerup', e=>{body3d.dragging=false;try{canvas.releasePointerCapture(e.pointerId);}catch(_){}});
      canvas.addEventListener('wheel', e=>{e.preventDefault();body3d.zoom=Math.max(.72,Math.min(1.35,body3d.zoom+(e.deltaY<0?.06:-.06)));render3D();},{passive:false});
      canvas.addEventListener('click', e=>{if(body3d.moved){body3d.moved=false;return;}const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let hit=null,dist=14;filteredPoints().forEach(p=>{const q=project((p.x-150)/125,(280-p.y)/190,p.view==='back' ? -.25 : .25),d=Math.hypot(q.x-x,q.y-y);if(d<dist){hit=p;dist=d;}});if(hit){state.selected=hit.code;setDrawer('detail',true);renderAll();persist();}});
      canvas.addEventListener('dblclick',()=>{body3d.yaw=-.1;body3d.pitch=.02;body3d.zoom=1;render3D();});
      document.querySelectorAll('[data-layer]').forEach(btn=>btn.addEventListener('click',()=>{body3d.layer=btn.dataset.layer;document.querySelectorAll('[data-layer]').forEach(x=>x.classList.toggle('active',x===btn));render3D();}));
      byId('reset3D').addEventListener('click',()=>{body3d.yaw=-.1;body3d.pitch=.02;body3d.zoom=1;render3D();});
    }
  }

  function renderPoints() {
    const list = displayedPoints();
    byId('resultCount').textContent = `${list.length} 个结果`;
    byId('pointGrid').innerHTML = list.length ? list.map(p => {
      const mastered = state.mastered.has(p.code);
      return `<article class="point-card${state.selected === p.code ? ' selected' : ''}${mastered ? ' mastered' : ''}" data-point-card="${p.code}"><div class="point-top"><span class="point-code">${p.code}</span><span class="point-status">✓</span></div><div class="point-name">${p.name}</div><div class="point-pinyin">${p.pinyin}</div><div class="point-tags">${p.tags.slice(0,2).map(t=>`<span class="point-tag">${t}</span>`).join('')}</div></article>`;
    }).join('') : `<div class="no-results">没有找到匹配的穴位。试试编码、中文名或主治词。</div>`;
    document.querySelectorAll('[data-point-card]').forEach(card => card.addEventListener('click', () => { state.selected = card.dataset.pointCard; setDrawer('detail',true); renderAll(); persist(); }));
  }

  function renderDetail() {
    const p = pointOf(state.selected);
    if (!p) { byId('detailEmpty').hidden = false; byId('detailContent').hidden = true; return; }
    const m = meridianOf(p.meridian); const mastered = state.mastered.has(p.code); const favorite = state.favorites.has(p.code);
    byId('detailEmpty').hidden = true; byId('detailContent').hidden = false;
    byId('detailContent').innerHTML = `<div class="detail-topline"><span class="detail-code">${p.code} · ${p.region}</span><div class="detail-actions"><button class="detail-action${favorite?' active':''}" id="favoritePoint" title="收藏">☆</button><button class="detail-action" id="closeDetail" title="关闭">×</button></div></div><div class="detail-name">${p.name}</div><div class="detail-pinyin">${p.pinyin}</div><div class="detail-hero"><i class="detail-meridian-dot" style="background:${m.color}"></i><div><strong>${m.name}</strong><span>${m.relation} · ${m.element} · ${m.yinYang}</span></div></div><div class="detail-block"><h4>体表定位</h4><p>${p.location}</p><p style="margin-top:6px;color:var(--muted);font-size:10px">标志：${p.landmark} · 以同身寸为单位</p><div class="source-status ${p.locationStatus==='needs_review'?'needs-review':''}">${p.locationStatus==='needs_review'?'定位待逐条教材复核':'已整理定位摘要'} · 来源：${p.sources.join('、')}</div></div><div class="detail-block"><h4>主要作用</h4><div class="detail-list">${p.actions.map(x=>`<span>${x}</span>`).join('')}</div></div><div class="detail-block"><h4>常见学习主治</h4><p>${p.indications.join(' · ')}</p></div><div class="detail-block"><h4>我的学习笔记</h4><textarea id="pointNote" class="note-textarea" placeholder="记录记忆口诀、配伍或老师讲解……">${esc(state.notes[p.code] || '')}</textarea><div class="note-actions"><button class="note-save" id="saveNote">保存笔记</button><span id="noteSaved">${state.notes[p.code] ? '已保存到本机' : '仅保存在当前浏览器'}</span></div></div><div class="detail-block"><h4>安全提醒</h4><div class="safety-box">${p.safety}</div></div><button class="master-button${mastered?' is-mastered':''}" id="masterPoint">${mastered?'✓ 已掌握 · 点击取消':'标记为已掌握'}</button>`;
    byId('favoritePoint').addEventListener('click', () => { state.favorites.has(p.code) ? state.favorites.delete(p.code) : state.favorites.add(p.code); renderDetail(); persist(); });
    byId('closeDetail').addEventListener('click', () => { state.selected = null; renderAll(); persist(); });
    byId('saveNote').addEventListener('click', () => { state.notes[p.code] = byId('pointNote').value.trim(); byId('noteSaved').textContent = '已保存到本机'; persist(); });
    byId('masterPoint').addEventListener('click', () => { state.mastered.has(p.code) ? state.mastered.delete(p.code) : state.mastered.add(p.code); renderAll(); persist(); });
  }

  function renderQuiz() {
    const p = pointOf(state.quizCode);
    if (!p) return;
    const m = meridianOf(p.meridian);
    const field = state.quizField === 'location' ? '体表定位' : '常见学习主治';
    const answer = state.quizField === 'location' ? `${p.location}。标志是${p.landmark}。` : p.indications.join('、');
    byId('quizModal').hidden = false;
    byId('quizBody').innerHTML = `<div class="quiz-question-label">请回忆这条穴位卡的${field}</div><div class="quiz-question">${p.code} · ${p.name}</div><div class="quiz-meridian">${m.name} · ${p.region}</div>${state.quizRevealed ? `<div class="quiz-answer"><strong>参考答案</strong>${answer}</div>` : `<div class="quiz-answer"><strong>先在脑中回答</strong>定位时先找骨性标志，再用同身寸校正。</div>`}<div class="quiz-actions">${state.quizRevealed ? '<button class="quiz-primary" id="nextQuiz">下一题</button>' : '<button class="quiz-primary" id="revealQuiz">显示答案</button>'}<button class="quiz-secondary" id="markQuiz">${state.mastered.has(p.code) ? '✓ 已掌握' : '标记掌握'}</button></div><div class="quiz-score">本次已复习 ${state.quizCount} 题 · 记录保存在当前浏览器</div>`;
    if (byId('revealQuiz')) byId('revealQuiz').addEventListener('click', () => { state.quizRevealed = true; renderQuiz(); });
    if (byId('nextQuiz')) byId('nextQuiz').addEventListener('click', nextQuiz);
    byId('markQuiz').addEventListener('click', () => { state.mastered.has(p.code) ? state.mastered.delete(p.code) : state.mastered.add(p.code); renderQuiz(); renderProgress(); renderPoints(); persist(); });
  }
  function nextQuiz() {
    const list = filteredPoints(); if (!list.length) return;
    const next = list[Math.floor(Math.random()*list.length)];
    state.quizCode = next.code; state.quizField = Math.random() > .5 ? 'location' : 'indications'; state.quizRevealed = false; state.quizCount += 1; renderQuiz();
  }
  function openQuiz() { state.quizCount = 0; nextQuiz(); }

  function renderAll() { renderNav(); renderProgress(); renderFilters(); renderFocus(); renderBodyMap(); renderPoints(); renderDetail(); }
  function setDrawer(name, open) { const panel=name==='sidebar'?document.querySelector('.sidebar'):byId('detailPanel'); if(panel)panel.classList.toggle('drawer-open',open); const anyOpen=document.querySelector('.sidebar.drawer-open')||byId('detailPanel').classList.contains('drawer-open'); byId('drawerBackdrop').hidden=!anyOpen; }

  byId('globalSearch').addEventListener('input', e => { state.search = e.target.value; renderAll(); });
  byId('filterButton').addEventListener('click', () => { const drawer = byId('filterDrawer'); drawer.hidden = !drawer.hidden; });
  byId('menuToggle').addEventListener('click', () => { setDrawer('sidebar',!document.querySelector('.sidebar').classList.contains('drawer-open')); });
  byId('detailToggle').addEventListener('click', () => { setDrawer('detail',!byId('detailPanel').classList.contains('drawer-open')); });
  byId('drawerBackdrop').addEventListener('click', () => { setDrawer('sidebar',false); setDrawer('detail',false); });
  document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => { state.view = btn.dataset.view; document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x===btn)); renderBodyMap(); }));
  document.querySelectorAll('[data-mode]').forEach(btn => btn.addEventListener('click', () => { state.mode = btn.dataset.mode; document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===btn)); renderFocus(); renderPoints(); persist(); }));
  byId('randomPoint').addEventListener('click', () => { const list = filteredPoints(); if (!list.length) return; state.selected = list[Math.floor(Math.random()*list.length)].code; renderAll(); persist(); });
  byId('quizButton').addEventListener('click', openQuiz);
  byId('closeQuiz').addEventListener('click', () => { byId('quizModal').hidden = true; });
  byId('quizModal').addEventListener('click', e => { if (e.target === byId('quizModal')) byId('quizModal').hidden = true; });
  byId('frameworkButton').addEventListener('click', () => alert('学习框架提示\n\n络脉：重在沟通表里经脉。\n经别：重在加强脏腑与头面的联系。\n经筋：重在肌肉、关节与运动功能。\n\n本版本先聚焦十四经脉与核心穴位。'));
  byId('exportProgress').addEventListener('click', () => { const payload = {version:1,exportedAt:new Date().toISOString(),mastered:[...state.mastered],favorites:[...state.favorites],notes:state.notes}; const blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download='jingluo-study-progress.json'; link.click(); URL.revokeObjectURL(url); });
  byId('importProgress').addEventListener('click', () => byId('importFile').click());
  byId('importFile').addEventListener('change', e => { const file=e.target.files && e.target.files[0]; if(!file)return; const reader=new FileReader(); reader.onload=()=>{ try { const payload=JSON.parse(reader.result); if(!Array.isArray(payload.mastered)||!Array.isArray(payload.favorites)||typeof payload.notes!=='object') throw new Error('format'); state.mastered=new Set(payload.mastered.filter(code=>pointOf(code))); state.favorites=new Set(payload.favorites.filter(code=>pointOf(code))); state.notes=Object.fromEntries(Object.entries(payload.notes).filter(([code])=>pointOf(code))); renderAll(); persist(); alert('学习记录已导入'); } catch (_) { alert('导入失败，请选择经络研习所导出的 JSON 文件'); } e.target.value=''; }; reader.readAsText(file); });
  byId('resetProgress').addEventListener('click', () => { if (!confirm('确定清除本机的已掌握、收藏和个人笔记吗？')) return; state.mastered.clear(); state.favorites.clear(); state.notes={}; renderAll(); persist(); });
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); byId('globalSearch').focus(); } });
  document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===state.view));
  document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x.dataset.mode===state.mode));
  renderAll();
})();
