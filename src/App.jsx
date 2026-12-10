import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, BriefcaseBusiness, HeartHandshake, Lightbulb, Search, Sprout, Zap, ExternalLink, Menu, X, CheckCircle2, LogOut, UserRound, FolderKanban, ClipboardList, LoaderCircle, Plus, ShieldCheck } from 'lucide-react';
import { opportunities as seedOpportunities } from './data';
import { isSupabaseConfigured, supabase } from './lib/supabase';

const types = [['all','الكل'],['funding','تمويل'],['incubation','احتضان ومرافقة'],['tech','أرصدة تقنية']];
const stages = ['فكرة أولية','نموذج أولي','بدأ النشاط','مرحلة النمو'];
const statusNames = { interested:'مهتم', preparing:'يجهّز الطلب', submitted:'تم التقديم', accepted:'مقبول', rejected:'مرفوض', closed:'مغلق' };

function normalizeOpportunity(row) {
  return {
    id: row.id, title: row.title, organization: row.organization, type: row.support_type,
    category: row.category || 'فرصة دعم', description: row.description,
    support: row.support_summary || 'راجع التفاصيل لدى الجهة الرسمية',
    url: row.official_url, statusLabel: row.status_label, location: row.location,
    deadline: row.application_deadline, eligibility: row.eligibility || [],
  };
}

export default function App() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [opportunities, setOpportunities] = useState(seedOpportunities);
  const [saved, setSaved] = useState([]);
  const [applications, setApplications] = useState([]);
  const [project, setProject] = useState(null);
  const [profile, setProfile] = useState(null);
  const [session, setSession] = useState(null);
  const [modal, setModal] = useState(false);
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('signin');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [projectBusy, setProjectBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState(false);
  const [opportunityError, setOpportunityError] = useState('');

  const user = session?.user || null;
  const filtered = useMemo(() => opportunities.filter(o =>
    (type === 'all' || o.type === type) &&
    [o.title, o.organization, o.category, o.description, ...(o.eligibility || [])].join(' ').toLowerCase().includes(query.toLowerCase())
  ), [opportunities, type, query]);

  useEffect(() => {
    if (!supabase) return undefined;
    let alive = true;
    supabase.auth.getSession().then(({ data }) => { if (alive) setSession(data.session); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null); setProject(null); setSaved([]); setApplications([]);
      }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    let alive = true;
    supabase.from('opportunities')
      .select('id,title,organization,support_type,category,description,support_summary,official_url,status_label,location,application_deadline,eligibility')
      .eq('is_published', true).order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setOpportunityError('تعذر تحميل الفرص من قاعدة البيانات؛ نعرض النسخة المبدئية حالياً.');
        else setOpportunities((data || []).map(normalizeOpportunity));
      });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!supabase || !user) return undefined;
    let alive = true;
    const load = async () => {
      const [profileResult, projectResult, savedResult, appResult] = await Promise.all([
        supabase.from('profiles').select('id,full_name,country').eq('id', user.id).maybeSingle(),
        supabase.from('projects').select('id,name,problem,sector,stage,country,contact,support_needs,created_at').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('saved_opportunities').select('opportunity_id').eq('user_id', user.id),
        supabase.from('applications').select('id,project_id,opportunity_id,status,notes,created_at').eq('user_id', user.id).order('created_at', { ascending: false }),
      ]);
      if (!alive) return;
      if (!profileResult.error) setProfile(profileResult.data);
      if (!projectResult.error) setProject(projectResult.data);
      if (!savedResult.error) setSaved((savedResult.data || []).map(x => x.opportunity_id));
      if (!appResult.error) setApplications(appResult.data || []);
    };
    load();
    return () => { alive = false; };
  }, [user?.id]);

  const openAuth = () => { setAuthMessage(''); setAuthMode('signin'); setAuthModal(true); };
  const requireAuth = () => { if (!user) { openAuth(); return false; } return true; };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setAuthMessage('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    const fullName = String(form.get('full_name') || '').trim();
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
        if (error) throw error;
        if (data.session) { setSession(data.session); setAuthModal(false); setNotice('تم إنشاء حسابك بنجاح.'); }
        else setAuthMessage('تم إنشاء الحساب. افتح بريدك الإلكتروني واضغط رابط التأكيد، ثم سجّل الدخول.');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setSession(data.session); setAuthModal(false); setNotice('مرحباً بعودتك إلى رافد.');
      }
    } catch (error) {
      setAuthMessage(error.message || 'تعذر إكمال العملية. تحقق من البيانات وحاول مجدداً.');
    } finally { setAuthBusy(false); }
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setNotice(error.message); else setNotice('تم تسجيل الخروج.');
  };

  const toggleSaved = async (opportunityId) => {
    if (!requireAuth() || !supabase) return;
    setActionBusy(opportunityId);
    try {
      if (saved.includes(opportunityId)) {
        const { error } = await supabase.from('saved_opportunities').delete().eq('user_id', user.id).eq('opportunity_id', opportunityId);
        if (error) throw error;
        setSaved(current => current.filter(id => id !== opportunityId));
        setNotice('أزلنا الفرصة من قائمتك المحفوظة.');
      } else {
        const { error } = await supabase.from('saved_opportunities').insert({ user_id: user.id, opportunity_id: opportunityId });
        if (error) throw error;
        setSaved(current => [...current, opportunityId]);
        setNotice('حُفظت الفرصة في حسابك.');
      }
    } catch (error) { setNotice(error.message || 'لم نتمكن من تحديث المحفوظات.'); }
    finally { setActionBusy(''); }
  };

  const saveProject = async (event) => {
    event.preventDefault();
    if (!requireAuth() || !supabase) return;
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get('project_name') || '').trim(),
      stage: String(form.get('stage') || stages[0]),
      sector: String(form.get('sector') || '').trim() || null,
      problem: String(form.get('problem') || '').trim() || null,
      country: 'موريتانيا',
      contact: String(form.get('contact') || '').trim() || null,
      support_needs: String(form.get('support_needs') || '').split(/[،,]/).map(v => v.trim()).filter(Boolean),
    };
    if (!payload.name) return;
    setProjectBusy(true);
    try {
      const { data, error } = project
        ? await supabase.from('projects').update(payload).eq('id', project.id).eq('owner_id', user.id).select().single()
        : await supabase.from('projects').insert({ ...payload, owner_id: user.id }).select().single();
      if (error) throw error;
      setProject(data);
      const fullName = String(form.get('full_name') || '').trim();
      if (fullName) {
        const { data: p, error: profileError } = await supabase.from('profiles').upsert({ id: user.id, full_name: fullName, country: 'Mauritania' }).select().single();
        if (profileError) throw profileError;
        setProfile(p);
      }
      setModal(false);
      setNotice('تم حفظ بيانات مشروعك في Supabase.');
    } catch (error) { setNotice(error.message || 'تعذر حفظ المشروع.'); }
    finally { setProjectBusy(false); }
  };

  const addApplication = async (opportunityId) => {
    if (!requireAuth() || !supabase) return;
    if (!project) { setNotice('أنشئ ملف مشروعك أولاً حتى نربط الفرصة به.'); setModal(true); return; }
    if (applications.some(a => a.opportunity_id === opportunityId && a.project_id === project.id)) {
      setNotice('هذه الفرصة موجودة بالفعل في قائمة متابعتك.'); return;
    }
    setActionBusy(opportunityId);
    try {
      const { data, error } = await supabase.from('applications').insert({
        user_id: user.id, project_id: project.id, opportunity_id: opportunityId,
        status: 'interested', notes: null,
      }).select().single();
      if (error) throw error;
      setApplications(current => [data, ...current]);
      setNotice('أضيفت الفرصة إلى قائمة متابعة مشروعك.');
    } catch (error) { setNotice(error.message || 'تعذر إضافة الفرصة إلى المتابعة.'); }
    finally { setActionBusy(''); }
  };

  const projectName = profile?.full_name || user?.user_metadata?.full_name || user?.email || 'حسابي';

  return <>
    <header className="header"><div className="wrap nav">
      <a className="brand" href="#home"><span className="brand-icon"><Sprout/></span><span><b>رافد</b><small>RAFID</small></span></a>
      <nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}><a href="#home">الرئيسية</a><a href="#opportunities">الفرص</a><a href="#ecosystem">الجهات الداعمة</a><a href="#journey">رحلتك</a></nav>
      <div className="nav-actions">
        {user ? <button className="profile" onClick={() => setModal(true)}><UserRound size={15}/>{project?.name || 'ملف مشروعي'}</button> : <button className="profile" onClick={openAuth}>دخول / إنشاء حساب</button>}
        <button className="mobile" onClick={() => setMenu(!menu)} aria-label="القائمة">{menu ? <X/> : <Menu/>}</button>
      </div>
    </div></header>

    <main>
      <section className="hero" id="home"><div className="wrap hero-grid">
        <div><span className="eyebrow"><i/> منصة تربط الطموح بالفرصة</span><h1>مشروعك يستحق<br/><em>أن يجد طريقه.</em></h1>
          <p className="lead">رافد يجمع لك فرص التمويل والاحتضان والإرشاد والأرصدة التقنية، لتنتقل من الفكرة إلى مشروع قابل للنمو بخطوات أوضح.</p>
          <div className="actions"><a className="btn gold" href="#opportunities">اكتشف فرص الدعم <ArrowLeft size={18}/></a><button className="btn outline" onClick={() => user ? setModal(true) : openAuth()}>{user ? 'أكمل ملف مشروعك' : 'أنشئ حسابك وملف مشروعك'}</button></div>
          <div className="trust"><ShieldCheck size={17}/> بيانات حسابك محفوظة بأمان في Supabase</div>
        </div>
        <div className="hero-visual"><div className="visual-top"><span className="brand-icon"><Sprout/></span><span>مسار مشروعك</span><span className="live">●</span></div>
          <h3>من الفكرة إلى النمو</h3><p>رحلة متدرجة لبناء مشروعك</p><div className="progress"><i/></div><div className="steps"><span>اكتشاف</span><span>تجهيز</span><span>تقديم</span></div><hr/>
          <div className="route"><span className="route-icon"><Lightbulb/></span><span><b>اعرف احتياج مشروعك</b><small>حدد المرحلة والدعم المطلوب</small></span><CheckCircle2/></div>
          <div className="route"><span className="route-icon yellow"><HeartHandshake/></span><span><b>اعثر على الجهة المناسبة</b><small>تمويل · احتضان · تقنية</small></span><ArrowLeft/></div>
          <div className="float-chip"><Zap/> أرصدة تقنية تساعدك على البناء</div>
        </div>
      </div><div className="wrap hero-foot"><span>منظومة واحدة، مسارات متعددة</span><span>تمويل　·　احتضان　·　إرشاد　·　تقنية</span></div></section>

      {user && <section className="wrap account-strip">
        <div className="account-welcome"><span className="account-avatar"><UserRound/></span><span><small>أهلاً بك</small><b>{projectName}</b><small>{user.email}</small></span></div>
        <div className="account-stat"><FolderKanban/><b>{project ? '1' : '0'}</b><span>مشروع</span></div>
        <div className="account-stat"><Bookmark/><b>{saved.length}</b><span>فرصة محفوظة</span></div>
        <div className="account-stat"><ClipboardList/><b>{applications.length}</b><span>فرصة في المتابعة</span></div>
        <div className="account-actions"><button className="small-action" onClick={() => setModal(true)}>{project ? 'تعديل المشروع' : 'إضافة المشروع'} <Plus size={15}/></button><button className="small-action logout" onClick={signOut}><LogOut size={15}/> خروج</button></div>
      </section>}

      <section className="section wrap" id="opportunities">
        <div className="section-head"><div><span className="eyebrow"><i/> اكتشف ما يناسبك</span><h2>فرص تفتح لك أبواباً جديدة</h2><p>استكشف برامج الدعم من المؤسسات والمنصات التقنية.</p></div><span className="count">{filtered.length} فرص</span></div>
        {opportunityError && <p className="inline-warning">{opportunityError}</p>}
        <div className="search-row"><label className="search"><Search/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث عن فرصة أو جهة داعمة..."/></label>
          <div className="filters">{types.map(([v,l]) => <button key={v} className={type === v ? 'active' : ''} onClick={() => setType(v)}>{l}</button>)}</div>
        </div>
        <div className="cards">{filtered.map(o => {
          const tracked = applications.some(a => a.opportunity_id === o.id);
          return <article className="card" key={o.id}>
            <div className="card-top"><span className={'org-icon ' + o.type}>{o.type === 'funding' ? <BriefcaseBusiness/> : o.type === 'incubation' ? <HeartHandshake/> : <Zap/>}</span>
              <button className={'bookmark ' + (saved.includes(o.id) ? 'saved' : '')} onClick={() => toggleSaved(o.id)} aria-label="حفظ الفرصة" disabled={actionBusy === o.id}>{actionBusy === o.id ? <LoaderCircle className="spin"/> : <Bookmark fill={saved.includes(o.id) ? 'currentColor' : 'none'}/>}</button>
            </div>
            <span className="org-name">{o.organization}</span><h3>{o.title}</h3><span className="category">{o.category}</span>
            <p>{o.description}</p>
            <div className="support"><b>نوع الدعم</b><span>{o.support}</span></div>
            {o.statusLabel && <small className="opportunity-status">{o.statusLabel}</small>}
            <div className="card-actions"><button className={'card-apply ' + (tracked ? 'tracked' : '')} onClick={() => addApplication(o.id)} disabled={tracked || actionBusy === o.id}>{tracked ? 'ضمن قائمة المتابعة' : 'أضف إلى متابعتي'} <ArrowLeft size={15}/></button>
              <a className="card-link" href={o.url} target="_blank" rel="noreferrer">الموقع الرسمي <ExternalLink size={15}/></a></div>
          </article>;
        })}</div>
        {filtered.length === 0 && <div className="empty">لم نعثر على فرص تطابق بحثك. جرّب كلمة أخرى.</div>}
      </section>

      <section className="ecosystem" id="ecosystem"><div className="wrap ecosystem-inner"><div><span className="eyebrow"><i/> منظومة الدعم</span><h2>من الفكرة إلى أول عميل،<br/>لسنا وحدك في الرحلة.</h2><p>اكتشف جهات محلية وبرامج عالمية تقدم دعماً مالياً وتقنياً ومعرفياً. تختلف الشروط والأهلية من برنامج لآخر.</p></div>
        <div className="ecosystem-points"><div><BriefcaseBusiness/><span><b>التمويل</b><small>برامج تمويل ونمو للمؤسسات</small></span></div><div><HeartHandshake/><span><b>الاحتضان والإرشاد</b><small>توجيه ومرافقة لتطوير الفكرة</small></span></div><div><Zap/><span><b>التقنية</b><small>أرصدة سحابية وأدوات بناء</small></span></div></div>
      </div></section>

      {user && applications.length > 0 && <section className="wrap followup-section"><div className="section-head"><div><span className="eyebrow"><i/> مسار التقديم</span><h2>الفرص التي تتابعها</h2><p>سجّل اهتمامك وتابع حالة كل فرصة من حسابك.</p></div></div><div className="tracking-list">
        {applications.map(a => { const o = opportunities.find(item => item.id === a.opportunity_id); return <div className="tracking-item" key={a.id}><span><b>{o?.title || a.opportunity_id}</b><small>{o?.organization || 'فرصة محفوظة للمتابعة'}</small></span><span className="tracking-status">{statusNames[a.status] || a.status}</span></div>; })}
      </div></section>}

      <section className="journey wrap" id="journey"><span className="eyebrow"><i/> ابدأ بخطوة بسيطة</span><h2>كل رحلة ناجحة تبدأ بوضوح.</h2>
        <div className="journey-grid"><div><b>01</b><h3>عرّف مشروعك</h3><p>أضف اسم المشروع ومرحلته ومجاله.</p></div><div><b>02</b><h3>اكتشف الدعم</h3><p>قارن بين فرص التمويل والتقنية والمرافقة.</p></div><div><b>03</b><h3>تواصل مع الجهة</h3><p>راجع الشروط وقدّم من الموقع الرسمي.</p></div></div>
        <button className="btn green" onClick={() => user ? setModal(true) : openAuth()}>{user ? 'تحديث ملف مشروعك' : 'أنشئ ملف مشروعك'} <ArrowLeft/></button>
      </section>
    </main>

    <footer><div className="wrap footer-inner"><a className="brand" href="#home"><span className="brand-icon"><Sprout/></span><span><b>رافد</b><small>RAFID</small></span></a><p>بوابتك لاكتشاف الفرص التي تساعد مشروعك على النمو.</p><small>© {new Date().getFullYear()} رافد. تحقق من شروط كل فرصة لدى الجهة الرسمية.</small></div></footer>

    {notice && <div className="toast" role="status"><CheckCircle2 size={17}/>{notice}<button onClick={() => setNotice('')} aria-label="إغلاق">×</button></div>}

    {authModal && <div className="overlay" onClick={() => setAuthModal(false)}><form className="modal" onClick={e => e.stopPropagation()} onSubmit={handleAuthSubmit}>
      <button type="button" className="close" onClick={() => setAuthModal(false)}>×</button><span className="eyebrow">حساب رافد</span><h2>{authMode === 'signin' ? 'مرحباً بعودتك' : 'أنشئ حسابك في رافد'}</h2>
      {authMode === 'signup' && <label>الاسم الكامل<input name="full_name" required placeholder="اسمك الكامل"/></label>}
      <label>البريد الإلكتروني<input name="email" type="email" required autoComplete="email" placeholder="name@example.com"/></label>
      <label>كلمة المرور<input name="password" type="password" minLength="8" required autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} placeholder="8 أحرف على الأقل"/></label>
      {authMessage && <p className="form-message">{authMessage}</p>}
      <button className="btn green" type="submit" disabled={authBusy}>{authBusy ? <LoaderCircle className="spin"/> : null}{authMode === 'signin' ? 'تسجيل الدخول' : 'إنشاء الحساب'}</button>
      <p className="switch-auth">{authMode === 'signin' ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟'} <button type="button" onClick={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setAuthMessage(''); }}>{authMode === 'signin' ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}</button></p>
    </form></div>}

    {modal && <div className="overlay" onClick={() => setModal(false)}><form className="modal project-modal" onClick={e => e.stopPropagation()} onSubmit={saveProject}>
      <button type="button" className="close" onClick={() => setModal(false)}>×</button><span className="eyebrow">ملف المشروع</span><h2>{project ? 'حدّث بيانات مشروعك' : 'عرّفنا بمشروعك'}</h2>
      <label>اسم المشروع<input name="project_name" required defaultValue={project?.name || ''} placeholder="مثال: منصة رافد"/></label>
      <label>اسم صاحب المشروع<input name="full_name" defaultValue={profile?.full_name || user?.user_metadata?.full_name || ''} placeholder="اسمك الكامل"/></label>
      <label>مرحلة المشروع<select name="stage" defaultValue={project?.stage || stages[0]}>{stages.map(s => <option key={s} value={s}>{s}</option>)}</select></label>
      <label>مجال المشروع<input name="sector" defaultValue={project?.sector || ''} placeholder="تقنية، تجارة، زراعة..."/></label>
      <label>ما المشكلة التي يحلها المشروع؟<textarea name="problem" rows="2" defaultValue={project?.problem || ''} placeholder="صف الحاجة أو المشكلة باختصار"/></label>
      <label>احتياجات المشروع (افصل بينها بفاصلة)<input name="support_needs" defaultValue={(project?.support_needs || []).join('، ')} placeholder="تمويل، تدريب، استضافة..."/></label>
      <label>وسيلة التواصل<input name="contact" defaultValue={project?.contact || ''} placeholder="بريد أو هاتف اختياري"/></label>
      <button className="btn green" type="submit" disabled={projectBusy}>{projectBusy ? <LoaderCircle className="spin"/> : null}حفظ بيانات المشروع</button>
    </form></div>}

    {!isSupabaseConfigured && <div className="config-banner">إعدادات Supabase غير مكتملة. أضف متغيرات VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY.</div>}
  </>;
}
