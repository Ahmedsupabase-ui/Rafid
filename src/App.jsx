import {useCallback,useEffect,useMemo,useState} from 'react';
import {ArrowLeft,ArrowUpRight,Bookmark,BriefcaseBusiness,Building2,Check,CheckCircle2,ChevronRight,CloudUpload,ExternalLink,FileText,FolderKanban,Handshake,HeartHandshake,Languages,LayoutDashboard,LoaderCircle,LogIn,LogOut,Menu,MessageCircle,Plus,Search,ShieldCheck,Sprout,Target,Users,X,Zap,ClipboardCheck,Mail,Eye,EyeOff,LockKeyhole,Sparkles} from 'lucide-react';
import {opportunities as seed} from './data';
import {isSupabaseConfigured,supabase} from './lib/supabase';
import C,{STAGES,STATUS,FR_OPPS} from './i18n';
import SupporterPortal from './SupporterPortal';
import HomeLanding from './HomeLanding';

const norm=o=>({id:o.id,title:o.title,organization:o.organization,type:o.support_type,category:o.category,description:o.description,support:o.support_summary,url:o.official_url,statusLabel:o.status_label,eligibility:o.eligibility||[],location:o.location});
export default function App(){
 const [lang,setLang]=useState(()=>localStorage.getItem('rafid-lang')||'ar'),t=C[lang],dir=lang==='ar'?'rtl':'ltr',stages=STAGES[lang];
 const [view,setView]=useState('home'),[query,setQuery]=useState(''),[type,setType]=useState('all'),[menu,setMenu]=useState(false);
 const [opps,setOpps]=useState(seed.map(o=>({...o,statusLabel:null,eligibility:[]}))),[listings,setListings]=useState([]);
 const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[project,setProject]=useState(null),[saved,setSaved]=useState([]),[applications,setApplications]=useState([]),[requests,setRequests]=useState([]);
 const [modal,setModal]=useState(''),[selected,setSelected]=useState(null),[authMode,setAuthMode]=useState('signin'),[authMessage,setAuthMessage]=useState(''),[showPassword,setShowPassword]=useState(false);
 const [notice,setNotice]=useState(''),[errorText,setErrorText]=useState(''),[busy,setBusy]=useState(''),[loading,setLoading]=useState(true);
 const [readiness,setReadiness]=useState(null),[readinessBusy,setReadinessBusy]=useState(false),[uploadName,setUploadName]=useState('');
 const user=session?.user||null,role=profile?.user_type||user?.user_metadata?.user_type||'founder';
 const show=(msg)=>{setNotice(msg);setErrorText('');},fail=(e)=>{setErrorText(e?.message||t.error);setNotice('');};

 const loadListings=useCallback(async()=>{
  if(!supabase)return;
  const {data,error}=await supabase.from('public_project_listings').select('project_id,name,sector,stage,public_summary,support_needs,country,created_at,updated_at').order('updated_at',{ascending:false});
  if(!error)setListings(data||[]);
 },[]);
 const loadUser=useCallback(async(uid)=>{
  if(!supabase||!uid)return;
  const [p,pr,s,a,r]=await Promise.all([
   supabase.from('profiles').select('id,full_name,country,user_type,organization_name').eq('id',uid).maybeSingle(),
   supabase.from('projects').select('id,name,problem,sector,stage,country,contact,support_needs,is_public,public_summary,attachment_path,created_at').eq('owner_id',uid).order('created_at',{ascending:false}).limit(1).maybeSingle(),
   supabase.from('saved_opportunities').select('opportunity_id').eq('user_id',uid),
   supabase.from('applications').select('id,project_id,opportunity_id,status,created_at').eq('user_id',uid).order('created_at',{ascending:false}),
   supabase.from('support_requests').select('id,project_id,project_owner_id,requester_id,requester_name,requester_org,requester_email,message,status,created_at').order('created_at',{ascending:false})
  ]);
  if(!p.error)setProfile(p.data);if(!pr.error)setProject(pr.data);if(!s.error)setSaved((s.data||[]).map(x=>x.opportunity_id));if(!a.error)setApplications(a.data||[]);if(!r.error)setRequests(r.data||[]);
 },[]);
 useEffect(()=>{localStorage.setItem('rafid-lang',lang);document.documentElement.lang=lang;document.documentElement.dir=dir;},[lang,dir]);

 useEffect(()=>{
  if(!supabase){setLoading(false);return;}
  let active=true;
  const init=async()=>{
   const [{data:auth},{data:opportunityData,error}]=await Promise.all([supabase.auth.getSession(),supabase.from('opportunities').select('id,title,organization,support_type,category,description,support_summary,official_url,status_label,eligibility,location').eq('is_published',true).order('created_at',{ascending:false})]);
   if(!active)return;setSession(auth.session);
   if(!error&&opportunityData)setOpps(opportunityData.map(norm));
   await loadListings();if(auth.session?.user)await loadUser(auth.session.user.id);if(active)setLoading(false);
  };
  init().catch(e=>{console.error(e);setLoading(false);});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);if(next?.user)setTimeout(()=>loadUser(next.user.id),0);else{setProfile(null);setProject(null);setSaved([]);setApplications([]);setRequests([]);setReadiness(null);}});
  const realtime=supabase.channel('rafid-public-projects').on('postgres_changes',{event:'*',schema:'public',table:'public_project_listings'},()=>loadListings()).subscribe();
  return()=>{active=false;subscription.unsubscribe();supabase.removeChannel(realtime);};
 },[loadListings,loadUser]);
 useEffect(()=>{
  if(!supabase||!user)return;
  const channel=supabase.channel('rafid-support-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'support_requests'},()=>loadUser(user.id)).subscribe();
  return()=>{supabase.removeChannel(channel);};
 },[user?.id,loadUser]);

 const filtered=useMemo(()=>opps.filter(o=>(type==='all'||o.type===type)&&[o.title,o.organization,o.category,o.description,...(o.eligibility||[])].join(' ').toLowerCase().includes(query.toLowerCase())),[opps,type,query]);
 const incoming=requests.filter(r=>r.project_owner_id===user?.id),sent=requests.filter(r=>r.requester_id===user?.id);
 const authOpen=(mode='signin')=>{setAuthMode(mode);setAuthMessage('');setShowPassword(false);setModal('auth');};
 const requireAuth=()=>{if(!user){authOpen();show(t.loginRequired);return false;}return true;};

 const submitAuth=async(e)=>{
  e.preventDefault();setBusy('auth');setAuthMessage('');
  if(!supabase){setAuthMessage(t.supabaseUnavailable);setBusy('');return;}
  const f=new FormData(e.currentTarget);
  try{
   const email=String(f.get('email')||'').trim().toLowerCase(),password=String(f.get('password')||'');
   if(authMode==='signup'){
    const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin,data:{full_name:String(f.get('full_name')||'').trim(),user_type:String(f.get('user_type')||'founder'),organization_name:String(f.get('organization_name')||'').trim()}}});
    if(error)throw error;
    if(data.session){setSession(data.session);setModal('');show(t.welcome);}
    else setAuthMessage(t.confirm);
   }else{
    const {data,error}=await supabase.auth.signInWithPassword({email,password});
    if(error)throw error;
    setSession(data.session);setModal('');show(t.welcome);
   }
  }catch(e){
   const message=String(e?.message||'');
   if(/invalid login credentials/i.test(message))setAuthMessage(t.authInvalidCredentials);
   else if(/already registered|user already exists/i.test(message))setAuthMessage(t.authAlreadyRegistered);
   else if(/password.*(short|least)|weak password/i.test(message))setAuthMessage(t.authWeakPassword);
   else setAuthMessage(message||t.error);
  }finally{setBusy('');}
 };
 const logout=async()=>{const {error}=await supabase.auth.signOut();if(error)fail(error);else show(t.logout);};
 const toggleSaved=async(id)=>{
  if(!requireAuth())return;setBusy(id);
  try{if(saved.includes(id)){const {error}=await supabase.from('saved_opportunities').delete().eq('user_id',user.id).eq('opportunity_id',id);if(error)throw error;setSaved(x=>x.filter(v=>v!==id));}
  else{const {error}=await supabase.from('saved_opportunities').insert({user_id:user.id,opportunity_id:id});if(error)throw error;setSaved(x=>[...x,id]);}}
  catch(e){fail(e);}finally{setBusy('');}
 };
 const saveProject=async(e)=>{
  e.preventDefault();if(!requireAuth())return;const f=new FormData(e.currentTarget),file=f.get('attachment');
  const payload={name:String(f.get('project_name')||'').trim(),stage:String(f.get('stage')||stages[0]),sector:String(f.get('sector')||'').trim()||null,problem:String(f.get('problem')||'').trim()||null,country:lang==='ar'?'موريتانيا':'Mauritania',support_needs:String(f.get('support_needs')||'').split(/[،,;]/).map(x=>x.trim()).filter(Boolean),public_summary:String(f.get('public_summary')||'').trim()||null,is_public:f.get('is_public')==='on'};
  if(!payload.name){show(t.projectName);return;}if(payload.is_public&&(!payload.public_summary||payload.public_summary.length<20)){show(lang==='ar'?'أضف ملخصاً عاماً من 20 حرفاً على الأقل قبل نشر المشروع.':'Ajoutez un résumé public de 20 caractères minimum avant de publier.');return;}if(file instanceof File&&file.size>10*1024*1024){show(lang==='ar'?'حجم الملف يتجاوز 10 ميغابايت.':'Fichier supérieur à 10 Mo.');return;}
  setBusy('project');
  try{
   let row;if(project){const {data,error}=await supabase.from('projects').update(payload).eq('id',project.id).eq('owner_id',user.id).select().single();if(error)throw error;row=data;}
   else{const {data,error}=await supabase.from('projects').insert({...payload,owner_id:user.id}).select().single();if(error)throw error;row=data;}
   const fullName=String(f.get('full_name')||'').trim(),org=String(f.get('organization_name')||'').trim();
   if(fullName||org){const {data,error}=await supabase.from('profiles').upsert({id:user.id,full_name:fullName||profile?.full_name||null,country:'Mauritania',user_type:role,organization_name:org||profile?.organization_name||null}).select().single();if(error)throw error;setProfile(data);}
   if(file instanceof File&&file.size>0){const path=user.id+'/'+row.id+'/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const {error}=await supabase.storage.from('project-files').upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;const {data,error:updateError}=await supabase.from('projects').update({attachment_path:path}).eq('id',row.id).eq('owner_id',user.id).select().single();if(updateError)throw updateError;row=data;}
   setProject(row);setModal('');setReadiness(null);await loadListings();show(row.is_public?t.publicOnly:t.savedProject);
  }catch(e){fail(e);}finally{setBusy('');}
 };
 const openFile=async()=>{if(!project?.attachment_path)return;const {data,error}=await supabase.storage.from('project-files').createSignedUrl(project.attachment_path,60);if(error)fail(error);else window.open(data.signedUrl,'_blank','noopener,noreferrer');};
 const runReadiness=async()=>{if(!requireAuth())return;if(!project){setModal('project');return;}setReadinessBusy(true);try{const {data,error}=await supabase.functions.invoke('project-readiness',{body:{projectId:project.id,lang}});if(error)throw error;setReadiness(data);}catch(e){fail(e);}finally{setReadinessBusy(false);}};
 const addTrack=async(id)=>{if(!requireAuth())return;if(!project){setModal('project');return;}setBusy(id);try{const {data,error}=await supabase.from('applications').insert({user_id:user.id,project_id:project.id,opportunity_id:id,status:'interested'}).select().single();if(error){if(error.code==='23505'){show(t.tracked);return;}throw error;}setApplications(x=>[data,...x]);show(t.tracked);}catch(e){fail(e);}finally{setBusy('');}};
 const sendRequest=async(e)=>{e.preventDefault();if(!requireAuth()||!selected)return;const f=new FormData(e.currentTarget);setBusy('request');try{const {error}=await supabase.from('support_requests').insert({project_id:selected.project_id,requester_id:user.id,requester_name:String(f.get('requester_name')||''),requester_org:String(f.get('requester_org')||'')||null,requester_email:String(f.get('requester_email')||''),message:String(f.get('message')||'')});if(error)throw error;setModal('');setSelected(null);await loadUser(user.id);show(t.sent);}catch(e){fail(e);}finally{setBusy('');}};
 const statusUpdate=async(id,status)=>{setBusy(id);try{const {error}=await supabase.from('support_requests').update({status,updated_at:new Date().toISOString()}).eq('id',id).eq('project_owner_id',user.id);if(error)throw error;await loadUser(user.id);}catch(e){fail(e);}finally{setBusy('');}};
 const trOpp=o=>lang==='fr'&&FR_OPPS[o.id]?{...o,title:FR_OPPS[o.id][0],category:FR_OPPS[o.id][1],description:FR_OPPS[o.id][2],support:FR_OPPS[o.id][3],organization:o.organization.includes('TECHGHIL')?'TECHGHIL · Mauritanie':o.organization}:o;

 return <div className="app" dir={dir} lang={lang}>
  <header className="site-header"><div className="container nav-bar">
   <a className="brand" href="#top" onClick={()=>setView('home')}><span className="brand-mark"><Sprout/></span><span className="brand-word"><b>رافد</b><small>RAFID</small></span></a>
   <nav className={menu?'main-nav open':'main-nav'}><button className={view==='home'?'nav-link active':'nav-link'} onClick={()=>{setView('home');setMenu(false);}}>{t.home}</button><button className="nav-link" onClick={()=>{setView('home');setMenu(false);setTimeout(()=>document.getElementById('opportunity-list')?.scrollIntoView({behavior:'smooth'}),60);}}>{t.opportunities}</button><button className={view==='support'?'nav-link active':'nav-link'} onClick={()=>{setView('support');setMenu(false);}}>{t.support}</button><a className="nav-link" href="#how" onClick={()=>setMenu(false)}>{t.how}</a></nav>
   <div className="nav-actions"><button className="lang-switch" onClick={()=>setLang(lang==='ar'?'fr':'ar')}><Languages size={16}/>{t.lang}</button>{user?<button className="nav-account" onClick={()=>setView('dashboard')}><LayoutDashboard size={16}/>{t.account}</button>:<button className="nav-account" onClick={()=>authOpen()}><LogIn size={16}/>{t.login}</button>}<button className="menu-toggle" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div>
  </div></header>

  {view==='home'&&<HomeLanding
    lang={lang}
    t={t}
    user={user}
    project={project}
    listings={listings}
    filtered={filtered}
    query={query}
    setQuery={setQuery}
    type={type}
    setType={setType}
    saved={saved}
    applications={applications}
    busy={busy}
    trOpp={trOpp}
    toggleSaved={toggleSaved}
    addTrack={addTrack}
    openProject={()=>user?setModal('project'):authOpen('signup')}
    openSupport={()=>setView('support')}
  />}

  {view==='support'&&<SupporterPortal t={t} lang={lang} user={user} items={listings} incoming={incoming} sent={sent} busy={busy} onRefresh={loadListings} onRequest={p=>{setSelected(p);if(!requireAuth())return;setModal('request');}} onStatus={statusUpdate}/>}
  {view==='dashboard'&&<main className="container subpage"><div className="subpage-hero"><div><span className="eyebrow"><i/>{role==='supporter'?t.supporter:t.founder}</span><h1>{t.project}</h1><p>{user?.email}</p></div><button className="button button-green" onClick={()=>setModal('project')}><Plus/>{project?t.updateProject:t.addProject}</button></div>
   {project?<div className="dashboard-grid"><section className="dashboard-card project-overview"><div className="card-heading"><FolderKanban/><div><h2>{project.name}</h2><p>{project.sector||'—'} · {project.stage}</p></div><span className={project.is_public?'status-pill public':'status-pill private'}>{project.is_public?t.published:t.private}</span></div><p>{project.problem||project.public_summary||''}</p><div className="needs-list">{(project.support_needs||[]).map((x,i)=><span key={i}>{x}</span>)}</div><div className="dashboard-actions"><button onClick={()=>setModal('project')}>{t.updateProject}</button>{project.attachment_path&&<button onClick={openFile}><FileText/>{t.openFile}</button>}<button onClick={runReadiness} disabled={readinessBusy}>{readinessBusy?<LoaderCircle className="spin"/>:<ClipboardCheck/>}{t.runReadiness}</button></div></section>
    <section className="dashboard-card readiness-card"><div className="card-heading"><Target/><div><h2>{t.readiness}</h2><p>{t.readinessDesc}</p></div></div>{readiness?<><div className="completion"><b>{readiness.completion}%</b><span>{t.completion}</span><div><i style={{width:readiness.completion+'%'}}/></div></div>{readiness.checks.map((c,i)=><div className="check-row" key={c.key}><span className={c.done?'checked':'unchecked'}>{c.done?<Check/>:i+1}</span><span><b>{c.title}</b><small>{c.detail}</small></span></div>)}</>:<button className="button button-green full" onClick={runReadiness}>{t.runReadiness}</button>}</section>
   </div>:<div className="empty-state"><FolderKanban/><b>{t.noProjectsDesc}</b><button className="button button-green" onClick={()=>setModal('project')}>{t.addProject}</button></div>}
   <section className="inbox-section"><h2>{t.received} ({incoming.length})</h2>{incoming.map(r=><div className="request-card" key={r.id}><div className="request-info"><b>{r.requester_name} · {r.requester_org||''}</b><small>{r.requester_email}</small><p>{r.message}</p></div><span className="status-pill">{STATUS[lang][r.status]}</span></div>)}</section>
  </main>}

  <footer className="site-footer"><div className="container footer-content"><a className="brand" href="#top" onClick={()=>setView('home')}><span className="brand-mark"><Sprout/></span><span className="brand-word"><b>رافد</b><small>RAFID</small></span></a><p>{t.footer}</p><button className="footer-link" onClick={()=>setView('support')}>{t.support}</button></div><div className="container footer-bottom">© {new Date().getFullYear()} RAFID.</div></footer>
  {notice&&<div className="toast success"><CheckCircle2/>{notice}<button onClick={()=>setNotice('')}><X/></button></div>}{errorText&&<div className="toast error">{errorText}<button onClick={()=>setErrorText('')}><X/></button></div>}

  {modal==='auth'&&<div className="modal-backdrop auth-backdrop" onClick={()=>setModal('')}>
   <section className="auth-shell" dir={dir} onClick={e=>e.stopPropagation()} aria-labelledby="auth-title">
    <button type="button" className="auth-close" onClick={()=>setModal('')} aria-label={lang==='ar'?'إغلاق':'Fermer'}><X/></button>
    <aside className="auth-story">
     <div className="auth-brand"><span className="auth-brand-mark"><Sprout size={25}/></span><span><b>رافد</b><small>RAFID</small></span></div>
     <div className="auth-story-copy">
      <span className="auth-story-kicker"><Sparkles size={15}/>{t.authStoryKicker}</span>
      <h2>{t.authStoryTitle}</h2>
      <p>{t.authStoryDesc}</p>
      <div className="auth-benefits">
       <div><span><ShieldCheck size={17}/></span><b>{t.authBenefitOne}</b></div>
       <div><span><BriefcaseBusiness size={17}/></span><b>{t.authBenefitTwo}</b></div>
       <div><span><Users size={17}/></span><b>{t.authBenefitThree}</b></div>
      </div>
     </div>
     <div className="auth-story-foot"><span className="auth-story-dot"/> {t.authStoryFoot}</div>
    </aside>
    <div className="auth-form-panel">
     <div className="auth-form-heading">
      <span className="auth-eyebrow"><LockKeyhole size={14}/>{t.authSecure}</span>
      <h2 id="auth-title">{authMode==='signin'?t.signin:t.signup}</h2>
      <p>{authMode==='signin'?t.authSignInDesc:t.authSignUpDesc}</p>
     </div>
     <div className="auth-mode-tabs" role="tablist" aria-label={t.authModeLabel}>
      <button type="button" role="tab" aria-selected={authMode==='signin'} className={authMode==='signin'?'active':''} onClick={()=>{setAuthMode('signin');setAuthMessage('');setShowPassword(false);}}>{t.signin}</button>
      <button type="button" role="tab" aria-selected={authMode==='signup'} className={authMode==='signup'?'active':''} onClick={()=>{setAuthMode('signup');setAuthMessage('');setShowPassword(false);}}>{t.signup}</button>
     </div>
     <form className="auth-form" onSubmit={submitAuth}>
      {authMode==='signup'&&<>
       <label className="auth-field"><span>{t.fullName}</span><input name="full_name" required autoComplete="name" placeholder={t.authNamePlaceholder}/></label>
       <div className="auth-field"><span>{t.role}</span><div className="auth-role-grid">
        <label className="auth-role-card"><input type="radio" name="user_type" value="founder" defaultChecked/><span><BriefcaseBusiness size={17}/><b>{t.founder}</b><small>{t.authFounderDesc}</small></span></label>
        <label className="auth-role-card"><input type="radio" name="user_type" value="supporter"/><span><Building2 size={17}/><b>{t.supporter}</b><small>{t.authSupporterDesc}</small></span></label>
       </div></div>
       <label className="auth-field"><span>{t.org} <small>{t.authOptional}</small></span><input name="organization_name" autoComplete="organization" placeholder={t.authOrgPlaceholder}/></label>
      </>}
      <label className="auth-field"><span>{t.email}</span><input name="email" type="email" required autoComplete="email" placeholder="name@example.com" dir="ltr"/></label>
      <label className="auth-field"><span>{t.password}</span><span className="auth-password-wrap"><input name="password" type={showPassword?'text':'password'} minLength="8" required autoComplete={authMode==='signin'?'current-password':'new-password'} placeholder={t.authPasswordPlaceholder} dir="ltr"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?t.hidePassword:t.showPassword}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span><small className="auth-field-hint">{t.authPasswordHint}</small></label>
      {authMessage&&<div className={authMode==='signup'&&authMessage===t.confirm?'auth-message success':'auth-message'} role="status"><ShieldCheck size={16}/><span>{authMessage}</span></div>}
      <button className="auth-submit" disabled={busy==='auth'}>{busy==='auth'?<LoaderCircle className="spin"/>:<>{authMode==='signin'?<LogIn size={17}/>:<Sprout size={17}/>}</>}{authMode==='signin'?t.signin:t.signup}<ArrowUpRight size={16}/></button>
     </form>
     <div className="auth-switch"><span>{authMode==='signin'?t.authNoAccount:t.authHaveAccount}</span><button type="button" onClick={()=>{setAuthMode(authMode==='signin'?'signup':'signin');setAuthMessage('');setShowPassword(false);}}>{authMode==='signin'?t.signup:t.signin}</button></div>
     <p className="auth-privacy"><ShieldCheck size={14}/>{t.authPrivacy}</p>
    </div>
   </section>
  </div>}
  {modal==='project'&&<div className="modal-backdrop" onClick={()=>setModal('')}><form className="dialog wide-dialog" onSubmit={saveProject} onClick={e=>e.stopPropagation()}><button type="button" className="dialog-close" onClick={()=>setModal('')}><X/></button><span className="eyebrow"><i/>{t.project}</span><h2>{project?t.updateProject:t.addProject}</h2>
   <div className="form-grid"><label>{t.projectName}<input name="project_name" required defaultValue={project?.name||''}/></label><label>{t.fullName}<input name="full_name" defaultValue={profile?.full_name||user?.user_metadata?.full_name||''}/></label><label>{t.org}<input name="organization_name" defaultValue={profile?.organization_name||''}/></label><label>{t.stage}<select name="stage" defaultValue={project?.stage||stages[0]}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><label>{t.sector}<input name="sector" defaultValue={project?.sector||''} placeholder={t.sectorPrompt}/></label><label>{t.needs}<input name="support_needs" defaultValue={(project?.support_needs||[]).join('، ')} placeholder={t.needsPrompt}/></label></div>
   <label>{t.problem}<textarea name="problem" rows="3" defaultValue={project?.problem||''}/></label><label>{t.summary}<textarea name="public_summary" rows="3" defaultValue={project?.public_summary||''} placeholder={t.summaryHint}/><small className="field-hint">{t.summaryHint}</small></label>
   <label className="upload-control"><span><CloudUpload/>{t.attachment}</span><input name="attachment" type="file" accept=".pdf,image/png,image/jpeg,image/webp" onChange={e=>setUploadName(e.target.files?.[0]?.name||'')}/><small>{uploadName||t.uploadHint}</small></label>
   <label className="visibility-toggle"><input name="is_public" type="checkbox" defaultChecked={Boolean(project?.is_public)}/><span><b>{t.publishToggle}</b><small>{t.privateHint}</small></span></label><button className="button button-green full" disabled={busy==='project'}>{busy==='project'?<LoaderCircle className="spin"/>:<CheckCircle2/>}{t.saveProject}</button>
  </form></div>}
  {modal==='request'&&selected&&<div className="modal-backdrop" onClick={()=>setModal('')}><form className="dialog" onSubmit={sendRequest} onClick={e=>e.stopPropagation()}><button type="button" className="dialog-close" onClick={()=>setModal('')}><X/></button><span className="eyebrow"><i/>{t.requestTitle}</span><h2>{selected.name}</h2><p className="dialog-intro">{t.requestDesc}</p><label>{t.yourName}<input name="requester_name" required defaultValue={profile?.full_name||user?.user_metadata?.full_name||''}/></label><label>{t.email}<input name="requester_email" type="email" required defaultValue={user?.email||''}/></label><label>{t.yourOrg}<input name="requester_org" defaultValue={profile?.organization_name||''}/></label><label>{t.message}<textarea name="message" rows="4" required minLength="15" placeholder={t.messageHint}/></label><button className="button button-green full" disabled={busy==='request'}>{busy==='request'?<LoaderCircle className="spin"/>:<Mail/>}{t.send}</button></form></div>}
  {!isSupabaseConfigured&&<div className="config-banner">Supabase env missing</div>}
 </div>;
}
