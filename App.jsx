// ─── FIREBASE ────────────────────────────────────────────────────────────────
import { initializeApp } from "firebase/app";
import {
  getFirestore, doc, setDoc, getDoc,
  collection, onSnapshot, addDoc, updateDoc
} from "firebase/firestore";
import { useState, useMemo, useEffect, useCallback } from "react";

// ─── CONFIG FIREBASE ─────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyCmbWugdam8noW-GzDyvD_wWpUgl6kMGvA",
  authDomain: "rafinha-hair-app.firebaseapp.com",
  projectId: "rafinha-hair-app",
  storageBucket: "rafinha-hair-app.firebasestorage.app",
  messagingSenderId: "610626730840",
  appId: "1:610626730840:web:ec91b12df0a88363d6c32d",
  measurementId: "G-P7P785MHXP"
};
const fbApp = initializeApp(firebaseConfig);
const fs   = getFirestore(fbApp);

// ══════════════════════════════════════════════════════
//  CONFIG PADRÃO
// ══════════════════════════════════════════════════════
const CFG0 = {
  shop: { nome:"Rafinha Hair", tagline:"Estilo e precisão em cada corte",
    endereco:"Anacleto de Souza Maia, 1696 — Pacajus, CE",
    whatsapp:"+5585991819273",
    maps:"https://www.google.com/maps/dir/?api=1&destination=Anacleto+de+Souza+Maia+1696+Pacajus",
    senha:"rafinha2025" },
  profissionais:[
    {id:"rafinha", nome:"Rafinha", cargo:"Fundador & Barbeiro", emoji:"✂️", ativo:true},
    {id:"lucas",   nome:"Lucas",   cargo:"Barbeiro",            emoji:"💈", ativo:true},
  ],
  servicos:[
    {id:"s1", nome:"Corte",         desc:"Tesoura ou máquina",       preco:35, dur:30, emoji:"✂️", ativo:true},
    {id:"s2", nome:"Barba",          desc:"Modelagem e hidratação",   preco:25, dur:20, emoji:"🪒", ativo:true},
    {id:"s3", nome:"Corte + Barba",  desc:"O combo completo",         preco:55, dur:50, emoji:"💈", ativo:true},
    {id:"s4", nome:"Sobrancelha",    desc:"Design de sobrancelha",    preco:15, dur:10, emoji:"👁️", ativo:true},
    {id:"s5", nome:"Corte Infantil", desc:"Para crianças até 10 anos",preco:25, dur:30, emoji:"👦", ativo:true},
    {id:"s6", nome:"Pigmentação",    desc:"Cobertura de falhas",      preco:45, dur:40, emoji:"🎨", ativo:true},
  ],
  horarios:{
    0:{open:false,ini:"08:00",fim:"19:00"},
    1:{open:true, ini:"08:00",fim:"19:00"},
    2:{open:true, ini:"08:00",fim:"19:00"},
    3:{open:true, ini:"08:00",fim:"19:00"},
    4:{open:true, ini:"08:00",fim:"19:00"},
    5:{open:true, ini:"08:00",fim:"19:00"},
    6:{open:true, ini:"08:00",fim:"18:00"},
  },
  bloqueios:[],
};

// ══════════════════════════════════════════════════════
//  TEMA
// ══════════════════════════════════════════════════════
const G = {
  bg:"#050505", s1:"#0C0C0C", s2:"#141414", s3:"#1C1C1C",
  b1:"#202020", b2:"#2A2A2A", b3:"#383838",
  gold:"#C9A227", glo:"#E4C04A", goldA:"rgba(201,162,39,.10)",
  txt:"#EDE8E0", sub:"#8A7A68", mu:"#3C3530",
  grn:"#22C55E", red:"#EF4444", amb:"#F59E0B", wa:"#25D366",
};

// ══════════════════════════════════════════════════════
//  UTILS
// ══════════════════════════════════════════════════════
const R   = v=>`R$ ${Number(v).toFixed(2).replace(".",",")}`;
const p2  = n=>String(n).padStart(2,"0");
const uid = ()=>Math.random().toString(36).slice(2,9);
const todayISO=()=>{const d=new Date();return`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;};
const dow=iso=>{const[y,m,d]=iso.split("-").map(Number);return new Date(y,m-1,d).getDay();};
const fmtL=iso=>iso?new Date(iso+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"}):"—";
const fmtS=iso=>iso?new Date(iso+"T12:00:00").toLocaleDateString("pt-BR"):"—";
const MESES=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const DIAS_NM=["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];

function gerarSlots(dateISO,svc,hor,bloq,ocupados=[]){
  if(bloq.some(b=>b.data===dateISO))return[];
  const h=hor[dow(dateISO)];
  if(!h?.open)return[];
  const[sh,sm]=h.ini.split(":").map(Number);
  const[eh,em]=h.fim.split(":").map(Number);
  const res=[];let c=sh*60+sm;
  while(c+svc.dur<=eh*60+em){
    const t=`${p2(Math.floor(c/60))}:${p2(c%60)}`;
    res.push({t,livre:!ocupados.includes(t)});c+=svc.dur;
  }
  return res;
}

function horariosTexto(hor){
  const ab=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  const pts=[];let g=null;
  for(let i=0;i<=6;i++){
    const h=hor[i];const s=h?.open?`${h.ini}–${h.fim}`:null;
    if(s){if(!g)g={s:i,e:i,s};else if(g.s===s)g.e=i;else{pts.push(g.s===g.e?`${ab[g.s]}: ${g.s}`:`${ab[g.s]}–${ab[g.e]}: ${g.s}`);g={s:i,e:i,s};}}
    else{if(g){pts.push(g.s===g.e?`${ab[g.s]}: ${g.s}`:`${ab[g.s]}–${ab[g.e]}: ${g.s}`);g=null;}}
  }
  if(g)pts.push(g.s===g.e?`${ab[g.s]}: ${g.s}`:`${ab[g.s]}–${ab[g.e]}: ${g.s}`);
  // simpler version
  const open=Object.entries(hor).filter(([,h])=>h.open);
  if(!open.length)return"Fechado";
  const first=open[0][1];
  return`Seg–Sex: ${first.ini}–${first.fim} · Sáb: ${hor[6]?.ini}–${hor[6]?.fim}`;
}

// localStorage substituído pelo Firebase Firestore — ver Root abaixo

// ══════════════════════════════════════════════════════
//  UI ATOMS
// ══════════════════════════════════════════════════════
const inp={
  background:G.s3,border:`1px solid ${G.b2}`,borderRadius:10,
  padding:"12px 14px",color:G.txt,fontSize:13,outline:"none",
  fontFamily:"inherit",width:"100%",boxSizing:"border-box",
};

function Btn({children,onClick,v="gold",disabled,block=true,sm}){
  const p=sm?"8px 14px":"13px 20px",fs=sm?12:14;
  const vs={
    gold:{background:`linear-gradient(135deg,${G.gold},${G.glo})`,color:"#050505",border:"none"},
    outline:{background:"transparent",color:G.txt,border:`1px solid ${G.b2}`},
    ghost:{background:"transparent",color:G.sub,border:"none"},
    grn:{background:`${G.grn}18`,color:G.grn,border:`1px solid ${G.grn}45`},
    red:{background:`${G.red}18`,color:G.red,border:`1px solid ${G.red}45`},
    dk:{background:G.s3,color:G.txt,border:`1px solid ${G.b2}`},
  };
  return(
    <button onClick={disabled?undefined:onClick}
      style={{width:block?"100%":"auto",padding:p,borderRadius:10,fontSize:fs,fontWeight:700,
        cursor:disabled?"not-allowed":"pointer",opacity:disabled?.35:1,fontFamily:"inherit",
        letterSpacing:.3,lineHeight:1.4,transition:"opacity .15s",...vs[v]}}>
      {children}
    </button>
  );
}

function Toggle({on,onChange}){
  return(
    <div onClick={onChange} style={{width:42,height:23,borderRadius:12,background:on?G.gold:G.b2,
      cursor:"pointer",position:"relative",transition:"background .2s",flexShrink:0}}>
      <div style={{position:"absolute",top:3,left:on?21:3,width:17,height:17,borderRadius:9,
        background:on?"#050505":"#555",transition:"left .2s"}}/>
    </div>
  );
}

function Badge({label,color}){
  return<span style={{background:`${color}20`,color,borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{label}</span>;
}

function Barra({step,total}){
  return(
    <div style={{display:"flex",gap:4,marginBottom:22}}>
      {Array.from({length:total}).map((_,i)=>(
        <div key={i} style={{flex:1,height:2,borderRadius:2,
          background:i<step?`linear-gradient(90deg,${G.gold},${G.glo})`:G.b1,transition:"background .4s"}}/>
      ))}
    </div>
  );
}

function Back({onClick}){
  return(
    <button onClick={onClick} style={{background:"none",border:"none",color:G.sub,cursor:"pointer",
      fontSize:13,padding:"0 0 18px",display:"flex",alignItems:"center",gap:5,fontFamily:"inherit",fontWeight:600}}>
      ‹ Voltar
    </button>
  );
}

function NavBtn({onClick,disabled,children}){
  return(
    <button onClick={disabled?undefined:onClick}
      style={{width:34,height:34,display:"flex",alignItems:"center",justifyContent:"center",
        background:G.s2,border:`1px solid ${G.b1}`,color:disabled?G.mu:G.txt,
        borderRadius:8,cursor:disabled?"default":"pointer",fontSize:18,fontFamily:"inherit"}}>
      {children}
    </button>
  );
}

function Label({children}){
  return<div style={{fontSize:10,color:G.sub,fontWeight:700,textTransform:"uppercase",letterSpacing:1.2,marginBottom:6}}>{children}</div>;
}

function SLabel({children}){
  return<div style={{fontSize:10,color:G.mu,fontWeight:700,textTransform:"uppercase",letterSpacing:2,marginBottom:10}}>{children}</div>;
}

// ══════════════════════════════════════════════════════
//  GLOBAL STYLES (injected once)
// ══════════════════════════════════════════════════════
function GlobalStyles(){
  useEffect(()=>{
    const link=document.createElement("link");
    link.rel="stylesheet";
    link.href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=DM+Sans:wght@300;400;500;600;700;800&display=swap";
    document.head.appendChild(link);
    const s=document.createElement("style");
    s.textContent=`
      *{margin:0;padding:0;box-sizing:border-box;}
      body{background:#050505;}
      ::placeholder{color:#3C3530 !important;}
      input[type=time]::-webkit-calendar-picker-indicator{filter:invert(.5);}
      ::-webkit-scrollbar{width:3px;}
      ::-webkit-scrollbar-thumb{background:#202020;border-radius:2px;}
      @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
      @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
      @keyframes glow{0%,100%{opacity:.6}50%{opacity:1}}
      .fade-up{animation:fadeUp .35s ease forwards;}
    `;
    document.head.appendChild(s);
  },[]);
  return null;
}

// ══════════════════════════════════════════════════════
//  HEADER ACCENT LINE
// ══════════════════════════════════════════════════════
function AccentLine(){
  return(
    <div style={{height:2,
      background:`linear-gradient(90deg,#6B4E00,${G.gold} 20%,${G.glo} 50%,${G.gold} 80%,#6B4E00)`,
      backgroundSize:"200% 100%",
      animation:"shimmer 4s linear infinite"}}/>
  );
}

// ══════════════════════════════════════════════════════
//  CLIENTE — LANDING
// ══════════════════════════════════════════════════════
function Landing({cfg,onStart}){
  const {shop}=cfg;
  const profs=cfg.profissionais.filter(p=>p.ativo);
  return(
    <div className="fade-up" style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"52px 22px 44px",gap:26}}>
      {/* Hero */}
      <div style={{textAlign:"center"}}>
        <div style={{fontSize:74,lineHeight:1,marginBottom:16,
          filter:`drop-shadow(0 0 32px ${G.gold}55) drop-shadow(0 0 64px ${G.gold}22)`}}>💈</div>
        <h1 style={{margin:0,fontSize:38,fontWeight:700,letterSpacing:-.5,
          fontFamily:"'Cormorant Garamond',serif",
          background:`linear-gradient(135deg,#8A6200 0%,${G.gold} 35%,${G.glo} 65%,#FFF3A0 100%)`,
          WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",lineHeight:1.1}}>
          {shop.nome}
        </h1>
        <p style={{margin:"12px 0 0",color:G.sub,fontSize:14,letterSpacing:.8,fontWeight:400}}>
          {shop.tagline.toUpperCase()}
        </p>
      </div>

      {/* Divider */}
      <div style={{width:60,height:1,background:`linear-gradient(90deg,transparent,${G.gold}60,transparent)`}}/>

      {/* Info */}
      <div style={{width:"100%",background:G.s2,border:`1px solid ${G.b1}`,borderRadius:18,padding:18,display:"flex",flexDirection:"column",gap:13}}>
        {[["📍",shop.endereco],["🕐",horariosTexto(cfg.horarios)]].map(([ic,tx])=>(
          <div key={ic} style={{display:"flex",alignItems:"flex-start",gap:10,color:G.sub,fontSize:13,lineHeight:1.5}}>
            <span style={{flexShrink:0,fontSize:15}}>{ic}</span><span>{tx}</span>
          </div>
        ))}
        <div style={{display:"flex",gap:8,marginTop:2}}>
          <a href={`https://wa.me/${shop.whatsapp.replace(/\D/g,"")}`} target="_blank"
            style={{flex:1,background:`${G.wa}14`,border:`1px solid ${G.wa}35`,color:G.wa,
              textDecoration:"none",borderRadius:10,padding:"10px 8px",fontWeight:700,fontSize:13,textAlign:"center"}}>
            💬 WhatsApp
          </a>
          <a href={shop.maps} target="_blank"
            style={{flex:1,background:`${G.sub}10`,border:`1px solid ${G.b2}`,color:G.sub,
              textDecoration:"none",borderRadius:10,padding:"10px 8px",fontWeight:600,fontSize:13,textAlign:"center"}}>
            🗺️ Como chegar
          </a>
        </div>
      </div>

      {/* Profissionais preview */}
      {profs.length>0&&(
        <div style={{width:"100%",display:"flex",gap:10}}>
          {profs.map(p=>(
            <div key={p.id} style={{flex:1,background:G.s2,border:`1px solid ${G.b1}`,borderRadius:14,padding:14,textAlign:"center"}}>
              <div style={{fontSize:30,marginBottom:6}}>{p.emoji}</div>
              <div style={{fontWeight:700,color:G.txt,fontSize:14}}>{p.nome}</div>
              <div style={{fontSize:11,color:G.mu,marginTop:2}}>{p.cargo}</div>
            </div>
          ))}
        </div>
      )}

      {/* CTA */}
      <div style={{width:"100%"}}>
        <Btn onClick={onStart}>✂️  Agendar Meu Horário</Btn>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  CLIENTE — PROFISSIONAL
// ══════════════════════════════════════════════════════
function StepPro({cfg,sel,setSel,onNext,onBack}){
  const profs=cfg.profissionais.filter(p=>p.ativo);
  return(
    <div className="fade-up" style={{padding:"24px 20px"}}>
      <Back onClick={onBack}/><Barra step={1} total={5}/>
      <h2 style={{margin:"0 0 4px",fontSize:26,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",letterSpacing:-.3}}>Quem vai te atender?</h2>
      <p style={{margin:"0 0 22px",color:G.sub,fontSize:13}}>Escolha o profissional</p>
      <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:22}}>
        {profs.map(p=>{
          const on=sel.pro?.id===p.id;
          return(
            <div key={p.id} onClick={()=>setSel(s=>({...s,pro:p,svc:null,data:null,hora:null}))}
              style={{background:on?G.goldA:G.s2,border:`2px solid ${on?G.gold:G.b1}`,
                borderRadius:16,padding:"16px 18px",display:"flex",alignItems:"center",gap:14,
                cursor:"pointer",transition:"all .2s",
                boxShadow:on?`0 0 28px ${G.gold}22,inset 0 0 1px ${G.gold}30`:"none"}}>
              <div style={{width:52,height:52,background:on?`${G.gold}20`:G.s3,borderRadius:13,
                display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0,
                boxShadow:on?`0 0 16px ${G.gold}30`:"none"}}>{p.emoji}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:800,fontSize:16,color:G.txt,fontFamily:"'Cormorant Garamond',serif"}}>{p.nome}</div>
                <div style={{fontSize:12,color:G.sub,marginTop:2}}>{p.cargo}</div>
              </div>
              <div style={{width:20,height:20,borderRadius:10,border:`2px solid ${on?G.gold:G.b3}`,
                background:on?G.gold:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                {on&&<span style={{color:"#050505",fontSize:11,fontWeight:900}}>✓</span>}
              </div>
            </div>
          );
        })}
      </div>
      <Btn onClick={onNext} disabled={!sel.pro}>Continuar →</Btn>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  CLIENTE — SERVIÇO
// ══════════════════════════════════════════════════════
function StepSvc({cfg,sel,setSel,onNext,onBack}){
  const svcs=cfg.servicos.filter(s=>s.ativo);
  return(
    <div className="fade-up" style={{padding:"24px 20px"}}>
      <Back onClick={onBack}/><Barra step={2} total={5}/>
      <h2 style={{margin:"0 0 4px",fontSize:26,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",letterSpacing:-.3}}>Qual serviço?</h2>
      <p style={{margin:"0 0 20px",color:G.sub,fontSize:13}}>Com {sel.pro?.nome}</p>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:22}}>
        {svcs.map(s=>{
          const on=sel.svc?.id===s.id;
          return(
            <div key={s.id} onClick={()=>setSel(p=>({...p,svc:s,data:null,hora:null}))}
              style={{background:on?G.goldA:G.s2,border:`2px solid ${on?G.gold:G.b1}`,
                borderRadius:16,padding:14,cursor:"pointer",transition:"all .2s",position:"relative",
                boxShadow:on?`0 0 22px ${G.gold}20`:"none"}}>
              {on&&<div style={{position:"absolute",top:8,right:8,width:18,height:18,background:G.gold,
                borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",
                fontSize:10,fontWeight:900,color:"#050505"}}>✓</div>}
              <div style={{fontSize:26,marginBottom:8}}>{s.emoji}</div>
              <div style={{fontWeight:700,fontSize:14,color:G.txt,marginBottom:3}}>{s.nome}</div>
              <div style={{fontSize:11,color:G.mu,marginBottom:10,lineHeight:1.4}}>{s.desc}</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontWeight:900,color:G.gold,fontSize:16,fontFamily:"'Cormorant Garamond',serif"}}>{R(s.preco)}</span>
                <span style={{fontSize:10,color:G.mu,background:G.s1,borderRadius:5,padding:"2px 7px"}}>{s.dur}min</span>
              </div>
            </div>
          );
        })}
      </div>
      <Btn onClick={onNext} disabled={!sel.svc}>Continuar →</Btn>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  CLIENTE — DATA
// ══════════════════════════════════════════════════════
function StepData({cfg,sel,setSel,cal,setCal,agend,onNext,onBack}){
  const hj=todayISO();
  const dM=new Date(cal.y,cal.m+1,0).getDate();
  const fd=new Date(cal.y,cal.m,1).getDay();
  const agora=new Date();

  const diaOk=dia=>{
    const iso=`${cal.y}-${p2(cal.m+1)}-${p2(dia)}`;
    if(iso<hj)return false;
    if(cfg.bloqueios.some(b=>b.data===iso))return false;
    const h=cfg.horarios[new Date(cal.y,cal.m,dia).getDay()];
    if(!h?.open)return false;
    if(sel.pro&&sel.svc){
      const oc=agend.filter(a=>a.proId===sel.pro.id&&a.data===iso&&a.status!=="cancelado").map(a=>a.hora);
      const sl=gerarSlots(iso,sel.svc,cfg.horarios,cfg.bloqueios,oc);
      if(sl.length>0&&sl.every(s=>!s.livre))return false;
    }
    return true;
  };

  const cells=[...Array(fd).fill(null),...Array.from({length:dM},(_,i)=>i+1)];
  const podePrev=!(cal.y===agora.getFullYear()&&cal.m<=agora.getMonth());

  return(
    <div className="fade-up" style={{padding:"24px 20px"}}>
      <Back onClick={onBack}/><Barra step={3} total={5}/>
      <h2 style={{margin:"0 0 4px",fontSize:26,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",letterSpacing:-.3}}>Qual data?</h2>
      <p style={{margin:"0 0 18px",color:G.sub,fontSize:13}}>Dias disponíveis em destaque</p>

      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <NavBtn onClick={podePrev?()=>setCal(c=>{const d=new Date(c.y,c.m-1);return{y:d.getFullYear(),m:d.getMonth()}}):null} disabled={!podePrev}>‹</NavBtn>
        <span style={{fontWeight:700,color:G.txt,fontSize:15}}>{MESES[cal.m]} {cal.y}</span>
        <NavBtn onClick={()=>setCal(c=>{const d=new Date(c.y,c.m+1);return{y:d.getFullYear(),m:d.getMonth()}})}>›</NavBtn>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",marginBottom:6}}>
        {["D","S","T","Q","Q","S","S"].map((d,i)=>(
          <div key={i} style={{textAlign:"center",fontSize:11,fontWeight:700,color:i===0?G.red:G.mu,padding:"3px 0"}}>{d}</div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:18}}>
        {cells.map((dia,i)=>{
          if(!dia)return<div key={i}/>;
          const iso=`${cal.y}-${p2(cal.m+1)}-${p2(dia)}`;
          const ok=diaOk(dia);const on=sel.data===iso;const isHj=iso===hj;
          const bl=cfg.bloqueios.some(b=>b.data===iso);
          return(
            <div key={i} onClick={()=>ok&&setSel(s=>({...s,data:iso,hora:null}))}
              style={{aspectRatio:"1",display:"flex",alignItems:"center",justifyContent:"center",
                borderRadius:8,fontSize:13,fontWeight:on?800:isHj?700:400,
                cursor:ok?"pointer":"default",
                background:on?G.gold:isHj?`${G.gold}20`:"transparent",
                color:on?"#050505":ok?G.txt:G.mu,
                border:isHj&&!on?`1px solid ${G.gold}55`:bl?`1px solid ${G.red}30`:"1px solid transparent",
                boxShadow:on?`0 0 12px ${G.gold}40`:"none",
                opacity:ok?1:.2,transition:"all .15s"}}>
              {dia}
            </div>
          );
        })}
      </div>
      <Btn onClick={onNext} disabled={!sel.data}>Continuar →</Btn>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  CLIENTE — HORÁRIO
// ══════════════════════════════════════════════════════
function SlotGrp({label,slots,sel,setSel}){
  if(!slots.length)return null;
  return(
    <div style={{marginBottom:20}}>
      <SLabel>{label}</SLabel>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
        {slots.map(({t,livre})=>{
          const on=sel.hora===t;
          return(
            <div key={t} onClick={()=>livre&&setSel(s=>({...s,hora:t}))}
              style={{padding:"13px 8px",borderRadius:10,textAlign:"center",fontSize:15,fontWeight:on?800:500,
                background:on?G.gold:livre?G.s2:G.s1,
                border:`1.5px solid ${on?G.gold:livre?G.b1:"transparent"}`,
                color:on?"#050505":livre?G.txt:G.mu,
                cursor:livre?"pointer":"not-allowed",opacity:livre?1:.3,
                textDecoration:livre?"none":"line-through",transition:"all .15s",
                boxShadow:on?`0 0 16px ${G.gold}35`:"none"}}>
              {t}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepHora({cfg,sel,setSel,slots,onNext,onBack}){
  const manha=slots.filter(s=>parseInt(s.t)<12);
  const tarde=slots.filter(s=>parseInt(s.t)>=12);
  if(!slots.length)return(
    <div className="fade-up" style={{padding:"24px 20px"}}>
      <Back onClick={onBack}/><Barra step={4} total={5}/>
      <div style={{textAlign:"center",padding:"50px 0 40px",color:G.sub}}>
        <div style={{fontSize:48,marginBottom:14}}>😔</div>
        <p style={{fontSize:15,marginBottom:18}}>Sem horários disponíveis nesta data.</p>
        <Btn onClick={onBack} v="outline">Escolher outra data</Btn>
      </div>
    </div>
  );
  return(
    <div className="fade-up" style={{padding:"24px 20px"}}>
      <Back onClick={onBack}/><Barra step={4} total={5}/>
      <h2 style={{margin:"0 0 4px",fontSize:26,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",letterSpacing:-.3}}>Qual horário?</h2>
      <p style={{margin:"0 0 22px",color:G.sub,fontSize:13}}>{sel.svc?.nome} · {sel.svc?.dur}min · {fmtL(sel.data)}</p>
      <SlotGrp label="Manhã" slots={manha} sel={sel} setSel={setSel}/>
      <SlotGrp label="Tarde" slots={tarde} sel={sel} setSel={setSel}/>
      <Btn onClick={onNext} disabled={!sel.hora}>Continuar →</Btn>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  CLIENTE — DADOS
// ══════════════════════════════════════════════════════
function StepDados({sel,setSel,onSubmit,onBack}){
  const fmt=v=>{const d=v.replace(/\D/g,"").slice(0,11);if(d.length<=2)return d;if(d.length<=7)return`(${d.slice(0,2)}) ${d.slice(2)}`;return`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;};
  const ok=sel.nome.trim().length>=3&&sel.tel.replace(/\D/g,"").length>=10;
  return(
    <div className="fade-up" style={{padding:"24px 20px"}}>
      <Back onClick={onBack}/><Barra step={5} total={5}/>
      <h2 style={{margin:"0 0 4px",fontSize:26,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",letterSpacing:-.3}}>Seus dados</h2>
      <p style={{margin:"0 0 20px",color:G.sub,fontSize:13}}>Última etapa!</p>

      {/* Resumo */}
      <div style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:14,padding:16,marginBottom:22}}>
        <SLabel>Resumo do Agendamento</SLabel>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[["Profissional",sel.pro?.nome],["Serviço",sel.svc?.nome],["Data",fmtS(sel.data)],["Horário",sel.hora||"—"]].map(([l,v])=>(
            <div key={l}><div style={{fontSize:11,color:G.mu}}>{l}</div><div style={{fontSize:14,fontWeight:700,color:G.txt,marginTop:2}}>{v}</div></div>
          ))}
        </div>
        <div style={{marginTop:14,paddingTop:12,borderTop:`1px solid ${G.b1}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{color:G.sub,fontSize:13}}>Total</span>
          <span style={{color:G.gold,fontWeight:700,fontSize:24,fontFamily:"'Cormorant Garamond',serif"}}>{R(sel.svc?.preco)}</span>
        </div>
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:14,marginBottom:22}}>
        {[["Nome completo *","text","Seu nome","nome",v=>v],["WhatsApp *","tel","(85) 99999-9999","tel",fmt]].map(([l,t,ph,f,fn])=>(
          <div key={f}><Label>{l}</Label>
            <input style={inp} type={t} placeholder={ph} value={sel[f]} onChange={e=>setSel(s=>({...s,[f]:fn(e.target.value)}))}/>
          </div>
        ))}
      </div>
      <Btn onClick={onSubmit} disabled={!ok}>✅  Confirmar Agendamento</Btn>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  CLIENTE — SUCESSO
// ══════════════════════════════════════════════════════
function StepSucesso({cfg,sel,onNovo}){
  const msg=encodeURIComponent(`Olá, ${sel.pro?.nome}! Acabei de agendar:\n\n✂️ ${sel.svc?.nome}\n📅 ${fmtL(sel.data)}\n🕐 ${sel.hora}\n\nConfirmo minha presença! 💈`);
  return(
    <div className="fade-up" style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"52px 22px 44px",textAlign:"center",gap:22}}>
      <div style={{fontSize:68,filter:`drop-shadow(0 0 24px ${G.grn}60) drop-shadow(0 0 48px ${G.grn}20)`}}>🎉</div>
      <div>
        <h2 style={{margin:0,fontSize:30,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",letterSpacing:-.5}}>Agendado com sucesso!</h2>
        <p style={{margin:"8px 0 0",color:G.sub}}>Até breve, {sel.nome.split(" ")[0]}! 😄</p>
      </div>
      <div style={{width:"100%",background:G.s2,border:`1px solid ${G.b1}`,borderRadius:18,padding:18}}>
        {[["✂️","Serviço",sel.svc?.nome],["👤","Profissional",sel.pro?.nome],["📅","Data",fmtL(sel.data)],["🕐","Horário",sel.hora],["💰","Valor",R(sel.svc?.preco)]].map(([ic,l,v])=>(
          <div key={l} style={{display:"flex",gap:10,marginBottom:12,textAlign:"left"}}>
            <span style={{fontSize:18,flexShrink:0}}>{ic}</span>
            <div><div style={{fontSize:11,color:G.mu}}>{l}</div><div style={{fontSize:14,fontWeight:600,color:G.txt,marginTop:2}}>{v}</div></div>
          </div>
        ))}
      </div>
      <div style={{width:"100%",display:"flex",flexDirection:"column",gap:10}}>
        <a href={`https://wa.me/${cfg.shop.whatsapp.replace(/\D/g,"")}?text=${msg}`} target="_blank"
          style={{display:"block",background:G.wa,color:"#fff",textDecoration:"none",borderRadius:10,padding:13,fontWeight:800,fontSize:14}}>
          💬  Avisar via WhatsApp
        </a>
        <Btn onClick={onNovo} v="outline">+ Novo Agendamento</Btn>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — LOGIN
// ══════════════════════════════════════════════════════
function AdminLogin({cfg,onAuth}){
  const[s,setS]=useState(""),[e,setE]=useState(false);
  const sub=()=>{if(s===cfg.shop.senha)onAuth();else setE(true);};
  return(
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"72px 24px",gap:18}}>
      <div style={{fontSize:52,filter:`drop-shadow(0 0 20px ${G.gold}45)`}}>🔐</div>
      <h2 style={{margin:0,fontSize:26,fontWeight:600,fontFamily:"'Cormorant Garamond',serif"}}>Acesso Restrito</h2>
      <p style={{margin:0,color:G.sub,fontSize:13}}>Painel do Profissional</p>
      <div style={{width:"100%",maxWidth:300}}>
        <input type="password" placeholder="Senha de acesso" value={s}
          onChange={ev=>{setS(ev.target.value);setE(false);}} onKeyDown={ev=>{if(ev.key==="Enter")sub();}}
          style={{...inp,border:`1.5px solid ${e?G.red:G.b2}`,marginBottom:10,fontSize:14}}/>
        {e&&<p style={{margin:"0 0 10px",color:G.red,fontSize:12}}>❌ Senha incorreta</p>}
        <Btn onClick={sub}>Entrar</Btn>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — DASHBOARD
// ══════════════════════════════════════════════════════
function AdminDash({cfg,agend}){
  const hj=todayISO();
  const sc={pendente:{c:G.amb,l:"Pendente"},confirmado:{c:G.grn,l:"Confirmado"},cancelado:{c:G.red,l:"Cancelado"}};
  const sta={
    hj:agend.filter(a=>a.data===hj&&a.status!=="cancelado").length,
    pend:agend.filter(a=>a.status==="pendente").length,
    prox:agend.filter(a=>a.data>hj&&a.status!=="cancelado").length,
    rec:agend.filter(a=>a.data===hj&&a.status!=="cancelado").reduce((s,a)=>s+(a.svcPreco||0),0),
  };
  const recentes=[...agend].sort((a,b)=>b.criadoEm.localeCompare(a.criadoEm)).slice(0,5);
  return(
    <div style={{padding:"20px 20px 0"}}>
      <h3 style={{margin:"0 0 16px",fontSize:22,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",color:G.txt}}>Visão Geral</h3>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:16}}>
        {[["Hoje",sta.hj,G.gold],["Pendentes",sta.pend,G.amb],["Próximos",sta.prox,G.grn]].map(([l,v,c])=>(
          <div key={l} style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:12,padding:12,textAlign:"center"}}>
            <div style={{fontSize:24,fontWeight:700,color:c,fontFamily:"'Cormorant Garamond',serif"}}>{v}</div>
            <div style={{fontSize:10,color:G.mu,marginTop:2}}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:12,padding:14,marginBottom:16,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div><div style={{fontSize:11,color:G.mu}}>Receita estimada hoje</div>
          <div style={{fontSize:22,fontWeight:700,color:G.gold,fontFamily:"'Cormorant Garamond',serif",marginTop:2}}>{R(sta.rec)}</div></div>
        <div style={{fontSize:32}}>💰</div>
      </div>
      <SLabel>Últimos Agendamentos</SLabel>
      {recentes.length===0?(
        <div style={{textAlign:"center",color:G.mu,padding:"30px 0"}}>
          <div style={{fontSize:36,marginBottom:8}}>📭</div>
          <p style={{fontSize:13}}>Nenhum agendamento ainda</p>
        </div>
      ):recentes.map(a=>{
        const s=sc[a.status]||sc.pendente;
        const pr=cfg.profissionais.find(x=>x.id===a.proId);
        return(
          <div key={a.id} style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:12,padding:12,
            marginBottom:8,display:"flex",gap:12,alignItems:"center"}}>
            <div style={{width:36,height:36,background:G.s3,borderRadius:8,display:"flex",
              alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>{pr?.emoji||"✂️"}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontWeight:700,fontSize:14,color:G.txt,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.clienteNome}</div>
              <div style={{fontSize:11,color:G.sub}}>{a.svcNome} · {fmtS(a.data)} {a.hora}</div>
            </div>
            <Badge label={s.l} color={s.c}/>
          </div>
        );
      })}
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — AGENDAMENTOS
// ══════════════════════════════════════════════════════
function AdminAgend({cfg,agend,onConf,onCanc}){
  const[filtro,setFiltro]=useState("hoje");const[proF,setProF]=useState("todos");
  const hj=todayISO();
  const sc={pendente:{c:G.amb,l:"Pendente"},confirmado:{c:G.grn,l:"Confirmado"},cancelado:{c:G.red,l:"Cancelado"}};
  let lista=[...agend];
  if(filtro==="hoje")lista=lista.filter(a=>a.data===hj);
  else if(filtro==="prox")lista=lista.filter(a=>a.data>=hj&&a.status!=="cancelado");
  else if(filtro==="pend")lista=lista.filter(a=>a.status==="pendente");
  if(proF!=="todos")lista=lista.filter(a=>a.proId===proF);
  lista.sort((a,b)=>(a.data+a.hora).localeCompare(b.data+b.hora));
  return(
    <div style={{padding:"0 20px"}}>
      <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:10}}>
        {[["hoje","Hoje"],["prox","Próximos"],["pend","Pendentes"],["todos","Todos"]].map(([v,l])=>(
          <button key={v} onClick={()=>setFiltro(v)}
            style={{background:filtro===v?G.gold:G.s2,border:`1px solid ${filtro===v?G.gold:G.b1}`,
              color:filtro===v?"#050505":G.txt,borderRadius:8,padding:"6px 13px",cursor:"pointer",
              fontWeight:filtro===v?700:400,fontSize:12,fontFamily:"inherit"}}>
            {l}
          </button>
        ))}
      </div>
      <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:16}}>
        {[["todos","Todos"],...cfg.profissionais.filter(p=>p.ativo).map(p=>[p.id,p.nome])].map(([v,l])=>(
          <button key={v} onClick={()=>setProF(v)}
            style={{background:proF===v?`${G.gold}18`:"transparent",border:`1px solid ${proF===v?G.gold:G.b1}`,
              color:proF===v?G.gold:G.sub,borderRadius:8,padding:"5px 12px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>
            {l}
          </button>
        ))}
      </div>
      {lista.length===0?(
        <div style={{textAlign:"center",color:G.mu,padding:"40px 0"}}>
          <div style={{fontSize:36,marginBottom:10}}>📭</div><p style={{fontSize:13}}>Nenhum agendamento encontrado</p>
        </div>
      ):lista.map(a=>{
        const s=sc[a.status]||sc.pendente;const tel=a.clienteTel.replace(/\D/g,"");
        return(
          <div key={a.id} style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:14,padding:14,marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
              <div>
                <div style={{fontWeight:700,fontSize:15,color:G.txt}}>{a.clienteNome}</div>
                <div style={{fontSize:12,color:G.sub,marginTop:2}}>{a.clienteTel}</div>
              </div>
              <Badge label={s.l} color={s.c}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:12}}>
              {[["✂️",`${a.svcNome} · ${R(a.svcPreco)}`],["👤",a.proNome],["📅",fmtS(a.data)],["🕐",a.hora]].map(([l,v])=>(
                <div key={l}><div style={{fontSize:10,color:G.mu}}>{l}</div><div style={{fontSize:12,color:G.txt,fontWeight:500,marginTop:1}}>{v}</div></div>
              ))}
            </div>
            <div style={{display:"flex",gap:7}}>
              {a.status==="pendente"&&<button onClick={()=>onConf(a.id)} style={{flex:1,background:`${G.grn}18`,border:`1px solid ${G.grn}45`,color:G.grn,borderRadius:8,padding:"8px",cursor:"pointer",fontWeight:700,fontSize:12,fontFamily:"inherit"}}>✓ Confirmar</button>}
              {a.status!=="cancelado"&&<button onClick={()=>onCanc(a.id)} style={{flex:1,background:`${G.red}18`,border:`1px solid ${G.red}45`,color:G.red,borderRadius:8,padding:"8px",cursor:"pointer",fontWeight:700,fontSize:12,fontFamily:"inherit"}}>✕ Cancelar</button>}
              {tel&&<a href={`https://wa.me/55${tel}`} target="_blank" style={{flex:1,background:`${G.wa}18`,border:`1px solid ${G.wa}45`,color:G.wa,borderRadius:8,padding:"8px",textDecoration:"none",fontWeight:700,fontSize:12,textAlign:"center"}}>WhatsApp</a>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — PROFISSIONAIS
// ══════════════════════════════════════════════════════
function AdminProf({cfg,onSave}){
  const[eid,setEid]=useState(null);const[form,setForm]=useState({});
  const openNew=()=>{setForm({id:uid(),nome:"",cargo:"",emoji:"✂️",ativo:true});setEid("new");};
  const openEdit=p=>{setForm({...p});setEid(p.id);};
  const cancel=()=>setEid(null);
  const remove=id=>onSave({profissionais:cfg.profissionais.filter(p=>p.id!==id)});
  const toggle=id=>onSave({profissionais:cfg.profissionais.map(p=>p.id===id?{...p,ativo:!p.ativo}:p)});
  const save=()=>{
    if(!form.nome.trim())return;
    const list=eid==="new"?[...cfg.profissionais,{...form}]:cfg.profissionais.map(p=>p.id===eid?{...form}:p);
    onSave({profissionais:list});setEid(null);
  };
  const F=()=>(
    <div style={{background:G.s3,border:`1px solid ${G.gold}45`,borderRadius:14,padding:14,marginBottom:10}}>
      <div style={{display:"flex",gap:10,marginBottom:10}}>
        <div style={{flex:"0 0 62px"}}><Label>Emoji</Label>
          <input value={form.emoji} onChange={e=>setForm(f=>({...f,emoji:e.target.value}))} maxLength={2} style={{...inp,textAlign:"center",fontSize:22,padding:"8px 4px"}}/></div>
        <div style={{flex:1}}><Label>Nome *</Label>
          <input value={form.nome} onChange={e=>setForm(f=>({...f,nome:e.target.value}))} placeholder="Nome" style={inp}/></div>
      </div>
      <Label>Cargo</Label>
      <input value={form.cargo} onChange={e=>setForm(f=>({...f,cargo:e.target.value}))} placeholder="Ex: Barbeiro" style={{...inp,marginBottom:12}}/>
      <div style={{display:"flex",gap:8}}><Btn onClick={save} v="gold" sm block={false}>✓ Salvar</Btn><Btn onClick={cancel} v="outline" sm block={false}>Cancelar</Btn></div>
    </div>
  );
  return(
    <div style={{padding:"0 20px"}}>
      <div style={{marginBottom:14}}><Btn onClick={openNew} v="dk" sm block={false}>+ Adicionar Profissional</Btn></div>
      {eid==="new"&&<F/>}
      {cfg.profissionais.map(p=>(
        <div key={p.id}>{eid===p.id?<F/>:(
          <div style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:12,padding:13,marginBottom:8,display:"flex",alignItems:"center",gap:12}}>
            <div style={{fontSize:24,flexShrink:0}}>{p.emoji}</div>
            <div style={{flex:1}}><div style={{fontWeight:700,fontSize:15,color:p.ativo?G.txt:G.mu}}>{p.nome}</div><div style={{fontSize:11,color:G.mu}}>{p.cargo}</div></div>
            <Toggle on={p.ativo} onChange={()=>toggle(p.id)}/>
            <button onClick={()=>openEdit(p)} style={{background:"transparent",border:`1px solid ${G.b2}`,color:G.sub,borderRadius:7,padding:"6px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>✏️</button>
            <button onClick={()=>remove(p.id)} style={{background:`${G.red}18`,border:`1px solid ${G.red}45`,color:G.red,borderRadius:7,padding:"6px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>🗑</button>
          </div>
        )}</div>
      ))}
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — SERVIÇOS
// ══════════════════════════════════════════════════════
function AdminSvc({cfg,onSave}){
  const[eid,setEid]=useState(null);const[form,setForm]=useState({});
  const openNew=()=>{setForm({id:uid(),nome:"",desc:"",preco:30,dur:30,emoji:"✂️",ativo:true});setEid("new");};
  const openEdit=s=>{setForm({...s});setEid(s.id);};
  const cancel=()=>setEid(null);
  const remove=id=>onSave({servicos:cfg.servicos.filter(s=>s.id!==id)});
  const toggle=id=>onSave({servicos:cfg.servicos.map(s=>s.id===id?{...s,ativo:!s.ativo}:s)});
  const save=()=>{
    if(!form.nome.trim())return;
    const list=eid==="new"?[...cfg.servicos,{...form,preco:Number(form.preco),dur:Number(form.dur)}]:cfg.servicos.map(s=>s.id===eid?{...form,preco:Number(form.preco),dur:Number(form.dur)}:s);
    onSave({servicos:list});setEid(null);
  };
  const F=()=>(
    <div style={{background:G.s3,border:`1px solid ${G.gold}45`,borderRadius:14,padding:14,marginBottom:10}}>
      <div style={{display:"flex",gap:10,marginBottom:10}}>
        <div style={{flex:"0 0 62px"}}><Label>Emoji</Label>
          <input value={form.emoji} onChange={e=>setForm(f=>({...f,emoji:e.target.value}))} maxLength={2} style={{...inp,textAlign:"center",fontSize:22,padding:"8px 4px"}}/></div>
        <div style={{flex:1}}><Label>Nome *</Label>
          <input value={form.nome} onChange={e=>setForm(f=>({...f,nome:e.target.value}))} placeholder="Nome do serviço" style={inp}/></div>
      </div>
      <Label>Descrição</Label>
      <input value={form.desc} onChange={e=>setForm(f=>({...f,desc:e.target.value}))} placeholder="Breve descrição" style={{...inp,marginBottom:10}}/>
      <div style={{display:"flex",gap:10,marginBottom:12}}>
        <div style={{flex:1}}><Label>Preço (R$)</Label><input value={form.preco} onChange={e=>setForm(f=>({...f,preco:e.target.value}))} type="number" min="0" style={inp}/></div>
        <div style={{flex:1}}><Label>Duração (min)</Label><input value={form.dur} onChange={e=>setForm(f=>({...f,dur:e.target.value}))} type="number" min="5" step="5" style={inp}/></div>
      </div>
      <div style={{display:"flex",gap:8}}><Btn onClick={save} v="gold" sm block={false}>✓ Salvar</Btn><Btn onClick={cancel} v="outline" sm block={false}>Cancelar</Btn></div>
    </div>
  );
  return(
    <div style={{padding:"0 20px"}}>
      <div style={{marginBottom:14}}><Btn onClick={openNew} v="dk" sm block={false}>+ Adicionar Serviço</Btn></div>
      {eid==="new"&&<F/>}
      {cfg.servicos.map(s=>(
        <div key={s.id}>{eid===s.id?<F/>:(
          <div style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:12,padding:12,marginBottom:8,display:"flex",alignItems:"center",gap:12}}>
            <div style={{fontSize:22,flexShrink:0}}>{s.emoji}</div>
            <div style={{flex:1}}><div style={{fontWeight:700,fontSize:14,color:s.ativo?G.txt:G.mu}}>{s.nome}</div><div style={{fontSize:11,color:G.mu}}>{R(s.preco)} · {s.dur}min</div></div>
            <Toggle on={s.ativo} onChange={()=>toggle(s.id)}/>
            <button onClick={()=>openEdit(s)} style={{background:"transparent",border:`1px solid ${G.b2}`,color:G.sub,borderRadius:7,padding:"6px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>✏️</button>
            <button onClick={()=>remove(s.id)} style={{background:`${G.red}18`,border:`1px solid ${G.red}45`,color:G.red,borderRadius:7,padding:"6px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>🗑</button>
          </div>
        )}</div>
      ))}
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — HORÁRIOS
// ══════════════════════════════════════════════════════
function AdminHora({cfg,onSave}){
  const upd=(d,k,v)=>onSave({horarios:{...cfg.horarios,[d]:{...cfg.horarios[d],[k]:v}}});
  return(
    <div style={{padding:"0 20px"}}>
      <p style={{fontSize:12,color:G.sub,marginBottom:14}}>Alterações refletem imediatamente no app.</p>
      {DIAS_NM.map((nm,d)=>{
        const h=cfg.horarios[d]||{open:false,ini:"08:00",fim:"18:00"};
        return(
          <div key={d} style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:12,padding:14,marginBottom:8}}>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:h.open?12:0}}>
              <div style={{fontWeight:700,fontSize:14,color:h.open?G.txt:G.mu,flex:1}}>{nm}</div>
              <Toggle on={h.open} onChange={()=>upd(d,"open",!h.open)}/>
              {!h.open&&<span style={{fontSize:12,color:G.mu}}>Fechado</span>}
            </div>
            {h.open&&(
              <div style={{display:"flex",gap:10,alignItems:"center"}}>
                <div style={{flex:1}}><Label>Abre</Label><input type="time" value={h.ini} onChange={e=>upd(d,"ini",e.target.value)} style={{...inp,colorScheme:"dark"}}/></div>
                <div style={{color:G.mu,marginTop:16,flexShrink:0}}>→</div>
                <div style={{flex:1}}><Label>Fecha</Label><input type="time" value={h.fim} onChange={e=>upd(d,"fim",e.target.value)} style={{...inp,colorScheme:"dark"}}/></div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — DIAS BLOQUEADOS
// ══════════════════════════════════════════════════════
function AdminBloq({cfg,onSave}){
  const[cal,setCal]=useState(()=>{const d=new Date();return{y:d.getFullYear(),m:d.getMonth()};});
  const[motivo,setMotivo]=useState("Indisponível");
  const bloq=cfg.bloqueios||[];const hj=todayISO();const agora=new Date();
  const toggle=iso=>{
    const ex=bloq.some(b=>b.data===iso);
    onSave({bloqueios:ex?bloq.filter(b=>b.data!==iso):[...bloq,{data:iso,motivo:motivo||"Indisponível"}]});
  };
  const dM=new Date(cal.y,cal.m+1,0).getDate();
  const fd=new Date(cal.y,cal.m,1).getDay();
  const cells=[...Array(fd).fill(null),...Array.from({length:dM},(_,i)=>i+1)];
  const podePrev=!(cal.y===agora.getFullYear()&&cal.m<=agora.getMonth());
  return(
    <div style={{padding:"0 20px"}}>
      <div style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:14,padding:14,marginBottom:14}}>
        <Label>Motivo do bloqueio (preenchido ao clicar)</Label>
        <input value={motivo} onChange={e=>setMotivo(e.target.value)} placeholder="Ex: Feriado, Férias, Evento..." style={inp}/>
        <p style={{fontSize:11,color:G.sub,margin:"8px 0 0"}}>Clique numa data para bloquear/desbloquear.</p>
      </div>

      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <NavBtn onClick={podePrev?()=>setCal(c=>{const d=new Date(c.y,c.m-1);return{y:d.getFullYear(),m:d.getMonth()}}):null} disabled={!podePrev}>‹</NavBtn>
        <span style={{fontWeight:700,color:G.txt,fontSize:14}}>{MESES[cal.m]} {cal.y}</span>
        <NavBtn onClick={()=>setCal(c=>{const d=new Date(c.y,c.m+1);return{y:d.getFullYear(),m:d.getMonth()}})}>›</NavBtn>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",marginBottom:6}}>
        {["D","S","T","Q","Q","S","S"].map((d,i)=>(
          <div key={i} style={{textAlign:"center",fontSize:10,fontWeight:700,color:i===0?G.red:G.mu,padding:"3px 0"}}>{d}</div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:16}}>
        {cells.map((dia,i)=>{
          if(!dia)return<div key={i}/>;
          const iso=`${cal.y}-${p2(cal.m+1)}-${p2(dia)}`;
          const bl=bloq.some(b=>b.data===iso);const past=iso<hj;
          return(
            <div key={i} onClick={()=>!past&&toggle(iso)}
              style={{aspectRatio:"1",display:"flex",alignItems:"center",justifyContent:"center",
                borderRadius:8,fontSize:12,fontWeight:bl?700:400,
                cursor:past?"default":"pointer",
                background:bl?`${G.red}25`:iso===hj?`${G.gold}18`:"transparent",
                color:bl?G.red:past?G.mu:G.txt,
                border:bl?`1px solid ${G.red}55`:iso===hj?`1px solid ${G.gold}45`:"1px solid transparent",
                opacity:past?0.22:1,transition:"all .15s"}}>
              {dia}
            </div>
          );
        })}
      </div>

      <SLabel>Bloqueadas ({bloq.length})</SLabel>
      {bloq.length===0?<p style={{fontSize:13,color:G.mu,textAlign:"center",padding:"16px 0"}}>Nenhuma data bloqueada</p>
        :[...bloq].sort((a,b)=>a.data.localeCompare(b.data)).map(b=>(
          <div key={b.data} style={{background:G.s2,border:`1px solid ${G.red}30`,borderRadius:10,padding:12,marginBottom:7,display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:18}}>🚫</span>
            <div style={{flex:1}}>
              <div style={{fontWeight:600,fontSize:13,color:G.txt}}>{fmtL(b.data)}</div>
              <div style={{fontSize:11,color:G.sub}}>{b.motivo}</div>
            </div>
            <button onClick={()=>onSave({bloqueios:bloq.filter(x=>x.data!==b.data)})}
              style={{background:`${G.red}18`,border:`1px solid ${G.red}45`,color:G.red,borderRadius:7,padding:"5px 10px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>
              Remover
            </button>
          </div>
        ))
      }
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — CONFIGURAÇÕES
// ══════════════════════════════════════════════════════
function AdminCfg({cfg,onSave}){
  const[form,setForm]=useState({...cfg.shop});
  const[ns,setNs]=useState("");const[cs,setCs]=useState("");const[msg,setMsg]=useState("");
  const ok_msg=(m,err)=>{setMsg(m);setTimeout(()=>setMsg(""),3500);if(!err)return true;return false;};
  const saveShop=()=>{onSave({shop:{...cfg.shop,...form}});ok_msg("✅ Dados salvos com sucesso!");};
  const saveSenha=()=>{
    if(ns.length<4)return ok_msg("❌ Senha mínima: 4 caracteres",true);
    if(ns!==cs)return ok_msg("❌ As senhas não coincidem",true);
    onSave({shop:{...cfg.shop,...form,senha:ns}});setNs("");setCs("");ok_msg("✅ Senha alterada!");
  };
  const resetAll=()=>{if(window.confirm("Restaurar configurações padrão? Os agendamentos são mantidos."))onSave({...CFG0,shop:{...CFG0.shop,senha:cfg.shop.senha}});};
  const flds=[["Nome da Barbearia","nome","text","Rafinha Hair"],["Slogan","tagline","text","Estilo e precisão..."],
    ["Endereço","endereco","text","Rua, número - Cidade, UF"],["WhatsApp (com DDD)","whatsapp","tel","+5585..."],
    ["Link Google Maps","maps","url","https://maps.google..."]];
  return(
    <div style={{padding:"0 20px"}}>
      {msg&&<div style={{background:msg.startsWith("✅")?`${G.grn}15`:`${G.red}15`,
        border:`1px solid ${msg.startsWith("✅")?G.grn:G.red}40`,
        color:msg.startsWith("✅")?G.grn:G.red,borderRadius:10,padding:"10px 14px",marginBottom:14,fontSize:13,fontWeight:600}}>{msg}</div>}

      <div style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:14,padding:16,marginBottom:14}}>
        <SLabel>🏪 Dados da Barbearia</SLabel>
        {flds.map(([l,k,t,ph])=>(
          <div key={k} style={{marginBottom:12}}><Label>{l}</Label>
            <input type={t} value={form[k]||""} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} placeholder={ph} style={inp}/>
          </div>
        ))}
        <Btn onClick={saveShop} sm>💾 Salvar Dados</Btn>
      </div>

      <div style={{background:G.s2,border:`1px solid ${G.b1}`,borderRadius:14,padding:16,marginBottom:14}}>
        <SLabel>🔐 Alterar Senha do Admin</SLabel>
        <div style={{marginBottom:10}}><Label>Nova senha (mín. 4 caracteres)</Label>
          <input type="text" value={ns} onChange={e=>setNs(e.target.value)} placeholder="Nova senha" style={inp}/></div>
        <div style={{marginBottom:12}}><Label>Confirmar nova senha</Label>
          <input type="password" value={cs} onChange={e=>setCs(e.target.value)} placeholder="Repita a senha" style={inp}/></div>
        <Btn onClick={saveSenha} v="outline" sm>🔐 Alterar Senha</Btn>
      </div>

      <div style={{background:G.s2,border:`1px solid ${G.red}30`,borderRadius:14,padding:16}}>
        <SLabel>⚠️ Zona de Risco</SLabel>
        <p style={{fontSize:12,color:G.sub,marginBottom:12}}>Restaura profissionais, serviços e horários para o padrão. Os agendamentos são preservados.</p>
        <Btn onClick={resetAll} v="red" sm>Restaurar Configuração Padrão</Btn>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ADMIN — WRAPPER COM TABS
// ══════════════════════════════════════════════════════
function Admin({cfg,agend,onConf,onCanc,onSave}){
  const[auth,setAuth]=useState(false);const[aba,setAba]=useState("dash");
  if(!auth)return<AdminLogin cfg={cfg} onAuth={()=>setAuth(true)}/>;
  const ABAS=[
    {id:"dash",ico:"📊",lb:"Dashboard"},
    {id:"agend",ico:"📅",lb:"Agenda"},
    {id:"prof",ico:"👤",lb:"Profis."},
    {id:"svc",ico:"✂️",lb:"Serviços"},
    {id:"hora",ico:"🕐",lb:"Horários"},
    {id:"bloq",ico:"🚫",lb:"Bloqueios"},
    {id:"cfg",ico:"⚙️",lb:"Config."},
  ];
  const content={
    dash:<AdminDash cfg={cfg} agend={agend}/>,
    agend:<AdminAgend cfg={cfg} agend={agend} onConf={onConf} onCanc={onCanc}/>,
    prof:<AdminProf cfg={cfg} onSave={onSave}/>,
    svc:<AdminSvc cfg={cfg} onSave={onSave}/>,
    hora:<AdminHora cfg={cfg} onSave={onSave}/>,
    bloq:<AdminBloq cfg={cfg} onSave={onSave}/>,
    cfg:<AdminCfg cfg={cfg} onSave={onSave}/>,
  };
  return(
    <div style={{paddingBottom:76}}>
      {content[aba]}
      {/* Bottom tab bar */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,
        background:`${G.s1}f5`,backdropFilter:"blur(16px)",borderTop:`1px solid ${G.b1}`,display:"flex",zIndex:200}}>
        {ABAS.map(a=>(
          <button key={a.id} onClick={()=>setAba(a.id)}
            style={{flex:1,background:"transparent",border:"none",padding:"9px 2px 7px",cursor:"pointer",
              display:"flex",flexDirection:"column",alignItems:"center",gap:2,fontFamily:"inherit",
              borderTop:aba===a.id?`2px solid ${G.gold}`:"2px solid transparent"}}>
            <span style={{fontSize:15}}>{a.ico}</span>
            <span style={{fontSize:9,color:aba===a.id?G.gold:G.mu,fontWeight:aba===a.id?700:400}}>{a.lb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════
//  ROOT
// ══════════════════════════════════════════════════════
export default function App(){
  const[modo,setModo]=useState("cliente");
  const[step,setStep]=useState(0);
  const[cal,setCal]=useState(()=>{const d=new Date();return{y:d.getFullYear(),m:d.getMonth()};});
  const[sel,setSel]=useState({pro:null,svc:null,data:null,hora:null,nome:"",tel:""});
  const[cfg,setCfg]=useState(CFG0);
  const[agend,setAgend]=useState([]);
  const[loading,setLoading]=useState(true);

  // ─── Firebase: carrega config + escuta agendamentos em tempo real ───────
  useEffect(()=>{
    getDoc(doc(fs,"config","main"))
      .then(snap=>{ if(snap.exists()) setCfg(snap.data()); setLoading(false); })
      .catch(()=>setLoading(false));

    const unsub=onSnapshot(collection(fs,"agendamentos"),snap=>{
      setAgend(snap.docs.map(d=>({id:d.id,...d.data()})));
    });
    return unsub;
  },[]);

  // ─── Salva config no Firebase (otimista) ────────────────────────────────
  const saveCfg=useCallback(updates=>setCfg(prev=>{
    const next={...prev,...updates};
    setDoc(doc(fs,"config","main"),next);
    return next;
  }),[]);

  const oc=useMemo(()=>{
    if(!sel.pro||!sel.data||!sel.svc)return[];
    return agend.filter(a=>a.proId===sel.pro.id&&a.data===sel.data&&a.status!=="cancelado").map(a=>a.hora);
  },[agend,sel.pro,sel.data,sel.svc]);

  const slots=useMemo(()=>{
    if(!sel.data||!sel.svc)return[];
    return gerarSlots(sel.data,sel.svc,cfg.horarios,cfg.bloqueios,oc);
  },[sel.data,sel.svc,cfg.horarios,cfg.bloqueios,oc]);

  // ─── Cria agendamento no Firebase ───────────────────────────────────────
  const confirmar=async()=>{
    await addDoc(collection(fs,"agendamentos"),{
      proId:sel.pro.id,proNome:sel.pro.nome,
      svcId:sel.svc.id,svcNome:sel.svc.nome,svcPreco:sel.svc.preco,svcDur:sel.svc.dur,
      data:sel.data,hora:sel.hora,
      clienteNome:sel.nome.trim(),clienteTel:sel.tel,
      status:"pendente",criadoEm:new Date().toISOString(),
    });
    setStep(6);
  };

  // ─── Atualiza status no Firebase ────────────────────────────────────────
  const updStatus=(id,status)=>updateDoc(doc(fs,"agendamentos",id),{status});
  const reset=()=>{setSel({pro:null,svc:null,data:null,hora:null,nome:"",tel:""});setStep(0);};

  // ─── Tela de carregamento ────────────────────────────────────────────────
  if(loading)return(
    <div style={{minHeight:"100vh",background:G.bg,display:"flex",flexDirection:"column",
      alignItems:"center",justifyContent:"center",gap:16}}>
      <div style={{fontSize:56,animation:"glow 1.5s ease-in-out infinite"}}>💈</div>
      <p style={{color:G.sub,fontSize:14,letterSpacing:1}}>CARREGANDO...</p>
    </div>
  );

  return(
    <div style={{minHeight:"100vh",background:G.bg,color:G.txt,fontFamily:"'DM Sans',system-ui,sans-serif",maxWidth:480,margin:"0 auto"}}>
      <GlobalStyles/>
      <AccentLine/>

      {/* Header */}
      <div style={{position:"sticky",top:2,zIndex:100,background:`${G.s1}ee`,backdropFilter:"blur(20px)",
        borderBottom:`1px solid ${G.b1}`,padding:"12px 18px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer"}} onClick={()=>{if(modo==="cliente")reset();}}>
          <span style={{fontSize:20}}>💈</span>
          <span style={{fontWeight:700,fontSize:19,letterSpacing:-.3,fontFamily:"'Cormorant Garamond',serif",
            background:`linear-gradient(135deg,#7A5C00,${G.gold} 40%,${G.glo})`,
            WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            {cfg.shop.nome}
          </span>
        </div>
        <button onClick={()=>setModo(m=>m==="admin"?"cliente":"admin")}
          style={{background:modo==="admin"?`${G.gold}12`:"transparent",
            border:`1px solid ${modo==="admin"?G.gold:G.b1}`,color:modo==="admin"?G.gold:G.mu,
            borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:11,
            fontWeight:modo==="admin"?700:400,fontFamily:"inherit"}}>
          {modo==="admin"?"← Sair":"⚙️ Admin"}
        </button>
      </div>

      {/* Cliente */}
      {modo==="cliente"&&(<>
        {step===0&&<Landing cfg={cfg} onStart={()=>setStep(1)}/>}
        {step===1&&<StepPro cfg={cfg} sel={sel} setSel={setSel} onNext={()=>setStep(2)} onBack={()=>setStep(0)}/>}
        {step===2&&<StepSvc cfg={cfg} sel={sel} setSel={setSel} onNext={()=>setStep(3)} onBack={()=>setStep(1)}/>}
        {step===3&&<StepData cfg={cfg} sel={sel} setSel={setSel} cal={cal} setCal={setCal} agend={agend} onNext={()=>setStep(4)} onBack={()=>setStep(2)}/>}
        {step===4&&<StepHora cfg={cfg} sel={sel} setSel={setSel} slots={slots} onNext={()=>setStep(5)} onBack={()=>setStep(3)}/>}
        {step===5&&<StepDados sel={sel} setSel={setSel} onSubmit={confirmar} onBack={()=>setStep(4)}/>}
        {step===6&&<StepSucesso cfg={cfg} sel={sel} onNovo={reset}/>}
      </>)}

      {/* Admin */}
      {modo==="admin"&&(
        <Admin cfg={cfg} agend={agend}
          onConf={id=>updStatus(id,"confirmado")}
          onCanc={id=>updStatus(id,"cancelado")}
          onSave={saveCfg}/>
      )}
    </div>
  );
}
