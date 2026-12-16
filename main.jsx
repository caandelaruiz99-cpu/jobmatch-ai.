import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { BriefcaseBusiness, LayoutDashboard, Search, BookmarkCheck, UserRound, LogOut, Plus, MapPin, Building2, Clock3, SlidersHorizontal, X, ArrowUpRight, FileText, CheckCircle2, CircleAlert, LoaderCircle, Sparkles } from "lucide-react";
import "./style.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const initialProfile = {
  full_name: "Candela Ruiz",
  headline: "Customer Service | Administración | Operaciones",
  location: "Argentina",
  work_modes: ["remote", "hybrid"],
  target_areas: ["Administración", "Analista", "Back Office", "Logística", "Comercio Exterior", "Operaciones"],
  target_sectors: ["Energía", "Agroindustria", "Logística", "Importación y exportación"],
  skills: ["Excel avanzado", "Power BI básico", "Gestión documental", "Seguimiento de operaciones"],
  preferences: { salary: "Negociable", include_experience_equivalent: true }
};

const statusLabels = {
  pending_review: "Pendiente de revisión",
  approved: "Aprobada",
  submitted: "Postulada",
  interview: "Entrevista",
  rejected: "Rechazada",
  withdrawn: "Desestimada"
};

function scoreOffer(offer, profile) {
  const text = `${offer.title || ""} ${offer.description || ""} ${offer.requirements || ""}`.toLowerCase();
  const terms = [...(profile.target_areas || []), ...(profile.target_sectors || []), ...(profile.skills || [])];
  const hits = terms.filter(term => term && text.includes(term.toLowerCase())).length;
  const base = terms.length ? Math.round((hits / Math.min(terms.length, 8)) * 65) : 35;
  const mode = (offer.work_mode || "").toLowerCase();
  const modeBonus = (profile.work_modes || []).some(m => mode.includes(m)) ? 20 : mode.includes("presencial") ? 0 : 8;
  const argentinaBonus = (offer.location || "").toLowerCase().includes("argentina") || (offer.location || "").toLowerCase().includes("buenos") ? 10 : 5;
  return Math.max(15, Math.min(98, base + modeBonus + argentinaBonus));
}

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    const result = mode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === "signup") setMessage("Cuenta creada. Revisá tu correo si Supabase solicita confirmación.");
  }
  return <main className="auth-wrap"><section className="auth-card">
    <div className="brand-mark"><BriefcaseBusiness size={23}/></div>
    <div className="eyebrow">TU PRÓXIMO PASO PROFESIONAL</div>
    <h1>JobMatch <span>AI</span></h1>
    <p className="muted">Encontrá oportunidades alineadas con tu experiencia.</p>
    <form onSubmit={submit} className="auth-form">
      <label>Correo electrónico<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@email.com"/></label>
      <label>Contraseña<input type="password" required minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo 6 caracteres"/></label>
      <button className="primary full" disabled={busy}>{busy ? "Procesando..." : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}</button>
    </form>
    {message && <p className="notice">{message}</p>}
    <button className="link-button" onClick={()=>setMode(mode==="login"?"signup":"login")}>{mode==="login"?"¿No tenés cuenta? Crear una":"Ya tengo cuenta. Iniciar sesión"}</button>
  </section></main>;
}

function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState("dashboard");
  const [profile, setProfile] = useState(initialProfile);
  const [offers, setOffers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({ title:"", company:"", location:"Argentina", work_mode:"Híbrido", url:"", description:"", requirements:"" });

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setChecking(false);});
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event, next)=>setSession(next));
    return ()=>subscription.unsubscribe();
  }, []);

  async function loadData() {
    if (!session?.user) return;
    setLoading(true);
    const uid = session.user.id;
    const [p,o,a] = await Promise.all([
      supabase.from("profiles").select("*").eq("id",uid).maybeSingle(),
      supabase.from("job_offers").select("*").eq("user_id",uid).order("discovered_at",{ascending:false}),
      supabase.from("applications").select("*, job_offers(title,company,location,work_mode,url)").eq("user_id",uid).order("created_at",{ascending:false})
    ]);
    if (p.data) setProfile({...initialProfile,...p.data});
    if (o.data) setOffers(o.data);
    if (a.data) setApplications(a.data);
    setLoading(false);
  }
  useEffect(()=>{ if(session) loadData(); },[session]);

  const scoredOffers = useMemo(()=>offers.map(o=>({...o, score:scoreOffer(o,profile)})),[offers,profile]);
  const filteredOffers = scoredOffers.filter(o=>`${o.title} ${o.company} ${o.location}`.toLowerCase().includes(search.toLowerCase()));
  const pendingCount = applications.filter(a=>a.status==="pending_review").length;

  function notify(msg) { setToast(msg); setTimeout(()=>setToast(""),3000); }

  async function saveProfile(e) {
    e.preventDefault();
    const payload = {...profile,id:session.user.id,updated_at:new Date().toISOString()};
    const {error} = await supabase.from("profiles").upsert(payload);
    if(error) notify(error.message); else notify("Perfil guardado.");
  }
  async function addOffer(e) {
    e.preventDefault();
    const payload = {...form,user_id:session.user.id,source:"manual",status:"active"};
    const {data,error} = await supabase.from("job_offers").insert(payload).select().single();
    if(error) notify(error.message);
    else {setOffers(prev=>[data,...prev]);setShowAdd(false);setForm({title:"",company:"",location:"Argentina",work_mode:"Híbrido",url:"",description:"",requirements:""});notify("Oferta guardada.");}
  }
  async function createApplication(offer) {
    const {data,error} = await supabase.from("applications").insert({user_id:session.user.id,job_offer_id:offer.id,status:"pending_review"}).select("*, job_offers(title,company,location,work_mode,url)").single();
    if(error) notify(error.code==="23505"?"Esta oferta ya está en tu seguimiento.":error.message);
    else {setApplications(prev=>[data,...prev]);notify("Oferta agregada a revisión. No se envió ninguna postulación.");}
  }
  async function updateStatus(app,status) {
    const {data,error} = await supabase.from("applications").update({status,approved_at:status==="approved"?new Date().toISOString():app.approved_at,updated_at:new Date().toISOString()}).eq("id",app.id).select("*, job_offers(title,company,location,work_mode,url)").single();
    if(error) notify(error.message); else setApplications(prev=>prev.map(x=>x.id===app.id?data:x));
  }

  if (!supabase) return <main className="setup-screen"><div className="setup-card"><div className="brand-mark"><BriefcaseBusiness/></div><h1>JobMatch <span>AI</span></h1><h2>Falta conectar Supabase</h2><p>Configurá las variables <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> en el entorno de publicación.</p><p className="muted">No ingreses una clave service_role en esta aplicación.</p></div></main>;
  if (checking) return <div className="loading-screen"><LoaderCircle className="spin"/> Cargando...</div>;
  if (!session) return <AuthScreen/>;

  const nav = [
    ["dashboard","Inicio",LayoutDashboard],
    ["offers","Ofertas",Search],
    ["applications","Postulaciones",BookmarkCheck],
    ["profile","Mi perfil",UserRound]
  ];
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><BriefcaseBusiness size={20}/></div><div><b>JobMatch <span>AI</span></b><small>ASISTENTE LABORAL</small></div></div>
      <nav>{nav.map(([id,label,Icon])=><button key={id} className={page===id?"nav-item active":"nav-item"} onClick={()=>setPage(id)}><Icon size={18}/>{label}{id==="applications"&&pendingCount>0&&<i>{pendingCount}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="user-mini"><div className="avatar">{(profile.full_name||"C").slice(0,1)}</div><div><b>{profile.full_name||session.user.email}</b><small>{session.user.email}</small></div></div><button className="logout" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/> Cerrar sesión</button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><div className="eyebrow">ESPACIO PERSONAL</div><h2>{nav.find(n=>n[0]===page)?.[1]}</h2></div><div className="top-actions"><span className="secure-pill"><span/> Datos privados</span><button className="icon-button" onClick={()=>supabase.auth.signOut()} aria-label="Cerrar sesión"><LogOut size={18}/></button></div></header>
      {loading&&<div className="loading-line"><LoaderCircle className="spin" size={15}/> Sincronizando datos</div>}
      {page==="dashboard"&&<section className="content">
        <div className="welcome"><div><div className="eyebrow light">PANEL DE CONTROL</div><h1>Hola, {(profile.full_name||"").split(" ")[0]||"bienvenida"}</h1><p>Tu búsqueda laboral, organizada en un solo lugar.</p></div><div className="welcome-icon"><Sparkles size={31}/></div></div>
        <div className="stats-grid"><Stat label="Ofertas guardadas" value={offers.length} icon={BriefcaseBusiness}/><Stat label="En revisión" value={pendingCount} icon={CircleAlert}/><Stat label="Postulaciones" value={applications.length} icon={BookmarkCheck}/></div>
        <div className="section-heading"><div><h3>Ofertas recientes</h3><p>Revisá oportunidades y su compatibilidad orientativa.</p></div><button className="text-button" onClick={()=>setPage("offers")}>Ver todas <ArrowUpRight size={15}/></button></div>
        {scoredOffers.length===0?<Empty icon={Search} title="Todavía no hay ofertas" text="Agregá una oportunidad para comenzar a organizar tu búsqueda." action={()=>setShowAdd(true)} actionLabel="Agregar oferta"/>:<div className="offer-grid">{scoredOffers.slice(0,3).map(o=><OfferCard key={o.id} offer={o} onAdd={()=>createApplication(o)} applications={applications}/>)}</div>}
        <div className="safety-note"><CheckCircle2 size={18}/><span><b>Control de postulaciones:</b> ninguna candidatura se envía automáticamente. Cada oportunidad queda pendiente de tu revisión.</span></div>
      </section>}
      {page==="offers"&&<section className="content"><div className="page-intro"><div><h3>Explorá tus oportunidades</h3><p>Cargá ofertas para analizarlas y llevar su seguimiento.</p></div><button className="primary" onClick={()=>setShowAdd(true)}><Plus size={17}/> Agregar oferta</button></div><div className="searchbar"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por puesto, empresa o ubicación..."/><SlidersHorizontal size={17}/></div>{filteredOffers.length===0?<Empty icon={Search} title="No encontramos ofertas" text="Probá con otro término o agregá una oferta." action={()=>setShowAdd(true)} actionLabel="Agregar oferta"/>:<div className="offer-grid">{filteredOffers.map(o=><OfferCard key={o.id} offer={o} onAdd={()=>createApplication(o)} applications={applications}/>)}</div>}</section>}
      {page==="applications"&&<section className="content"><div className="page-intro"><div><h3>Seguimiento de postulaciones</h3><p>Controlá cada etapa del proceso de selección.</p></div></div>{applications.length===0?<Empty icon={BookmarkCheck} title="Aún no hay postulaciones" text="Desde Ofertas podés agregar oportunidades a tu revisión." action={()=>setPage("offers")} actionLabel="Ver ofertas"/>:<div className="application-list">{applications.map(a=><article className="application-row" key={a.id}><div className="company-icon"><Building2/></div><div className="application-info"><b>{a.job_offers?.title||"Puesto sin título"}</b><span>{a.job_offers?.company||"Empresa no indicada"} · {a.job_offers?.location||"Ubicación no indicada"}</span><small>Agregada el {new Date(a.created_at).toLocaleDateString("es-AR")}</small></div><select value={a.status} onChange={e=>updateStatus(a,e.target.value)}>{Object.entries(statusLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>{a.job_offers?.url&&<a className="icon-button" href={a.job_offers.url} target="_blank" rel="noreferrer" aria-label="Abrir oferta"><ArrowUpRight size={17}/></a>}</article>)}</div>}</section>}
      {page==="profile"&&<section className="content"><div className="page-intro"><div><h3>Tu perfil profesional</h3><p>Estos datos se utilizan para orientar la evaluación de ofertas.</p></div></div><form className="profile-form" onSubmit={saveProfile}><label>Nombre y apellido<input value={profile.full_name||""} onChange={e=>setProfile({...profile,full_name:e.target.value})}/></label><label>Titular profesional<input value={profile.headline||""} onChange={e=>setProfile({...profile,headline:e.target.value})}/></label><label>Ubicación<input value={profile.location||""} onChange={e=>setProfile({...profile,location:e.target.value})}/></label><label>Áreas de interés <small>Separá cada área con coma.</small><textarea rows="3" value={(profile.target_areas||[]).join(", ")} onChange={e=>setProfile({...profile,target_areas:e.target.value.split(",").map(x=>x.trim()).filter(Boolean)})}/></label><label>Sectores de interés <small>Separá cada sector con coma.</small><textarea rows="3" value={(profile.target_sectors||[]).join(", ")} onChange={e=>setProfile({...profile,target_sectors:e.target.value.split(",").map(x=>x.trim()).filter(Boolean)})}/></label><label>Habilidades <small>Separá cada habilidad con coma.</small><textarea rows="3" value={(profile.skills||[]).join(", ")} onChange={e=>setProfile({...profile,skills:e.target.value.split(",").map(x=>x.trim()).filter(Boolean)})}/></label><label>Modalidad preferida<select value={(profile.work_modes||[]).join(",")} onChange={e=>setProfile({...profile,work_modes:e.target.value.split(",")})}><option value="remote,hybrid">Remoto e híbrido</option><option value="remote">Remoto</option><option value="hybrid">Híbrido</option><option value="remote,hybrid,on-site">Cualquier modalidad</option></select></label><button className="primary" type="submit">Guardar perfil</button></form></section>}
    </main>
    {showAdd&&<div className="modal-backdrop" onClick={()=>setShowAdd(false)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">NUEVA OPORTUNIDAD</div><h3>Agregar oferta laboral</h3></div><button className="icon-button" onClick={()=>setShowAdd(false)}><X/></button></div><form className="modal-form" onSubmit={addOffer}><label>Puesto *<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Empresa<input value={form.company} onChange={e=>setForm({...form,company:e.target.value})}/></label><label>Ubicación<input value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label><label>Modalidad<select value={form.work_mode} onChange={e=>setForm({...form,work_mode:e.target.value})}><option>Remoto</option><option>Híbrido</option><option>Presencial</option><option>No especificada</option></select></label><label>Link de la oferta<input type="url" value={form.url} onChange={e=>setForm({...form,url:e.target.value})} placeholder="https://..."/></label><label>Descripción<textarea rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Requisitos<textarea rows="3" value={form.requirements} onChange={e=>setForm({...form,requirements:e.target.value})}/></label><button className="primary full">Guardar oferta</button></form></section></div>}
    {toast&&<div className="toast">{toast}</div>}
    <nav className="mobile-nav">{nav.map(([id,label,Icon])=><button key={id} className={page===id?"selected":""} onClick={()=>setPage(id)}><Icon size={19}/><span>{label}</span></button>)}</nav>
  </div>;
}

function Stat({label,value,icon:Icon}) { return <div className="stat-card"><div className="stat-icon"><Icon size={18}/></div><div><strong>{value}</strong><span>{label}</span></div></div>; }
function Empty({icon:Icon,title,text,action,actionLabel}) { return <div className="empty-state"><div className="empty-icon"><Icon size={23}/></div><h3>{title}</h3><p>{text}</p>{action&&<button className="secondary" onClick={action}>{actionLabel}</button>}</div>; }
function OfferCard({offer,onAdd,applications}) {
  const already = applications.some(a=>a.job_offer_id===offer.id);
  return <article className="offer-card"><div className="offer-top"><span className="source-tag">OFERTA GUARDADA</span><span className="score"><Sparkles size={13}/>{offer.score}% match</span></div><h3>{offer.title}</h3><div className="company-line"><Building2 size={15}/>{offer.company||"Empresa no indicada"}</div><div className="offer-meta"><span><MapPin size={14}/>{offer.location||"Ubicación no indicada"}</span><span><Clock3 size={14}/>{offer.work_mode||"Modalidad sin especificar"}</span></div>{offer.description&&<p className="offer-description">{offer.description}</p>}<div className="offer-footer">{offer.url?<a href={offer.url} target="_blank" rel="noreferrer">Ver publicación <ArrowUpRight size={14}/></a>:<span/>}<button className={already?"added":"secondary"} disabled={already} onClick={onAdd}>{already?"En seguimiento":"Revisar oferta"}</button></div></article>;
}

createRoot(document.getElementById("root")).render(<App/>);