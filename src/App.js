
/* eslint-disable */
import { useState, useEffect, useRef, useCallback } from "react";
import { gerarPDFGeral, gerarPDFIndividual } from "./pdf";
import { supabase } from "./supabase";
import {
  Home, Leaf, Map, ClipboardList, Bell, History,
  Settings, LogOut, Moon, Sun, ChevronDown, ChevronRight, Plus,
  ArrowLeft, Scissors, TrendingUp, AlertTriangle,
  MapPin, Loader2, CheckCircle2, X, FileText,
  Ruler, Calendar, Camera, Pencil, CloudRain, Hexagon, Spline
} from "lucide-react";
import {
  MapContainer, TileLayer, CircleMarker, Polygon, Polyline, Popup, Tooltip as LeafletTooltip, useMapEvents, useMap
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";
import {ESPECIES,especieDe,modelo,ritmoSemanal,carregarClima,definirClima,isoDia,somarDias,diasEntre} from "./crescimento";
import { gerarDemo } from "./demo";

// Modo demonstração: é o que abre por padrão no site.
// Mostra áreas de exemplo, não pede login e não salva nada no Supabase.
// Para entrar no sistema real (com login), abra o site com ?entrar no endereço.
const DEMO=typeof window!=="undefined"&&!new URLSearchParams(window.location.search).has("entrar");

// Diminui a foto antes de enviar (lado maior 1600 px, JPEG): de ~1-9 MB para ~200-400 KB.
function comprimirFoto(file){
  return new Promise(resolve=>{
    if(!file.type.startsWith("image/")) return resolve(file);
    const img=new Image();
    const url=URL.createObjectURL(file);
    img.onload=()=>{
      const lado=1600, esc=Math.min(1,lado/Math.max(img.width,img.height));
      const c=document.createElement("canvas");
      c.width=Math.round(img.width*esc);c.height=Math.round(img.height*esc);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b=>resolve(b&&b.size<file.size?b:file),"image/jpeg",0.78);
    };
    img.onerror=()=>{URL.revokeObjectURL(url);resolve(file);};
    img.src=url;
  });
}

// Envia a foto para o Supabase e devolve o endereço dela.
async function enviarFoto(file){
  const foto=await comprimirFoto(file);
  if(DEMO) return URL.createObjectURL(foto);
  const ext=foto===file?(file.name.split(".").pop()||"jpg"):"jpg";
  const nomeArq=`foto_${Date.now()}.${ext}`;
  const{data,error}=await supabase.storage.from("fotos-gramas")
    .upload(nomeArq,foto,{cacheControl:"3600",upsert:false,contentType:foto.type||"image/jpeg"});
  if(!error&&data) return supabase.storage.from("fotos-gramas").getPublicUrl(nomeArq).data.publicUrl;
  // se o envio falhar, guarda a foto dentro do próprio registro
  return await new Promise(res=>{const r=new FileReader();r.onload=ev=>res(ev.target.result);r.readAsDataURL(foto);});
}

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
  critico:{label:"Crítico",      cor:"#D92D20",bgDark:"#3A1815",bgLight:"#FEF0EE",txtDark:"#FF8A80",txtLight:"#B42318",dias:0, cresc:0.5},
  alta:   {label:"Alta",         cor:"#E8890C",bgDark:"#3A2A10",bgLight:"#FFF4E0",txtDark:"#FFC266",txtLight:"#8A4B00",dias:3, cresc:0.4},
  media:  {label:"Média",        cor:"#CAA53A",bgDark:"#332D12",bgLight:"#FBF6E3",txtDark:"#E9D27A",txtLight:"#6E5A00",dias:10,cresc:0.3},
  baixa:  {label:"Curta",        cor:"#2E8B4E",bgDark:"#16301F",bgLight:"#EAF4EC",txtDark:"#7BD39A",txtLight:"#1E6B3A",dias:21,cresc:0.25},
  cortada:{label:"Recém cortada",cor:"#2F6FA3",bgDark:"#14263A",bgLight:"#EAF1F8",txtDark:"#8DC2F0",txtLight:"#1F5482",dias:30,cresc:0.2},
};

// Marca do GramaSP: três folhas de grama em alturas crescentes e a linha de corte.
// A folha mais alta passa da linha — é exatamente o que o sistema vigia.
function MarcaGrama({size=24}){
  const folha=(cx,h)=>{const w=3.6,y=29;return `M${cx-w} ${y} C${cx-w} ${y-h*0.55} ${cx-1.2} ${y-h} ${cx+2.6} ${y-h} C${cx+0.8} ${y-h*0.6} ${cx+w} ${y-h*0.35} ${cx+w} ${y} Z`;};
  return(
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="marca">
      <path d={folha(7.5,11)} fill="currentColor" opacity=".6"/>
      <path d={folha(15.5,17)} fill="currentColor" opacity=".82"/>
      <path d={folha(23.5,24)} fill="currentColor"/>
      <line x1="2" x2="30" y1="12.5" y2="12.5" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2.2"/>
    </svg>
  );
}

// Bolinha de status: simples, sem brilho nem animação
function StatusDot({statusKey,size=8}){
  const cfg=STATUS[statusKey];
  if(!cfg) return null;
  return <span className="ponto" style={{width:size,height:size,background:cfg.cor}}/>;
}

// Situação do prazo de corte, usada na tela Hoje e no filtro de Áreas:
// "atrasada" (passou do ponto), "semana" (vence em até 7 dias) ou "emdia".
const SITUACOES={
  atrasada:{label:"Atrasadas",          cor:"var(--red)"},
  semana:  {label:"Cortar nesta semana",cor:"var(--orange)"},
  emdia:   {label:"Em dia",             cor:"var(--green)"},
};
function diasParaCorte(r){
  const m=modelo(r);
  if(m) return m.diasParaCorte;
  // sem clima: prazo fixo informado na vistoria
  const corte=new Date((r.data||"")+"T12:00:00");
  corte.setDate(corte.getDate()+(Number(r.dias_corte)||0));
  const d=Math.ceil((corte-new Date())/86400000);
  return Number.isFinite(d)?d:0;
}
function situacao(r){
  const s=statusEfetivo(r);
  const diff=diasParaCorte(r);
  if(s==="critico"||s==="alta"||diff<0){
    const atraso=Math.max(0,-diff);
    return{sit:"atrasada",diff,texto:atraso>0?`Atrasada ${atraso} ${atraso===1?"dia":"dias"}`:"Cortar já"};
  }
  if(diff<=7) return{sit:"semana",diff,texto:diff===0?"Hoje":`Em ${diff} ${diff===1?"dia":"dias"}`};
  return{sit:"emdia",diff,texto:`Em ${diff} dias`};
}
const fmtM2=(n)=>`${Math.round(n).toLocaleString("pt-BR")} m²`;
const fmtCm=(v)=>`${Number(v).toLocaleString("pt-BR",{maximumFractionDigits:1})} cm`;
const fmtDia=(s)=>`${s.slice(8,10)}/${s.slice(5,7)}`;
const fmtData=(s)=>`${s.slice(8,10)}/${s.slice(5,7)}/${s.slice(0,4)}`;
function haQuanto(dataStr){
  const d=new Date(dataStr&&dataStr.length<=10?dataStr+"T12:00:00":dataStr);
  const dias=Math.floor((new Date()-d)/86400000);
  if(!Number.isFinite(dias)) return "";
  if(dias<=0) return "hoje";
  if(dias===1) return "ontem";
  if(dias<30) return `há ${dias} dias`;
  const meses=Math.floor(dias/30);
  return meses===1?"há 1 mês":`há ${meses} meses`;
}

// Clima de Santos (Open-Meteo, gratuito e sem chave): temperatura agora e chuva dos últimos 7 dias.
function useClima(){
  const [clima,setClima]=useState(null);
  useEffect(()=>{
    let vivo=true;
    const url="https://api.open-meteo.com/v1/forecast?latitude=-23.96&longitude=-46.33"
      +"&current=temperature_2m&daily=precipitation_sum&past_days=7&forecast_days=1&timezone=America%2FSao_Paulo";
    fetch(url).then(r=>r.json()).then(d=>{
      if(!vivo||!d?.current) return;
      const chuvas=(d.daily?.precipitation_sum||[]).slice(0,7);
      setClima({temp:Math.round(d.current.temperature_2m),chuva7:Math.round(chuvas.reduce((a,b)=>a+(b||0),0))});
    }).catch(()=>{});
    return()=>{vivo=false;};
  },[]);
  return clima;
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
  const m=modelo(r);
  if(m){
    // com clima: a classificação vem da altura estimada hoje
    if(r.status==="cortada"&&diasEntre(r.data,isoDia(new Date()))<2) return "cortada";
    if(m.diasParaCorte<=-7) return "critico";
    if(m.diasParaCorte<=0)  return "alta";
    const p=(m.alturaHoje-m.esp.alturaIdeal)/(m.esp.alturaCorte-m.esp.alturaIdeal);
    return p<0.5?"baixa":"media";
  }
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
    const diff=diasParaCorte(r);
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
  // notificações lidas, compartilhadas entre o sino e a tela de avisos
  const [notifsLidas,setNotifsLidas]=useState([]);
  // muda quando o clima chega, para as telas recalcularem o crescimento
  const [,setClimaVersao]=useState(0);

  const showToast=(msg,tipo="sucesso")=>setToast({msg,tipo});

  const buscar=async()=>{
    if(DEMO){setRegistros(r=>r.length?r:gerarDemo());setCarregando(false);return;}
    setCarregando(true);
    const{data,error}=await supabase.from("vistorias").select("*").order("criado_em",{ascending:false});
    if(!error&&data) setRegistros(data);
    setCarregando(false);
  };

  useEffect(()=>{
    if(DEMO){setSession({user:{email:"demonstracao@gramasp"}});setAuthLoading(false);return;}
    supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthLoading(false);});
    const{data:{subscription}}=supabase.auth.onAuthStateChange((_,s)=>setSession(s));
    return()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{buscar();},[]);

  // Baixa o clima de Santos desde a vistoria mais antiga (uma vez por dia, fica guardado)
  const dataMaisAntiga=registros.reduce((min,r)=>r.data&&r.data<min?r.data:min,isoDia(new Date()));
  useEffect(()=>{
    if(!registros.length) return;
    let vivo=true;
    carregarClima(somarDias(dataMaisAntiga,-7))
      .then(c=>{if(vivo){definirClima(c);setClimaVersao(v=>v+1);}})
      .catch(()=>{});
    return()=>{vivo=false;};
  },[dataMaisAntiga,registros.length]);

  // Se a coluna "especie" ainda não existe no banco, grava sem ela e avisa.
  const semColunaEspecie=(e)=>e&&/especie/i.test(e.message||"");
  const avisoEspecie=()=>showToast("Salvo, mas sem a espécie: rode o script supabase/especies.sql no Supabase","info");
  useEffect(()=>{document.body.className=tema==="escuro"?"tema-escuro":"tema-claro";},[tema]);

  useEffect(()=>{
    const h=()=>{setMenuPerfil(false);setNotifAberta(false);};
    document.addEventListener("click",h);
    return()=>document.removeEventListener("click",h);
  },[]);

  const salvar=async(form)=>{
    const bairroFinal=Array.isArray(form.bairros)&&form.bairros.length>0?form.bairros.join(" / "):form.bairro||"";
    const dados={
      local:form.local,bairro:bairroFinal,
      metragem:form.metragem?Number(form.metragem):null,
      data:form.data,status:form.status,altura:form.altura,
      dias_corte:form.diasCorte?Number(form.diasCorte):null,
      obs:form.obs,foto:form.foto||null,
      latitude:form.latitude||null,longitude:form.longitude||null,
      geometria:form.geometria?JSON.stringify(form.geometria):null,
      especie:form.especie||null,
    };
    if(DEMO){
      setRegistros(rs=>[{...dados,id:`demo-n${Date.now()}`,criado_em:new Date().toISOString()},...rs]);
      showToast("Vistoria registrada com sucesso!");return true;
    }
    let{error}=await supabase.from("vistorias").insert([dados]);
    if(semColunaEspecie(error)){
      const{especie,...resto}=dados;
      ({error}=await supabase.from("vistorias").insert([resto]));
      if(!error){await buscar();avisoEspecie();return true;}
    }
    if(!error){await buscar();showToast("Vistoria registrada com sucesso!");}
    else showToast("Erro ao salvar vistoria","erro");
    return !error;
  };

  const atualizar=async(id,form)=>{
    const bairroFinal=Array.isArray(form.bairros)&&form.bairros.length>0?form.bairros.join(" / "):form.bairro||"";
    const dados={
      local:form.local,bairro:bairroFinal,
      metragem:form.metragem?Number(form.metragem):null,
      data:form.data,status:form.status,altura:form.altura,
      dias_corte:form.diasCorte?Number(form.diasCorte):null,
      obs:form.obs,foto:form.foto||null,
      latitude:form.latitude||null,longitude:form.longitude||null,
      geometria:form.geometria?JSON.stringify(form.geometria):null,
      especie:form.especie||null,
    };
    if(DEMO){
      setRegistros(rs=>rs.map(r=>r.id===id?{...r,...dados}:r));
      showToast("Vistoria atualizada!");return true;
    }
    let{error}=await supabase.from("vistorias").update(dados).eq("id",id);
    if(semColunaEspecie(error)){
      const{especie,...resto}=dados;
      ({error}=await supabase.from("vistorias").update(resto).eq("id",id));
      if(!error){await buscar();avisoEspecie();return true;}
    }
    if(!error){await buscar();showToast("Vistoria atualizada!");}
    else showToast("Erro ao atualizar","erro");
    return !error;
  };

  const deletar=async(id)=>{
    if(DEMO){setRegistros(rs=>rs.filter(r=>r.id!==id));showToast("Vistoria removida","info");return true;}
    const{error}=await supabase.from("vistorias").delete().eq("id",id);
    if(!error){await buscar();showToast("Vistoria removida","info");}
    else showToast("Erro ao remover","erro");
    return !error;
  };

  const registrarCorte=async(registro)=>{
    const novo={
      data:isoDia(new Date()),
      status:"cortada",altura:"0 cm",dias_corte:21,
      obs:`Corte registrado em ${new Date().toLocaleDateString("pt-BR")}. Anterior: ${STATUS[statusEfetivo(registro)]?.label||registro.status}`,
    };
    if(DEMO){
      setRegistros(rs=>rs.map(r=>r.id===registro.id?{...r,...novo}:r));
      showToast("Corte registrado!");return true;
    }
    const{error}=await supabase.from("vistorias").update(novo).eq("id",registro.id);
    if(!error){await buscar();showToast("Corte registrado!");}
    else showToast("Erro ao registrar corte","erro");
    return !error;
  };

  const sair=async()=>{
    if(DEMO){window.location.href=window.location.pathname+"?entrar";return;}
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
        <span style={{color:"var(--brand)"}}><MarcaGrama size={40}/></span>
        <p style={{color:"var(--text-3)",fontWeight:500}}>Carregando...</p>
      </div>
    </div>
  );
  if(!session) return <Login onLogin={()=>showToast("Bem-vindo ao GramaSP!")}/>;

  const NAV=[
    {id:"inicio",       Icon:Home,          label:"Hoje"},
    {id:"gramas",       Icon:Leaf,          label:"Áreas", contagem:registros.length},
    {id:"vistoria",     Icon:Plus,          label:"Nova vistoria"},
    {id:"mapa",         Icon:Map,           label:"Mapa"},
    {id:"historico",    Icon:History,       label:"Histórico"},
    {id:"notificacoes", Icon:Bell,          label:"Avisos", badge:naoLidas},
    {id:"configuracoes",Icon:Settings,      label:"Configurações", classe:"nav-config"},
  ];
  const iniciais=(session?.user?.email||"V").slice(0,2).toUpperCase();

  return(
    <div className="app">
      {toast&&<Toast msg={toast.msg} tipo={toast.tipo} onClose={()=>setToast(null)}/>}

      <aside className="sidebar">
        <div className="sb-logo" onClick={()=>setTela("inicio")}>
          <div className="sb-logo-icon"><MarcaGrama size={28}/></div>
          <div style={{flex:1,minWidth:0}}><h2>Grama<span>SP</span></h2><p>Santos · Zeladoria</p></div>
        </div>
        <nav>
          {NAV.map(({id,Icon,label,badge,contagem,classe})=>(
            <button key={id} className={`nav-item ${tela===id?"active":""} ${classe||""}`}
              onClick={e=>{
                e.stopPropagation();
                if(id==="gramas"){setFiltroGramas({});setLocalFoco(null);}
                setNavKeys(k=>({...k,[id]:(k[id]||0)+1}));
                setTela(id);setNotifAberta(false);setMenuPerfil(false);
              }}>
              <span className="nav-icon"><Icon size={18}/></span>
              <span>{label}</span>
              {badge>0&&<span className="nav-badge">{badge}</span>}
              {contagem>0&&<span className="ml-auto nav-contagem">{contagem}</span>}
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
            <div className="sb-perfil-avatar">{iniciais}</div>
            <div className="sb-perfil-info">
              <span className="sb-perfil-nome">{DEMO?"Demonstração":session?.user?.email?.split("@")[0]||"Victor"}</span>
              <span className="sb-perfil-cargo">{DEMO?"Dados de exemplo":"Agente de campo"}</span>
            </div>
            <span className="sb-perfil-arrow"><ChevronDown size={14}/></span>
          </button>

        </div>

      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <h1 className="topbar-title">
              {tela==="inicio"&&"Hoje"}
              {tela==="gramas"&&"Áreas"}
              {tela==="mapa"&&"Mapa"}
              {tela==="vistoria"&&"Nova vistoria"}
              {tela==="historico"&&"Histórico"}
              {tela==="notificacoes"&&"Avisos"}
              {tela==="configuracoes"&&"Configurações"}
            </h1>
            {tela==="inicio"&&<span className="topbar-sub">{new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"}).replace(/^./,c=>c.toUpperCase())}</span>}
          </div>
          <div className="topbar-right">
            {carregando&&(
              <span className="sync-badge">
                <Loader2 size={11} style={{animation:"spin 1s linear infinite"}}/>
                Sincronizando
              </span>
            )}
            <button className="notif-sino" aria-label="Avisos" onClick={e=>{e.stopPropagation();setNotifAberta(a=>!a);setMenuPerfil(false);}}>
              <Bell size={18}/>
              {naoLidas>0&&<span className="notif-badge">{naoLidas}</span>}
            </button>
            {notifAberta&&(
              <div className="notif-dropdown" onClick={e=>e.stopPropagation()} style={{right:0,maxWidth:"calc(100vw - 20px)"}}>
                <div className="notif-dropdown-header">
                  <strong>Notificações</strong>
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
                {notifVisiveis.length===0&&<p style={{padding:"14px 18px",fontSize:13,color:"var(--text-3)",textAlign:"center"}}>Nenhum aviso pendente.</p>}
                <button className="notif-ver-todas" onClick={()=>{setTela("notificacoes");setNotifAberta(false);}}>
                  Ver todos os avisos
                </button>
              </div>
            )}
            {tela==="inicio"&&(
              <button className="btn-pdf" onClick={()=>gerarPDFGeral(registros)} aria-label="Exportar PDF">
                <FileText size={16}/> <span>Exportar PDF</span>
              </button>
            )}
            {tela!=="vistoria"&&(
              <button className="btn-new" onClick={()=>setTela("vistoria")}>
                <Plus size={16}/> Nova vistoria
              </button>
            )}
          </div>
        </header>

        <div className="content">
          {tela==="inicio"       &&<Inicio key={navKeys.inicio||0} registros={registros} irGramas={irGramas} irParaLocal={irParaLocal}/>}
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
      <aside className="login-lado">
        <div className="login-marca"><span className="login-marca-icone"><MarcaGrama size={36}/></span><span>Grama<b>SP</b></span></div>
        <div className="login-chamada">
          <h2>Cada área verde no tempo certo de corte.</h2>
          <p>O sistema acompanha a altura da grama pelo clima de cada dia e avisa a equipe antes de passar do ponto.</p>
        </div>
        <p className="login-rodape">Santos · Zeladoria</p>
      </aside>
      <form className="login-card" onSubmit={entrar}>
        <div className="login-brand">
          <div><h1>Entrar</h1><p>Acesso para equipes cadastradas.</p></div>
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
      </form>
    </div>
  );
}

// ── HOJE (INÍCIO) ─────────────────────────────────────────────────────────────
// Responde, em linguagem simples: quantas áreas precisam de corte, por onde
// começar, e como o tempo está afetando o crescimento da grama.
const SIT_HOJE={
  atrasada:{titulo:"Precisam de corte agora",explica:"A grama já passou da altura de corte."},
  semana:  {titulo:"Ficam prontas nesta semana",explica:"Chegam à altura de corte nos próximos 7 dias."},
  emdia:   {titulo:"Em dia",explica:"Ainda crescendo. Nada a fazer agora."},
};

function Inicio({registros,irGramas,irParaLocal}){
  const clima=useClima();
  const regs=registros.map(r=>({...r,...situacao(r),m2:Number(r.metragem)||0,m:modelo(r)}));

  const resumo={atrasada:{n:0,m2:0},semana:{n:0,m2:0},emdia:{n:0,m2:0}};
  regs.forEach(r=>{resumo[r.sit].n++;resumo[r.sit].m2+=r.m2;});
  const precisam=resumo.atrasada.n;

  // Por onde começar: as mais atrasadas primeiro (empate: a maior área), depois as da semana.
  const fila=regs.filter(r=>r.sit!=="emdia").sort((a,b)=>{
    if(a.sit!==b.sit) return a.sit==="atrasada"?-1:1;
    return (a.diff-b.diff)||(b.m2-a.m2);
  });
  const comecar=fila.slice(0,6);

  // Bairros com mais áreas para cortar (uma área em vários bairros conta em cada um).
  const porBairro={};
  fila.forEach(r=>{
    String(r.bairro||"Sem bairro").split("/").map(b=>b.trim()).filter(Boolean).forEach(b=>{
      porBairro[b]=(porBairro[b]||0)+1;
    });
  });
  const bairros=Object.entries(porBairro).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const maxB=bairros.length?bairros[0][1]:1;

  // Dados parados: o registro mais recente é antigo
  const ultimaData=registros.reduce((max,r)=>r.data&&r.data>max?r.data:max,"");
  const diasSemRegistro=ultimaData?diasEntre(ultimaData,isoDia(new Date())):0;

  // Ritmo de crescimento desta semana (gramado médio de área pública)
  const ritmo=ritmoSemanal(ESPECIES.mista);
  const ritmoTxt=ritmo==null?null:ritmo>=2.2?"rápido":ritmo>=1.2?"normal":"devagar";
  let porque="";
  if(clima){
    if(clima.temp>=25&&clima.chuva7>=15) porque="O calor e a chuva aceleram o crescimento.";
    else if(clima.temp>=25) porque="O calor acelera o crescimento.";
    else if(clima.chuva7<5) porque="A falta de chuva deixa o crescimento mais lento.";
    else if(clima.temp<18) porque="O frio deixa o crescimento mais lento.";
  }

  let manchete,sub;
  if(precisam>0){
    manchete=<><strong>{precisam} {precisam===1?"área precisa":"áreas precisam"}</strong> de corte agora</>;
    sub=`São ${fmtM2(resumo.atrasada.m2)} com a grama acima da altura certa. A lista abaixo mostra por onde começar.`;
  }else if(resumo.semana.n>0){
    manchete=<>Nenhuma área atrasada. <strong>{resumo.semana.n} {resumo.semana.n===1?"fica pronta":"ficam prontas"}</strong> para corte nesta semana</>;
    sub="Programe a equipe para os próximos dias.";
  }else{
    manchete=<><strong>Tudo em dia.</strong> Nenhuma área precisa de corte nos próximos 7 dias</>;
    sub="O painel avisa quando alguma área chegar à altura de corte.";
  }

  return(
    <div className="dashboard">
      <section className="manchete">
        <h2>{manchete}</h2>
        <p>{sub}</p>
        {diasSemRegistro>30&&(
          <div className="aviso-dados">
            <AlertTriangle size={18}/>
            <span>
              Nenhum corte ou vistoria registrado desde <strong>{fmtData(ultimaData)}</strong> ({haQuanto(ultimaData)}).
              Se a equipe já cortou alguma área, abra a área e toque em <strong>Registrar corte</strong> para este painel ficar certo.
            </span>
          </div>
        )}
      </section>

      <section className="sit-cards">
        {Object.entries(SIT_HOJE).map(([k,s])=>(
          <button key={k} className={`sit-card sit-${k}`} onClick={()=>irGramas({sit:k})}>
            <span className="sit-card-tit">{s.titulo}</span>
            <span className="sit-card-num"><strong>{resumo[k].n}</strong> {resumo[k].n===1?"área":"áreas"}</span>
            <span className="sit-card-exp">{s.explica}</span>
            <span className="sit-card-rodape">
              <span>{fmtM2(resumo[k].m2)}</span>
              <span className="sit-card-link">Ver lista <ChevronRight size={15}/></span>
            </span>
          </button>
        ))}
      </section>

      <div className="hoje-grid">
        <section className="painel hoje-principal">
          <div className="painel-head" style={{flexDirection:"column",alignItems:"flex-start",gap:2}}>
            <h2>Por onde começar</h2>
            <span>As mais atrasadas primeiro. Toque numa área para ver os detalhes e registrar o corte.</span>
          </div>
          {comecar.length===0?(
            <p className="vazio">Nenhuma área precisa de corte nos próximos 7 dias.</p>
          ):(
            <ol className="comecar-lista">
              {comecar.map((r,i)=>(
                <li key={r.id}>
                  <button className="comecar-item" onClick={()=>irParaLocal(r)}>
                    <span className="comecar-pos">{i+1}</span>
                    <span className="area-thumb comecar-thumb">{r.foto?<img src={r.foto} alt=""/>:<Leaf size={18}/>}</span>
                    <span className="comecar-info">
                      <strong>{r.local}</strong>
                      <span>
                        {r.bairro}{r.m2?` · ${fmtM2(r.m2)}`:""}
                        {r.m&&<> · grama com {r.m.limitada?"mais de":"cerca de"} {fmtCm(r.m.alturaHoje)}, o limite é {r.m.esp.alturaCorte} cm</>}
                      </span>
                    </span>
                    <span className={`prazo prazo-${r.sit}`}>{r.texto}</span>
                    <ChevronRight size={18} className="comecar-seta"/>
                  </button>
                </li>
              ))}
            </ol>
          )}
          {fila.length>comecar.length&&(
            <div style={{padding:"4px 16px 16px"}}>
              <button className="btn-ver-mais" onClick={()=>irGramas({sit:precisam>0?"atrasada":"semana"})}>
                Ver todas as {precisam>0?precisam:resumo.semana.n} áreas
              </button>
            </div>
          )}
        </section>

        <div className="hoje-lateral">
          <section className="painel">
            <div className="painel-head"><h2>O tempo e a grama</h2></div>
            <div className="painel-corpo">
              {clima?(
                <div className="tempo-linha">
                  <span className="tempo-icone"><CloudRain size={22}/></span>
                  <span>
                    <strong>{clima.temp} °C agora em Santos</strong>
                    <span>{clima.chuva7} mm de chuva nos últimos 7 dias</span>
                  </span>
                </div>
              ):<p className="det-nota">Carregando o tempo…</p>}
              {ritmo!=null&&(
                <p className="det-nota">
                  Nesta semana a grama está crescendo <strong>{ritmoTxt}</strong>: cerca de {fmtCm(ritmo)} por semana. {porque}
                </p>
              )}
            </div>
          </section>

          <section className="painel">
            <div className="painel-head" style={{flexDirection:"column",alignItems:"flex-start",gap:2}}>
              <h2>Bairros com mais cortes</h2>
              <span>áreas para cortar agora ou nesta semana</span>
            </div>
            <div className="painel-corpo">
              {bairros.length===0?<p className="vazio" style={{padding:"8px 0"}}>Nenhum bairro com corte pendente.</p>:
                bairros.map(([b,n])=>(
                  <button key={b} className="barra-linha barra-btn" onClick={()=>irGramas({sit:precisam>0?"atrasada":"semana",bairro:b})}>
                    <div className="barra-topo"><span className="barra-nome">{b}</span><span>{n} {n===1?"área":"áreas"}</span></div>
                    <div className="barra"><div style={{width:`${Math.max(3,n/maxB*100)}%`}}/></div>
                  </button>
                ))}
            </div>
          </section>
        </div>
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
          <p style={{fontSize:12,color:"#5C665F",marginBottom:6}}>{r.bairro}</p>
          <p style={{fontSize:12}}><StatusDot statusKey={status} size={10}/> {cfg.label}</p>
          {r.metragem&&<p style={{fontSize:12,color:"#5C665F",marginTop:3}}>{r.metragem} m²</p>}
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
        <p style={{fontSize:14,fontWeight:600,color:"var(--text)",marginBottom:8,display:"flex",alignItems:"center",gap:6}}><MapPin size={16}/> {registrosNoMapa.length} {registrosNoMapa.length===1?"área":"áreas"} no mapa</p>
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
                    <p style={{fontSize:12,color:"#5C665F",marginBottom:6}}>{r.bairro}</p>
                    <p style={{fontSize:12,marginBottom:3}}><StatusDot statusKey={status} size={10}/> {cfg.label}</p>
                    {r.metragem&&<p style={{fontSize:12,color:"#5C665F"}}>{r.metragem} m²</p>}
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
  const [filtro,setFiltro]=useState(filtroInicial?.sit||"");
  const [filtroB,setFiltroB]=useState(filtroInicial?.bairro||"");
  const [filtroNome,setFiltroNome]=useState("");
  const [sel,setSel]=useState(null);
  const [editando,setEditando]=useState(null);
  const [excluindo,setExcluindo]=useState(null);
  const isDark=tema!=="claro";

  useEffect(()=>{setFiltro(filtroInicial?.sit||"");setFiltroB(filtroInicial?.bairro||"");setFiltroNome("");},[filtroInicial]);
  useEffect(()=>{if(localFoco){setSel(localFoco);setLocalFoco(null);}},[localFoco,setLocalFoco]);

  if(editando) return <FormEditarTela registro={editando} onSalvar={async(form)=>{const ok=await atualizar(editando.id,form);if(ok)setEditando(null);}} onCancelar={()=>setEditando(null)} tema={tema}/>;
  if(sel&&!excluindo) return <Detalhe registro={sel} voltar={()=>setSel(null)} registrarCorte={registrarCorte} atualizar={atualizar} tema={tema}/>;

  const lista=registros
    .filter(r=>!filtro||situacao(r).sit===filtro)
    .filter(r=>!filtroB||(r.bairro||"").toLowerCase().includes(filtroB.toLowerCase()))
    .filter(r=>!filtroNome||(r.local||"").toLowerCase().includes(filtroNome.toLowerCase()));

  return(
    <div>
      <div className="card" style={{marginBottom:16,padding:16}}>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          <select aria-label="Situação" value={filtro} onChange={e=>setFiltro(e.target.value)} style={{width:"auto",minWidth:190}}>
            <option value="">Todas as situações</option>
            {Object.entries(SITUACOES).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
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
          <span style={{fontSize:13,color:"var(--text-3)",marginLeft:"auto"}}>{lista.length} {lista.length===1?"área":"áreas"}</span>
        </div>
      </div>

      {lista.length===0?<div className="card"><p className="vazio">Nenhum local encontrado.</p></div>:
        <div className="gramas-grid">
          {lista.map(r=>{
            const sit=situacao(r);
            const esp=especieDe(r);
            return(
              <div key={r.id} className="grama-card">
                <div className="grama-foto" onClick={()=>setSel(r)}>
                  {r.foto?<img src={r.foto} alt={r.local}/>:<div className="grama-foto-vazia"><Leaf size={28}/></div>}
                  <span className={`grama-badge prazo prazo-${sit.sit}`}>{sit.texto}</span>
                </div>
                <div className="grama-info" onClick={()=>setSel(r)}>
                  <h4>{r.local}</h4>
                  <p className="grama-bairro"><MapPin size={13}/> {r.bairro}{r.metragem?` · ${fmtM2(Number(r.metragem)||0)}`:""}</p>
                  <p className="grama-meta"><Leaf size={13}/> {r.especie?esp.nome:"Espécie não informada"}</p>
                  <p className="grama-meta"><Calendar size={13}/> {r.status==="cortada"?"Cortada":"Vistoria"} em {new Date(r.data+"T12:00:00").toLocaleDateString("pt-BR")}</p>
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
    especie:registro.especie||"",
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
    set("foto",await enviarFoto(file));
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
              <span><CheckCircle2 size={14}/>{form.geometria?`${form.geometria.tipo==="poligono"?"Polígono":"Linha"} com ${pontosDesenho.length} pontos`:"Ponto marcado"}</span>
              <button className="btn-limpar-coord" onClick={limpar}>Remover</button>
            </div>
          )}
          {mapaAberto&&(
            <>
              <div className="draw-toolbar">
                <span style={{fontSize:10,fontWeight:800,color:"var(--text-3)",textTransform:"uppercase",letterSpacing:".06em"}}>Modo:</span>
                {[{id:"ponto",Icone:MapPin,label:"Ponto"},{id:"poligono",Icone:Hexagon,label:"Polígono"},{id:"linha",Icone:Spline,label:"Linha"}].map(m=>(
                  <button key={m.id} className={`draw-btn ${modoDesenho===m.id?"ativo":""}`} onClick={()=>{setModoDesenho(m.id);limpar();}}>
                    <m.Icone size={14}/> {m.label}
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
                <div className="upload-icon"><Camera size={28}/></div>
                <p style={{fontSize:14,fontWeight:700,marginBottom:4,color:"var(--text)"}}>Clique para enviar foto</p>
                <p style={{fontSize:12,color:"var(--text-3)"}}>JPG, PNG até 10MB</p>
              </div>
            ):(
              <div className="upload-preview">
                <img src={form.foto} alt="preview"/>
                <div className="upload-trocar">Clique para trocar a foto</div>
              </div>
            )}
          </label>
          {form.foto&&<button onClick={()=>set("foto",null)} style={{fontSize:12,color:"var(--red-t)",background:"transparent",border:"none",cursor:"pointer",marginTop:6,fontWeight:600}}>Remover foto</button>}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Espécie da grama</h3>
        <EspecieSelect value={form.especie} onChange={v=>set("especie",v)}/>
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
            </button>
          ))}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Detalhes adicionais</h3>
        <div className="form-grid">
          <div className="form-group full"><label>Prazo fixo em dias (reserva)</label><input type="number" value={form.diasCorte} onChange={e=>set("diasCorte",e.target.value)}/><span className="form-hint">O prazo é calculado pelo clima e pela espécie. Este número só vale se a previsão do tempo não carregar.</span></div>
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

// ── DETALHE ──────────────────────────────────────────────────────────────────
const MESES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const passoBonito=(max)=>[1,2,5,10,20,50].find(o=>o>=max/5)||50;

// Gráfico da altura da grama, dia a dia.
// Linha cheia = estimada com o clima que aconteceu; tracejada = previsão.
// Faixa vermelha = período em que a área ficou passada do ponto.
// Passe o mouse (ou o dedo) para ver altura, temperatura e chuva de cada dia.
function GraficoCrescimento({m,altura=300,marco="corte"}){
  const caixa=useRef(null);
  const [W,setW]=useState(640);
  const [janela,setJanela]=useState("tudo");
  const [hover,setHover]=useState(null);
  useEffect(()=>{
    if(!caixa.current) return;
    const ro=new ResizeObserver(([e])=>setW(Math.max(280,Math.round(e.contentRect.width))));
    ro.observe(caixa.current);
    return()=>ro.disconnect();
  },[]);

  const hoje=isoDia(new Date());
  const todos=m.pontos;
  let iHojeT=todos.findIndex(p=>p.data===hoje);
  if(iHojeT<0) iHojeT=todos[0].data>hoje?0:todos.length-1;
  const longo=iHojeT>45;
  const ini=janela==="30"&&longo?iHojeT-30:0;
  const pts=todos.slice(ini), n=pts.length, iHoje=iHojeT-ini;

  const H=altura, padL=46, padR=18, padT=30, faixaChuva=26, eixoX=20;
  const base=H-faixaChuva-eixoX-12;
  const maxAlt=Math.max(m.esp.alturaCorte*1.4,...pts.map(p=>p.altura));
  const passo=passoBonito(maxAlt*1.08);
  const yMax=Math.ceil(maxAlt*1.08/passo)*passo;
  const larg=W-padL-padR;
  const x=(i)=>padL+(n<=1?0:i/(n-1))*larg;
  const y=(v)=>base-(v/yMax)*(base-padT);
  const linha=(de,ate)=>pts.slice(de,ate+1).map((p,k)=>`${k?"L":"M"}${x(de+k).toFixed(1)},${y(p.altura).toFixed(1)}`).join(" ");
  const real=linha(0,iHoje), previsto=linha(iHoje,n-1);
  const area=`${real} L${x(iHoje).toFixed(1)},${base} L${x(0).toFixed(1)},${base} Z`;

  // linhas de referência (cm)
  const grade=[];for(let v=0;v<=yMax;v+=passo) grade.push(v);
  // datas no eixo: por mês em períodos longos, por semana nos curtos
  let ticks=[];
  if(n>70){
    pts.forEach((p,i)=>{if(p.data.slice(8)==="01") ticks.push({i,txt:MESES[Number(p.data.slice(5,7))-1]});});
    const cabe=Math.max(2,Math.floor(larg/56));
    if(ticks.length>cabe){const pulo=Math.ceil(ticks.length/cabe);ticks=ticks.filter((_,k)=>k%pulo===0);}
  }else{
    const cabe=Math.max(2,Math.floor(larg/64));
    const passoDias=Math.max(1,Math.ceil((n-1)/cabe));
    for(let i=0;i<n;i+=passoDias) ticks.push({i,txt:fmtDia(pts[i].data)});
  }

  const corte=m.esp.alturaCorte, yCorte=y(corte);
  const iCorte=m.dataCorte?pts.findIndex(p=>p.data===m.dataCorte):-1;
  const passou=m.dataCorte&&m.dataCorte<=hoje;
  const xAtrasoIni=passou?(iCorte>=0?x(iCorte):(m.dataCorte<pts[0].data?x(0):null)):null;
  const maxChuva=Math.max(20,...pts.map(p=>p.chuva||0));
  const larguraBarra=Math.max(1,larg/n*0.7);
  const mostraInicio=pts[0].data===m.inicio;
  const txt={fill:"var(--text-3)",fontSize:12,fontFamily:"inherit"};
  const forte={fill:"var(--text)",fontSize:12,fontWeight:600,fontFamily:"inherit"};

  const aoMover=(e)=>{
    const r=e.currentTarget.getBoundingClientRect();
    const i=Math.round((e.clientX-r.left-padL)/larg*(n-1));
    setHover(Math.min(n-1,Math.max(0,i)));
  };
  const ph=hover!=null?pts[hover]:null;
  const hojeTxt=`Hoje · ${m.limitada?"+":""}${fmtCm(pts[iHoje].altura)}`;
  const hojeW=hojeTxt.length*7+16;
  const hojeX=Math.min(W-padR-hojeW/2,Math.max(padL+hojeW/2,x(iHoje)));

  return(
    <div className="grafico-wrap">
      {longo&&(
        <div className="seg" role="group" aria-label="Período do gráfico">
          <button className={janela==="tudo"?"ativo":""} onClick={()=>{setJanela("tudo");setHover(null);}}>Desde {marco==="corte"?"o corte":"a vistoria"}</button>
          <button className={janela==="30"?"ativo":""} onClick={()=>{setJanela("30");setHover(null);}}>Últimos 30 dias</button>
        </div>
      )}
      <div ref={caixa} className="grafico">
        <svg width={W} height={H} role="img" onPointerMove={aoMover} onPointerLeave={()=>setHover(null)}
          aria-label={`Altura estimada da grama: ${fmtCm(m.alturaHoje)} hoje; ponto de corte ${corte} cm`}>
          {grade.map(v=>(
            <g key={v}>
              <line x1={padL} x2={W-padR} y1={y(v)} y2={y(v)} style={{stroke:v===0?"var(--border-med)":"var(--border-soft)"}}/>
              <text x={padL-8} y={y(v)+4} textAnchor="end" style={txt}>{v} cm</text>
            </g>
          ))}
          {xAtrasoIni!=null&&(
            <g>
              <rect x={xAtrasoIni} y={padT} width={Math.max(0,x(iHoje)-xAtrasoIni)} height={base-padT} style={{fill:"var(--red)",opacity:.07}}/>
            </g>
          )}
          <path d={area} style={{fill:"var(--brand-soft)"}}/>
          <line x1={padL} x2={W-padR} y1={yCorte} y2={yCorte} strokeDasharray="6 4" style={{stroke:"var(--red)",strokeWidth:1.6}}/>
          <text x={W-padR} y={yCorte-7} textAnchor="end" style={{...txt,fill:"var(--red-t)",fontWeight:600}}>ponto de corte · {corte} cm</text>
          {xAtrasoIni!=null&&x(iHoje)-xAtrasoIni>140&&(
            <text x={(xAtrasoIni+x(iHoje))/2} y={padT+18} textAnchor="middle" style={{...txt,fill:"var(--red-t)",fontWeight:600,fontSize:13}}>
              atrasada há {Math.max(0,-m.diasParaCorte)} {m.diasParaCorte===-1?"dia":"dias"}
            </text>
          )}
          <path d={real} fill="none" style={{stroke:"var(--brand)",strokeWidth:2.6,strokeLinejoin:"round"}}/>
          {iHoje<n-1&&<path d={previsto} fill="none" strokeDasharray="6 5" style={{stroke:"var(--brand)",strokeWidth:2.2,opacity:.75}}/>}

          {/* início: corte ou vistoria */}
          {mostraInicio&&(
            <g>
              <circle cx={x(0)} cy={y(pts[0].altura)} r={4.5} style={{fill:"var(--bg-card)",stroke:"var(--brand)",strokeWidth:2}}/>
              {(iCorte<0||x(iCorte)-x(0)>190)&&<text x={x(0)+8} y={y(pts[0].altura)-9} style={forte}>{`${fmtDia(pts[0].data)} · ${marco}`}</text>}
            </g>
          )}
          {/* ponto em que passou (ou vai passar) da altura de corte */}
          {iCorte>=0&&iCorte!==iHoje&&(
            <g>
              <circle cx={x(iCorte)} cy={yCorte} r={4.5} style={{fill:"var(--red)",stroke:"var(--bg-card)",strokeWidth:2}}/>
              <text x={x(iCorte)+(x(iCorte)>W*0.7?-8:8)} y={yCorte+18} textAnchor={x(iCorte)>W*0.7?"end":"start"} style={{...forte,fill:"var(--red-t)"}}>
                {passou?`passou do ponto em ${fmtDia(m.dataCorte)}`:`corte previsto ${fmtDia(m.dataCorte)}`}
              </text>
            </g>
          )}
          {/* hoje */}
          <line x1={x(iHoje)} x2={x(iHoje)} y1={padT} y2={base} strokeDasharray="2 3" style={{stroke:"var(--text-3)"}}/>
          <circle cx={x(iHoje)} cy={y(pts[iHoje].altura)} r={5.5} style={{fill:"var(--brand)",stroke:"var(--bg-card)",strokeWidth:2.5}}/>
          <g>
            <rect x={hojeX-hojeW/2} y={4} width={hojeW} height={22} rx={5} style={{fill:"var(--deep)"}}/>
            <text x={hojeX} y={19} textAnchor="middle" style={{fill:"#fff",fontSize:12,fontWeight:600,fontFamily:"inherit"}}>{hojeTxt}</text>
          </g>

          {/* chuva */}
          <text x={padL-8} y={H-eixoX-8} textAnchor="end" style={{...txt,fontSize:11}}>chuva</text>
          {pts.map((p,i)=>p.chuva>0.5&&(
            <rect key={p.data} x={x(i)-larguraBarra/2} width={larguraBarra}
              y={H-eixoX-4-(p.chuva/maxChuva)*faixaChuva} height={(p.chuva/maxChuva)*faixaChuva}
              style={{fill:"var(--blue)",opacity:p.previsto?.35:.65}}/>
          ))}
          {ticks.map(t=>(
            <g key={t.i}>
              <line x1={x(t.i)} x2={x(t.i)} y1={base} y2={base+4} style={{stroke:"var(--border-med)"}}/>
              <text x={x(t.i)} y={H-4} textAnchor={t.i===0?"start":"middle"} style={txt}>{t.txt}</text>
            </g>
          ))}

          {ph&&(
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H-eixoX} style={{stroke:"var(--text-2)",strokeWidth:1}}/>
              <circle cx={x(hover)} cy={y(ph.altura)} r={4.5} style={{fill:"var(--text)",stroke:"var(--bg-card)",strokeWidth:2}}/>
            </g>
          )}
          <rect x={padL} y={0} width={larg} height={H} fill="transparent"/>
        </svg>
        {ph&&(
          <div className="grafico-tip" style={{left:x(hover)>W-214?x(hover)-206:x(hover)+12,top:padT}}>
            <strong>{fmtData(ph.data)}{ph.previsto&&<em> · previsão</em>}</strong>
            <span>Altura estimada: <b>{fmtCm(ph.altura)}</b></span>
            {ph.t!=null&&<span>Temperatura média: <b>{Math.round(ph.t)} °C</b></span>}
            <span>Chuva: <b>{Math.round(ph.chuva||0)} mm</b></span>
          </div>
        )}
      </div>
      <div className="grafico-legenda">
        <span><i className="leg-linha"/> altura estimada com o clima real</span>
        <span><i className="leg-linha leg-tracejada"/> previsão</span>
        <span><i className="leg-corte"/> ponto de corte</span>
        <span><i className="leg-atraso"/> período atrasada</span>
        <span><i className="leg-chuva"/> chuva do dia</span>
      </div>
    </div>
  );
}

// Régua vertical: a altura de hoje comparada com o ponto de corte.
function ReguaAltura({m,h=320}){
  const alt=m.alturaHoje, corte=m.esp.alturaCorte;
  const max0=Math.max(corte*1.5,alt*1.08);
  const passo=passoBonito(max0);
  const max=Math.ceil(max0/passo)*passo;
  const W=270,padT=14,padB=14,x0=52,bw=34;
  const y=(v)=>h-padB-(v/max)*(h-padT-padB);
  const marcas=[];for(let v=0;v<=max;v+=passo) marcas.push(v);
  const perto=Math.abs(y(alt)-y(corte))<34;
  const txt={fill:"var(--text-3)",fontSize:12,fontFamily:"inherit"};
  return(
    <svg width={W} height={h} role="img" aria-label={`Altura hoje ${fmtCm(alt)}, ponto de corte ${corte} cm`}>
      <rect x={x0} y={y(max)} width={bw} height={y(0)-y(max)} rx={4} style={{fill:"var(--bg-soft)",stroke:"var(--border-med)"}}/>
      <rect x={x0} y={y(Math.min(alt,corte))} width={bw} height={y(0)-y(Math.min(alt,corte))} style={{fill:"var(--brand)"}}/>
      {alt>corte&&<rect x={x0} y={y(alt)} width={bw} height={y(corte)-y(alt)} style={{fill:"var(--red)"}}/>}
      {marcas.map(v=>(
        <g key={v}>
          <line x1={x0-6} x2={x0} y1={y(v)} y2={y(v)} style={{stroke:"var(--text-3)"}}/>
          <text x={x0-10} y={y(v)+4} textAnchor="end" style={txt}>{v}</text>
        </g>
      ))}
      <line x1={x0-6} x2={W-4} y1={y(corte)} y2={y(corte)} strokeDasharray="5 3" style={{stroke:"var(--red)",strokeWidth:1.6}}/>
      <text x={x0+bw+8} y={perto&&alt>corte?y(corte)+16:y(corte)-6} style={{...txt,fill:"var(--red-t)",fontWeight:600}}>ponto de corte · {corte} cm</text>
      <line x1={x0+bw} x2={x0+bw+8} y1={y(alt)} y2={y(alt)} style={{stroke:"var(--text)",strokeWidth:2}}/>
      <text x={x0+bw+12} y={perto&&alt<=corte?y(alt)+18:y(alt)+5} style={{fill:"var(--text)",fontSize:14,fontWeight:700,fontFamily:"inherit"}}>
        {m.limitada?"mais de ":""}{fmtCm(alt)} hoje
      </text>
      <text x={0} y={y(max)+4} style={txt}>cm</text>
    </svg>
  );
}

// Foto grande da área; clicar abre em tela cheia.
function FotoArea({r,altura,legenda=true}){
  const [cheia,setCheia]=useState(false);
  useEffect(()=>{
    if(!cheia) return;
    const esc=(e)=>{if(e.key==="Escape") setCheia(false);};
    document.addEventListener("keydown",esc);
    return()=>document.removeEventListener("keydown",esc);
  },[cheia]);
  if(!r.foto) return(
    <div className="foto-vazia" style={{height:altura}}>
      <Camera size={30}/>
      <strong>Sem foto desta área</strong>
      <span>Adicione uma foto em Editar ou na próxima vistoria.</span>
    </div>
  );
  return(
    <>
      <button className="foto-grande" style={{height:altura}} onClick={()=>setCheia(true)} aria-label="Abrir foto em tela cheia">
        <img src={r.foto} alt={`Foto da vistoria em ${r.local}`}/>
        {legenda&&<span className="foto-legenda">Foto de {r.data?fmtData(r.data):"—"} · clique para ampliar</span>}
      </button>
      {cheia&&(
        <div className="lightbox" onClick={()=>setCheia(false)} role="dialog" aria-label="Foto em tela cheia">
          <img src={r.foto} alt={`Foto da vistoria em ${r.local}`} onClick={e=>e.stopPropagation()}/>
          <button className="lightbox-fechar" onClick={()=>setCheia(false)} aria-label="Fechar"><X size={22}/></button>
          <p className="lightbox-legenda">{r.local} · foto de {r.data?fmtData(r.data):"—"}</p>
        </div>
      )}
    </>
  );
}

function Detalhe({registro:r,voltar,registrarCorte,atualizar,tema}){
  const [editandoInline,setEditandoInline]=useState(false);
  const [registrando,setRegistrando]=useState(false);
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
  const m=modelo(r);
  const esp=especieDe(r);
  const sit=situacao(r);
  const ritmo=ritmoSemanal(esp);
  const cortada=r.status==="cortada";
  const handleCorte=async()=>{setRegistrando(true);await registrarCorte(r);setRegistrando(false);voltar();};

  const diferenca=m?m.alturaHoje-esp.alturaCorte:0;
  const quando=!m||!m.dataCorte?"":m.diasParaCorte===0?"hoje":m.diasParaCorte===1?"amanhã":`em ${fmtData(m.dataCorte)}`;
  const fraseAltura=!m?"":diferenca>=0
    ?`Está ${m.limitada?"mais de ":""}${fmtCm(diferenca)} acima do ponto de corte${m.dataCorte&&m.diasParaCorte<0?` desde ${fmtData(m.dataCorte)}`:""}.`
    :`Faltam ${fmtCm(-diferenca)}: chega ao ponto de corte ${quando||"em breve"}.`;

  const cabecalho=(
    <div className="det-head">
      <div className="det-head-txt">
        <div className="det-titulo">
          <h2>{r.local}</h2>
          <span className={`prazo prazo-${sit.sit}`}>{sit.texto}</span>
        </div>
        <p className="det-meta">
          {r.bairro}{r.metragem?` · ${fmtM2(Number(r.metragem)||0)}`:""} · {r.especie?esp.nome:"espécie não informada"}
        </p>
      </div>
      <div className="det-acoes">
        <button className="btn-pdf" onClick={()=>gerarPDFIndividual(r)}><FileText size={16}/><span>Exportar PDF</span></button>
        <button className="btn-pdf" onClick={()=>setEditandoInline(true)}><Pencil size={16}/><span>Editar</span></button>
        <button className="btn-new" onClick={handleCorte} disabled={registrando}>
          {registrando?<Loader2 size={16} style={{animation:"spin 1s linear infinite"}}/>:<Scissors size={16}/>}
          {registrando?"Registrando...":"Registrar corte"}
        </button>
      </div>
    </div>
  );

  const stats=(
    <div className="det-stats det-stats4">
      <div className="det-stat">
        <span>Altura estimada hoje</span>
        <strong>{m?`${m.limitada?"+":""}${fmtCm(m.alturaHoje)}`:"—"}</strong>
      </div>
      <div className="det-stat">
        <span>Ponto de corte</span>
        <strong>{fmtCm(esp.alturaCorte)}</strong>
      </div>
      <div className="det-stat">
        <span>Situação</span>
        <strong className={`det-stat-sit sit-txt-${sit.sit}`}>{sit.texto}</strong>
      </div>
      <div className="det-stat">
        <span>{cortada?"Último corte":"Última vistoria"}</span>
        <strong>{r.data?fmtDia(r.data):"—"}</strong>
        <em>{haQuanto(r.data)}</em>
      </div>
    </div>
  );

  const nota=m&&!r.especie&&(
    <p className="det-nota">
      A espécie desta área não foi informada, então usei valores médios. Clique em <strong>Editar</strong> e escolha a espécie para uma estimativa melhor.
    </p>
  );

  const grafico=(alt)=>(
    <section className="painel">
      <div className="painel-head">
        <h2>Crescimento da grama</h2>
        <span>estimativa dia a dia pelo clima de Santos · passe o mouse para ver cada dia</span>
      </div>
      <div className="painel-corpo">
        {m?<GraficoCrescimento m={m} altura={alt} marco={cortada?"corte":"vistoria"}/>:<p className="det-nota">Carregando o clima de Santos…</p>}
        {nota}
      </div>
    </section>
  );

  const ficha=(
    <section className="painel">
      <div className="painel-head"><h2>Ficha da área</h2></div>
      <dl className="ficha">
        <div><dt>Espécie</dt><dd>{r.especie?<span>{esp.nome} <small>{esp.cientifico}</small></span>:<>Não informada<small>usando valores médios</small></>}</dd></div>
        <div><dt>Altura após o corte</dt><dd>{fmtCm(esp.alturaIdeal)}</dd></div>
        <div><dt>Ponto de corte</dt><dd>{fmtCm(esp.alturaCorte)}</dd></div>
        {ritmo!=null&&<div><dt>Ritmo nesta semana</dt><dd>{fmtCm(ritmo)} por semana</dd></div>}
        <div><dt>{cortada?"Último corte":"Última vistoria"}</dt><dd>{r.data?fmtData(r.data):"—"}</dd></div>
        {r.empresa&&<div><dt>Empresa</dt><dd>{r.empresa}</dd></div>}
        {r.obs&&<div><dt>Observações</dt><dd className="ficha-obs">{r.obs}</dd></div>}
      </dl>
      {r.especie&&<p className="ficha-nota">{esp.nome}: {esp.nota.charAt(0).toLowerCase()+esp.nota.slice(1)}</p>}
    </section>
  );

  // Histórico: por enquanto só existe o cadastro e o último corte/vistoria.
  const diaCadastro=r.criado_em?isoDia(new Date(r.criado_em)):null;
  const oQueFoi=cortada
    ?`Corte · ficou com ${fmtCm(m?m.alturaInicio:esp.alturaIdeal)}`
    :`Vistoria${m?` · grama com ${fmtCm(m.alturaInicio)}`:""}`;
  const eventos=[];
  if(r.data) eventos.push({data:r.data,txt:diaCadastro===r.data?`Cadastro e ${oQueFoi.charAt(0).toLowerCase()+oQueFoi.slice(1)}`:oQueFoi,corte:cortada});
  if(diaCadastro&&diaCadastro!==r.data) eventos.push({data:diaCadastro,txt:"Cadastro da área",corte:false});
  eventos.sort((a,b)=>a.data<b.data?1:-1);
  const historico=(
    <section className="painel historico">
      <div className="painel-head"><h2>Histórico</h2></div>
      <table className="hist-tabela">
        <thead><tr><th>Data</th><th>O que foi feito</th></tr></thead>
        <tbody>
          {eventos.length?eventos.map((e,i)=>(
            <tr key={i}>
              <td>{fmtData(e.data)}</td>
              <td><span className={`hist-ponto${e.corte?" hist-corte":""}`}/>{e.txt}</td>
            </tr>
          )):<tr><td colSpan={2}>Nada registrado ainda.</td></tr>}
        </tbody>
      </table>
      <p className="hist-nota">Por enquanto o site guarda só o cadastro e o último {cortada?"corte":"registro"} de cada área.</p>
    </section>
  );

  return(
    <div className="detalhe">
      <div><button className="btn-voltar-detalhe" onClick={voltar}><ArrowLeft size={14}/> Voltar</button></div>
      {cabecalho}
      <div className="det-regua-grid">
        <FotoArea r={r} altura={420}/>
        <section className="painel regua-painel">
          <div className="painel-head"><h2>Altura agora</h2></div>
          <div className="regua-corpo">
            {m?<ReguaAltura m={m} h={260}/>:<p className="det-nota">Carregando o clima de Santos…</p>}
            {m&&<p className={`regua-frase sit-txt-${sit.sit}`}>{fraseAltura}</p>}
          </div>
        </section>
      </div>
      {stats}
      {grafico(320)}
      <div className="det-duas">
        {ficha}
        {historico}
      </div>
    </div>
  );
}

// Escolha da espécie no formulário. Clicar de novo desmarca.
function EspecieSelect({value,onChange}){
  return(
    <>
      <div className="especie-btns">
        {Object.entries(ESPECIES).map(([k,e])=>(
          <button key={k} type="button" className={`especie-btn ${value===k?"selecionado":""}`}
            aria-pressed={value===k} onClick={()=>onChange(value===k?"":k)}>
            <strong>{e.nome}</strong>
            <em>{e.cientifico}</em>
            <span>Cortar com {e.alturaCorte} cm</span>
          </button>
        ))}
      </div>
      <span className="form-hint">Não sabe a espécie? Escolha "Não identificada": o sistema usa valores médios.</span>
    </>
  );
}

// ── VISTORIA ─────────────────────────────────────────────────────────────────
function Vistoria({salvar,voltar}){
  const [form,setForm]=useState({
    local:"",bairros:[],metragem:"",
    data:new Date().toISOString().split("T")[0],
    status:"",altura:"",especie:"",diasCorte:"",obs:"",foto:null,empresa:"",
    latitude:null,longitude:null,geometria:null,
  });
  const [erro,setErro]=useState("");
  const [salvando,setSalvando]=useState(false);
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
    set("foto",await enviarFoto(file));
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
        <p style={{fontSize:13,color:"var(--text-2)"}}>Preencha os dados da área e, se puder, tire uma foto.</p>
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
              <span><CheckCircle2 size={14}/>{form.geometria?`${form.geometria.tipo==="poligono"?"Polígono":"Linha"} com ${pontosDesenho.length} pontos`:"Ponto marcado"}</span>
              <button className="btn-limpar-coord" onClick={limparDesenho}>Remover</button>
            </div>
          )}
          {mapaAberto&&(
            <>
              <div className="draw-toolbar">
                <span style={{fontSize:10,fontWeight:800,color:"var(--text-3)",textTransform:"uppercase",letterSpacing:".06em"}}>Modo:</span>
                {[{id:"ponto",Icone:MapPin,label:"Ponto"},{id:"poligono",Icone:Hexagon,label:"Polígono"},{id:"linha",Icone:Spline,label:"Linha"}].map(m=>(
                  <button key={m.id} className={`draw-btn ${modoDesenho===m.id?"ativo":""}`} onClick={()=>{setModoDesenho(m.id);limparDesenho();}}>
                    <m.Icone size={14}/> {m.label}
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
        <h3 className="secao-titulo">Foto da área</h3>
        <div className="upload-area">
          <label className="upload-label">
            <input type="file" accept="image/*" onChange={handleFoto} style={{display:"none"}}/>
            {!form.foto?(
              <div className="upload-placeholder">
                <div className="upload-icon"><Camera size={28}/></div>
                <p style={{fontSize:14,fontWeight:700,marginBottom:4,color:"var(--text)"}}>Clique para enviar foto</p>
                <p style={{fontSize:12,color:"var(--text-3)"}}>JPG, PNG até 10MB</p>
              </div>
            ):(
              <div className="upload-preview">
                <img src={form.foto} alt="preview"/>
                <div className="upload-trocar">Clique para trocar a foto</div>
              </div>
            )}
          </label>
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Espécie da grama</h3>
        <EspecieSelect value={form.especie} onChange={v=>set("especie",v)}/>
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
            </button>
          ))}
        </div>
      </div>
      <div className="card vistoria-secao">
        <h3 className="secao-titulo">Detalhes adicionais</h3>
        <div className="form-grid">
          <div className="form-group full"><label>Prazo fixo em dias (reserva)</label><input type="number" placeholder="Ex: 7" value={form.diasCorte} onChange={e=>set("diasCorte",e.target.value)}/><span className="form-hint">O prazo é calculado pelo clima e pela espécie. Este número só vale se a previsão do tempo não carregar.</span></div>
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
      <p className="vazio">Nenhum aviso pendente.</p>
    </div>
  );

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
    "Ação imediata":visiveis.filter(n=>["critico","atrasado"].includes(n.tipo)),
    "Atenção":visiveis.filter(n=>["urgente","atencao"].includes(n.tipo)),
    "Recentes":visiveis.filter(n=>n.tipo==="novo"),
    "Tranquilas":visiveis.filter(n=>n.tipo==="ok"),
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
                        {[n.registro.local,n.registro.bairro,n.registro.metragem?`${n.registro.metragem} m²`:null].filter(Boolean).map((tag,j)=>(
                          <span key={j} style={{fontSize:10,background:isDark?"rgba(255,255,255,.06)":"rgba(0,0,0,.06)",padding:"2px 7px",borderRadius:99,border:`1px solid ${c.borda}`,color:c.texto,fontWeight:600}}>{tag}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:5,flexShrink:0}}>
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
          <div style={{width:52,height:52,borderRadius:"50%",background:"var(--brand-soft)",color:"var(--brand-text)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:600,flexShrink:0}}>V</div>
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
        const diff=diasParaCorte(r);
        return(
          <div key={r.id} className={`recente-item ${onClick?"clicavel":""}`} onClick={()=>onClick&&onClick(r)}>
            <div className="recente-thumb">{r.foto?<img src={r.foto} alt=""/>:<Leaf size={18}/>}</div>
            <div className="recente-info">
              <strong>{r.local}</strong>
              <span>{r.bairro}{r.metragem?` · ${r.metragem}m²`:""}</span>
              <span>{new Date(r.data+"T12:00:00").toLocaleDateString("pt-BR")}</span>
            </div>
            <div className="recente-direita">
              <span className="badge" style={{background:cores.bg,color:cores.texto,border:`1px solid ${cfg.cor}30`}}><><StatusDot statusKey={status}/> {cfg.label}</></span>
              <span className="dias" style={{color:diff<=0?"var(--red-t)":"var(--text-3)"}}>{diff<0?"Atrasado":diff===0?"Hoje":`Em ${diff} d`}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}