import {Building2,MapPin,Target,Sprout,ShieldCheck,RefreshCw,Send,MessageCircle} from 'lucide-react';
import {STATUS} from './i18n';

export default function SupporterPortal({t,lang,items,user,incoming,sent,busy,onRequest,onStatus,onRefresh}) {
  return <main className="container subpage">
    <div className="subpage-hero"><div><span className="eyebrow"><i/> {lang==='ar'?'بوابة الشراكات':'ESPACE PARTENAIRES'}</span><h1>{t.supportTitle}</h1><p>{t.supportDesc}</p></div><div className="public-count"><Building2/><b>{items.length}</b><span>{t.projects}</span></div></div>
    <div className="privacy-note"><ShieldCheck/>{t.publicOnly}</div>
    <div className="section-heading"><div><h2>{lang==='ar'?'المشاريع المتاحة للدعم':'Projets à accompagner'}</h2><p>{lang==='ar'?'اعرض اهتمامك بالمشاريع التي تتوافق مع خبرتك أو مجال دعمك.':'Contactez les porteurs des projets correspondant à votre expertise.'}</p></div><button className="refresh-button" onClick={onRefresh}><RefreshCw size={15}/>{t.refresh}</button></div>
    {!items.length?<div className="empty-state"><Building2/><b>{t.noProjects}</b><p>{t.noProjectsDesc}</p></div>:<div className="public-project-grid">
      {items.map(p=><article className="public-project-card" key={p.project_id}>
        <div className="public-card-top"><span className="project-tag"><Sprout size={15}/>{t.published}</span><span className="stage-tag">{p.stage}</span></div>
        <h3>{p.name}</h3><p className="project-sector">{p.sector||t.sector}</p><p className="project-summary">{p.public_summary||''}</p>
        <div className="project-meta"><span><MapPin size={14}/>{p.country}</span><span><Target size={14}/>{p.stage}</span></div>
        <div className="needs-list">{(p.support_needs||[]).map((n,i)=><span key={i}>{n}</span>)}</div>
        <button className="button button-green full" onClick={()=>onRequest(p)}><Send size={16}/>{t.contact}</button>
      </article>)}
    </div>}
    {user&&<section className="inbox-section">
      <div className="inbox-tabs"><h2>{t.received} ({incoming.length})</h2><span>{t.inboxHint}</span></div>
      {!incoming.length?<div className="empty-inline">{t.noRequests}</div>:incoming.map(r=><div className="request-card" key={r.id}>
        <div className="request-info"><b>{r.requester_name}{r.requester_org?' · '+r.requester_org:''}</b><small>{r.requester_email}</small><p>{r.message}</p></div>
        <div className="request-controls"><span className={'status-pill '+r.status}>{STATUS[lang][r.status]||r.status}</span>
          {r.status==='new'&&<button disabled={busy===r.id} onClick={()=>onStatus(r.id,'reviewing')}>{t.review}</button>}
          {['new','reviewing'].includes(r.status)&&<button disabled={busy===r.id} onClick={()=>onStatus(r.id,'replied')}>{t.markReplied}</button>}
          {r.status!=='closed'&&<button disabled={busy===r.id} onClick={()=>onStatus(r.id,'closed')}>{t.close}</button>}
        </div>
      </div>)}
      <h2 className="sent-title">{t.sentRequests} ({sent.length})</h2>
      {sent.map(r=><div className="request-card compact" key={r.id}><div className="request-info"><b>{items.find(p=>p.project_id===r.project_id)?.name||r.project_id}</b><p>{r.message}</p></div><span className={'status-pill '+r.status}>{STATUS[lang][r.status]||r.status}</span></div>)}
    </section>}
  </main>;
}