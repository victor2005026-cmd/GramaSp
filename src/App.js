
/* eslint-disable */
import { useState, useEffect, useRef, useCallback } from "react";
import { gerarPDFGeral, gerarPDFIndividual } from "./pdf";
import { supabase } from "./supabase";
import {
  LayoutDashboard, Leaf, Map, ClipboardList, Bell,
  Settings, LogOut, Moon, Sun, ChevronDown, Plus,
  ArrowLeft, Scissors, TrendingUp, AlertTriangle,
  MapPin, Loader2, CheckCircle2, X, FileText
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from "recharts";
import {
  MapContainer, TileLayer, CircleMarker, Polygon, Polyline, Popup, Tooltip as LeafletTooltip, useMapEvents, useMap
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:"https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:"https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:"https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const BAIRROS=[
  // Zona Orla / Leste
  "Aparecida","Boqueirão","Embaré","Gonzaga","José Menino","Pompéia","Ponta da Praia",
  // Zona Central
  "Campo Grande","Centro","Encruzilhada","Estuário","Jabaquara","Macuco","Marapé",
  "Paquetá","Saboó","Santana","Santo Antônio","Valongo",
  "Vila Belmiro","Vila Mathias","Vila Nova",
  // Zona dos Morros
  "Monte Serrat","Morro Cachoeira","Morro Caneleira","Morro Chico de Paula",
  "Morro da Nova Cintra","Morro Embaré","Morro Fontana","Morro Jabaquara",
  "Morro José Menino","Morro Marapé","Morro Pacheco","Morro Penha","Morro Saboó",
  "Morro Santa Maria","Morro Santa Teresinha","Morro São Bento",
  // Zona Noroeste
  "Alemoa","Areia Branca","Bom Retiro","Caneleira","Castelo","Chico de Paula",
  "Outeirinho","Piratininga","Rádio Clube","Santa Maria","São Jorge",
  "São Manoel","Vila Haddad",
].sort();

// eslint-disable-next-line no-unused-vars
const COORDS_BAIRROS={
  "Aparecida":[-23.9612,-46.3267],"Boqueirão":[-23.9498,-46.3198],
  "Embaré":[-23.9556,-46.3312],"Gonzaga":[-23.9790,-46.3312],
  "José Menino":[-23.9901,-46.3289],"Pompéia":[-23.9623,-46.3389],
  "Ponta da Praia":[-23.9934,-46.2967],
  "Campo Grande":[-23.9834,-46.3201],"Centro":[-23.9337,-46.3239],
  "Encruzilhada":[-23.9423,-46.3312],"Estuário":[-23.9601,-46.3089],
  "Jabaquara":[-23.9867,-46.3145],"Macuco":[-23.9489,-46.3123],
  "Marapé":[-23.9678,-46.3234],"Paquetá":[-23.9756,-46.3089],
  "Saboó":[-23.9512,-46.3178],"Valongo":[-23.9301,-46.3178],
  "Vila Belmiro":[-23.9734,-46.3267],"Vila Mathias":[-23.9423,-46.3201],
  "Vila Nova":[-23.9312,-46.3212],"Vila Rica":[-23.9456,-46.3067],
  "Monte Serrat":[-23.9289,-46.3267],"Morro Cachoeira":[-23.9401,-46.3356],
  "Morro Caneleira":[-23.9701,-46.3401],"Morro Chico de Paula":[-23.9550,-46.3050],
  "Morro da Nova Cintra":[-23.9345,-46.3156],"Morro Embaré":[-23.9534,-46.3289],
  "Morro Fontana":[-23.9467,-46.3312],"Morro Jabaquara":[-23.9845,-46.3134],
  "Morro José Menino":[-23.9878,-46.3245],"Morro Marapé":[-23.9656,-46.3212],
  "Morro Pacheco":[-23.9378,-46.3245],"Morro Penha":[-23.9412,-46.3289],
  "Morro Saboó":[-23.9489,-46.3156],"Morro Santa Maria":[-23.9401,-46.3267],
  "Morro Santa Teresinha":[-23.9434,-46.3234],"Morro São Bento":[-23.9356,-46.3289],
  "Alemoa":[-23.9423,-46.3045],"Areia Branca":[-23.9534,-46.3012],
  "Bom Retiro":[-23.9601,-46.3023],"Caneleira":[-23.9701,-46.3401],
  "Castelo":[-23.9645,-46.3378],"Chico de Paula":[-23.9550,-46.3050],
  "Piratininga":[-23.9623,-46.2978],"Rádio Clube":[-23.9467,-46.3045],
  "Santa Maria":[-23.9389,-46.3289],"São Jorge":[-23.9667,-46.3156],
  "São Manoel":[-23.9712,-46.3023],"Vila Haddad":[-23.9578,-46.2956],
  "Outeirinho":[-23.9534,-46.3067],
  "Barnabé":[-23.9156,-46.3456],"Cabuçu":[-23.9078,-46.3534],
  "Caruara":[-23.8934,-46.3623],"Guarapará":[-23.9012,-46.3512],
  "Ilha Diana":[-23.9089,-46.3401],"Iriri":[-23.8956,-46.3589],
  "Monte Cabrão":[-23.9023,-46.3467],"Quilombo":[-23.9145,-46.3489],
  "Sítio das Neves":[-23.9067,-46.3556],"Trindade":[-23.9034,-46.3523],
  "Santana":[-23.9545,-46.3234],"Santo Antônio":[-23.9478,-46.3301],
};

// Cores de status adaptadas ao tema — fundo e texto usam variáveis CSS
const STATUS={
  critico:{label:"Crítico",      cor:"#E53935",bgDark:"#2A0A0A",bgLight:"#FEE2E2",txtDark:"#FF6B6B",txtLight:"#991B1B",dias:0, cresc:0.5},
  alta:   {label:"Alta",        cor:"#F57C00",bgDark:"#2A1500",bgLight:"#FFEDD5",txtDark:"#FFB74D",txtLight:"#9A3412",dias:3, cresc:0.4},
  media:  {label:"Média",       cor:"#F9A825",bgDark:"#2A1E00",bgLight:"#FEF3C7",txtDark:"#FFD54F",txtLight:"#92400E",dias:10,cresc:0.3},
  baixa:  {label:"Curta",       cor:"#2E7D32",bgDark:"#0A1E0C",bgLight:"#DCFCE7",txtDark:"#81C784",txtLight:"#14532D",dias:21,cresc:0.25},
  cortada:{label:"Recém cortada",cor:"#1565C0",bgDark:"#0A1225",bgLight:"#DBEAFE",txtDark:"#64B5F6",txtLight:"#1E40AF",dias:30,cresc:0.2},
};

// Componente visual para substituir emojis de status
function StatusDot({statusKey,size=10}){
  const cfg=STATUS[statusKey];
  if(!cfg) return null;
  if(statusKey==="cortada") return(
    <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:size+4,height:size+4,flexShrink:0}}>
      <Scissors size={size+2} style={{color:cfg.cor}}/>
    </span>
  );
  // Pulso animado para crítico
  if(statusKey==="critico") return(
    <span style={{position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",width:size+4,height:size+4,flexShrink:0}}>
      <span style={{position:"absolute",width:size,height:size,borderRadius:"50%",background:cfg.cor,opacity:.35,animation:"pulse 1.5s ease-in-out infinite"}}/>
      <span style={{width:size,height:size,borderRadius:"50%",background:cfg.cor,display:"block",flexShrink:0,boxShadow:`0 0 6px ${cfg.cor}`}}/>
    </span>
  );
  return(
    <span style={{width:size,height:size,borderRadius:"50%",background:cfg.cor,display:"inline-block",flexShrink:0,boxShadow:`0 0 5px ${cfg.cor}80`}}/>
  );
}

// helper: retorna bg/texto corretos para o tema atual
function statusCores(key, isDark){
  const s=STATUS[key];
  if(!s) return {bg:"transparent",texto:"inherit"};
  return {bg:isDark?s.bgDark:s.bgLight, texto:isDark?s.txtDark:s.txtLight};
}

const KPI_ITEMS=[
  {key:"critico",label:"Crítico",        Icon:AlertTriangle,classe:"kpi-critico"},
  {key:"alta",   label:"Grama Alta",     Icon:TrendingUp,   classe:"kpi-alta"},
  {key:"media",  label:"Grama Média",    Icon:Leaf,         classe:"kpi-media"},
  {key:"baixa",  label:"Grama Curta",    Icon:CheckCircle2, classe:"kpi-baixa"},
  {key:"cortada",label:"Recém Cortadas", Icon:Scissors,     classe:"kpi-cortada"},
];

function statusEfetivo(r){
  try{
    const hoje=new Date();
    // Usa r.data (data da vistoria/corte) como referência — mais precisa que criado_em
    const dataRef=r.data ? new Date(r.data+"T12:00:00") : new Date(r.criado_em);
    const diasDesde=Math.floor((hoje-dataRef)/86400000);
    if(!Number.isFinite(diasDesde)||diasDesde<0) return r.status||"media";

    if(r.status==="cortada"){
      // Evolução pós-corte: cortada → curta → media → alta → critico
      if(diasDesde<2)  return "cortada";   // 0-1 dias: recém cortada
      if(diasDesde<8)  return "baixa";     // 2-7 dias: grama curta
      if(diasDesde<16) return "media";     // 8-15 dias: média
      if(diasDesde<25) return "alta";      // 16-24 dias: alta
      return "critico";                    // 25+ dias: crítico
    }

    // Para qualquer outro status: verifica se passou do prazo de corte
    const diasCorte=Number(r.dias_corte)||30;
    const atraso=diasDesde-diasCorte;  // positivo = passou do prazo
    if(atraso>=7)  return "critico";   // atrasado >= 7 dias → crítico
    if(atraso>=0)  return "alta";      // passou do prazo → alta
    return r.status||"media";          // dentro do prazo → mantém status original
  }catch(e){return r.status||"media";}
}

function calcNotif(registros){
  const hoje=new Date();
  return registros.map(r=>{
    const status=statusEfetivo(r);
    const corte=new Date(r.data); corte.setDate(corte.getDate()+(r.dias_corte||0));
    const diff=Number.isFinite(Number(r.dias_para_corte))?Number(r.dias_para_corte):Math.ceil((corte-hoje)/86400000);
    const diasCad=Number.isFinite(Number(r.dias_desde_vistoria))?Number(r.dias_desde_vistoria):Math.ceil((hoje-new Date(r.criado_em||r.data))/86400000);
    let tipo="ok",titulo="Tranquila",prio=6;
    if(status==="critico")            {tipo="critico"; titulo="Crítico!";      prio=1;}
    else if(diff<=0&&status==="alta") {tipo="atrasado";titulo="Atrasado!";     prio=2;}
    else if(diff<=3&&status==="alta") {tipo="urgente"; titulo="Urgente";       prio=3;}
    else if(diff<=5&&status==="media"){tipo="atencao"; titulo="Atenção";       prio=4;}
    else if(diasCad<=2)               {tipo="novo";    titulo="Novo registro"; prio=5;}
    return{tipo,titulo,msg:`${r.local} (${r.bairro})`,registro:r,prioridade:prio,diff};
  }).sort((a,b)=>a.prioridade-b.prioridade);
}

function Toast({msg,tipo,onClose}){
  useEffect(()=>{const t=setTimeout(onClose,3500);return()=>clearTimeout(t);},[onClose]);
  const cor={sucesso:"var(--green-4)",erro:"var(--red)",info:"var(--blue-t)"};
  return(
    <div className={`toast toast-${tipo}`}>
      <CheckCircle2 size={16} style={{flexShrink:0,color:cor[tipo]||cor.sucesso}}/>
      <p>{msg}</p>
      <button className="toast-close" onClick={onClose}><X size={14}/></button>
    </div>
  );
}

function BuscaEndereco({value,onChange,onSelect,placeholder="Digite o endereço ou nome do local"}){
  const [sugestoes,setSugestoes]=useState([]);
  const [buscando,setBuscando]=useState(false);
  const [aberto,setAberto]=useState(false);
  const ref=useRef(null);
  const timerRef=useRef(null);
  useEffect(()=>{
    const h=(e)=>{if(ref.current&&!ref.current.contains(e.target)) setAberto(false);};
    document.addEventListener("mousedown",h);
    return()=>document.removeEventListener("mousedown",h);
  },[]);
  const buscar=useCallback(async(texto)=>{
    if(texto.length<2){setSugestoes([]);setAberto(false);return;}
    setBuscando(true);
    try{
      const q=encodeURIComponent(`${texto}, Santos, São Paulo, Brasil`);
      const url=`https://nominatim.openstreetmap.org/search?format=json&q=${q}&limit=8&addressdetails=1&countrycodes=br&viewbox=-46.4,-24.1,-46.2,-23.8&bounded=1`;
      const res=await fetch(url,{headers:{"Accept-Language":"pt-BR,pt"}});
      const data=await res.json();
      if(data.length>0){setSugestoes(data);setAberto(true);}
      else{
        const q2=encodeURIComponent(`${texto} Santos SP`);
        const res2=await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${q2}&limit=8&addressdetails=1&countrycodes=br`,{headers:{"Accept-Language":"pt-BR,pt"}});
        const data2=await res2.json();
        setSugestoes(data2);setAberto(data2.length>0);
      }
    }catch(e){setSugestoes([]);}
    setBuscando(false);
  },[]);
  const handleChange=(e)=>{
    const v=e.target.value;onChange(v);
    clearTimeout(timerRef.current);
    timerRef.current=setTimeout(()=>buscar(v),300);
  };
  const handleSelect=(s)=>{
    onChange(s.display_name.split(",")[0]);
    setAberto(false);setSugestoes([]);
    onSelect({
      lat:parseFloat(s.lat),lng:parseFloat(s.lon),
      nome:s.display_name.split(",")[0],
      enderecoCompleto:s.display_name,
      bairro:s.address?.suburb||s.address?.neighbourhood||s.address?.city_district||"",
    });
  };
  return(
    <div className="busca-endereco-wrap" ref={ref}>
      <div className="busca-endereco-input-wrap">
        <span className="busca-endereco-icon"><MapPin size={14}/></span>
        <input className="busca-endereco-input" value={value} onChange={handleChange}
          placeholder={placeholder} onFocus={()=>sugestoes.length>0&&setAberto(true)} autoComplete="off"/>
        {buscando&&<span className="busca-endereco-loading"><Loader2 size={14} style={{animation:"spin 1s linear infinite"}}/></span>}
      </div>
      {aberto&&sugestoes.length>0&&(
        <div className="busca-endereco-dropdown">
          {sugestoes.map((s,i)=>{
            const partes=s.display_name.split(",");
            return(
              <div key={i} className="busca-endereco-option" onClick={()=>handleSelect(s)}>
                <span className="busca-endereco-option-icon"><MapPin size={13}/></span>
                <div>
                  <p className="busca-endereco-principal">{partes[0].trim()}</p>
                  <p className="busca-endereco-secundario">{partes.slice(1,3).join(",").trim()}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BairroBusca({value,onChange,placeholder="Buscar bairro..."}){
  const [aberto,setAberto]=useState(false);
  const ref=useRef(null);
  useEffect(()=>{
    const h=(e)=>{if(ref.current&&!ref.current.contains(e.target)) setAberto(false);};
    document.addEventListener("mousedown",h);
    return()=>document.removeEventListener("mousedown",h);
  },[]);
  const filtrados=BAIRROS.filter(b=>b.toLowerCase().includes(value.toLowerCase()));
  return(
    <div className="busca-endereco-wrap" ref={ref}>
      <div className="busca-endereco-input-wrap">
        <input className="busca-endereco-input" value={value}
          onChange={e=>{onChange(e.target.value);setAberto(true);}}
          placeholder={placeholder} onFocus={()=>setAberto(true)} autoComplete="off"
          style={{padding:"9px 13px"}}/>
      </div>
      {aberto&&filtrados.length>0&&(
        <div className="busca-endereco-dropdown">
          {filtrados.map((b,i)=>(
            <div key={i} className="busca-endereco-option" onClick={()=>{onChange(b);setAberto(false);}}>
              <div>
                <p className="busca-endereco-principal">{b}</p>
                <p className="busca-endereco-secundario">Santos, SP</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BairrosSelect({value,onChange,placeholder="Digite para buscar bairros..."}){
  const [texto,setTexto]=useState("");
  const [aberto,setAberto]=useState(false);
  const ref=useRef(null);
  const inputRef=useRef(null);

  useEffect(()=>{
    const h=(e)=>{
      if(ref.current&&!ref.current.contains(e.target)){
        setAberto(false);setTexto("");
      }
    };
    document.addEventListener("mousedown",h);
    return()=>document.removeEventListener("mousedown",h);
  },[]);

  // Filtra os bairros que ainda não foram selecionados, com base no texto digitado
  const filtrados=BAIRROS.filter(b=>
    b.toLowerCase().includes(texto.toLowerCase())&&!value.includes(b)
  );

  const toggle=(b)=>{
    if(value.includes(b)) onChange(value.filter(x=>x!==b));
    else onChange([...value,b]);
    setTexto("");
    // mantém dropdown aberto e re-foca o input para adicionar mais
    setTimeout(()=>inputRef.current?.focus(),0);
  };

  const handleKeyDown=(e)=>{
    if(e.key==="Backspace"&&texto===""&&value.length>0){
      // Backspace remove o último bairro selecionado
      onChange(value.slice(0,-1));
    }
    if(e.key==="Enter"&&filtrados.length>0){
      e.preventDefault();toggle(filtrados[0]);
    }
    if(e.key==="Escape"){setAberto(false);setTexto("");}
  };

  return(
    <div className="bairros-select-wrap" ref={ref}>
      <div className="bairros-tags"
        onClick={()=>{setAberto(true);inputRef.current?.focus();}}>
        {value.map(b=>(
          <span key={b} className="bairro-tag">
            {b}
            <button onClick={e=>{e.stopPropagation();toggle(b);}}><X size={11}/></button>
          </span>
        ))}
        <input
          ref={inputRef}
          className="bairros-tags-input"
          value={texto}
          onChange={e=>{setTexto(e.target.value);setAberto(true);}}
          onFocus={()=>setAberto(true)}
          onKeyDown={handleKeyDown}
          placeholder={value.length===0?placeholder:"Adicionar bairro..."}
          autoComplete="off"
        />
      </div>
      {aberto&&(
        <div className="busca-endereco-dropdown">
          {filtrados.length===0?(
            <div className="busca-endereco-option" style={{cursor:"default",opacity:.55,pointerEvents:"none"}}>
              <div>
                <p className="busca-endereco-principal">
                  {texto?"Nenhum bairro encontrado":"Todos os bairros já selecionados"}
                </p>
              </div>
            </div>
          ):filtrados.map((b,i)=>(
            <div key={i} className="busca-endereco-option" onClick={()=>toggle(b)}>
              <div>
                <p className="busca-endereco-principal">{b}</p>
                <p className="busca-endereco-secundario">Santos, SP</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MapaFlyTo({coords}){
  const map=useMap();
  useEffect(()=>{if(coords) map.flyTo(coords,17,{animate:true,duration:1});},[coords,map]);
  return null;
}
function MapClicker({onMark}){
  useMapEvents({click(e){onMark(e.latlng.lat,e.latlng.lng);}});
  return null;
}
function PolyDrawer({modo,onAddPonto}){
  useMapEvents({click(e){if(modo==="poligono"||modo==="linha") onAddPonto([e.latlng.lat,e.latlng.lng]);}});
  return null;
}
function Modal({titulo,children,onClose}){
  return(
    <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div className="modal-box">
        <h3 className="modal-titulo">{titulo}</h3>
        {children}
      </div>
    </div>
  );
}

export default function App(){
  const [tela,setTela]              =useState("inicio");
  const [registros,setRegistros]    =useState([]);
  const [carregando,setCarregando]  =useState(true);
  const [tema,setTema]              =useState("claro");
  const [menuPerfil,setMenuPerfil]  =useState(false);
  const [notifAberta,setNotifAberta]=useState(false);
  const [filtroGramas,setFiltroGramas]=useState({});
  const [localFoco,setLocalFoco]    =useState(null);
  const [navKeys,setNavKeys]        =useState({});
  const [toast,setToast]            =useState(null);
  const [session,setSession]        =useState(null);
  const [authLoading,setAuthLoading]=useState(true);
  // ✅ estado de notificações lidas compartilhado (sino + aba)
  const [notifsLidas,setNotifsLidas]=useState([]);

  const showToast=(msg,tipo="sucesso")=>setToast({msg,tipo});

  const buscar=async()=>{
    setCarregando(true);
    const{data,error}=await supabase.from("vistorias").select("*").order("criado_em",{ascending:false});
    if(!error&&data) setRegistros(data);
    setCarregando(false);
  };

  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthLoading(false);});
    const{data:{subscription}}=supabase.auth.onAuthStateChange((_,s)=>setSession(s));
    return()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{buscar();},[]);
  useEffect(()=>{document.body.className=tema==="escuro"?"tema-escuro":"tema-claro";},[tema]);

  useEffect(()=>{
    const h=()=>{setMenuPerfil(false);setNotifAberta(false);};
    document.addEventListener("click",h);
    return()=>document.removeEventListener("click",h);
  },[]);

  const salvar=async(form)=>{
    const bairroFinal=Array.isArray(form.bairros)&&form.bairros.length>0?form.bairros.join(" / "):form.bairro||"";
    const{error}=await supabase.from("vistorias").insert([{
      local:form.local,bairro:bairroFinal,
      metragem:form.metragem?Number(form.metragem):null,
      data:form.data,status:form.status,altura:form.altura,
      dias_corte:form.diasCorte?Number(form.diasCorte):null,
      obs:form.obs,foto:form.foto||null,
      latitude:form.latitude||null,longitude:form.longitude||null,
      geometria:form.geometria?JSON.stringify(form.geometria):null,
    }]);
    if(!error){await buscar();showToast("Vistoria registrada com sucesso!");}
    else showToast("Erro ao salvar vistoria","erro");
    return !error;
  };

  const atualizar=async(id,form)=>{
    const bairroFinal=Array.isArray(form.bairros)&&form.bairros.length>0?form.bairros.join(" / "):form.bairro||"";
    const{error}=await supabase.from("vistorias").update({
      local:form.local,bairro:bairroFinal,
      metragem:form.metragem?Number(form.metragem):null,
      data:form.data,status:form.status,altura:form.altura,
      dias_corte:form.diasCorte?Number(form.diasCorte):null,
      obs:form.obs,foto:form.foto||null,
      latitude:form.latitude||null,longitude:form.longitude||null,
      geometria:form.geometria?JSON.stringify(form.geometria):null,
    }).eq("id",id);
    if(!error){await buscar();showToast("Vistoria atualizada!");}
    else showToast("Erro ao atualizar","erro");
    return !error;
  };

  const deletar=async(id)=>{
    const{error}=await supabase.from("vistorias").delete().eq("id",id);
    if(!error){await buscar();showToast("Vistoria removida","info");}
    else showToast("Erro ao remover","erro");
    return !error;
  };

  const registrarCorte=async(registro)=>{
    const{error}=await supabase.from("vistorias").update({
      data:new Date().toISOString().split("T")[0],
      status:"cortada",altura:"0 cm",dias_corte:21,
      obs:`Corte registrado em ${new Date().toLocaleDateString("pt-BR")}. Anterior: ${STATUS[statusEfetivo(registro)]?.label||registro.status}`,
    }).eq("id",registro.id);
    if(!error){await buscar();showToast("Corte registrado! Em 2 dias vira Grama curta");}
    else showToast("Erro ao registrar corte","erro");
    return !error;
  };

  const sair=async()=>{
    await supabase.auth.signOut();setSession(null);
    showToast("Você saiu da conta","info");
  };

  const irParaLocal=(r)=>{setLocalFoco(r);setTela("gramas");};
  const notificacoes=calcNotif(registros);
  const notifVisiveis=notificacoes.filter((_,i)=>!notifsLidas.includes(i));
  const naoLidas=notifVisiveis.filter(n=>["critico","atrasado","urgente"].includes(n.tipo)).length;
  const irGramas=(f={})=>{setFiltroGramas(f);setLocalFoco(null);setTela("gramas");};
  if(authLoading) return(
    <div className="login-page">
      <div className="login-card" style={{alignItems:"center",gap:16}}>
        <Leaf size={36} color="var(--green-4)"/>
        <p style={{color:"var(--text-3)",fontWeight:500}}>Carregando...</p>
      </div>
    </div>
  );
  if(!session) return <Login onLogin={()=>showToast("Bem-vindo ao GramaSP!")}/>;

  const NAV_PRINCIPAL=[
    {id:"inicio",   Icon:LayoutDashboard, label:"Início"},       // ✅ era "Dashboard"
    {id:"gramas",   Icon:Leaf,            label:"Gramas"},
    {id:"vistoria", Icon:ClipboardList,   label:"Registrar Vistoria"},
    {id:"mapa",     Icon:Map,             label:"Mapa"},
  ];
  const NAV_REGISTROS=[
    {id:"historico",   Icon:ClipboardList, label:"Histórico"},
    {id:"notificacoes",Icon:Bell,          label:"Notificações", badge:naoLidas},
    {id:"configuracoes",Icon:Settings,     label:"Configurações"},
  ];

  return(
    <div className="app">
      {toast&&<Toast msg={toast.msg} tipo={toast.tipo} onClose={()=>setToast(null)}/>}

      <aside className="sidebar">
        <div className="sb-logo" onClick={()=>setTela("inicio")}>
          <div className="sb-logo-icon"><Leaf size={18}/></div>
          <div><h2>GramaSP</h2><p>Santos</p></div>
        </div>
        <nav>
          <div className="nav-section">Menu Principal</div>
          {NAV_PRINCIPAL.map(({id,Icon,label,badge})=>(
            <button key={id} className={`nav-item ${tela===id?"active":""}`}
              onClick={e=>{
                e.stopPropagation();
                if(id==="gramas"){setFiltroGramas({});setLocalFoco(null);}
                setNavKeys(k=>({...k,[id]:(k[id]||0)+1}));
                setTela(id);setNotifAberta(false);setMenuPerfil(false);
              }}>
              <span className="nav-icon"><Icon size={17}/></span>
              <span>{label}</span>
              {badge>0&&<span className="nav-badge">{badge}</span>}
            </button>
          ))}
          <div className="nav-section">Registros</div>
          {NAV_REGISTROS.map(({id,Icon,label,badge})=>(
            <button key={id} className={`nav-item ${tela===id?"active":""}`}
              onClick={e=>{
                e.stopPropagation();
                if(id==="gramas"){setFiltroGramas({});setLocalFoco(null);}
                setNavKeys(k=>({...k,[id]:(k[id]||0)+1}));
                setTela(id);setNotifAberta(false);setMenuPerfil(false);
              }}>
              <span className="nav-icon"><Icon size={17}/></span>
              <span>{label}</span>
              {badge>0&&<span className="nav-badge">{badge}</span>}
            </button>
          ))}
        </nav>
        <div className="sb-perfil-wrap">
          {menuPerfil&&(
            <div className="sb-perfil-menu">
              <button className="sb-perfil-item" onClick={e=>{e.stopPropagation();setTela("configuracoes");setMenuPerfil(false);}}>
                <Settings size={15}/> Configurações
              </button>
              <button className="sb-perfil-item" onClick={e=>{e.stopPropagation();setTema(tema==="claro"?"escuro":"claro");setMenuPerfil(false);}}>
                {tema==="claro"?<><Moon size={15}/> Tema escuro</>:<><Sun size={15}/> Tema claro</>}
              </button>
              <div className="sb-perfil-divider"/>
              <button className="sb-perfil-item perigo" onClick={e=>{e.stopPropagation();sair();}}>
                <LogOut size={15}/> Sair
              </button>
            </div>
          )}
          <button className="sb-perfil-btn" onClick={e=>{e.stopPropagation();setMenuPerfil(p=>!p);setNotifAberta(false);}}>
            <div className="sb-perfil-avatar">V</div>
            <div className="sb-perfil-info">
              <span className="sb-perfil-nome">{session?.user?.email?.split("@")[0]||"Victor"}</span>
              <span className="sb-perfil-cargo">Agente de campo</span>
            </div>
            <span className="sb-perfil-arrow"><ChevronDown size={14}/></span>
          </button>

        </div>

      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            {/* ✅ Título: "Situação Geral" na tela início */}
            <h1 className="topbar-title">
              {tela==="inicio"&&"Situação Geral"}
              {tela==="gramas"&&"Gramas"}
              {tela==="mapa"&&"Mapa de Santos"}
              {tela==="vistoria"&&"Registrar Vistoria"}
              {tela==="historico"&&"Histórico"}
              {tela==="notificacoes"&&"Notificações"}
              {tela==="configuracoes"&&"Configurações"}
            </h1>
            {tela==="inicio"&&<span className="topbar-sub">Acompanhe a saúde dos gramados por bairro — Santos SP</span>}
          </div>
          <div className="topbar-right">
            {carregando&&(
              <span className="sync-badge">
                <Loader2 size={11} style={{animation:"spin 1s linear infinite"}}/>
                Sincronizando
              </span>
            )}
            <button className="notif-sino" onClick={e=>{e.stopPropagation();setNotifAberta(a=>!a);setMenuPerfil(false);}}>
              <Bell size={17}/>
              {naoLidas>0&&<span className="notif-badge">{naoLidas}</span>}
            </button>
            {notifAberta&&(
              <div className="notif-dropdown" onClick={e=>e.stopPropagation()} style={{right:0,maxWidth:"calc(100vw - 20px)"}}>
                <div className="notif-dropdown-header">
                  <strong>Notificações</strong>
                  {/* ✅ Botão limpar direto no dropdown do sino */}
                  {notifVisiveis.length>0&&(
                    <button
                      onClick={e=>{e.stopPropagation();setNotifsLidas(notificacoes.map((_,i)=>i));setNotifAberta(false);}}
                      style={{background:"transparent",border:"none",cursor:"pointer",fontSize:11,color:"var(--red-t)",fontWeight:600,display:"flex",alignItems:"center",gap:4}}>
                      <X size={11}/> Limpar
                    </button>
                  )}
                </div>
                {notifVisiveis.slice(0,5).map((n,i)=>{
                  const origIdx=notificacoes.indexOf(n);
                  return(
                    <div key={i} className={`notif-item notif-${n.tipo}`}
                      style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}}>
                      <div className="clicavel" style={{flex:1}} onClick={()=>{irParaLocal(n.registro);setNotifAberta(false);}}>
                        <p className="notif-titulo">{n.titulo}</p>
                        <p className="notif-msg">{n.msg}</p>
                      </div>
                      <button onClick={e=>{e.stopPropagation();setNotifsLidas(p=>[...p,origIdx]);}}
                        style={{background:"transparent",border:"none",cursor:"pointer",color:"var(--text-3)",flexShrink:0,display:"flex",alignItems:"center",padding:"4px"}}>
                        <X size={12}/>
                      </button>
                    </div>
                  );
                })}
                {notifVisiveis.length===0&&<p style={{padding:"14px 18px",fontSize:12,color:"var(--text-3)",textAlign:"center"}}>🎉 Tudo em dia!</p>}
                <button className="notif-ver-todas" onClick={()=>{setTela("notificacoes");setNotifAberta(false);}}>
                  Ver todas as notificações →
                </button>
              </div>
            )}
            {tela==="inicio"&&(
              <button className="btn-pdf" onClick={()=>gerarPDFGeral(registros)}
                style={{display:"flex",alignItems:"center",gap:6,padding:"8px 14px",background:"transparent",border:"1px solid var(--border-med)",borderRadius:9,fontSize:13,fontWeight:600,cursor:"pointer",color:"var(--text-2)",transition:"all .15s"}}
                onMouseOver={e=>{e.currentTarget.style.background="var(--bg-hover)";e.currentTarget.style.color="var(--text)"}}
                onMouseOut={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="var(--text-2)"}}>
                <FileText size={15}/> Exportar PDF
              </button>
            )}
            {tela!=="vistoria"&&(
              <button className="btn-new" onClick={()=>setTela("vistoria")}>
                <Plus size={15}/> Nova Vistoria
              </button>
            )}
          </div>
        </header>

        <div className="content">
          {tela==="inicio"       &&<Inicio key={navKeys.inicio||0} registros={registros} irGramas={irGramas} notificacoes={notifVisiveis} tema={tema} irParaLocal={irParaLocal}/>}
          {tela==="gramas"       &&<Gramas key={JSON.stringify(filtroGramas)+(navKeys.gramas||0)} registros={registros} filtroInicial={filtroGramas} localFoco={localFoco} setLocalFoco={setLocalFoco} registrarCorte={registrarCorte} atualizar={atualizar} deletar={deletar} showToast={showToast} tema={tema}/>}
          {tela==="vistoria"     &&<Vistoria salvar={salvar} voltar={()=>setTela("inicio")}/>}
          {tela==="mapa"         &&<Mapa registros={registros} irParaLocal={irParaLocal}/>}
          {tela==="historico"    &&<Historico registros={registros} irParaLocal={irParaLocal} tema={tema}/>}
          {tela==="notificacoes" &&<Notificacoes notificacoes={notificacoes} irParaLocal={irParaLocal} lidas={notifsLidas} setLidas={setNotifsLidas} tema={tema}/>}
          {tela==="configuracoes"&&<Configuracoes tema={tema} setTema={setTema} sair={sair}/>}
        </div>
      </main>
    </div>
  );
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
function Login({onLogin}){
  const [email,setEmail]=useState("");
  const [senha,setSenha]=useState("");
  const [erro,setErro]=useState("");
  const [loading,setLoading]=useState(false);
  const entrar=async(e)=>{
    e.preventDefault();setErro("");setLoading(true);
    const{error}=await supabase.auth.signInWithPassword({email,password:senha});
    setLoading(false);
    if(error){setErro("Email ou senha inválidos.");return;}
    onLogin();
  };
  return(
    <div className="login-page">
      <form className="login-card" onSubmit={entrar}>
        <div className="login-brand">
          <div className="login-logo"><Leaf size={22}/></div>
          <div><h1>GramaSP</h1><p>Prefeitura de Santos · Jardins de Santos</p></div>
        </div>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required/>
        </div>
        <div className="form-group">
          <label>Senha</label>
          <input type="password" value={senha} onChange={e=>setSenha(e.target.value)} placeholder="••••••••" required/>
        </div>
        {erro&&<div className="msg-erro">{erro}</div>}
        <button className="btn-salvar" type="submit" disabled={loading} style={{marginTop:4,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          {loading?<><Loader2 size={15} style={{animation:"spin 1s linear infinite"}}/> Entrando...</>:"Entrar"}
        </button>
        <p style={{fontSize:11,color:"var(--text-3)",textAlign:"center",lineHeight:1.6}}>
          Sistema de monitoramento de áreas verdes<br/>Prefeitura Municipal de Santos
        </p>
      </form>
    </div>
  );
}

// ── INÍCIO ────────────────────────────────────────────────────────────────────
function Inicio({registros,irGramas,notificacoes,tema,irParaLocal}){
  const [verMais,setVerMais]=useState(false);
  const [bairroFurado,setBairroFurado]=useState(null);
  const regs=registros.map(r=>({...r,statusReal:statusEfetivo(r)}));
  const counts={
    alta:regs.filter(r=>r.statusReal==="alta").length,
    media:regs.filter(r=>r.statusReal==="media").length,
    baixa:regs.filter(r=>r.statusReal==="baixa").length,
    cortada:regs.filter(r=>r.statusReal==="cortada").length,
    critico:regs.filter(r=>r.statusReal==="critico").length,
  };
  const urgentes=notificacoes.filter(n=>n.tipo==="critico");
  const bairrosMap={};
  regs.forEach(r=>{
    if(!bairrosMap[r.bairro]) bairrosMap[r.bairro]={bairro:r.bairro,critico:0,alta:0,media:0,baixa:0,cortada:0};
    bairrosMap[r.bairro][r.statusReal]=(bairrosMap[r.bairro][r.statusReal]||0)+1;
  });
  const barData=Object.values(bairrosMap).sort((a,b)=>(b.critico+b.alta)-(a.critico+a.alta))
    .map(b=>({...b,total:(b.critico||0)+(b.alta||0)+(b.media||0)+(b.baixa||0)+(b.cortada||0)}));
  const ORD_STATUS={critico:0,alta:1,media:2,baixa:3,cortada:4};
  const localData=bairroFurado
    ?regs.filter(r=>r.bairro===bairroFurado)
        .map(r=>({local:r.local,total:1,statusKey:r.statusReal,_reg:r}))
        .sort((a,b)=>(ORD_STATUS[a.statusKey]||5)-(ORD_STATUS[b.statusKey]||5))
    :[];
  const roscaData=Object.entries(
    regs.reduce((acc,r)=>{acc[r.statusReal]=(acc[r.statusReal]||0)+1;return acc;},{})
  ).map(([k,v])=>({name:STATUS[k]?.label||k,value:v,cor:STATUS[k]?.cor||"#999"}));
  const hoje=new Date();
  const areaData=Array.from({length:30},(_,i)=>{
    const d=new Date(hoje); d.setDate(d.getDate()-(29-i));
    const key=d.toISOString().split("T")[0];
    const dRegs=regs.filter(r=>(r.criado_em||r.data||"").startsWith(key));
    return{
      dia:d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}),
      vistorias:dRegs.length,
      cortes:dRegs.filter(r=>r.status==="cortada").length,
    };
  });
  const listaLocais=regs.slice(0,verMais?999:6);
  const isDark=tema!=="claro";
  const cardBg=isDark?"#111111":"#fff";
  const txt=isDark?"#F0F0F0":"#0D1A08";
  const gridC=isDark?"#222222":"#E2EAD8";
  const tip={background:cardBg,border:`1px solid ${gridC}`,borderRadius:10,color:txt,fontSize:12,boxShadow:"0 10px 24px rgba(0,0,0,.4)",padding:"10px 14px"};

  return(
    <div className="dashboard">
      {urgentes.length>0&&(
        <div className="alerta-banner">
          <AlertTriangle size={15}/>
          <span>
            <strong>{urgentes.length} {urgentes.length===1?"local precisa":"locais precisam"} de atenção imediata</strong>
            {urgentes.length<=2
              ?` — ${urgentes.map(n=>n.msg).join(", ")}`
              :` — ${urgentes.slice(0,2).map(n=>n.msg).join(", ")} e mais ${urgentes.length-2}`
            }
          </span>
        </div>
      )}
      <div className="kpi-grid">
        {KPI_ITEMS.map(({key,label,Icon,classe})=>(
          <div key={key} className={`kpi-card ${classe}`} onClick={()=>irGramas({status:key})}>
            <div className="kpi-top">
              <span className="kpi-label">{label}</span>
              <div className="kpi-icon-box"><Icon size={16}/></div>
            </div>
            <div className="kpi-num">{counts[key]||0}</div>
            <div className="kpi-footer"><TrendingUp size={11}/> Ver detalhes</div>
          </div>
        ))}
      </div>
      {regs.length>0&&(
        <>
          <div className="grid2">
            <div className="chart-card">
              <div className="chart-head">
                <div><div className="chart-title">Distribuição geral</div><div className="chart-sub">Proporção por status atual</div></div>
                <div className="chart-badge">{regs.length} total</div>
              </div>
              <div style={{position:"relative"}}>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={roscaData} cx="50%" cy="50%" innerRadius={68} outerRadius={108} dataKey="value" nameKey="name" paddingAngle={3} labelLine={false}>
                      {roscaData.map((e,i)=><Cell key={i} fill={e.cor} stroke={cardBg} strokeWidth={3}/>)}
                    </Pie>
                    <Tooltip contentStyle={tip}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center",pointerEvents:"none",lineHeight:1}}>
                  <div style={{fontSize:28,fontWeight:900,color:txt,letterSpacing:"-.04em"}}>{regs.length}</div>
                  <div style={{fontSize:10,fontWeight:700,color:isDark?"#555":"#7A8F70",marginTop:4,textTransform:"uppercase",letterSpacing:".06em"}}>locais</div>
                </div>
              </div>
              <div className="chart-leg">
                {roscaData.map((d,i)=>(
                  <div key={i} className="leg-item"><div className="leg-dot" style={{background:d.cor}}/><span>{d.name} <strong>({d.value})</strong></span></div>
                ))}
              </div>
            </div>
            <div className="chart-card">
              <div className="chart-head">
                <div><div className="chart-title">Evolução — 30 dias</div><div className="chart-sub">Vistorias e cortes registrados</div></div>
                <div className="chart-badge" style={{background:isDark?"rgba(42,158,64,.15)":"#DCFCE7",color:isDark?"#45C45A":"#15803D",border:`1px solid ${isDark?"rgba(42,158,64,.2)":"#86EFAC"}`}}>
                  {areaData.reduce((a,b)=>a+b.vistorias,0)} vistorias
                </div>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={areaData} margin={{top:8,right:10,left:-15,bottom:0}}>
                  <defs>
                    <linearGradient id="gV" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2A9E40" stopOpacity={.5}/><stop offset="95%" stopColor="#2A9E40" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1565C0" stopOpacity={.45}/><stop offset="95%" stopColor="#1565C0" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridC} vertical={false}/>
                  <XAxis dataKey="dia" tick={{fontSize:10,fill:isDark?"#555":"#4A5E40"}} interval={6} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:11,fill:isDark?"#555":"#4A5E40"}} allowDecimals={false} axisLine={false} tickLine={false} width={28}/>
                  <Tooltip contentStyle={tip}/>
                  <Area type="monotone" dataKey="vistorias" name="Vistorias" stroke="#2A9E40" strokeWidth={2.5} fill="url(#gV)" dot={false} activeDot={{r:5,fill:"#2A9E40",strokeWidth:0}}/>
                  <Area type="monotone" dataKey="cortes" name="Cortes" stroke="#1565C0" strokeWidth={2} fill="url(#gC)" dot={false} activeDot={{r:5,fill:"#1565C0",strokeWidth:0}}/>
                </AreaChart>
              </ResponsiveContainer>
              <div className="chart-leg">
                {[["#2A9E40","Vistorias"],["#1565C0","Cortes"]].map(([c,l])=>(
                  <div key={l} className="leg-item"><div className="leg-dot" style={{background:c}}/><span>{l}</span></div>
                ))}
              </div>
            </div>
          </div>
          <div className="chart-card" style={{borderTop:"3px solid var(--green-5)",overflow:"hidden"}}>
            <div className="chart-head" style={{borderBottom:"1px solid var(--border)",paddingBottom:14}}>
              {bairroFurado?(
                <div style={{display:"flex",alignItems:"center",gap:8,flex:1,flexWrap:"wrap"}}>
                  <button onClick={()=>setBairroFurado(null)}
                    style={{background:"transparent",border:"1px solid var(--border-med)",borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:700,cursor:"pointer",color:"var(--text-2)",display:"flex",alignItems:"center",gap:5,flexShrink:0}}>
                    <ArrowLeft size={12}/> Todos os bairros
                  </button>
                  <span style={{color:"var(--text-3)",fontSize:16,lineHeight:1}}>›</span>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:800,fontSize:14,color:"var(--text)",lineHeight:1.2,marginBottom:2}}>{bairroFurado}</div>
                    <div className="chart-sub">Clique num local para ver os detalhes</div>
                  </div>
                  <span style={{fontSize:12,fontWeight:700,color:isDark?"#81C784":"#1C7A2C",background:isDark?"rgba(42,158,64,.12)":"rgba(21,97,35,.08)",padding:"4px 12px",borderRadius:20,border:`1px solid ${isDark?"rgba(42,158,64,.25)":"rgba(21,97,35,.15)"}`,flexShrink:0,whiteSpace:"nowrap"}}>{localData.length} local{localData.length!==1?"is":""}</span>
                </div>
              ):(
                <>
                  <div>
                    <div className="chart-title">Situação por bairro</div>
                    <div className="chart-sub">Clique num bairro para explorar os locais dentro</div>
                  </div>
                  <span style={{fontSize:12,fontWeight:700,color:isDark?"#81C784":"#1C7A2C",background:isDark?"rgba(42,158,64,.12)":"rgba(21,97,35,.08)",padding:"4px 12px",borderRadius:20,border:`1px solid ${isDark?"rgba(42,158,64,.25)":"rgba(21,97,35,.15)"}`}}>{barData.length} bairro{barData.length!==1?"s":""}</span>
                </>
              )}
            </div>
            {/* Legenda inline acima do gráfico */}
            <div style={{display:"flex",flexWrap:"wrap",gap:10,padding:"10px 16px 4px",borderBottom:`1px solid ${isDark?"rgba(255,255,255,.06)":"rgba(0,0,0,.06)"}`}}>
              {bairroFurado
                ?[...new Set(localData.map(d=>d.statusKey))].sort((a,b)=>(ORD_STATUS[a]||5)-(ORD_STATUS[b]||5)).map(k=>(
                    <div key={k} style={{display:"flex",alignItems:"center",gap:5}}>
                      <div style={{width:12,height:12,borderRadius:3,background:STATUS[k]?.cor,flexShrink:0,boxShadow:`0 0 5px ${STATUS[k]?.cor}60`}}/>
                      <span style={{fontSize:11,fontWeight:600,color:"var(--text-2)"}}>{STATUS[k]?.label}</span>
                    </div>
                  ))
                :[{k:"critico",c:"#E53935",l:"Crítico"},{k:"alta",c:"#F57C00",l:"Alta"},{k:"media",c:"#F9A825",l:"Média"},{k:"baixa",c:"#2E7D32",l:"Curta"},{k:"cortada",c:"#1565C0",l:"Cortada"}].map(({c,l})=>(
                    <div key={l} style={{display:"flex",alignItems:"center",gap:5}}>
                      <div style={{width:12,height:12,borderRadius:3,background:c,flexShrink:0}}/>
                      <span style={{fontSize:11,fontWeight:600,color:"var(--text-2)"}}>{l}</span>
                    </div>
                  ))
              }
            </div>
            <div className="bar-chart-scroll" style={{paddingTop:4,paddingBottom:4}}>
              {bairroFurado?(
                /* ── DRILL-DOWN: locais do bairro ── */
                <ResponsiveContainer width="100%" height={Math.min(660,Math.max(240,localData.length*46+72))}>
                  <BarChart data={localData} layout="vertical" barSize={20} margin={{top:8,right:88,left:0,bottom:28}} barCategoryGap="30%"
                    onClick={(d)=>{if(d&&d.activePayload){const e=d.activePayload[0]?.payload;if(e?._reg) irParaLocal(e._reg);}}}>
                    <CartesianGrid horizontal={false} vertical={true}
                      stroke={isDark?"rgba(255,255,255,.05)":"rgba(0,0,0,.06)"} strokeDasharray="4 4"/>
                    <XAxis type="number" axisLine={false} tickLine={false}
                      tick={{fontSize:10,fill:isDark?"#555":"#999",fontWeight:500}}
                      allowDecimals={false} tickCount={5}/>
                    <YAxis type="category" dataKey="local" width={168} axisLine={false} tickLine={false}
                      tick={({x,y,payload,index})=>{
                        const entry=localData[index];
                        const cor=STATUS[entry?.statusKey]?.cor||(isDark?"#888":"#555");
                        return(
                          <text x={x-10} y={y} dy={4} textAnchor="end"
                            fill={isDark?"#D0D0D0":"#222"} fontSize={11.5} fontWeight={600}
                            style={{cursor:"pointer"}}
                            onClick={()=>{if(entry?._reg) irParaLocal(entry._reg);}}>
                            {payload.value.length>24?payload.value.substring(0,22)+"…":payload.value}
                          </text>
                        );
                      }}
                    />
                    <Tooltip contentStyle={{...tip,padding:"10px 14px"}}
                      cursor={{fill:isDark?"rgba(255,255,255,.04)":"rgba(0,0,0,.035)"}}
                      formatter={(_,__,props)=>[STATUS[props.payload?.statusKey]?.label||"—","Status"]}/>
                    <Bar dataKey="total" radius={[0,7,7,0]}
                      background={{fill:isDark?"rgba(255,255,255,.025)":"rgba(0,0,0,.025)",rx:5,ry:5}}>
                      {localData.map((e,i)=><Cell key={i} fill={STATUS[e.statusKey]?.cor||"#999"}/>)}
                      <LabelList content={({x,y,width,height,index})=>{
                        const e=localData[index];
                        if(!e) return null;
                        return(
                          <text x={Number(x)+Number(width)+10} y={Number(y)+Number(height)/2+4}
                            fontSize={11} fontWeight={800}
                            fill={STATUS[e.statusKey]?.cor||"#999"}>
                            {STATUS[e.statusKey]?.label||"—"}
                          </text>
                        );
                      }}/>
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ):(
                /* ── NÍVEL BAIRROS ── */
                <ResponsiveContainer width="100%" height={Math.min(660,Math.max(280,barData.length*46+72))}>
                  <BarChart data={barData} layout="vertical" barSize={20} margin={{top:8,right:52,left:0,bottom:28}} barCategoryGap="30%"
                    onClick={(d)=>{if(d&&d.activePayload){const b=d.activePayload[0]?.payload;if(b) setBairroFurado(b.bairro);}}}>
                    <CartesianGrid horizontal={false} vertical={true}
                      stroke={isDark?"rgba(255,255,255,.05)":"rgba(0,0,0,.06)"} strokeDasharray="4 4"/>
                    <XAxis type="number" axisLine={false} tickLine={false}
                      tick={{fontSize:10,fill:isDark?"#555":"#999",fontWeight:500}}
                      allowDecimals={false} tickCount={6}
                      label={{value:"locais",position:"insideBottomRight",offset:-4,fill:isDark?"#444":"#aaa",fontSize:10}}/>
                    <YAxis type="category" dataKey="bairro" width={160} axisLine={false} tickLine={false}
                      tick={({x,y,payload})=>(
                        <text x={x-10} y={y} dy={4} textAnchor="end"
                          fill={isDark?"#D0D0D0":"#222"} fontSize={12} fontWeight={700}
                          style={{cursor:"pointer"}}
                          onClick={()=>setBairroFurado(payload.value)}>
                          {payload.value.length>20?payload.value.substring(0,18)+"…":payload.value}
                        </text>
                      )}
                    />
                    <Tooltip contentStyle={{...tip,padding:"10px 14px"}}
                      cursor={{fill:isDark?"rgba(255,255,255,.04)":"rgba(0,0,0,.035)"}} formatter={(v,n)=>[v,n]}/>
                    <Bar dataKey="critico" name="Crítico" stackId="a" fill="#E53935"
                      background={{fill:isDark?"rgba(255,255,255,.025)":"rgba(0,0,0,.025)",rx:5,ry:5}}/>
                    <Bar dataKey="alta"    name="Alta"    stackId="a" fill="#F57C00"/>
                    <Bar dataKey="media"   name="Média"   stackId="a" fill="#F9A825"/>
                    <Bar dataKey="baixa"   name="Curta"   stackId="a" fill="#2E7D32"/>
                    <Bar dataKey="cortada" name="Cortada" stackId="a" fill="#1565C0" radius={[0,7,7,0]}>
                      <LabelList dataKey="total" position="right"
                        style={{fill:isDark?"#aaa":"#444",fontSize:12,fontWeight:800}}/>
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </>
      )}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Locais cadastrados</h3>
          <span style={{fontSize:12,color:"var(--text-3)",fontWeight:600}}>{listaLocais.length} de {regs.length}</span>
        </div>
        {regs.length===0?<p className="vazio">Nenhuma vistoria ainda.</p>:<>
          <ListaVistorias registros={listaLocais} onClick={r=>irParaLocal(r)} tema={tema}/>
          {regs.length>6&&(
            <button className="btn-ver-mais" onClick={()=>setVerMais(!verMais)}>
              {verMais?"Ver menos ▲":`Ver mais (${regs.length-6} restantes) ▼`}
            </button>
          )}
        </>}
      </div>
    </div>
  );
}

// ── MAPA ─────────────────────────────────────────────────────────────────────
function Mapa({registros,irParaLocal}){
  const registrosNoMapa=registros.filter(r=>r.latitude&&r.longitude);
  const renderGeo=(r)=>{
    const status=statusEfetivo(r);const cfg=STATUS[status]||STATUS.baixa;
    let geo=null;
    try{geo=r.geometria?(typeof r.geometria==="string"?JSON.parse(r.geometria):r.geometria):null;}catch(e){}
    if(!geo) return null;
    const opts={color:cfg.cor,fillColor:cfg.cor,fillOpacity:.35,weight:3};
    const popup=(
      <Popup>
        <div style={{minWidth:180,fontFamily:"inherit"}}>
          <p style={{fontWeight:700,fontSize:14,marginBottom:4}}>{r.local}</p>
          <p style={{fontSize:12,color:"#666",marginBottom:6}}>📍 {r.bairro}</p>
          <p style={{fontSize:12}}><StatusDot statusKey={status} size={10}/> {cfg.label}</p>
          {r.metragem&&<p style={{fontSize:12,color:"#666",marginTop:3}}>📐 {r.metragem}m²</p>}
          <button onClick={()=>irParaLocal(r)} style={{marginTop:8,width:"100%",padding:"6px 10px",background:"#1C7A2C",color:"#fff",border:"none",borderRadius:6,cursor:"pointer",fontSize:12,fontWeight:700}}>Ver detalhes →</button>
        </div>
      </Popup>
    );
    if(geo.tipo==="poligono") return <Polygon key={r.id} positions={geo.pontos} pathOptions={opts}>{popup}</Polygon>;
    if(geo.tipo==="linha") return[
      <Polyline key={`${r.id}-v`} positions={geo.pontos} pathOptions={{color:cfg.cor,weight:4,opacity:.85}}>
        {popup}
      </Polyline>,
      <Polyline key={`${r.id}-h`} positions={geo.pontos} pathOptions={{color:cfg.cor,weight:22,opacity:0}}>
        {popup}
      </Polyline>
    ];
    return null;
  };
  return(
    <div className="mapa-container">
      <div className="card mapa-controles">
        <p style={{fontSize:13,fontWeight:700,color:"var(--text)",marginBottom:8}}>📍 {registrosNoMapa.length} local(is) no mapa</p>
        <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
          {[["#E53935","Crítico"],["#F57C00","Alta"],["#F9A825","Média"],["#2E7D32","Curta"],["#1565C0","Cortada"]].map(([c,l])=>(
            <div key={l} className="leg-item"><div className="leg-dot" style={{background:c}}/><span>{l}</span></div>
          ))}
        </div>
      </div>
      <div className="mapa-wrapper">
        <MapContainer center={[-23.9608,-46.3336]} zoom={13} style={{height:"100%",width:"100%"}}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap'/>
          {registros.map(r=>{
            if(r.geometria) return renderGeo(r);
            if(!r.latitude||!r.longitude) return null;
            const status=statusEfetivo(r);const cfg=STATUS[status]||STATUS.baixa;
            return(
              <CircleMarker key={r.id} center={[r.latitude,r.longitude]} radius={10}
                pathOptions={{color:cfg.cor,fillColor:cfg.cor,fillOpacity:.85,weight:2}}>
                <Popup>
                  <div style={{minWidth:180,fontFamily:"inherit"}}>
                    <p style={{fontWeight:700,fontSize:14,marginBottom:4}}>{r.local}</p>
                    <p style={{fontSize:12,color:"#666",marginBottom:6}}>📍 {r.bairro}</p>
                    <p style={{fontSize:12,marginBottom:3}}><StatusDot statusKey={status} size={10}/> {cfg.label}</p>
                    {r.metragem&&<p style={{fontSize:12,color:"#666"}}>📐 {r.metragem}m²</p>}
                    <button onClick={()=>irParaLocal(r)} style={{marginTop:8,width:"100%",padding:"6px 10px",background:"#1C7A2C",color:"#fff",border:"none",borderRadius:6,cursor:"pointer",fontSize:12,fontWeight:700}}>Ver detalhes →</button>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}

// ── GRAMAS ────────────────────────────────────────────────────────────────────
function Gramas({registros,filtroInicial,localFoco,setLocalFoco,registrarCorte,atualizar,deletar,showToast,tema}){
  const [filtro,setFiltro]=useState(filtroInicial?.status||"");
  const [filtroB,setFiltroB]=useState(filtroInicial?.bairro||"");
  const [filtroNome,setFiltroNome]=useState("");
  const [sel,setSel]=useState(null);
  const [editando,setEditando]=useState(null);
  const [excluindo,setExcluindo]=useState(null);
  const isDark=tema!=="claro";

  useEffect(()=>{setFiltro(filtroInicial?.status||"");setFiltroB(filtroInicial?.bairro||"");setFiltroNome("");},[filtroInicial]);
  useEffect(()=>{if(localFoco){setSel(localFoco);setLocalFoco(null);}},[localFoco,setLocalFoco]);

  if(editando) return <FormEditarTela registro={editando} onSalvar={async(form)=>{const ok=await atualizar(editando.id,form);if(ok)setEditando(null);}} onCancelar={()=>setEditando(null)} tema={tema}/>;
  if(sel&&!excluindo) return <Detalhe registro={sel} voltar={()=>setSel(null)} registrarCorte={registrarCorte} atualizar={atualizar} tema={tema}/>;

  const lista=registros
    .filter(r=>!filtro||statusEfetivo(r)===filtro)
    .filter(r=>!filtroB||r.bairro.toLowerCase().includes(filtroB.toLowerCase()))
    .filter(r=>!filtroNome||r.local.toLowerCase().includes(filtroNome.toLowerCase()));

  return(
    <div>
      <div className="card" style={{marginBottom:14}}>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:12,fontWeight:600,color:"var(--text-2)"}}>Filtrar:</span>
          <select value={filtro} onChange={e=>setFiltro(e.target.value)} style={{padding:"7px 12px",borderRadius:8,border:"1px solid var(--border-med)",fontSize:13,background:"var(--bg-soft)",color:"var(--text)"}}>
            <option value="">Todos os status</option>
            {Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
          <div style={{flex:1,minWidth:150,maxWidth:220}}>
            <div className="busca-endereco-input-wrap">
              <input className="busca-endereco-input" value={filtroNome} onChange={e=>setFiltroNome(e.target.value)}
                placeholder="Buscar por nome..." style={{padding:"9px 13px"}}/>
            </div>
          </div>
          {filtroNome&&<button onClick={()=>setFiltroNome("")} style={{background:"transparent",border:"none",cursor:"pointer",color:"var(--text-3)",display:"flex",alignItems:"center"}}><X size={14}/></button>}
          <div style={{flex:1,minWidth:150,maxWidth:220}}>
            <BairroBusca value={filtroB} onChange={setFiltroB} placeholder="Buscar bairro..."/>
          </div>
          {filtroB&&<button onClick={()=>setFiltroB("")} style={{background:"transparent",border:"none",cursor:"pointer",color:"var(--text-3)",display:"flex",alignItems:"center"}}><X size={14}/></button>}
          <span style={{fontSize:12,color:"var(--text-3)",marginLeft:"auto",fontWeight:600}}>{lista.length} local(is)</span>
        </div>
      </div>

      {lista.length===0?<div className="card"><p className="vazio">Nenhum local encontrado.</p></div>:
        <div className="gramas-grid">
          {lista.map(r=>{
            const status=statusEfetivo(r);
            const cfg=STATUS[status]||STATUS.baixa;
            // ✅ cores adaptadas ao tema
            const cores=statusCores(status,isDark);
            const corte=new Date(r.data);corte.setDate(corte.getDate()+(r.dias_corte||0));
            const diff=Math.ceil((corte-new Date())/86400000);
            return(
              <div key={r.id} className="grama-card">
                <div className="grama-foto" onClick={()=>setSel(r)}>
                  {r.foto?<img src={r.foto} alt={r.local}/>:<div className="grama-foto-vazia">🌿</div>}
                  <span className="grama-badge" style={{background:cores.bg,color:cores.texto,border:`1px solid ${cfg.cor}40`}}><><StatusDot statusKey={status}/> {cfg.label}</></span>
                </div>
                <div className="grama-info" onClick={()=>setSel(r)}>
                  <h4>{r.local}</h4>
                  <p className="grama-bairro">📍 {r.bairro}</p>
                  {r.metragem&&<p className="grama-meta">📐 {r.metragem}m²</p>}
                  <p className="grama-meta">📅 {new Date(r.data+"T12:00:00").toLocaleDateString("pt-BR")}</p>
                  <p className="grama-corte" style={{color:diff<=0?"var(--red-t)":diff<=3?"var(--orange-t)":"var(--text-3)"}}>
                    <><Scissors size={11} style={{display:"inline",marginRight:3}}/>{diff<=0?"Atrasado!":diff<=3?`Em ${diff}d!`:`Em ${diff}d`}</>
                  </p>
                </div>
                <div className="grama-acoes">
                  <button className="btn-editar" onClick={()=>setSel(r)}>Ver</button>
                  <button className="btn-editar" onClick={()=>setEditando(r)}>Editar</button>
                  <button className="btn-deletar" onClick={()=>setExcluindo(r)}><X size={13}/></button>
                </div>
              </div>
            );
          })}
        </div>
      }


      {excluindo&&(
        <Modal titulo="Remover vistoria" onClose={()=>setExcluindo(null)}>
          <p style={{fontSize:14,color:"var(--text-2)",lineHeight:1.7,marginBottom:8}}>
            Tem certeza que quer remover <strong>{excluindo.local}</strong>?<br/>Esta ação não pode ser desfeita.
          </p>
          <div className="modal-acoes">
            <button className="btn-cancelar" onClick={()=>setExcluindo(null)}>Cancelar</button>
            <button className="btn-confirm-del" onClick={async()=>{await deletar(excluindo.id);setExcluindo(null);}}>Sim, remover</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// FormEditar foi substituído por FormEditarTela (formulário completo com status, mapa e foto)
function FormEditar_UNUSED({registro,onSalvar,onCancelar}){
  const bairrosIniciais=registro.bairro?.split("/").map(b=>b.trim()).filter(b=>BAIRROS.includes(b))||[];
  // Parse geometria com segurança
  let geoInicial=null;
  let pontosIniciais=[];
  try{
    if(registro.geometria){
      geoInicial=typeof registro.geometria==="string"?JSON.parse(registro.geometria):registro.geometria;
      pontosIniciais=geoInicial?.pontos||[];
    }
  }catch(e){}

  const [form,setForm]=useState({
    local:registro.local||"",
    bairros:bairrosIniciais.length>0?bairrosIniciais:[registro.bairro].filter(Boolean),
    metragem:registro.metragem||"",
    data:registro.data||"",
    status:registro.status||"",
    altura:registro.altura||"",
    diasCorte:registro.dias_corte||"",
    obs:registro.obs||"",
    foto:registro.foto||null,
    empresa:registro.empresa||"",
    latitude:registro.latitude||null,
    longitude:registro.longitude||null,
    geometria:geoInicial,
  });
  const [salvando,setSalvando]=useState(false);
  const [mapaAberto,setMapaAberto]=useState(!!(registro.latitude||geoInicial));
  const [modoDesenho,setModoDesenho]=useState(geoInicial?.tipo||"ponto");
  const [pontosDesenho,setPontosDesenho]=useState(pontosIniciais);
  const [coordsMapa,setCoordsMapa]=useState(
    registro.latitude&&registro.longitude?[Number(registro.latitude),Number(registro.longitude)]:null
  );
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));

  const handleFotoEditar=async(e)=>{
    const file=e.target.files[0];if(!file) return;
    const ext=file.name.split(".").pop();
    const nomeArq=`foto_${Date.now()}.${ext}`;
    const{data:uploadData,error:uploadError}=await supabase.storage
      .from("fotos-gramas").upload(nomeArq,file,{cacheControl:"3600",upsert:false});
    if(!uploadError&&uploadData){
      const{data:{publicUrl}}=supabase.storage.from("fotos-gramas").getPublicUrl(nomeArq);
      set("foto",publicUrl);
    }else{
      const reader=new FileReader();
      reader.onload=ev=>set("foto",ev.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleMapClickEditar=(lat,lng)=>{
    if(modoDesenho==="ponto"){
      set("latitude",lat);set("longitude",lng);
      setCoordsMapa([lat,lng]);set("geometria",null);setPontosDesenho([]);
    }
  };
  const handlePolyClickEditar=(ponto)=>{
    const novos=[...pontosDesenho,ponto];
    setPontosDesenho(novos);
    set("geometria",{tipo:modoDesenho,pontos:novos});
    set("latitude",novos[0][0]);set("longitude",novos[0][1]);
  };
  const limparEditar=()=>{
    setPontosDesenho([]);set("geometria",null);
    set("latitude",null);set("longitude",null);setCoordsMapa(null);
  };

  const handleSubmit=async()=>{
    if(!form.local||form.bairros.length===0||!form.status) return;
    setSalvando(true);
    await onSalvar({...form,bairro:form.bairros.join(" / ")});
    setSalvando(false);
  };

  const temLoc=form.latitude||form.geometria;

  return(
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      {/* Campos básicos */}
      <div className="form-grid">
        <div className="form-group"><label>Local / Endereço</label><input value={form.local} onChange={e=>set("local",e.target.value)}/></div>
        <div className="form-group"><label>Metragem (m²)</label><input type="number" value={form.metragem} onChange={e=>set("metragem",e.target.value)}/></div>
      </div>
      <div className="form-group">
        <label>Bairros ({form.bairros.length} selecionado{form.bairros.length!==1?"s":""})</label>
        <BairrosSelect value={form.bairros} onChange={v=>set("bairros",v)}/>
      </div>
      <div className="form-grid">
        <div className="form-group"><label>Data</label><input type="date" value={form.data} onChange={e=>set("data",e.target.value)}/></div>
        <div className="form-group">
          <label>Classificação</label>
          <select value={form.status} onChange={e=>set("status",e.target.value)}>
            <option value="">Selecione...</option>
            {Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>
      <div className="form-grid">
        <div className="form-group"><label>Altura estimada</label><input placeholder="Ex: 25 cm" value={form.altura} onChange={e=>set("altura",e.target.value)}/></div>
        <div className="form-group"><label>Dias p/ corte</label><input type="number" value={form.diasCorte} onChange={e=>set("diasCorte",e.target.value)}/></div>
      </div>
      <div className="form-group"><label>Empresa <span style={{fontWeight:400,fontSize:10}}>(opcional)</span></label><input placeholder="Empresa responsável" value={form.empresa} onChange={e=>set("empresa",e.target.value)}/></div>
      <div className="form-group"><label>Observações</label><textarea value={form.obs} onChange={e=>set("obs",e.target.value)}/></div>

      {/* Foto */}
      <div className="form-group">
        <label>Foto</label>
        <label style={{cursor:"pointer",display:"block"}}>
          <input type="file" accept="image/*" onChange={handleFotoEditar} style={{display:"none"}}/>
          {form.foto?(
            <div className="upload-preview">
              <img src={form.foto} alt="preview"/>
              <div className="upload-trocar">🔄 Clique para trocar</div>
            </div>
          ):(
            <div className="upload-placeholder" style={{padding:"14px",textAlign:"center"}}>
              <p style={{fontSize:13,color:"var(--text-2)"}}>📸 Adicionar foto</p>
            </div>
          )}
        </label>
        {form.foto&&<button onClick={()=>set("foto",null)} style={{fontSize:11,color:"var(--red-t)",background:"transparent",border:"none",cursor:"pointer",marginTop:4,fontWeight:600,textAlign:"left"}}>Remover foto</button>}
      </div>

      {/* Mapa */}
      <div className="form-group">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
          <label style={{marginBottom:0}}>Localização no mapa</label>
          <button className="btn-toggle-mapa" onClick={()=>setMapaAberto(!mapaAberto)}>
            {mapaAberto?"Fechar ▲":"Abrir mapa ▼"}
          </button>
        </div>
        {temLoc&&(
          <div className="coord-info" style={{marginBottom:8}}>
            <span>{form.geometria?`✅ ${form.geometria.tipo==="poligono"?"Polígono":"Linha"} (${pontosDesenho.length} pontos)`:"✅ Ponto marcado"}</span>
            <button className="btn-limpar-coord" onClick={limparEditar}>Remover</button>
          </div>
        )}
        {mapaAberto&&(
          <>
            <div className="draw-toolbar">
              <span style={{fontSize:10,fontWeight:700,color:"var(--text-3)",textTransform:"uppercase"}}>Modo:</span>
              {[{id:"ponto",icon:"📍",label:"Ponto"},{id:"poligono",icon:"🔷",label:"Polígono"},{id:"linha",icon:"📏",label:"Linha"}].map(m=>(
                <button key={m.id} className={`draw-btn ${modoDesenho===m.id?"ativo":""}`}
                  onClick={()=>{setModoDesenho(m.id);limparEditar();}}>
                  {m.icon} {m.label}
                </button>
              ))}
            </div>
            <div style={{height:280,borderRadius:9,overflow:"hidden",border:"1px solid var(--border-med)",marginTop:6}}>
              <MapContainer center={coordsMapa||[-23.9608,-46.3336]} zoom={coordsMapa?16:13} style={{height:"100%",width:"100%"}}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap"/>
                {coordsMapa&&<MapaFlyTo coords={coordsMapa}/>}
                {modoDesenho==="ponto"&&<MapClicker onMark={handleMapClickEditar}/>}
                {(modoDesenho==="poligono"||modoDesenho==="linha")&&<PolyDrawer modo={modoDesenho} onAddPonto={handlePolyClickEditar}/>}
                {modoDesenho==="ponto"&&form.latitude&&form.longitude&&(
                  <CircleMarker center={[Number(form.latitude),Number(form.longitude)]} radius={12} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:.85,weight:3}}/>
                )}
                {pontosDesenho.length>1&&modoDesenho==="poligono"&&(
                  <Polygon positions={pontosDesenho} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:.2,weight:2}}/>
                )}
                {pontosDesenho.length>1&&modoDesenho==="linha"&&(
                  <Polyline positions={pontosDesenho} pathOptions={{color:"#1C7A2C",weight:3}}/>
                )}
              </MapContainer>
            </div>
            <p style={{fontSize:11,color:"var(--text-3)",marginTop:4,textAlign:"center"}}>
              {modoDesenho==="ponto"?"Clique no mapa para marcar o local":
               modoDesenho==="poligono"?"Clique para adicionar vértices":
               "Clique para traçar a linha"}
            </p>
          </>
        )}
      </div>

      <div className="modal-acoes">
        <button className="btn-cancelar" onClick={onCancelar}>Cancelar</button>
        <button className="btn-salvar" onClick={handleSubmit} disabled={salvando}
          style={{minWidth:140,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
          {salvando?<><Loader2 size={13} style={{animation:"spin 1s linear infinite"}}/> Salvando...</>:"Salvar alterações"}
        </button>
      </div>
    </div>
  );
}

// ── FORM EDITAR TELA COMPLETA ────────────────────────────────────────────────
function FormEditarTela({registro,onSalvar,onCancelar,tema}){
  const bairrosIniciais=registro.bairro?.split("/").map(b=>b.trim()).filter(b=>BAIRROS.includes(b))||[];
  let geoInicial=null;let pontosIniciais=[];
  try{
    if(registro.geometria){
      geoInicial=typeof registro.geometria==="string"?JSON.parse(registro.geometria):registro.geometria;
      pontosIniciais=geoInicial?.pontos||[];
    }
  }catch(e){}
  const [form,setForm]=useState({
    local:registro.local||"",
    bairros:bairrosIniciais.length>0?bairrosIniciais:[registro.bairro].filter(Boolean),
    metragem:registro.metragem||"",
    data:registro.data||"",
    status:registro.status||"",
    altura:registro.altura||"",
    diasCorte:registro.dias_corte||"",
    obs:registro.obs||"",
    foto:registro.foto||null,
    latitude:registro.latitude||null,
    longitude:registro.longitude||null,
    geometria:geoInicial,
  });
  const [salvando,setSalvando]=useState(false);
  const [erro,setErro]=useState("");
  const [mapaAberto,setMapaAberto]=useState(!!(registro.latitude||geoInicial));
  const [modoDesenho,setModoDesenho]=useState(geoInicial?.tipo||"ponto");
  const [pontosDesenho,setPontosDesenho]=useState(pontosIniciais);
  const [coordsMapa,setCoordsMapa]=useState(
    registro.latitude&&registro.longitude?[Number(registro.latitude),Number(registro.longitude)]:null
  );
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));

  const handleFoto=async(e)=>{
    const file=e.target.files[0];if(!file) return;
    const ext=file.name.split(".").pop();
    const nomeArq=`foto_${Date.now()}.${ext}`;
    const{data:uploadData,error:uploadError}=await supabase.storage
      .from("fotos-gramas").upload(nomeArq,file,{cacheControl:"3600",upsert:false});
    if(!uploadError&&uploadData){
      const{data:{publicUrl}}=supabase.storage.from("fotos-gramas").getPublicUrl(nomeArq);
      set("foto",publicUrl);
    }else{
      const reader=new FileReader();
      reader.onload=ev=>set("foto",ev.target.result);
      reader.readAsDataURL(file);
    }
  };
  const handleMapClick=(lat,lng)=>{
    if(modoDesenho==="ponto"){set("latitude",lat);set("longitude",lng);setCoordsMapa([lat,lng]);set("geometria",null);setPontosDesenho([]);}
  };
  const handlePolyClick=(ponto)=>{
    const novos=[...pontosDesenho,ponto];setPontosDesenho(novos);
    set("geometria",{tipo:modoDesenho,pontos:novos});
    set("latitude",novos[0][0]);set("longitude",novos[0][1]);
  };
  const limpar=()=>{setPontosDesenho([]);set("geometria",null);set("latitude",null);set("longitude",null);setCoordsMapa(null);};
  const handleSubmit=async()=>{
    if(!form.local){setErro("Informe o local.");return;}
    if(form.bairros.length===0){setErro("Selecione ao menos um bairro.");return;}
    if(!form.status){setErro("Selecione a classificação.");return;}
    setErro("");setSalvando(true);
    await onSalvar({...form,bairro:form.bairros.join(" / ")});
    setSalvando(false);
  };
  const temLoc=form.latitude||form.geometria;
  const isDark=tema!=="claro";
  return(
    <div className="vistoria-completa">
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
        <button className="btn-voltar-detalhe" onClick={onCancelar}><ArrowLeft size={14}/> Voltar</button>
      </div>
      <div className="card vistoria-header">
        <h2 style={{fontSize:17,fontWeight:800,marginBottom:4,color:"var(--text)"}}>Editar vistoria</h2>
        <p style={{fontSize:13,color:"var(--text-2)"}}>{registro.local}</p>
      </div>
      {erro&&<div className="msg-erro">{erro}</div>}
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Localização</h3>
        <div className="form-group" style={{marginBottom:14}}>
          <label>Local / Endereço *</label>
          <input value={form.local} onChange={e=>set("local",e.target.value)} placeholder="Nome ou endereço"/>
        </div>
        <div className="form-grid-mobile" style={{marginBottom:14}}>
          <div className="form-group"><label>Metragem (m²)</label><input type="number" value={form.metragem} onChange={e=>set("metragem",e.target.value)}/></div>
          <div className="form-group"><label>Data da vistoria</label><input type="date" value={form.data} onChange={e=>set("data",e.target.value)}/></div>
          <div className="form-group"><label>Altura estimada</label><input value={form.altura} onChange={e=>set("altura",e.target.value)} placeholder="Ex: 25 cm"/></div>
        </div>
        <div className="form-group" style={{marginBottom:14}}>
          <label>Bairros *</label>
          <BairrosSelect value={form.bairros} onChange={v=>set("bairros",v)}/>
        </div>
        <div className="mapa-marcar-wrapper">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,flexWrap:"wrap",gap:8}}>
            <div>
              <p style={{fontSize:13,fontWeight:700,color:"var(--text)",marginBottom:2}}>Localização no mapa <span style={{fontSize:11,fontWeight:500,color:"var(--text-3)"}}>(opcional)</span></p>
              <p style={{fontSize:11,color:"var(--text-3)"}}>{temLoc?"Local marcado — clique para ajustar":"Marque o local no mapa"}</p>
            </div>
            <button className="btn-toggle-mapa" onClick={()=>setMapaAberto(!mapaAberto)}>
              {mapaAberto?"Fechar mapa ▲":"Abrir mapa ▼"}
            </button>
          </div>
          {temLoc&&(
            <div className="coord-info">
              <span>{form.geometria?`✅ ${form.geometria.tipo==="poligono"?"Polígono":"Linha"} com ${pontosDesenho.length} pontos`:"✅ Ponto marcado"}</span>
              <button className="btn-limpar-coord" onClick={limpar}>Remover</button>
            </div>
          )}
          {mapaAberto&&(
            <>
              <div className="draw-toolbar">
                <span style={{fontSize:10,fontWeight:800,color:"var(--text-3)",textTransform:"uppercase",letterSpacing:".06em"}}>Modo:</span>
                {[{id:"ponto",icon:"📍",label:"Ponto"},{id:"poligono",icon:"🔷",label:"Polígono"},{id:"linha",icon:"📏",label:"Linha"}].map(m=>(
                  <button key={m.id} className={`draw-btn ${modoDesenho===m.id?"ativo":""}`} onClick={()=>{setModoDesenho(m.id);limpar();}}>
                    {m.icon} {m.label}
                  </button>
                ))}
                {pontosDesenho.length>0&&<span style={{fontSize:11,color:"var(--text-3)",marginLeft:4}}>{pontosDesenho.length} ponto(s)</span>}
              </div>
              <div className="mapa-marcar">
                <MapContainer center={coordsMapa||[-23.9608,-46.3336]} zoom={coordsMapa?16:13} style={{height:"100%",width:"100%"}}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap"/>
                  {coordsMapa&&<MapaFlyTo coords={coordsMapa}/>}
                  {modoDesenho==="ponto"&&<MapClicker onMark={handleMapClick}/>}
                  {(modoDesenho==="poligono"||modoDesenho==="linha")&&<PolyDrawer modo={modoDesenho} onAddPonto={handlePolyClick}/>}
                  {modoDesenho==="ponto"&&form.latitude&&form.longitude&&(
                    <CircleMarker center={[Number(form.latitude),Number(form.longitude)]} radius={12} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:.85,weight:3}}/>
                  )}
                  {(modoDesenho==="poligono"||modoDesenho==="linha")&&pontosDesenho.length>0&&(
                    <>
                      {pontosDesenho.map((p,i)=><CircleMarker key={i} center={p} radius={6} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:1,weight:2}}/>)}
                      {pontosDesenho.length>1&&modoDesenho==="poligono"&&<Polygon positions={pontosDesenho} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:.2,weight:2,dashArray:"6"}}/>}
                      {pontosDesenho.length>1&&modoDesenho==="linha"&&<Polyline positions={pontosDesenho} pathOptions={{color:"#1C7A2C",weight:3,dashArray:"8"}}/>}
                    </>
                  )}
                </MapContainer>
              </div>
              <p className="mapa-instrucao">
                {modoDesenho==="ponto"&&"Clique no mapa para marcar o local exato"}
                {modoDesenho==="poligono"&&"Clique para adicionar vértices do polígono"}
                {modoDesenho==="linha"&&"Clique para traçar uma linha"}
              </p>
            </>
          )}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Foto</h3>
        <div className="upload-area">
          <label className="upload-label">
            <input type="file" accept="image/*" onChange={handleFoto} style={{display:"none"}}/>
            {!form.foto?(
              <div className="upload-placeholder">
                <div className="upload-icon">📸</div>
                <p style={{fontSize:14,fontWeight:700,marginBottom:4,color:"var(--text)"}}>Clique para enviar foto</p>
                <p style={{fontSize:12,color:"var(--text-3)"}}>JPG, PNG até 10MB</p>
              </div>
            ):(
              <div className="upload-preview">
                <img src={form.foto} alt="preview"/>
                <div className="upload-trocar">🔄 Clique para trocar a foto</div>
              </div>
            )}
          </label>
          {form.foto&&<button onClick={()=>set("foto",null)} style={{fontSize:12,color:"var(--red-t)",background:"transparent",border:"none",cursor:"pointer",marginTop:6,fontWeight:600}}>Remover foto</button>}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Classificação da Grama</h3>
        <div className="status-btns">
          {Object.entries(STATUS).map(([key,cfg])=>(
            <button key={key} type="button"
              className={`status-btn ${form.status===key?"selecionado":""}`}
              style={form.status===key?{background:cfg.bgDark,borderColor:cfg.cor,color:cfg.txtDark,border:`1px solid ${cfg.cor}`}:{}}
              onClick={()=>{set("status",key);set("diasCorte",cfg.dias);}}>
              <span style={{marginBottom:6,display:"flex",justifyContent:"center"}}><StatusDot statusKey={key} size={18}/></span>
              <strong>{cfg.label}</strong>
              <span style={{display:"block",fontSize:10,opacity:.6,marginTop:2}}>{cfg.dias}d p/ corte</span>
            </button>
          ))}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Detalhes adicionais</h3>
        <div className="form-grid">
          <div className="form-group full"><label>Dias até o próximo corte</label><input type="number" value={form.diasCorte} onChange={e=>set("diasCorte",e.target.value)}/></div>
          <div className="form-group full"><label>Observações</label><textarea value={form.obs} onChange={e=>set("obs",e.target.value)}/></div>
        </div>
      </div>
      <div className="vistoria-acoes">
        <button className="btn-voltar" onClick={onCancelar}>Cancelar</button>
        <button className="btn-salvar" onClick={handleSubmit} disabled={salvando}
          style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>
          {salvando?<><Loader2 size={14} style={{animation:"spin 1s linear infinite"}}/> Salvando...</>:"Salvar alterações"}
        </button>
      </div>
    </div>
  );
}

// ── DETALHE ───────────────────────────────────────────────────────────────────
function Detalhe({registro:r,voltar,registrarCorte,atualizar,tema}){
  const [editandoInline,setEditandoInline]=useState(false);
  const [registrando,setRegistrando]=useState(false);
  // Editar: abre FormEditarTela em tela cheia (mesma experiência do formulário novo)
  if(editandoInline) return(
    <FormEditarTela
      registro={r}
      onSalvar={async(form)=>{
        const ok=await atualizar(r.id,form);
        if(ok){setEditandoInline(false);voltar();}
      }}
      onCancelar={()=>setEditandoInline(false)}
      tema={tema}
    />
  );
  const status=statusEfetivo(r);
  const cfg=STATUS[status]||STATUS.baixa;
  const isDark=tema!=="claro";
  const cores=statusCores(status,isDark);
  const corte=new Date(r.data);corte.setDate(corte.getDate()+(r.dias_corte||0));
  const diff=Math.ceil((corte-new Date())/86400000);
  const diasDesde=Math.ceil((new Date()-new Date(r.data+"T12:00:00"))/86400000);
  const cresc=r.crescimento_estimado_cm!=null?Number(r.crescimento_estimado_cm).toFixed(1):(diasDesde/7*cfg.cresc*10).toFixed(1);
  const pct=Math.min(100,diasDesde/30*100);
  const handleCorte=async()=>{setRegistrando(true);await registrarCorte(r);setRegistrando(false);voltar();};
  return(
    <div>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <button className="btn-voltar-detalhe" onClick={voltar}><ArrowLeft size={14}/> Voltar</button>
        <button className="btn-voltar-detalhe" onClick={()=>setEditandoInline(true)}
          style={{background:"var(--green-5)",color:"#fff",border:"none"}}>
          ✏️ Editar
        </button>
      </div>
      <div className="card" style={{marginTop:12}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16,flexWrap:"wrap",gap:12}}>
          <div>
            <h2 style={{fontSize:21,fontWeight:800,marginBottom:4,color:"var(--text)"}}>{r.local}</h2>
            <p style={{fontSize:13,color:"var(--text-2)"}}>📍 {r.bairro}{r.metragem?` · ${r.metragem}m²`:""}</p>
          </div>
          <span className="badge" style={{background:cores.bg,color:cores.texto,fontSize:13,padding:"7px 16px",border:`1px solid ${cfg.cor}40`}}><><StatusDot statusKey={status}/> {cfg.label}</></span>
        </div>
        {r.foto&&(
          <div style={{background:"var(--bg-soft)",borderRadius:10,border:"1px solid var(--border)",marginBottom:16,overflow:"hidden"}}>
            <img src={r.foto} alt={r.local} style={{width:"100%",maxHeight:300,objectFit:"contain",display:"block",padding:8}}/>
          </div>
        )}
        <div className="detalhe-grid">
          <div className="detalhe-item"><span className="detalhe-label">📅 Data da vistoria</span><span className="detalhe-val">{new Date(r.data+"T12:00:00").toLocaleDateString("pt-BR")}</span></div>
          <div className="detalhe-item"><span className="detalhe-label">⏱️ Dias desde vistoria</span><span className="detalhe-val">{diasDesde} dias</span></div>
          <div className="detalhe-item"><span className="detalhe-label">📏 Altura registrada</span><span className="detalhe-val">{r.altura||"Não informada"}</span></div>
          <div className="detalhe-item"><span className="detalhe-label" style={{display:"flex",alignItems:"center",gap:4}}><Scissors size={10}/> Próximo corte</span>
            <span className="detalhe-val" style={{color:diff<=0?"var(--red-t)":diff<=3?"var(--orange-t)":"inherit"}}>
              {diff<=0?"⚠️ Atrasado!":diff<=3?`🚨 Em ${diff} dias`:`✅ Em ${diff} dias`}
            </span>
          </div>
          {r.empresa&&<div className="detalhe-item full"><span className="detalhe-label">🏢 Empresa responsável</span><span className="detalhe-val">{r.empresa}</span></div>}
          {r.obs&&<div className="detalhe-item full"><span className="detalhe-label">📝 Observações</span><span className="detalhe-val">{r.obs}</span></div>}
        </div>
        <div className="crescimento-box">
          <h4>🌱 Estimativa de crescimento</h4>
          <p>Em <strong>{diasDesde} dias</strong>, a grama cresceu aproximadamente <strong>{cresc}cm</strong>.</p>
          <div style={{marginTop:10}}>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"var(--text-3)",marginBottom:4,fontWeight:600}}>
              <span>Crescimento estimado</span><span>{pct.toFixed(0)}% do ciclo</span>
            </div>
            <div style={{height:8,background:"var(--border)",borderRadius:99,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${pct}%`,background:cfg.cor,borderRadius:99,transition:"width .6s"}}/>
            </div>
          </div>
        </div>
        {status!=="cortada"&&(
          <button className="btn-renovar" onClick={handleCorte} disabled={registrando}
            style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>
            {registrando?<><Loader2 size={14} style={{animation:"spin 1s linear infinite"}}/> Registrando...</>:<><Scissors size={14}/> Registrar corte</>}
          </button>
        )}
        {status==="cortada"&&<div className="info-cortada">✅ Área cortada recentemente. Em breve passará para "Grama curta".</div>}
        <button onClick={()=>gerarPDFIndividual(r)}
          style={{width:"100%",marginTop:10,padding:"11px",background:"transparent",border:"1px solid var(--border-med)",borderRadius:9,fontSize:13,fontWeight:600,cursor:"pointer",color:"var(--text-2)",display:"flex",alignItems:"center",justifyContent:"center",gap:7,transition:"all .15s"}}
          onMouseOver={e=>{e.currentTarget.style.background="var(--bg-hover)";e.currentTarget.style.color="var(--text)"}}
          onMouseOut={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="var(--text-2)"}}>
          <FileText size={14}/> Exportar relatório PDF
        </button>
      </div>
    </div>
  );
}

// ── VISTORIA ─────────────────────────────────────────────────────────────────
function Vistoria({salvar,voltar}){
  const [form,setForm]=useState({
    local:"",bairros:[],metragem:"",
    data:new Date().toISOString().split("T")[0],
    status:"",altura:"",diasCorte:"",obs:"",foto:null,empresa:"",
    latitude:null,longitude:null,geometria:null,
  });
  const [erro,setErro]=useState("");
  const [salvando,setSalvando]=useState(false);
  const [analisando,setAnalisando]=useState(false);
  const [resIA,setResIA]=useState(null);
  const [mapaAberto,setMapaAberto]=useState(false);
  const [modoDesenho,setModoDesenho]=useState("ponto");
  const [pontosDesenho,setPontosDesenho]=useState([]);
  const [coordsMapa,setCoordsMapa]=useState(null);
  const set=(k,v)=>setForm(f=>({...f,[k]:v}));
  const handleSelectEndereco=(info)=>{
    set("latitude",info.lat);set("longitude",info.lng);
    setCoordsMapa([info.lat,info.lng]);setMapaAberto(true);
    if(info.bairro&&form.bairros.length===0){
      const b=BAIRROS.find(b=>b.toLowerCase()===info.bairro.toLowerCase());
      if(b) set("bairros",[b]);
    }
    setPontosDesenho([]);set("geometria",null);
  };
  const handleFoto=async(e)=>{
    const file=e.target.files[0];if(!file) return;
    // Upload para Supabase Storage
    const ext=file.name.split(".").pop();
    const nomeArq=`foto_${Date.now()}.${ext}`;
    const{data:uploadData,error:uploadError}=await supabase.storage
      .from("fotos-gramas")
      .upload(nomeArq,file,{cacheControl:"3600",upsert:false});
    if(!uploadError&&uploadData){
      const{data:{publicUrl}}=supabase.storage.from("fotos-gramas").getPublicUrl(nomeArq);
      set("foto",publicUrl);
    } else {
      // fallback base64 se storage falhar
      const reader=new FileReader();
      reader.onload=ev=>set("foto",ev.target.result);
      reader.readAsDataURL(file);
    }
    setAnalisando(true);setResIA(null);
    try{
      const tmImage=await import('@teachablemachine/image');
      const URL_M="https://teachablemachine.withgoogle.com/models/OqjPHgl8hh/";
      const model=await tmImage.load(URL_M+"model.json",URL_M+"metadata.json");
      const img=document.createElement("img");
      img.crossOrigin="anonymous";img.src=URL.createObjectURL(file);
      await new Promise((r,j)=>{img.onload=r;img.onerror=j;});
      const preds=await model.predict(img);
      const m=preds.reduce((a,b)=>a.probability>b.probability?a:b);
      const mapa={"Grama Alta":"alta","Grama Media":"media","Grama Média":"media","Grama Baixa":"baixa"};
      const st=mapa[m.className]||"media";
      setResIA({classe:m.className,conf:Math.round(m.probability*100),status:st,todas:preds});
      set("status",st);set("diasCorte",STATUS[st]?.dias||10);
    }catch(err){setResIA({erro:"Não foi possível analisar."});}
    setAnalisando(false);
  };
  const handleMapClick=(lat,lng)=>{
    if(modoDesenho==="ponto"){set("latitude",lat);set("longitude",lng);setCoordsMapa([lat,lng]);set("geometria",null);setPontosDesenho([]);}
  };
  const handlePolyClick=(ponto)=>{
    const novos=[...pontosDesenho,ponto];
    setPontosDesenho(novos);
    set("geometria",{tipo:modoDesenho,pontos:novos});
    set("latitude",novos[0][0]);set("longitude",novos[0][1]);
  };
  const limparDesenho=()=>{setPontosDesenho([]);set("geometria",null);set("latitude",null);set("longitude",null);setCoordsMapa(null);};
  const handleSubmit=async()=>{
    if(!form.local){setErro("Informe o local.");return;}
    if(form.bairros.length===0){setErro("Selecione ao menos um bairro.");return;}
    if(!form.status){setErro("Selecione a classificação.");return;}
    setErro("");setSalvando(true);
    const ok=await salvar(form);setSalvando(false);
    if(ok) setTimeout(()=>voltar(),500);
    else setErro("Erro ao salvar.");
  };
  const temLoc=form.latitude||form.geometria;
  return(
    <div className="vistoria-completa">
      <div className="card vistoria-header">
        <h2 style={{fontSize:17,fontWeight:800,marginBottom:4,color:"var(--text)"}}>Registrar nova vistoria</h2>
        <p style={{fontSize:13,color:"var(--text-2)"}}>Preencha os dados e envie uma foto para classificação automática por IA</p>
      </div>
      {erro&&<div className="msg-erro">{erro}</div>}
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Localização</h3>
        <div className="form-group" style={{marginBottom:14}}>
          <label>Endereço / Local *</label>
          <BuscaEndereco value={form.local} onChange={v=>set("local",v)} onSelect={handleSelectEndereco}/>
          <span className="form-hint">Sugestões aparecem automaticamente enquanto você digita</span>
        </div>
        <div className="form-grid-mobile" style={{marginBottom:14}}>
          <div className="form-group"><label>Metragem (m²)</label><input type="number" placeholder="Ex: 150" value={form.metragem} onChange={e=>set("metragem",e.target.value)}/></div>
          <div className="form-group"><label>Data da vistoria</label><input type="date" value={form.data} onChange={e=>set("data",e.target.value)}/></div>
          <div className="form-group"><label>Altura estimada</label><input placeholder="Ex: 25 cm" value={form.altura} onChange={e=>set("altura",e.target.value)}/></div>
        </div>
        <div className="form-group" style={{marginBottom:14}}>
          <label>Bairros * ({form.bairros.length} selecionado{form.bairros.length!==1?"s":""})</label>
          <BairrosSelect value={form.bairros} onChange={v=>set("bairros",v)}/>
          <span className="form-hint">Pode selecionar mais de um caso o local cubra bairros diferentes</span>
        </div>
        <div className="mapa-marcar-wrapper">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,flexWrap:"wrap",gap:8}}>
            <div>
              <p style={{fontSize:13,fontWeight:700,color:"var(--text)",marginBottom:2}}>Localização no mapa <span style={{fontSize:11,fontWeight:500,color:"var(--text-3)"}}>(opcional)</span></p>
              <p style={{fontSize:11,color:"var(--text-3)"}}>{temLoc?"Local marcado — clique no mapa para ajustar":"Ao buscar o endereço o mapa marca automaticamente."}</p>
            </div>
            <button className="btn-toggle-mapa" onClick={()=>setMapaAberto(!mapaAberto)}>
              {mapaAberto?"Fechar mapa ▲":"Abrir mapa ▼"}
            </button>
          </div>
          {temLoc&&(
            <div className="coord-info">
              <span>{form.geometria?`✅ ${form.geometria.tipo==="poligono"?"Polígono":"Linha"} com ${pontosDesenho.length} pontos`:`✅ Ponto marcado`}</span>
              <button className="btn-limpar-coord" onClick={limparDesenho}>Remover</button>
            </div>
          )}
          {mapaAberto&&(
            <>
              <div className="draw-toolbar">
                <span style={{fontSize:10,fontWeight:800,color:"var(--text-3)",textTransform:"uppercase",letterSpacing:".06em"}}>Modo:</span>
                {[{id:"ponto",icon:"📍",label:"Ponto"},{id:"poligono",icon:"🔷",label:"Polígono"},{id:"linha",icon:"📏",label:"Linha"}].map(m=>(
                  <button key={m.id} className={`draw-btn ${modoDesenho===m.id?"ativo":""}`} onClick={()=>{setModoDesenho(m.id);limparDesenho();}}>
                    {m.icon} {m.label}
                  </button>
                ))}
                {pontosDesenho.length>0&&<span style={{fontSize:11,color:"var(--text-3)",fontWeight:600,marginLeft:4}}>{pontosDesenho.length} ponto(s)</span>}
              </div>
              <div className="mapa-marcar">
                <MapContainer center={coordsMapa||[-23.9608,-46.3336]} zoom={coordsMapa?17:13} style={{height:"100%",width:"100%"}}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap'/>
                  {coordsMapa&&<MapaFlyTo coords={coordsMapa}/>}
                  {modoDesenho==="ponto"&&<MapClicker onMark={handleMapClick}/>}
                  {(modoDesenho==="poligono"||modoDesenho==="linha")&&<PolyDrawer modo={modoDesenho} onAddPonto={handlePolyClick}/>}
                  {modoDesenho==="ponto"&&form.latitude&&form.longitude&&(
                    <CircleMarker center={[form.latitude,form.longitude]} radius={12} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:.85,weight:3}}/>
                  )}
                  {(modoDesenho==="poligono"||modoDesenho==="linha")&&pontosDesenho.length>0&&(
                    <>
                      {pontosDesenho.map((p,i)=><CircleMarker key={i} center={p} radius={6} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:1,weight:2}}/>)}
                      {pontosDesenho.length>1&&modoDesenho==="poligono"&&<Polygon positions={pontosDesenho} pathOptions={{color:"#1C7A2C",fillColor:"#2A9E40",fillOpacity:.2,weight:2,dashArray:"6"}}/>}
                      {pontosDesenho.length>1&&modoDesenho==="linha"&&<Polyline positions={pontosDesenho} pathOptions={{color:"#1C7A2C",weight:3,dashArray:"8"}}/>}
                    </>
                  )}
                </MapContainer>
              </div>
              <p className="mapa-instrucao">
                {modoDesenho==="ponto"&&"Clique no mapa para marcar o local exato"}
                {modoDesenho==="poligono"&&"Clique para adicionar vértices do polígono"}
                {modoDesenho==="linha"&&"Clique para traçar uma linha"}
              </p>
            </>
          )}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Foto + Análise por IA</h3>
        <div className="upload-area">
          <label className="upload-label">
            <input type="file" accept="image/*" onChange={handleFoto} style={{display:"none"}}/>
            {!form.foto?(
              <div className="upload-placeholder">
                <div className="upload-icon">📸</div>
                <p style={{fontSize:14,fontWeight:700,marginBottom:4,color:"var(--text)"}}>Clique para enviar foto</p>
                <p style={{fontSize:12,color:"var(--text-3)"}}>JPG, PNG até 10MB</p>
              </div>
            ):(
              <div className="upload-preview">
                <img src={form.foto} alt="preview"/>
                <div className="upload-trocar">🔄 Clique para trocar a foto</div>
              </div>
            )}
          </label>
        </div>
        {analisando&&<div className="ia-loading"><Loader2 size={14} style={{animation:"spin 1s linear infinite",flexShrink:0}}/> Analisando com IA...</div>}
        {resIA&&!resIA.erro&&(
          <div className="ia-resultado">
            <div className="ia-resultado-header">
              <span style={{fontSize:20}}>🤖</span>
              <div>
                <p style={{fontWeight:800,color:"var(--green-3)",fontSize:14}}>{resIA.classe}</p>
                <p style={{fontSize:11,color:"var(--text-3)"}}>{resIA.conf}% de confiança</p>
              </div>
            </div>
            {resIA.todas.map(p=>(
              <div key={p.className} style={{marginBottom:6}}>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:2,fontWeight:600}}>
                  <span style={{color:"var(--text-2)"}}>{p.className}</span>
                  <span style={{color:"var(--text)"}}>{Math.round(p.probability*100)}%</span>
                </div>
                <div style={{height:4,background:"var(--border)",borderRadius:99,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${Math.round(p.probability*100)}%`,background:"var(--green-4)",borderRadius:99}}/>
                </div>
              </div>
            ))}
          </div>
        )}
        {resIA?.erro&&<div className="ia-erro">⚠️ {resIA.erro}</div>}
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Classificação da Grama</h3>
        <div className="status-btns">
          {Object.entries(STATUS).map(([key,cfg])=>(
            <button key={key} type="button"
              className={`status-btn ${form.status===key?"selecionado":""}`}
              style={form.status===key?{background:cfg.bgDark,borderColor:cfg.cor,color:cfg.txtDark,border:`1px solid ${cfg.cor}`}:{}}
              onClick={()=>{set("status",key);set("diasCorte",cfg.dias);}}>
              <span style={{marginBottom:6,display:"flex",justifyContent:"center"}}><StatusDot statusKey={key} size={18}/></span>
              <strong>{cfg.label}</strong>
              <span style={{display:"block",fontSize:10,opacity:.6,marginTop:2}}>{cfg.dias}d p/ corte</span>
            </button>
          ))}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Detalhes adicionais</h3>
        <div className="form-grid">
          <div className="form-group full"><label>Dias até o próximo corte</label><input type="number" placeholder="Ex: 7" value={form.diasCorte} onChange={e=>set("diasCorte",e.target.value)}/></div>
          <div className="form-group full"><label>Empresa responsável <span style={{fontWeight:400,textTransform:"none",fontSize:10}}>(opcional)</span></label><input placeholder="Nome da empresa ou contratada..." value={form.empresa||""} onChange={e=>set("empresa",e.target.value)}/></div>
          <div className="form-group full"><label>Observações</label><textarea placeholder="Anote qualquer observação relevante..." value={form.obs} onChange={e=>set("obs",e.target.value)}/></div>
        </div>
      </div>
      <div className="vistoria-acoes">
        <button className="btn-voltar" onClick={voltar}>Cancelar</button>
        <button className="btn-salvar" onClick={handleSubmit} disabled={salvando}
          style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>
          {salvando?<><Loader2 size={14} style={{animation:"spin 1s linear infinite"}}/> Salvando...</>:"Salvar vistoria"}
        </button>
      </div>
    </div>
  );
}

// ── HISTÓRICO ─────────────────────────────────────────────────────────────────
function Historico({registros,irParaLocal,tema}){
  const [filtro,setFiltro]=useState("");
  const [filtroB,setFiltroB]=useState("");
  const [filtroNomeH,setFiltroNomeH]=useState("");
  const lista=registros
    .filter(r=>!filtro||statusEfetivo(r)===filtro)
    .filter(r=>!filtroB||r.bairro.toLowerCase().includes(filtroB.toLowerCase()))
    .filter(r=>!filtroNomeH||r.local.toLowerCase().includes(filtroNomeH.toLowerCase()));
  return(
    <div className="card">
      <div className="card-header" style={{marginBottom:16,flexWrap:"wrap",gap:10}}>
        <h3 className="card-title" style={{marginBottom:0}}>Todas as vistorias ({lista.length})</h3>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",flex:1,minWidth:280}}>
          <select value={filtro} onChange={e=>setFiltro(e.target.value)}
            style={{flex:1,padding:"8px 12px",borderRadius:8,border:"1px solid var(--border-med)",fontSize:13,background:"var(--bg-soft)",color:"var(--text)",minWidth:150}}>
            <option value="">Todos os status</option>
            {Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
          <div style={{flex:1,minWidth:150}}>
            <BairroBusca value={filtroB} onChange={setFiltroB} placeholder="Buscar bairro..."/>
          </div>
          {filtroB&&<button onClick={()=>setFiltroB("")} style={{background:"transparent",border:"none",cursor:"pointer",color:"var(--text-3)",display:"flex",alignItems:"center"}}><X size={14}/></button>}
          <div style={{flex:1,minWidth:150}}>
            <div className="busca-endereco-input-wrap">
              <input className="busca-endereco-input" value={filtroNomeH} onChange={e=>setFiltroNomeH(e.target.value)} placeholder="Buscar por nome..." style={{padding:"9px 13px"}}/>
            </div>
          </div>
          {filtroNomeH&&<button onClick={()=>setFiltroNomeH("")} style={{background:"transparent",border:"none",cursor:"pointer",color:"var(--text-3)",display:"flex",alignItems:"center"}}><X size={14}/></button>}
        </div>
      </div>
      {lista.length===0?<p className="vazio">Nenhuma vistoria.</p>:<ListaVistorias registros={lista} onClick={r=>irParaLocal(r)} tema={tema}/>}
    </div>
  );
}

// ── NOTIFICAÇÕES — recebe lidas/setLidas do App (estado compartilhado) ────────
function Notificacoes({notificacoes,irParaLocal,lidas,setLidas,tema}){
  const isDark=tema!=="claro";
  const visiveis=notificacoes.filter((_,i)=>!lidas.includes(i));

  if(visiveis.length===0) return(
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <h3 className="card-title" style={{marginBottom:0}}>Notificações</h3>
        {lidas.length>0&&<button onClick={()=>setLidas([])} style={{fontSize:12,color:"var(--green-3)",background:"transparent",border:"none",cursor:"pointer",fontWeight:600}}>Restaurar todas</button>}
      </div>
      <p className="vazio">🎉 Nenhuma notificação pendente.</p>
    </div>
  );

  // ✅ cores adaptadas ao tema
  const coresNotif=(tipo)=>{
    const map={
      critico:{bgD:"#2A0A0A",bgL:"#FEE2E2",bordaD:"#E5393560",bordaL:"rgba(220,38,38,.3)",txtD:"#FF6B6B",txtL:"#991B1B"},
      atrasado:{bgD:"#2A1500",bgL:"#FFEDD5",bordaD:"#F57C0060",bordaL:"rgba(234,88,12,.3)",txtD:"#FFB74D",txtL:"#9A3412"},
      urgente:{bgD:"#2A1E00",bgL:"#FEF3C7",bordaD:"#F9A82560",bordaL:"rgba(217,119,6,.3)",txtD:"#FFD54F",txtL:"#92400E"},
      atencao:{bgD:"#2A1E00",bgL:"#FEF3C7",bordaD:"#F9A82560",bordaL:"rgba(217,119,6,.3)",txtD:"#FFD54F",txtL:"#92400E"},
      novo:{bgD:"#0A1E0C",bgL:"#DCFCE7",bordaD:"#2A9E4060",bordaL:"rgba(22,163,74,.3)",txtD:"#81C784",txtL:"#14532D"},
      ok:{bgD:"#0A1E0C",bgL:"#DCFCE7",bordaD:"#2A9E4060",bordaL:"rgba(22,163,74,.3)",txtD:"#81C784",txtL:"#14532D"},
    };
    const c=map[tipo]||map.ok;
    return{bg:isDark?c.bgD:c.bgL,borda:isDark?c.bordaD:c.bordaL,texto:isDark?c.txtD:c.txtL};
  };

  const grupos={
    "⚡ Ação imediata":visiveis.filter(n=>["critico","atrasado"].includes(n.tipo)),
    "⚠️ Atenção":visiveis.filter(n=>["urgente","atencao"].includes(n.tipo)),
    "✅ Recentes":visiveis.filter(n=>n.tipo==="novo"),
    "🌿 Tranquila":visiveis.filter(n=>n.tipo==="ok"),
  };

  return(
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",justifyContent:"flex-end"}}>
        <button onClick={()=>setLidas(notificacoes.map((_,i)=>i))}
          style={{padding:"8px 16px",background:"var(--bg-card)",border:"1px solid var(--border-med)",borderRadius:8,fontSize:12,fontWeight:700,cursor:"pointer",color:"var(--text-2)",display:"flex",alignItems:"center",gap:6}}>
          <X size={13}/> Limpar todas
        </button>
      </div>
      {Object.entries(grupos).map(([t,l])=>l.length===0?null:(
        <div key={t} className="card">
          <h3 className="card-title">{t} ({l.length})</h3>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {l.map((n,i)=>{
              const idx=notificacoes.indexOf(n);
              const c=coresNotif(n.tipo);
              const cfgS=STATUS[statusEfetivo(n.registro)];
              const coresS=statusCores(statusEfetivo(n.registro),isDark);
              return(
                <div key={i} style={{padding:"13px 16px",borderRadius:9,background:c.bg,border:`1px solid ${c.borda}`,borderLeft:`3px solid ${c.borda.replace("60","").replace("0.3)","1)")}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"flex-start"}}>
                    <div style={{flex:1,cursor:"pointer"}} onClick={()=>irParaLocal(n.registro)}>
                      <p style={{fontWeight:800,fontSize:13,color:c.texto,marginBottom:3}}>{n.titulo}</p>
                      <p style={{fontSize:12,color:"var(--text-2)",marginBottom:7}}>{n.msg}</p>
                      <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                        {[`📍 ${n.registro.local}`,`🗺️ ${n.registro.bairro}`,n.registro.metragem?`📐 ${n.registro.metragem}m²`:null].filter(Boolean).map((tag,j)=>(
                          <span key={j} style={{fontSize:10,background:isDark?"rgba(255,255,255,.06)":"rgba(0,0,0,.06)",padding:"2px 7px",borderRadius:99,border:`1px solid ${c.borda}`,color:c.texto,fontWeight:600}}>{tag}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:5,flexShrink:0}}>
                      {/* ✅ badge status com cores corretas por tema */}
                      <span className="badge" style={{background:coresS.bg,color:coresS.texto,border:`1px solid ${cfgS?.cor}40`}}><><StatusDot statusKey={statusEfetivo(n.registro)}/> {cfgS?.label}</></span>
                      <button onClick={()=>setLidas(p=>[...p,idx])}
                        style={{fontSize:10,color:c.texto,background:isDark?"rgba(255,255,255,.06)":"rgba(0,0,0,.06)",border:`1px solid ${c.borda}`,borderRadius:5,padding:"2px 7px",cursor:"pointer",fontWeight:600,display:"flex",alignItems:"center",gap:3}}>
                        <X size={9}/> Dispensar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── CONFIGURAÇÕES ─────────────────────────────────────────────────────────────
function Configuracoes({tema,setTema,sair}){
  return(
    <div style={{display:"flex",flexDirection:"column",gap:16,maxWidth:560}}>
      <div className="card">
        <h3 className="card-title">Perfil</h3>
        <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:20,padding:"14px 16px",background:"var(--bg-soft)",borderRadius:9,border:"1px solid var(--border)"}}>
          <div style={{width:52,height:52,borderRadius:"50%",background:"linear-gradient(135deg,var(--green-5),var(--green-7))",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:800,flexShrink:0}}>V</div>
          <div>
            <p style={{fontWeight:800,fontSize:15,color:"var(--text)"}}>Victor</p>
            <p style={{fontSize:12,color:"var(--text-3)"}}>Agente de campo · Santos SP</p>
          </div>
        </div>
        <div className="form-grid">
          <div className="form-group"><label>Nome</label><input defaultValue="Victor"/></div>
          <div className="form-group"><label>Cargo</label><input defaultValue="Agente de campo"/></div>
          <div className="form-group full"><label>Email</label><input placeholder="seu@email.com"/></div>
        </div>
        <button className="btn-salvar" style={{marginTop:14}}>Salvar alterações</button>
      </div>
      <div className="card">
        <h3 className="card-title">Aparência</h3>
        <div style={{display:"flex",gap:12}}>
          {["escuro","claro"].map(t=>(
            <button key={t} onClick={()=>setTema(t)}
              style={{
                flex:1,padding:"13px",borderRadius:9,
                border:`1px solid ${tema===t?"var(--green-5)":"var(--border-med)"}`,
                background:tema===t?"rgba(42,158,64,.12)":"var(--bg-soft)",
                cursor:"pointer",fontSize:13,fontWeight:tema===t?800:500,
                color:tema===t?"var(--green-3)":"var(--text-2)",
                transition:"all .15s",display:"flex",alignItems:"center",justifyContent:"center",gap:8
              }}>
              {t==="claro"?<Sun size={14}/>:<Moon size={14}/>}
              {t==="claro"?"Tema claro":"Tema escuro"}
            </button>
          ))}
        </div>
      </div>
      <button onClick={sair}
        style={{padding:"12px",background:"var(--red-bg)",color:"var(--red-t)",border:"1px solid rgba(229,57,53,.2)",borderRadius:9,fontSize:14,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
        <LogOut size={14}/> Sair da conta
      </button>
    </div>
  );
}

// ── LISTA ─────────────────────────────────────────────────────────────────────
function ListaVistorias({registros,onClick,tema}){
  const isDark=tema!=="claro";
  return(
    <div className="lista-recentes">
      {registros.map(r=>{
        const status=statusEfetivo(r);
        const cfg=STATUS[status]||STATUS.baixa;
        const cores=statusCores(status,isDark);
        const corte=new Date(r.data);corte.setDate(corte.getDate()+(r.dias_corte||0));
        const diff=Math.ceil((corte-new Date())/86400000);
        return(
          <div key={r.id} className={`recente-item ${onClick?"clicavel":""}`} onClick={()=>onClick&&onClick(r)}>
            <div className="recente-thumb">{r.foto?<img src={r.foto} alt="grama"/>:<span>🌿</span>}</div>
            <div className="recente-info">
              <strong>{r.local}</strong>
              <span>{r.bairro}{r.metragem?` · ${r.metragem}m²`:""}</span>
              <span>{new Date(r.data+"T12:00:00").toLocaleDateString("pt-BR")}</span>
            </div>
            <div className="recente-direita">
              {/* ✅ badge com cores por tema */}
              <span className="badge" style={{background:cores.bg,color:cores.texto,border:`1px solid ${cfg.cor}30`}}><><StatusDot statusKey={status}/> {cfg.label}</></span>
              <span className="dias" style={{color:diff<=0?"var(--red-t)":"var(--text-3)"}}>{diff<=0?"⚠️ Atrasado!":`Em ${diff}d`}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}