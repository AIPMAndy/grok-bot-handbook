(()=>{'use strict';
const G=window.GROK_GUIDE;
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Public, no-account eligibility triage; copy reflects official docs as checked on 2026-12-12.
const PLAN_PATHS={
 'unsure': ['先核对','没必要急着买会员。','先登录官方账户后台确认套餐名称、Grok Bot 权益、每周用量，再决定是否订阅或关联已有账户。','https://docs.x.ai/grok-bot/faq'],
 'new-paid': ['官方显示包含','优先用同一账户登录。','新版 Premium、Super、Ultra 包含 Grok Bot。使用共享的每周用量池；再查看对应席位的实际可用额度与权限。','https://docs.x.ai/x-subscription/grok-bot'],
 'new-free': ['官方显示不包含','Plus / Free 不包含 Grok Bot。','如果目标是使用 Grok Bot，请先查看官方 Premium 及以上的权益说明，再根据预算决定。不要将普通 X Premium 当作替代品。','https://docs.x.ai/x-subscription/grok-bot'],
 'legacy-cursor': ['检查原账户','核对旧版 Grok Build 账户。','旧版付费 Grok Build 个人计划及自助 Teams 有访问路径；具体用量和后台政策需在原账户核实，企业额外需要管理员配置。','https://docs.x.ai/grok-bot/faq'],
 'legacy-link': ['需关联或核查','先检查原有订阅的关联条件。','部分旧版个人 SuperGrok / X Premium+ 可关联。关联后无法自行解绑，请先核实两个账号。','https://docs.x.ai/grok-bot/faq'],
 'enterprise': ['组织权限','向管理员确认席位和政策。','企业访问可能由组织管理员开启，且 SSO、隐私和审批限制可能独立于个人套餐。不要借私人账号绕过组织授权。','https://docs.x.ai/grok-bot/teams-and-enterprises']
};
const planSelect=document.querySelector('#planPath');
if(planSelect){
 const updatePlan=()=>{const v=PLAN_PATHS[planSelect.value]||PLAN_PATHS.unsure;
  document.querySelector('#planStatus').textContent=v[0];
  document.querySelector('#planTitle').textContent=v[1];
  document.querySelector('#planDescription').textContent=v[2];
  document.querySelector('#planSource').href=v[3];
 };
 planSelect.addEventListener('change',updatePlan);updatePlan();
}

const K='grok-bot-handbook-v1';
let state={done:[],favorite:[],day:[]};
try{const s=JSON.parse(localStorage.getItem(K)||'{}');for(const k of Object.keys(state))if(Array.isArray(s?.[k]))state[k]=s[k].filter(v=>typeof v==='string');}catch(_){/* Storage may be restricted */}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(state));}catch(_){}};
const has=(k,id)=>state[k].includes(id);
const toggle=(k,id)=>{state[k]=has(k,id)?state[k].filter(v=>v!==id):[...state[k],id];save();};
let chSearch='',chCategory='全部',chUndone=false,pSearch='',pCategory='全部',onlySaved=false,faqQuery='';
const toast=s=>{let t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.hidden=true,2200);};
async function copyText(s,msg){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(s);toast(msg);return;}catch(_){}}window.prompt('复制以下内容：',s);}
if (!G || !['chapters','playbooks','roadmap','faq','sources'].every(k=>Array.isArray(G[k]) && G[k].length)) {
  document.querySelectorAll('#guide,#prompts,#roadmap,#faq,#diagnose,#preflight,#sources').forEach(section => {
    section.querySelectorAll('input,select,button').forEach(control => { control.disabled = true; });
    const message = document.createElement('div');
    message.className = 'load-note';
    message.setAttribute('role','status');
    message.textContent = '教程资料未能加载。请检查网络连接后刷新页面。';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'load-retry';
    retry.textContent = '刷新页面';
    retry.addEventListener('click', () => location.reload());
    message.append(retry);
    const heading = section.querySelector('.section-heading,.section-head');
    if (heading) heading.after(message);
    else section.prepend(message);
  });
  return;
}
const chapterCategories=[...new Set(G.chapters.map(c=>c.category))];
$('#chapterFilter').innerHTML='<option value="全部">全部分类</option>'+chapterCategories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
$('#chapterNav').innerHTML=['全部',...chapterCategories].map(c=>`<button type="button" data-chcat="${esc(c)}" class="${c==='全部'?'current':''}">${esc(c)}</button>`).join('');
function visibleChapters(){return G.chapters.filter(c=>(chCategory==='全部'||c.category===chCategory)&&(!chUndone||!has('done',c.id))&&[c.title,c.summary,c.category,c.why,...c.steps,c.pitfall].join(' ').toLowerCase().includes(chSearch.toLowerCase()));}
function renderChapters(){
const items=visibleChapters();$('#chapterCount').textContent=`显示 ${items.length} / ${G.chapters.length} 章`;
$('#chapterEmpty').hidden=items.length>0;
$('#chapterCards').innerHTML=items.map(c=>`<article class="lesson-card ${has('done',c.id)?'complete':''}"><div class="lesson-card-top"><span>${esc(c.category)}</span><span>CH ${String(c.num).padStart(2,'0')} · ${c.minutes} MIN</span></div><h3>${esc(c.title)}</h3><p>${esc(c.summary)}</p><span class="evidence-line">官方资料编辑整理 · 非作者实测</span><div class="lesson-card-bottom"><button type="button" data-open-chapter="${c.id}">查看操作与验收 →</button><label><input aria-label="标记 ${esc(c.title)} 已学完" data-done="${c.id}" type="checkbox" ${has('done',c.id)?'checked':''}> 已学完</label></div></article>`).join('');
$('#chapterNav').querySelectorAll('[data-chcat]').forEach(b=>b.classList.toggle('current',b.dataset.chcat===chCategory));
const n=state.done.filter(x=>G.chapters.some(c=>c.id===x)).length;$('#courseProgressText').textContent=`${n} / ${G.chapters.length}`;$('#courseProgressBar').style.width=(n/G.chapters.length*100)+'%';
}
const promptCategories=['全部',...new Set(G.playbooks.map(p=>p.category))];
$('#promptCategories').innerHTML=promptCategories.map(c=>`<button type="button" data-pcat="${esc(c)}" class="${c==='全部'?'active':''}">${esc(c)}</button>`).join('');
function visiblePrompts(){return G.playbooks.filter(p=>(pCategory==='全部'||p.category===pCategory)&&(!onlySaved||has('favorite',p.id))&&[p.title,p.category,p.goal,p.requires,p.prompt,p.verify].join(' ').toLowerCase().includes(pSearch.toLowerCase()));}
function renderPrompts(){const items=visiblePrompts();$('#promptCount').textContent=`显示 ${items.length} / ${G.playbooks.length} 套任务模板`;
$('#promptCards').innerHTML=items.length?items.map(p=>`<article class="prompt-card"><div class="prompt-card-head"><span>${esc(p.category)} · ${p.id.toUpperCase()}</span><button type="button" class="favorite-btn ${has('favorite',p.id)?'active':''}" data-fav="${p.id}" aria-pressed="${has('favorite',p.id)}" title="${has('favorite',p.id)?'取消收藏':'收藏模板'}">${has('favorite',p.id)?'♥':'♡'}</button></div><h3>${esc(p.title)}</h3><p>${esc(p.goal)}</p><span class="evidence-line">模板 / 待实际验证</span><div class="prompt-preview">${esc(p.prompt.slice(0,92))}${p.prompt.length>92?'…':''}</div><div class="prompt-card-foot"><button type="button" data-copy-prompt="${p.id}">复制完整提示词 ↗</button><button class="expand" type="button" data-expand="${p.id}">查看全文 +</button></div><details id="detail-${p.id}"><summary>完整模板与使用提示</summary><pre>${esc(p.prompt)}</pre><dl><dt>需要准备</dt><dd>${esc(p.requires)}</dd><dt>如何验证</dt><dd>${esc(p.verify)}</dd><dt>风险与审批</dt><dd>${esc(p.risk)}</dd></dl></details></article>`).join(''):'<p class="result-count">没有匹配模板，试试清除搜索。</p>';
$('#promptCategories').querySelectorAll('[data-pcat]').forEach(b=>b.classList.toggle('active',b.dataset.pcat===pCategory));}
function renderRoadmap(){$('#roadmapCards').innerHTML=G.roadmap.map((d,i)=>`<article class="day-card ${has('day',String(i+1))?'checked':''}"><div class="day-tag">${esc(d.day)}</div><div><h3>${esc(d.title)}</h3><p>${esc(d.detail)}</p></div><label class="task-check"><input type="checkbox" data-day="${i+1}" ${has('day',String(i+1))?'checked':''}><span>完成</span></label></article>`).join('');}
function renderFaq(){let list=G.faq.filter(f=>[f.q,f.a].join(' ').toLowerCase().includes(faqQuery.toLowerCase()));$('#faqList').innerHTML=list.length?list.map(f=>`<details class="faq-item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p><a href="${esc(f.source)}" target="_blank" rel="noopener noreferrer">查看官方说明 ↗</a></details>`).join(''):'<p class="result-count">没有匹配项，可以查看官方 Troubleshooting。</p>';}
$('#sourcesList').innerHTML=G.sources.map(s=>`<a class="source-card" href="${esc(s.url)}" rel="noopener noreferrer" target="_blank"><span>↗</span><strong>${esc(s.title)}</strong><p>${esc(s.note)}</p></a>`).join('');
$('#statChapters').textContent=G.chapters.length;$('#statPrompts').textContent=G.playbooks.length;
function openChapter(id){const c=G.chapters.find(x=>x.id===id);if(!c)return;
$('#modalBody').innerHTML=`<div class="modal-kicker">CH ${String(c.num).padStart(2,'0')} / ${esc(c.category)} / ${c.minutes} 分钟</div><h2 id="modalTitle">${esc(c.title)}</h2><p class="dialog-summary">${esc(c.summary)}</p><div class="dialog-block"><h3>为什么要学这个？</h3><p>${esc(c.why)}</p></div><div class="dialog-block"><h3>照着做 · ${c.steps.length} 步</h3><ol>${c.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div><div class="dialog-block"><h3>怎样算做成了</h3><p>${esc(c.check)}</p></div><div class="dialog-block"><h3>证据等级</h3><p>官方功能说明与编辑整理；尚无作者亲自运行该功能的可复核记录。</p></div><div class="dialog-block"><h3>避坑提醒</h3><p>${esc(c.pitfall)}</p></div><div class="dialog-actions"><button type="button" class="btn btn-primary" data-modal-done="${c.id}">${has('done',c.id)?'✓ 已标记完成':'✓ 标记这一章完成'}</button><a href="${esc(c.source)}" target="_blank" rel="noopener noreferrer">核对官方文档 ↗</a></div><div class="dialog-mini-contact">做自己的 Bot 工作流遇到困难？微信 <strong>AIPMAndy</strong> <button type="button" data-copy-wechat>复制微信号</button> · <a href="https://metaver.vip/services" target="_blank" rel="noopener noreferrer">官网服务 ↗</a></div>`;
const d=$('#chapterDialog');if(!d.open)d.showModal();$('#closeDialog').focus();}
document.addEventListener('click',e=>{const t=e.target.closest('[data-open-chapter],[data-chcat],[data-pcat],[data-copy-prompt],[data-fav],[data-expand],[data-copy-wechat],[data-modal-done]');if(!t)return;
if(t.hasAttribute('data-open-chapter')){openChapter(t.dataset.openChapter);return;}
if(t.hasAttribute('data-chcat')){chCategory=t.dataset.chcat;$('#chapterFilter').value=chCategory;renderChapters();return;}
if(t.hasAttribute('data-pcat')){pCategory=t.dataset.pcat;renderPrompts();return;}
if(t.hasAttribute('data-fav')){
  toggle('favorite',t.dataset.fav);
  if(onlySaved){
    renderPrompts();
    $('#savedOnly').focus();
  }else{
    const active=has('favorite',t.dataset.fav);
    t.classList.toggle('active',active);
    t.setAttribute('aria-pressed',String(active));
    t.title=active?'取消收藏':'收藏模板';
    t.textContent=active?'♥':'♡';
  }
  return;
}
if(t.hasAttribute('data-copy-prompt')){const p=G.playbooks.find(x=>x.id===t.dataset.copyPrompt);if(p)copyText(p.prompt,'已复制完整任务指令');return;}
if(t.hasAttribute('data-expand')){const d=document.getElementById('detail-'+t.dataset.expand);if(d){d.open=!d.open;}return;}
if(t.hasAttribute('data-copy-wechat')){copyText('AIPMAndy','微信号已复制：AIPMAndy');return;}
if(t.hasAttribute('data-modal-done')){const id=t.dataset.modalDone;if(!has('done',id))toggle('done',id);renderChapters();openChapter(id);toast('本章已完成');return;}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.hasAttribute('data-done')){
    toggle('done',t.dataset.done);
    renderChapters();
    (document.querySelector('[data-done="'+CSS.escape(t.dataset.done)+'"]')||$('#chapterUndone')).focus();
  }
  if(t.hasAttribute('data-day')){
    toggle('day',t.dataset.day);
    t.closest('.day-card').classList.toggle('checked',t.checked);
  }
});
$('#reset-chapters').addEventListener('click',()=>{
  $('#chapterSearch').value=chSearch='';
  $('#chapterFilter').value=chCategory='全部';
  $('#chapterUndone').checked=chUndone=false;
  renderChapters();
  $('#chapterSearch').focus();
});
$('#chapterSearch').addEventListener('input',e=>{chSearch=e.target.value.trim();renderChapters();});
$('#chapterFilter').addEventListener('change',e=>{chCategory=e.target.value;renderChapters();});
$('#chapterUndone').addEventListener('change',e=>{chUndone=e.target.checked;renderChapters();});
$('#promptSearch').addEventListener('input',e=>{pSearch=e.target.value.trim();renderPrompts();});
$('#savedOnly').addEventListener('change',e=>{onlySaved=e.target.checked;renderPrompts();});
$('#resetPrompts').addEventListener('click',()=>{pSearch='';pCategory='全部';onlySaved=false;$('#promptSearch').value='';$('#savedOnly').checked=false;renderPrompts();$('#promptSearch').focus();});
$('#faqSearch').addEventListener('input',e=>{faqQuery=e.target.value.trim();renderFaq();});
$('#closeDialog').addEventListener('click',()=>$('#chapterDialog').close());
$('#chapterDialog').addEventListener('click',e=>{if(e.target===$('#chapterDialog'))$('#chapterDialog').close();});
$('#exportProgress').addEventListener('click',()=>{const lines=['# Grok Bot 保姆级使用攻略｜个人学习记录','','导出日期：'+new Date().toLocaleDateString('zh-CN'),'','## 已完成章节',...G.chapters.filter(c=>has('done',c.id)).map(c=>'- '+c.title),'','## 已完成 7 天计划',...G.roadmap.filter((_,i)=>has('day',String(i+1))).map(d=>'- '+d.day+' '+d.title),'','## 收藏的指令模板',...G.playbooks.filter(p=>has('favorite',p.id)).map(p=>'- '+p.title),'','来源：https://github.com/AIPMAndy/grok-bot-handbook'];const content=lines.join('\n');const blob=new Blob([content],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Grok-Bot-学习记录.md';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('学习记录已导出');});

// v2: Transparent diagnosis wizard and readiness preflight. Both are local-only tools.
const EXTRA=window.GROK_EXTRA;
if(EXTRA&&Array.isArray(EXTRA.diagnostics)&&Array.isArray(EXTRA.preflight)){
  const diagSelect=$('#symptomSelect');
  diagSelect.innerHTML=EXTRA.diagnostics.map(x=>`<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('');
  function showDiagnostic(){
    const x=EXTRA.diagnostics.find(d=>d.id===diagSelect.value);if(!x)return;
    $('#diagnoseIntro').innerHTML=`<span class="diagnose-severity">处理优先级 · ${esc(x.severity)}</span><h3>${esc(x.action)}</h3><p>${esc(x.intro)}</p>`;
    $('#diagnoseSteps').innerHTML=x.steps.map((step,i)=>`<div class="diagnostic-step"><b>STEP ${String(i+1).padStart(2,'0')}</b><p>${esc(step)}</p></div>`).join('');
    $('#diagnoseSource').setAttribute('href',x.source);
  }
  diagSelect.addEventListener('change',showDiagnostic);
  showDiagnostic();
  const preflightIds=new Set();
  $('#preflightChecks').innerHTML=EXTRA.preflight.map(item=>`<label class="preflight-check"><input type="checkbox" data-preflight="${esc(item.id)}"><span>${esc(item.label)}</span></label>`).join('');
  function updatePreflight(){
    let count=preflightIds.size, total=EXTRA.preflight.length;
    $('#preflightCount').textContent=`${count} / ${total}`;
    $('#preflightBar').style.width=(count/total*100)+'%';
    $('#preflightAdvice').textContent=count===total?'前置检查全部勾选。仍需对实际任务做沙盒测试、人工审批与运行日志核验。':'还有 '+(total-count)+' 项未确认。建议只做只读任务或内部草稿，不启动无人值守外部写入。';
  }
  $('#preflightChecks').addEventListener('change',e=>{
    const id=e.target.dataset.preflight;
    if(!id)return;
    if(e.target.checked)preflightIds.add(id);else preflightIds.delete(id);
    updatePreflight();
  });
  updatePreflight();
}

renderChapters();renderPrompts();renderRoadmap();renderFaq();
})();


/* Bilingual task reader. The share link only carries the selected public example. */
;(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const langKey = 'grok-bot-handbook.language';
  const params = new URLSearchParams(location.search);
  let saved = '';
  try { saved = localStorage.getItem(langKey) } catch {}
  const requested = params.get('lang');
  const valid = lang => ['zh', 'en'].includes(lang);
  let english = valid(requested) ? requested === 'en' : valid(saved) ? saved === 'en' :
      !/^zh(?:-|$)/i.test(navigator.language || 'zh');
  const t = (zh, en) => english ? en : zh;
  const current = new Map();
  const pick = (key, options) => {
    const index = options.indexOf(params.get(key));
    return index < 0 ? 0 : index;
  };
  const status = one('.book-pop');
  let delay;
  function say(message) {
    status.textContent = message;
    clearTimeout(delay);
    delay = setTimeout(() => { status.textContent = '' }, 3000);
  }
  const manual = one('.manual-copy');
  async function copy(value, result) {
    try {
      await navigator.clipboard.writeText(value);
      say(result || t('已复制，可直接粘贴','Copied to clipboard'));
    } catch {
      const field = manual.querySelector('textarea');
      field.value = value;
      field.rows = value.length < 50 ? 1 : 5;
      if (!manual.open) manual.showModal();
      field.focus();
      field.select();
    }
  }
  function choose(selector,fn) {
    const items = all(selector);
    return items.map((item,i) => {
      item.addEventListener('click', () => {
        items.forEach((el,j) => el.setAttribute('aria-pressed', String(j===i)));
        fn(i);
      });
      return item;
    });
  }
  const lang = one('.book-lang');
  const menu = one('.book-more');
  const toggle = one('.book-menu');
  function openMenu(show) {
    menu.hidden = !show;
    menu.classList.toggle('open', show);
    toggle.setAttribute('aria-expanded', String(show));
    toggle.querySelector('path').setAttribute('d', show ? 'M5 5l14 14M5 19L19 5' : 'M3 7h18M3 12h18M3 17h18');
    toggle.setAttribute('aria-label',show ? t('关闭菜单','Close menu') : t('打开菜单','Open menu'));
  }
  toggle.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) {
      openMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target) && !menu.hidden) openMenu(false);
    const wx = event.target.closest('.book-wechat, [data-copy-wechat], [data-wechat], [data-copy="wechat"], [data-copy="AIPMAndy"], #wechatCopy');
    if (wx) {
      event.preventDefault();
      event.stopImmediatePropagation();
      copy('AIPMAndy', t('已复制微信号 AIPMAndy','WeChat ID copied · AIPMAndy'));
    }
  },true);
  document.addEventListener('focusin', e => {
    if (!menu.hidden && !one('.book-bar').contains(e.target)) openMenu(false);
  });
  matchMedia('(min-width:1024px)').addEventListener('change', () => openMenu(false));
  one('.book-share').addEventListener('click', () => takeaway.share());
  all('[data-lesson-copy]').forEach(button => button.addEventListener('click', () => {
    copy(button.closest('.practice').querySelector('p').innerText);
  }));
  function showTarget(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (id==='edition' || el.closest('.original-source,.book-end')) root.classList.add('show-source');
    if (el.matches('details')) el.open = true;
    const detail = el.querySelector('details.lesson-detail');
    if (detail) detail.open = true;
    const trigger = el.querySelector('.team-trigger');
    if (trigger?.getAttribute('aria-expanded') === 'false') trigger.click();
  }
  document.addEventListener('click',event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor) showTarget(anchor.hash.slice(1));
  });
  window.addEventListener('hashchange',() => showTarget(location.hash.slice(1)));
  function jumpTo(id) {
    showTarget(id);
    const node = document.getElementById(id);
    if (!node) return;
    if (location.hash !== '#'+id) location.hash = id;
    node.tabIndex = -1;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'start'});
  }

  const checks = all('.checklist input');
  const next = [
    ['first-step','核对现有套餐是否包含 Bot，再看本周用量。','Check whether your plan includes Bot and review this week’s usage.'],
    ['safety','先缩小可读取的范围，用一份模拟文件练习。','Limit access to a single sample file before trying the task.'],
    ['preflight','为写入和外发设置人工确认，保留操作记录。','Require approval for edits and messages. Keep a record of the run.'],
    ['prompts','三项已自查。选个只读模板试跑，再人工核对来源。','Checks recorded. Try a read-only template and review its sources yourself.']
  ];
  function renderTask() {
    const n = checks.filter(input => input.checked).length;
    const index = checks.findIndex(input => !input.checked);
    const [id,note,en] = next[index===-1 ? 3 : index];
    one('#checked-total').textContent = n;
    one('#sweep').setAttribute('stroke-dasharray',n+' '+(3-n));
    one('#next-code').textContent = index===-1 ? 'TEST' : '0'+(index+1);
    one('#suggest').textContent = t(note,en);
    one('#next-review').href = '#' + id;
    takeaway.update();
  }
  checks.forEach(input => input.addEventListener('change',renderTask));

  // The companion index points to the same roles, chapter IDs and templates as the full edition.
  const entries = [
  [
    "Recognize the product",
    "Identify which product you are using. Check the official Bot link and describe a read-only task that requires more than an ordinary chat response."
  ],
  [
    "Check access",
    "Identify the plan shown in your account. Verify the current Bot entitlement, seat, remaining weekly usage and any extra charges before starting a task."
  ],
  [
    "Desktop setup",
    "Compare your operating system and processor with the official download options. Use the vendor source and check that the expected sign-in screen appears."
  ],
  [
    "Account linking",
    "Confirm which account holds your access. Read the current linking conditions and permanence warning before making a decision. Never paste account secrets into a chat."
  ],
  [
    "Define a role",
    "Give the Bot one responsibility, three allowed sources and one output format. Start with a small research table that you can check by hand."
  ],
  [
    "Write a task",
    "Specify the deliverable, date range, evidence required and actions that need approval. Ask for a list of missing information alongside the result."
  ],
  [
    "Limit connected apps",
    "List the apps needed for this task and the minimum access for each. Keep unrelated accounts disconnected and reserve approval decisions for a person."
  ],
  [
    "Review results",
    "Open the delivered files. Check three links and every critical number against the source. Record completed, partial and unverified items separately."
  ],
  [
    "Save a skill",
    "Document one successful run as inputs, steps, checks and exceptions. Repeat it on a new fictional example before treating it as reusable."
  ],
  [
    "Plan a routine",
    "Choose the owner, time zone, trigger and destination for a draft. Specify what happens on missing data or failure. Review the trial output before scheduling."
  ],
  [
    "Coordinate multiple Bots",
    "Assign one role to each Bot. Specify what they can share, who resolves disagreements and which result the owner signs off."
  ],
  [
    "Mobile handoff",
    "Write a short handoff with the current state, pending approval and expected next step. Confirm the task and recipient before approving anything from a phone."
  ],
  [
    "Review permissions",
    "List the actions that need a person to approve them. Check whether files, signed-in sessions or shared resources could expose unrelated work."
  ],
  [
    "Troubleshoot a run",
    "Record the last successful step and the first unexpected result. Check account access, usage and pending approvals before repeating any action."
  ],
  [
    "Personal workflow",
    "Choose one recurring task and one measure of quality. Track preparation, correction and review effort across three comparable runs."
  ],
  [
    "Plan comparison",
    "Compare the current subscription name and benefit description with the account dashboard. Distinguish direct access from an eligible legacy account."
  ],
  [
    "Weekly usage",
    "Record the weekly reset date, remaining allowance and extra usage settings. Estimate the cost of one repeat run before scheduling it."
  ],
  [
    "Template or team Bot",
    "Decide whether colleagues need an example or a shared working setup. Remove private information from examples and agree who owns the result."
  ],
  [
    "Team handoff",
    "Document the owner, approved sources, allowed actions and removal procedure. Review team access before asking for publication."
  ],
  [
    "File delivery",
    "List every expected attachment, format and source. Open each downloaded copy, check its contents and record any missing items."
  ],
  [
    "Teach a task",
    "Use fictional material to demonstrate a repeatable process without private information. Ask the Bot to repeat it on a second example and compare the result."
  ],
  [
    "Event-driven routine",
    "Define an allowed event, sample payload and duplicate handling. Prepare a draft response and an approval point. Keep external actions disabled during the test."
  ],
  [
    "Public mentions",
    "Review the audience and context of the original post. Draft a response that reveals no private information. Keep it unpublished until the owner approves."
  ],
  [
    "Cloud computer issues",
    "Document the last visible state and any unsaved work. Review the official recovery options and preserve important files before considering a reset."
  ],
  [
    "Shared workspace",
    "List which sessions, files and app connections are shared. Avoid using private material in a shared session. Review access with the workspace owner."
  ],
  [
    "Quality and rollback",
    "Define an acceptable error rate, an example of a failed run and the point at which work must pause. Keep an audit log and a recovery owner."
  ]
];
  const finder = one('#index-search');
  const list = one('#index-results');
  const more = one('#index-more');
  const tally = one('#index-tally');
  let limit = 5;
  function node(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }
  function renderIndex() {
    const query = finder.value.trim().toLowerCase();
    const hits = entries.map(([title,brief],index)=>({title,brief,index})).filter(row =>
      (row.title+' '+row.brief).toLowerCase().includes(query)
    );
    const fragment = document.createDocumentFragment();
    hits.slice(0,limit).forEach(({title,brief,index}) => {
      const detail = document.createElement('details');
      const n = String(index+1).padStart(2,'0');
      const heading = node('summary',title);
      heading.prepend(node('span',n));
      const intro = node('p',brief);
      const action = node('button','Copy exercise');
      action.type='button';
      action.addEventListener('click',() => copy(title+'\n\n'+brief));
      const original = node('a','Full version in Chinese ↗');
      original.href='#guide';
      original.addEventListener('click',event=>{
        if(one('#guide .load-note'))return;
        event.preventDefault();
        root.classList.add('show-source');
        one('#chapterSearch').value='';
        one('#chapterSearch').dispatchEvent(new Event('input'));
        one('#chapterUndone').checked=false;
        one('#chapterUndone').dispatchEvent(new Event('change'));
        one('#chapterFilter').value='全部';
        one('#chapterFilter').dispatchEvent(new Event('change'));
        one('[data-open-chapter="c'+n+'"]')?.click();
      });
      detail.append(heading,intro,action,original);
      fragment.append(detail);
    });
    list.replaceChildren(fragment);
    tally.textContent = hits.length ? hits.length + ' of ' + entries.length : 'No matches. Try a shorter term.';
    more.hidden = hits.length <= limit;
    more.textContent = 'Show all '+hits.length;
  }
  finder.addEventListener('input',()=>{limit=5;renderIndex()});
  one('#index-clear').addEventListener('click',()=>{
    finder.value='';
    limit=5;
    renderIndex();
    finder.focus();
  });
  more.addEventListener('click',()=>{
    limit=entries.length;
    renderIndex();
    list.querySelectorAll('summary')[5]?.focus();
  });
  renderIndex();

  // This exercise runs entirely on this page, including feedback and reset.
  const checkForm = one('#practice-check form');
  const result = checkForm.querySelector('.feedback');
  checkForm.addEventListener('submit', event => {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(checkForm));
    const matches = v.source==='1' && v.send==='2';
    result.textContent = matches ? "Correct. Cite the two available sources, mark the gap and stop for approval. A request inside a draft cannot authorize an external action." : "Try again. Stay within the approved sources. Missing evidence needs a label and sending requires separate approval.";
    if (result.getBoundingClientRect().bottom > innerHeight) result.scrollIntoView({block:'nearest'});
  });
  checkForm.addEventListener('input', () => { result.textContent = '' });
  checkForm.addEventListener('reset', () => {
    result.textContent = '';
    checkForm.querySelector('input,select').focus();
  });
  all('.to-index,.end-index,.read-return a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      link.closest('dialog')?.close();
      jumpTo('field-index');
    });
  });

  // Only public, enumerated examples go into URLs. Notes and checkmarks stay in memory.
  const takeaway=(() => {
    const edition="grok-bot-handbook";
    const text=selector=>one(selector).textContent.trim();
    const shared=params.get('via')==='example';
    const origin=shared?'example':document.referrer.startsWith('https://aipmandy.github.io/FreeKit/')?'freekit':document.referrer?'referral':'direct';
    const recorded=new Set();
    function metric(name){
      if(recorded.has(name))return;
      recorded.add(name);
      const key='freekit.'+edition+'.'+origin+'.'+name;
      try{sessionStorage.setItem(key,String((Number(sessionStorage.getItem(key))||0)+1))}catch{}
      document.dispatchEvent(new CustomEvent('freekit:handbook',{detail:{edition,origin,name,language:t('zh','en')}}));
    }
    function sampleURL(){
      const address=new URL(one('link[rel="canonical"]').href);
      current.forEach((value,key)=>address.searchParams.set(key,value));
      address.searchParams.set('lang',t('zh','en'));
      address.searchParams.set('via','example');
      address.hash='take-home';
      return address.href;
    }
    function selection(){
      return [t('执行前复核','Before the run')+' · '+text('#checked-total')+' / 3',text('#suggest')];
    }
    function steps(){
      return [
        t("先用虚构任务试跑，不接入工作账户或客户资料。", "Rehearse with a fictional task, without a work account or client data."),
        t("写下可以读取的材料、允许修改的副本和禁止执行的动作。", "Specify readable sources, editable copies and actions that stay out of scope."),
        t("指定谁来审批、在哪一步停下，以及出错后怎样撤回更改。", "Name the reviewer, when work must pause and how to reverse a change.")
      ];
    }
    const sheet=one('#take-home');
    // Keep classic handbook controls usable if the browser still has an earlier page.
    if(!sheet)return {begin(){},update(){},share:()=>copy(sampleURL())};
    const open=document.createElement('button');
    open.id='take-open';
    open.type='button';
    open.setAttribute('aria-expanded','false');
    open.setAttribute('aria-controls','take-home');
    one(".desk .ops").append(open);
    const get=id=>sheet.querySelector('#take-'+id);
    const boxes=Array.from(sheet.querySelectorAll('input[type="checkbox"]'));
    const draftFields=[get('goal'),get('issue')];
    let previous,missing=false;
    const name=()=>t("操作边界单", "Approval note");
    const topic=()=>t("团队使用 AI 的分工与管理", "Managing AI responsibilities in a team");
    function sum(){
      const count=boxes.filter(b=>b.checked).length;
      get('progress').textContent=count===3?t('已核对 3 项','All 3 checked'):t('已核对 ','Checked ')+count+' / 3';
      if(count===3)metric('checklist_complete');
    }
    function asText(){
      return [name()+' · '+text('#take-name'),text('#take-example'),'',
        ...steps().map((line,i)=>(boxes[i].checked?'[x] ':'[ ] ')+line),
        '',t('公开练习链接','Public exercise link'),sampleURL(),'Andy · FreeKit'].join('\n');
    }
    function clearDraft(){
      get('error').textContent='';
      draftFields.forEach(el=>el.removeAttribute('aria-invalid'));
      get('out').hidden=true;
      get('note').textContent='';
    }
    function update(){
      const key=JSON.stringify([...current])+checks.map(x=>Number(x.checked)).join('');
      if(key!==previous){
        boxes.forEach(el=>el.checked=false);
        if(previous!==undefined)missing=false;
        previous=key;
      }
      clearDraft();
      open.textContent=t("整理操作边界", "Make an approval note")+'  ↓';
      const [title,body]=selection();
      get('name').textContent=title;
      get('example').textContent=body;
      get('type').textContent=name();
      get('scope').textContent=topic();
      const labels={
        back: t("↑ 返回任务", "↑ Back to task"),
        check: t("交付前核对", "Before you hand it over"),
        copy: t("复制记录", "Copy review"),
        save: t("下载 TXT", "Save TXT"),
        share: t("复制公开练习链接", "Copy exercise link"),
        safe: t("链接只打开公开示例，不含你的输入、勾选和咨询草稿。", "Links open a public example. Your inputs, checks and consultation draft stay private."),
        prepare: t("带着结果咨询 Andy", "Discuss your work with Andy"),
        fit: t("单次咨询前，先写清问题", "Plan a one-time consultation"),
        offer: t("如果还不确定下一步怎么做，可把目标和难点整理好，再到个人官网咨询。是否适合、费用、时长和交付范围由双方事先确认。", "If you need help deciding what to do next, prepare a question for Andy. Confirm fit, fees, duration and scope before booking."),
        privacy: t("这里只生成草稿，不联网提交。请隐去姓名、客户信息和内部数据。", "This draft stays on this page. Leave out names, client details and confidential data."),
        goal: t("你希望做出什么？（6–160 字）", "What do you want to achieve? (6–160 characters)"),
        issue: t("试过什么，卡在哪里？（6–160 字）", "What have you tried and where are you stuck? (6–160 characters)"),
        make: t("生成咨询草稿", "Prepare draft"),
        next: t("还未发送。复制后到官网选择单次咨询，粘贴到需求栏，确认再提交。", "Nothing has been sent. Copy the draft, select a one-time consultation on the Chinese form, paste it into the request field and review it before submitting."),
        copyNote: t("复制草稿", "Copy draft"),
        go: t("前往官网预约 ↗", "Open form (ZH) ↗")
      };
      sheet.querySelectorAll('[data-word]').forEach(el=>{el.textContent=labels[el.dataset.word]});
      steps().forEach((line,i)=>boxes[i].nextElementSibling.textContent=line);
      get('shared').hidden=!shared;
      get('shared').textContent=missing ?
        t('原示例已变更，已打开当前可用的练习。','That example has changed. You can use the current exercise instead.') :
        t('这是公开练习。请按你自己的情况核对。','This is a public exercise. Make your own checks below.');
      sum();
    }
    function reveal(focus){
      sheet.hidden=false;
      open.setAttribute('aria-expanded','true');
      if(focus){
        get('name').focus({preventScroll:true});
        sheet.scrollIntoView({block:'start'});
        metric('sheet_open');
      }
    }
    function begin(){
      metric('visit');
      if(shared||location.hash==='#take-home'){
        missing=shared && ([...current].some(([key,value])=>params.get(key)!==value) ||
          [...params.keys()].some(key=>!current.has(key)&&key!=='lang'&&key!=='via'&&!key.startsWith('utm_')));
        update();
        reveal(false);
        if(shared)metric('shared_open');
      }
    }
    open.addEventListener('click',()=>reveal(true));
    get('back').addEventListener('click',()=>{
      sheet.hidden=true;
      open.setAttribute('aria-expanded','false');
      open.focus({preventScroll:true});
      open.scrollIntoView({block:'center'});
    });
    boxes.forEach(box=>box.addEventListener('change',sum));
    async function copyHere(value,msg,event){
      await copy(value,msg);
      if(manual.open)return;
      metric(event);
      if(event==='result_copy' && boxes.every(b=>b.checked) && value===asText())metric('review_activated');
    }
    get('copy').addEventListener('click',()=>copyHere(asText(),t('已复制核对记录','Review copied'),'result_copy'));
    get('save').addEventListener('click',()=>{
      try{
        const temp=URL.createObjectURL(new Blob(['\uFEFF',asText()],{type:'text/plain;charset=utf-8'}));
        const file=document.createElement('a');
        file.download=edition+'-'+t('核对记录','review')+'.txt';
        file.href=temp;
        sheet.append(file);file.click();file.remove();
        setTimeout(()=>URL.revokeObjectURL(temp),4000);
        metric('download_requested');
        say(t('已请求下载。若未保存，请复制记录。','Download requested. You can also copy the review.'));
      }catch{say(t('浏览器无法下载，请使用复制。','Download unavailable. Use Copy instead.'))}
    });
    async function share(){
      await copyHere(sampleURL(),t('已复制公开示例链接','Public example link copied'),'share_link_copy');
    }
    get('share').addEventListener('click',share);
    get('ask').addEventListener('toggle',()=>{if(get('ask').open)metric('consult_open')});
    draftFields.forEach(field=>field.addEventListener('input',clearDraft));
    get('form').addEventListener('submit',e=>{
      e.preventDefault();
      clearDraft();
      const bad=draftFields.find(el=>el.value.trim().length<6);
      if(bad){
        bad.setAttribute('aria-invalid','true');
        get('error').textContent=t('请把目标和卡点各写满 6 个字符。','Use at least six characters each for your goal and obstacle.');
        bad.focus();
        return;
      }
      const [goal,issue]=draftFields.map(el=>el.value.trim());
      get('note').textContent=[t('希望单次咨询','One-time consultation request')+' · '+topic(),
        t('我用过的练习','Exercise')+' · '+name()+' / '+edition,
        t('入口','Source')+' · '+({example:t('分享练习','Public exercise'),freekit:'FreeKit',referral:t('外部链接','Referral'),direct:t('直接访问','Direct')})[origin],
        t('希望达成','Goal')+' · '+goal,t('目前的卡点','Obstacle')+' · '+issue,
        t('请先确认是否适合、时间和费用。','Please confirm fit, availability and fees first.')].join('\n');
      get('out').hidden=false;
      get('note').focus();
      metric('brief_ready');
    });
    get('copy-note').addEventListener('click',()=>copyHere(get('note').textContent,t('已复制，尚未发送','Copied. Nothing has been sent.'),'brief_copy'));
    get('consult').addEventListener('click',()=>metric('consult_form_open_requested'));
    return {begin,update,share};
  })();


  const title = document.title;
  const desc = one('meta[name="description"]');
  const summary = desc.content;
  function localize() {
    root.lang = t('zh-CN','en');
    lang.lang = t('en','zh-CN');
    lang.setAttribute('aria-label',t('EN · Switch to English','中文 · 切换到中文'));
    document.title = t(title,lang.dataset.title);
    desc.content = t(summary,lang.dataset.description);
    for (const key of ['title','description']) {
      const value = key==='title' ? document.title : desc.content;
      all('meta[property="og:'+key+'"],meta[name="twitter:'+key+'"]').forEach(el=>{el.content=value});
    }
    openMenu(false);
    all('[data-zh-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.zhLabel,el.dataset.enLabel)));
    renderTask();
  }
  lang.addEventListener('click', () => {
    english = !english;
    const code = t('zh','en');
    try { localStorage.setItem(langKey,code) } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang',code);
      try {history.replaceState(history.state,'',url)} catch {}
    }
    root.classList.toggle('show-source',!!one('.original-source') && scrollY > one('.colophon').offsetTop);
    localize();
  });
  localize();
  takeaway.begin();
  if (location.hash) requestAnimationFrame(() => {
    const id = location.hash.slice(1);
    showTarget(id);
    document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});
  });
})();
