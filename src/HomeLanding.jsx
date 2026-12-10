import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft, ArrowUpLeft, ArrowUpRight, Bookmark, BriefcaseBusiness,
  Building2, CheckCircle2, ExternalLink, HeartHandshake, Lightbulb,
  Search, ShieldCheck, Sprout, Target, Zap
} from 'lucide-react';

const enter = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }
};

export default function HomeLanding({
  lang, t, user, project, listings, filtered, query, setQuery, type, setType,
  saved, applications, busy, trOpp, toggleSaved, addTrack, openProject, openSupport
}) {
  const [showAll, setShowAll] = useState(false);
  const isAr = lang === 'ar';
  const visible = showAll || query || type !== 'all' ? filtered : filtered.slice(0, 3);
  const filters = [['all', t.all], ['funding', t.funding], ['incubation', t.incubation], ['tech', t.tech]];

  return <main id="top" className="landing">
    <section className="landing-hero">
      <div className="landing-orbit landing-orbit-a" />
      <div className="landing-orbit landing-orbit-b" />
      <div className="container landing-hero-grid">
        <motion.div className="landing-copy" initial="hidden" animate="visible" variants={enter}>
          <span className="landing-kicker"><i />{t.homeKicker}</span>
          <h1>{t.homeTitleA}<br/><em>{t.homeTitleB}</em></h1>
          <p>{t.homeSubtitle}</p>
          <div className="landing-cta">
            <button className="button button-gold" onClick={openProject}>
              {user ? t.openProject : t.createProject}
              {isAr ? <ArrowLeft size={17}/> : <ArrowUpRight size={17}/>}
            </button>
            <button className="button button-outline-light" onClick={openSupport}>
              {t.forSupporters}
              {isAr ? <ArrowLeft size={17}/> : <ArrowUpRight size={17}/>}
            </button>
          </div>
          <div className="landing-trust">
            <span><ShieldCheck size={16}/>{t.privateByDefault}</span>
            <span><CheckCircle2 size={16}/>{t.officialSources}</span>
          </div>
        </motion.div>

        <motion.div className="landing-visual" initial={{opacity:0,scale:.96,y:14}} animate={{opacity:1,scale:1,y:0}} transition={{duration:.65,delay:.12,ease:[.22,1,.36,1]}}>
          <div className="visual-brand-row">
            <span className="visual-logo"><Sprout size={21}/></span>
            <span><small>{t.rafidWorkspace}</small><b>{t.clearNextSteps}</b></span>
            <span className="visual-dot"/>
          </div>
          <div className="visual-progress"><span/></div>
          <div className="visual-steps">
            <div><span className="visual-step-icon"><Search size={17}/></span><span><b>{t.stepDiscover}</b><small>{t.stepDiscoverDesc}</small></span><strong>01</strong></div>
            <div><span className="visual-step-icon"><FileTextIcon/></span><span><b>{t.stepPrepare}</b><small>{t.stepPrepareDesc}</small></span><strong>02</strong></div>
            <div><span className="visual-step-icon accent"><HeartHandshake size={17}/></span><span><b>{t.stepConnect}</b><small>{t.stepConnectDesc}</small></span><strong>03</strong></div>
          </div>
          <div className="visual-footer"><span><Zap size={15}/>{t.supportTypes}</span><span>{lang==='ar'?'موريتانيا':'Mauritanie'}</span></div>
        </motion.div>
      </div>
    </section>

    <section className="container audience-section" aria-label={t.choosePath}>
      <div className="section-intro">
        <span className="eyebrow"><i/>{t.choosePath}</span>
        <h2>{t.choosePathTitle}</h2>
      </div>
      <div className="audience-grid">
        <motion.button className="audience-card founder-card" onClick={openProject} whileHover={{y:-4}} whileTap={{scale:.99}}>
          <span className="audience-icon"><Lightbulb size={22}/></span>
          <span className="audience-copy"><small>{t.forFounders}</small><b>{t.founderCardTitle}</b><span>{t.founderCardDesc}</span></span>
          <span className="audience-arrow">{isAr?<ArrowLeft/>:<ArrowUpRight/>}</span>
        </motion.button>
        <motion.button className="audience-card supporter-card" onClick={openSupport} whileHover={{y:-4}} whileTap={{scale:.99}}>
          <span className="audience-icon"><Building2 size={22}/></span>
          <span className="audience-copy"><small>{t.forSupporters}</small><b>{t.supporterCardTitle}</b><span>{t.supporterCardDesc}</span></span>
          <span className="audience-arrow">{isAr?<ArrowLeft/>:<ArrowUpRight/>}</span>
        </motion.button>
      </div>
    </section>

    <section className="container featured-section" id="opportunity-list">
      <div className="featured-heading">
        <div><span className="eyebrow"><i/>{t.opportunities}</span><h2>{t.featuredTitle}</h2><p>{t.featuredDesc}</p></div>
        <span className="featured-total">{filtered.length} {t.opportunitiesCount}</span>
      </div>
      <div className="featured-tools">
        <label className="featured-search"><Search size={17}/><input value={query} onChange={e=>{setQuery(e.target.value);if(e.target.value)setShowAll(true);}} placeholder={t.search}/></label>
        <div className="featured-filters">{filters.map(([value,label])=><button key={value} className={type===value?'active':''} onClick={()=>{setType(value);if(value!=='all')setShowAll(true);}}>{label}</button>)}</div>
      </div>
      <div className="featured-grid">
        {visible.map(raw=>{
          const o=trOpp(raw);
          const isSaved=saved.includes(o.id);
          const tracked=applications.some(a=>a.opportunity_id===o.id&&a.project_id===project?.id);
          return <motion.article className="featured-card" key={o.id} initial={{opacity:0,y:12}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.35}}>
            <div className="featured-card-top">
              <span className={'featured-icon '+o.type}>{o.type==='funding'?<BriefcaseBusiness/>:o.type==='incubation'?<HeartHandshake/>:<Zap/>}</span>
              <button className={isSaved?'save-button saved':'save-button'} onClick={()=>toggleSaved(o.id)} disabled={busy===o.id} aria-label={t.save}><Bookmark size={18} fill={isSaved?'currentColor':'none'}/></button>
            </div>
            <small className="featured-org">{o.organization}</small>
            <h3>{o.title}</h3>
            <span className="featured-category">{o.category}</span>
            <p>{o.description}</p>
            <div className="featured-support"><small>{t.supportType}</small><b>{o.support}</b></div>
            <div className="featured-actions">
              <button className="featured-track" onClick={()=>addTrack(o.id)} disabled={tracked||busy===o.id}>{tracked?t.tracked:t.track}<ArrowLeft size={14}/></button>
              <a href={o.url} target="_blank" rel="noreferrer">{t.official}<ExternalLink size={13}/></a>
            </div>
          </motion.article>;
        })}
      </div>
      {!filtered.length && <div className="empty-state"><Search/><b>{t.emptySearch}</b></div>}
      {filtered.length>3 && !query && <button className="show-more-opportunities" onClick={()=>setShowAll(!showAll)}>
        {showAll?t.showLess:t.showAll}
        {isAr?<ArrowLeft size={16}/>:<ArrowUpRight size={16}/>}
      </button>}
      <p className="featured-note">{t.eligibility}</p>
    </section>

    <section className="quick-steps" id="how">
      <div className="container quick-steps-inner">
        <div className="quick-steps-heading"><span className="eyebrow"><i/>{t.how}</span><h2>{t.stepsTitle}</h2></div>
        <div className="quick-step"><span>01</span><b>{t.stepDiscover}</b></div>
        <div className="quick-step"><span>02</span><b>{t.stepPrepare}</b></div>
        <div className="quick-step"><span>03</span><b>{t.stepConnect}</b></div>
      </div>
    </section>
  </main>;
}

function FileTextIcon() {
  return <BriefcaseBusiness size={17}/>;
}
