// Crescimento da grama pelo clima.
//
// Ideia: grama de clima quente quase não cresce abaixo de 10 °C. Cada grau acima
// disso, em um dia, é um "grau-dia". Somando os graus-dia desde o último corte dá
// para estimar quanto a grama cresceu. Pouca chuva na semana deixa o ritmo mais lento.
//
// Os números de cada espécie são valores de partida, tirados de recomendações
// de manejo. O ideal é ajustá-los com medições feitas em campo.

export const ESPECIES={
  esmeralda:{
    nome:"Esmeralda",cientifico:"Zoysia japonica",
    alturaIdeal:3,alturaCorte:5,taxa:0.9,alturaMax:15,
    nota:"Cresce devagar. Pede sol pleno; comum em jardins e praças.",
  },
  saocarlos:{
    nome:"São Carlos",cientifico:"Axonopus compressus",
    alturaIdeal:4,alturaCorte:7,taxa:1.3,alturaMax:25,
    nota:"Folha larga, aguenta meia-sombra.",
  },
  batatais:{
    nome:"Batatais",cientifico:"Paspalum notatum",
    alturaIdeal:5,alturaCorte:10,taxa:1.8,alturaMax:40,
    nota:"Rústica e resistente à seca; comum em canteiros e encostas.",
  },
  bermuda:{
    nome:"Bermuda",cientifico:"Cynodon dactylon",
    alturaIdeal:3,alturaCorte:5,taxa:1.6,alturaMax:30,
    nota:"Cresce rápido no calor; usada em campos esportivos.",
  },
  santoagostinho:{
    nome:"Santo Agostinho",cientifico:"Stenotaphrum secundatum",
    alturaIdeal:6,alturaCorte:9,taxa:1.4,alturaMax:30,
    nota:"Folha larga, boa para beira-mar e meia-sombra.",
  },
  mista:{
    nome:"Não identificada",cientifico:"Gramado misto",
    alturaIdeal:5,alturaCorte:12,taxa:2.2,alturaMax:50,
    nota:"Valores médios de gramado de área pública.",
  },
};

const TEMP_BASE=10;      // °C abaixo da qual a grama praticamente para
const CHUVA_BOA=15;      // mm em 7 dias para crescer sem limitação de água
const LAT=-23.96,LON=-46.33; // Santos
const FUSO="America%2FSao_Paulo";

export function especieDe(r){
  return ESPECIES[r?.especie]||ESPECIES.mista;
}

// ── datas em texto AAAA-MM-DD, no horário local ─────────────────────────────
const dois=(n)=>String(n).padStart(2,"0");
export const isoDia=(d)=>`${d.getFullYear()}-${dois(d.getMonth()+1)}-${dois(d.getDate())}`;
const deIso=(s)=>new Date(s+"T12:00:00");
export const somarDias=(s,n)=>{const d=deIso(s);d.setDate(d.getDate()+n);return isoDia(d);};
export const diasEntre=(a,b)=>Math.round((deIso(b)-deIso(a))/86400000);

// ── clima: histórico (desde a vistoria mais antiga) + previsão de 16 dias ────
async function baixarClima(desde){
  const hoje=isoDia(new Date());
  const dias={};
  const juntar=(daily,substituir)=>{
    (daily?.time||[]).forEach((t,i)=>{
      const temp=daily.temperature_2m_mean?.[i];
      const chuva=daily.precipitation_sum?.[i];
      if(temp==null) return;
      if(substituir||!dias[t]) dias[t]={t:temp,chuva:chuva||0};
    });
  };
  const fimHistorico=somarDias(hoje,-3);
  const pedidos=[];
  if(desde<fimHistorico){
    pedidos.push(
      fetch(`https://archive-api.open-meteo.com/v1/archive?latitude=${LAT}&longitude=${LON}`
        +`&start_date=${desde}&end_date=${fimHistorico}&daily=temperature_2m_mean,precipitation_sum&timezone=${FUSO}`)
        .then(r=>r.json()).then(d=>juntar(d.daily,true)).catch(()=>{})
    );
  }
  const previsao=fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}`
    +`&daily=temperature_2m_mean,precipitation_sum&past_days=14&forecast_days=16&timezone=${FUSO}`)
    .then(r=>r.json());
  await Promise.all(pedidos);
  // o histórico tem prioridade; a previsão completa os dias recentes e os futuros
  juntar((await previsao).daily,false);
  return{desde,hoje,dias};
}

// Média dos últimos 30 dias, usada para projetar além da previsão de 16 dias.
function mediaRecente(dias,hoje){
  let t=0,chuva=0,n=0;
  for(let i=1;i<=30;i++){
    const d=dias[somarDias(hoje,-i)];
    if(d){t+=d.t;chuva+=d.chuva;n++;}
  }
  return n?{t:t/n,chuva:chuva/n}:{t:22,chuva:4};
}

export async function carregarClima(desde){
  const hoje=isoDia(new Date());
  try{
    const salvo=JSON.parse(localStorage.getItem("gramasp-clima")||"null");
    if(salvo&&salvo.hoje===hoje&&salvo.desde<=desde) return{...salvo,media:mediaRecente(salvo.dias,hoje)};
  }catch(e){}
  const c=await baixarClima(desde);
  if(Object.keys(c.dias).length<20) throw new Error("clima incompleto");
  try{localStorage.setItem("gramasp-clima",JSON.stringify(c));}catch(e){}
  return{...c,media:mediaRecente(c.dias,hoje)};
}

// O clima carregado fica guardado aqui; as telas leem via modelo(r).
let CLIMA=null;
const memo=new Map();
export function definirClima(c){CLIMA=c;memo.clear();}
export const climaPronto=()=>!!CLIMA;

// ── simulação ────────────────────────────────────────────────────────────────
const ALTURA_POR_STATUS={cortada:0,baixa:0.2,media:0.6,alta:1,critico:1.3};

function alturaInicial(r,esp){
  const txt=String(r.altura||"").replace(",",".");
  const n=parseFloat(txt);
  // "0 cm" é o que o botão "Registrar corte" grava: a grama ficou na altura ideal
  if(Number.isFinite(n)&&n>0&&n<100&&!/\d\.\d{3}/.test(txt)) return n;
  const frac=ALTURA_POR_STATUS[r.status]??0;
  return esp.alturaIdeal+frac*(esp.alturaCorte-esp.alturaIdeal);
}

function crescimentoDoDia(esp,clima,dataIso){
  const dia=clima.dias[dataIso]||clima.media;
  let chuva7=0;
  for(let k=0;k<7;k++) chuva7+=(clima.dias[somarDias(dataIso,-k)]||clima.media).chuva;
  const agua=Math.min(1,0.4+0.6*chuva7/CHUVA_BOA);
  return esp.taxa/100*Math.max(0,dia.t-TEMP_BASE)*agua;
}

// Quanto essa espécie cresceu nos últimos 7 dias (cm), pelo clima real.
export function ritmoSemanal(esp){
  if(!CLIMA) return null;
  const hoje=isoDia(new Date());
  let total=0;
  for(let i=0;i<7;i++) total+=crescimentoDoDia(esp,CLIMA,somarDias(hoje,-i));
  return total;
}

// Simula a altura dia a dia desde a vistoria até depois do ponto de corte.
// Devolve null se o clima ainda não carregou (as telas usam o prazo fixo).
export function modelo(r){
  if(!CLIMA||!r?.data||!/^\d{4}-\d{2}-\d{2}$/.test(r.data)) return null;
  const chave=`${r.id}|${r.data}|${r.altura}|${r.status}|${r.especie}`;
  if(memo.has(chave)) return memo.get(chave);

  const esp=especieDe(r);
  const hoje=isoDia(new Date());
  const inicio=r.data;
  let h=alturaInicial(r,esp);
  const alturaInicio=h;
  const d0=CLIMA.dias[inicio]||{};
  const pontos=[{data:inicio,altura:h,chuva:d0.chuva||0,t:d0.t??null,previsto:inicio>hoje}];
  let dataCorte=h>=esp.alturaCorte?inicio:null;
  let alturaHoje=inicio>=hoje?h:null;
  let limitada=false;

  for(let i=1;i<=500;i++){
    const ds=somarDias(inicio,i);
    h+=crescimentoDoDia(esp,CLIMA,ds);
    if(h>=esp.alturaMax){h=esp.alturaMax;limitada=true;}
    const real=CLIMA.dias[ds];
    pontos.push({data:ds,altura:h,chuva:real?real.chuva:0,t:real?real.t:null,previsto:ds>hoje});
    if(ds===hoje) alturaHoje=h;
    if(!dataCorte&&h>=esp.alturaCorte) dataCorte=ds;
    // para depois de hoje, quando já achou o ponto de corte e mostrou um pouco do futuro
    if(ds>=hoje&&dataCorte&&ds>=somarDias(hoje,10)&&ds>=somarDias(dataCorte,4)) break;
  }

  const res={
    esp,inicio,alturaInicio,pontos,dataCorte,
    alturaHoje:alturaHoje??h,
    limitada:limitada&&(alturaHoje??h)>=esp.alturaMax,
    diasParaCorte:dataCorte?diasEntre(hoje,dataCorte):999,
  };
  memo.set(chave,res);
  return res;
}
