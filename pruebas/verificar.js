// ============================================================
//  PRUEBAS AUTOMÁTICAS
//  Abren index.html en un navegador de mentira (jsdom) con una base de datos
//  simulada, y comprueban que la aplicación hace lo que debe.
//
//  Cómo ejecutarlas:
//     npm install jsdom        (una sola vez, en cualquier carpeta)
//     node pruebas/verificar.js
//
//  Si falla alguna, sale su nombre y el programa termina con error.
// ============================================================
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.join(__dirname, "..");

const DEPS = [
  { id:1, nombre:"Programación",       max_fuera:2, orden:1 },
  { id:2, nombre:"Oficina Intermedia", max_fuera:3, orden:2 }
];
// Nombres y correos de mentira: aquí no va ningún dato real de nadie.
const PERSONAS = [
  { id:1, nombre:"Ana",    email:"ana@ejemplo.com",    color:"808000", dias_anuales:22, bolsa_horas:20, orden:1, turno:"ciclo3", departamento_id:1, horario:null },
  { id:2, nombre:"Bruno",  email:"bruno@ejemplo.com",  color:"E15759", dias_anuales:22, bolsa_horas:20, orden:2, turno:"ciclo2", departamento_id:1, horario:null },
  { id:3, nombre:"Carmen", email:"carmen@ejemplo.com", color:"59A14F", dias_anuales:19, bolsa_horas:45, orden:3, turno:"ciclo1", departamento_id:1, horario:null },
  { id:8, nombre:"Dani",   email:"dani@ejemplo.com",   color:"17BECF", dias_anuales:22, bolsa_horas:20, orden:8, turno:"tarde",   departamento_id:2, horario:"8,8,8,8,8" },
  { id:9, nombre:"Elena",  email:"elena@ejemplo.com",  color:"9467BD", dias_anuales:22, bolsa_horas:20, orden:9, turno:"impar",   departamento_id:2, horario:"8,8,8,8,8" },
  { id:10,nombre:"Fran",   email:"fran@ejemplo.com",   color:"8C564B", dias_anuales:22, bolsa_horas:20, orden:10,turno:"partido", departamento_id:2, horario:"8.5,8.5,8.5,8.5,6" }
];
const DB = {
  departamentos: DEPS,
  personas: PERSONAS,
  ajustes: [{clave:"year",valor:"2026"},{clave:"max_fuera",valor:"2"},{clave:"horas_por_dia",valor:"8"}],
  festivos: [{fecha:"2026-01-01"},{fecha:"2026-12-25"},{fecha:"2027-01-01"}],
  marcas: [], admins: [{email:"ana@ejemplo.com"}], perfiles: [], logs: []
};

function mk(rows){
  const q = { _r: rows.map(r=>({...r})),
    select(){return q}, order(){return q}, limit(){return q},
    eq(c,v){ q._r=q._r.filter(r=>r[c]===v); return q },
    ilike(c,v){ const s=String(v).toLowerCase(); q._r=q._r.filter(r=>String(r[c]||"").toLowerCase()===s); return q },
    then(res,rej){ return Promise.resolve({data:q._r,error:null}).then(res,rej) } };
  return q;
}

async function entrar(email){
  const html = fs.readFileSync(path.join(ROOT,"index.html"),"utf8");
  const dom = new JSDOM(html,{runScripts:"outside-only",pretendToBeVisual:true,url:"https://example.com/"});
  const { window } = dom; window.confirm = () => true;
  const chan = { on(){return chan}, subscribe(){return chan} };
  const esAdm = DB.admins.map(a=>a.email.toLowerCase()).includes(email.toLowerCase());
  const miDep = (PERSONAS.find(p=>p.email.toLowerCase()===email.toLowerCase())||{}).departamento_id || null;
  window.supabase = { createClient: () => ({
    auth:{ getSession:async()=>({data:{session:{user:{email}}}}), onAuthStateChange:()=>{},
           signInWithPassword:async()=>({error:null}), signOut:async()=>{}, updateUser:async()=>({error:null}) },
    rpc: async fn => ({ data: fn==="is_admin" ? esAdm : null, error:null }),
    // Simula las reglas del servidor: si no eres admin, solo ves tu departamento
    from: t => {
      let rows = DB[t] || [];
      if (!esAdm){
        if (t==="personas") rows = rows.filter(p=>p.departamento_id===miDep);
        if (t==="marcas")   rows = rows.filter(m=>{ const p=PERSONAS.find(x=>x.id===m.persona_id); return p && p.departamento_id===miDep; });
      }
      return mk(rows);
    },
    channel: () => chan
  })};
  const run = f => window.eval(fs.readFileSync(path.join(ROOT,f),"utf8"));
  run("config.js"); run("store.js"); run("app.js");
  await new Promise(r=>setTimeout(r,500));
  return window;
}

let fallos = 0;
const ok = (c,m) => { console.log((c?"  ✔ ":"  ❌ ")+m); if(!c) fallos++; };

(async () => {
  const HOY = new Date().getFullYear();

  console.log("\n[1] Arranque y navegación por años");
  DB.marcas.length = 0;
  let w = await entrar("ana@ejemplo.com"), doc = w.document;
  const anio = () => doc.getElementById("hdrYear").textContent;
  const mes  = () => doc.getElementById("mesActual").textContent;

  ok(anio() === String(HOY), "Abre por el año en curso (" + anio() + ")");
  ok(doc.getElementById("btnAnioPrev") && doc.getElementById("btnAnioNext"),
     "Hay flechas de año junto al título");
  ok(doc.querySelectorAll(".anio-head .btn-anio-prev").length === 1 &&
     doc.querySelectorAll(".anio-head .btn-anio-next").length === 1,
     "Y otras en la vista anual, que es donde más falta hacen");

  doc.getElementById("btnAnioNext").click();
  ok(anio() === String(HOY+1), "▶ pasa al año siguiente (" + anio() + ")");
  ok(mes().endsWith(String(HOY+1)), "Y el calendario del mes le sigue: " + mes());

  doc.getElementById("btnAnioPrev").click();
  doc.getElementById("btnAnioPrev").click();
  ok(anio() === String(HOY-1), "◀ retrocede dos años (" + anio() + ")");

  doc.getElementById("btnHoy").click();
  ok(anio() === String(HOY), "«Hoy» devuelve al año en curso, no solo al mes");
  ok(mes().endsWith(String(HOY)), "Y al mes de hoy: " + mes());

  // los dos juegos de flechas marcan el mismo año
  const rotulos = () => [...doc.querySelectorAll(".anio-txt")].map(e=>e.textContent);
  doc.querySelector(".anio-head .btn-anio-next").click();
  ok(rotulos().length === 2 && rotulos().every(t => t === String(HOY+1)),
     "Las flechas de la vista anual mueven el mismo año, y los dos rótulos van a la par (" + rotulos().join(" / ") + ")");
  doc.getElementById("btnHoy").click();

  console.log("\n[2] El calendario es el del año que se está viendo");
  // 2028 empieza en sábado y 2026 en jueves: si cambia el año, cambia la rejilla
  const cabecera = () => [...doc.querySelectorAll("#tablaCal thead th")].slice(1,4).map(t=>t.textContent).join("|");
  doc.getElementById("btnHoy").click();
  while (doc.getElementById("hdrYear").textContent !== "2026") doc.getElementById("btnAnioPrev").click();
  // hacia atrás, que ir hacia delante desde diciembre ya cambia de año
  while (!mes().startsWith("Enero")) doc.getElementById("btnPrev").click();
  const c2026 = cabecera();
  doc.getElementById("btnAnioNext").click(); doc.getElementById("btnAnioNext").click();
  const c2028 = cabecera();
  ok(mes() === "Enero 2028", "Al cambiar de año se mantiene el mes: " + mes());
  ok(c2026 !== c2028, "Los días de la semana se recalculan por año (" + c2026 + " vs " + c2028 + ")");

  console.log("\n[2b] Las flechas de mes cruzan el cambio de año");
  // de diciembre a enero del siguiente, y de enero hacia atrás a diciembre
  while (doc.getElementById("hdrYear").textContent !== "2026") doc.getElementById("btnAnioPrev").click();
  while (!mes().startsWith("Diciembre")) doc.getElementById("btnNext").click();
  ok(mes() === "Diciembre 2026", "Partimos de " + mes());
  doc.getElementById("btnNext").click();
  ok(mes() === "Enero 2027", "▶ desde diciembre pasa a enero del año siguiente: " + mes());
  ok(anio() === "2027", "Y el año de arriba se entera (" + anio() + ")");
  doc.getElementById("btnPrev").click();
  ok(mes() === "Diciembre 2026" && anio() === "2026", "◀ desde enero vuelve a diciembre del anterior: " + mes());
  // y el bloque de horas por semana, que tiene mes propio, también
  const mesHS = () => doc.querySelector("#horasSemana .hs-mes").textContent;
  ok(mesHS() === "Diciembre 2026", "Las tarjetas de horas acompañan: " + mesHS());
  doc.getElementById("hsNext").click();
  ok(mesHS() === "Enero 2027", "Sus flechas también cruzan de año: " + mesHS());
  ok(mes() === "Diciembre 2026", "Sin arrastrar al calendario de arriba: " + mes());
  // doce meses seguidos hacia atrás tienen que dejar el año justo uno antes
  doc.getElementById("btnHoy").click();
  const mes0 = mes();
  for (let i=0; i<12; i++) doc.getElementById("btnPrev").click();
  ok(anio() === String(HOY-1), "Doce meses atrás = un año justo (" + anio() + ")");
  for (let i=0; i<12; i++) doc.getElementById("btnNext").click();
  ok(mes() === mes0 && anio() === String(HOY), "Y doce hacia delante devuelven al punto de partida: " + mes());

  console.log("\n[3] Las vacaciones se guardan y se ven en su año");
  DB.marcas.length = 0;
  DB.marcas.push({persona_id:1, fecha:"2026-03-10", valor:"X"});
  DB.marcas.push({persona_id:1, fecha:"2027-03-10", valor:"X"});
  DB.marcas.push({persona_id:1, fecha:"2027-03-11", valor:"X"});
  w = await entrar("ana@ejemplo.com"); doc = w.document;
  const irAlAnio = a => { let g=0; while (doc.getElementById("hdrYear").textContent !== String(a) && g++ < 40)
    doc.getElementById(+doc.getElementById("hdrYear").textContent < a ? "btnAnioNext" : "btnAnioPrev").click(); };
  // Primero el mes (las flechas de mes pueden cambiar el año) y luego el año,
  // que las suyas respetan el mes.
  const irA = (a, nombreMes) => {
    let g = 0;
    while (!mes().startsWith(nombreMes) && g++ < 24) doc.getElementById("btnNext").click();
    irAlAnio(a);
  };
  const marcada = f => !!doc.querySelector(`#tablaCal td[data-fecha="${f}"]`)?.textContent.trim();

  irA(2026, "Marzo");
  ok(marcada("2026-03-10") && !marcada("2026-03-11"), "En 2026 se ve su día de 2026 y solo ese");
  irAlAnio(2027);
  ok(marcada("2027-03-10") && marcada("2027-03-11"), "En 2027 se ven los dos días de 2027");

  console.log("\n[4] El resumen cuenta cada año por separado");
  // los días anuales son 22: si mezclara años, saldrían 3 cogidos y 19 restantes
  const fila = () => [...doc.querySelectorAll("#tablaResumen tbody tr")]
    .find(tr => tr.textContent.includes("Ana"));
  const celdas = () => [...fila().querySelectorAll("td")].map(td=>td.textContent.trim());
  doc.querySelector('.tab[data-tab="resumen"]').click();

  irAlAnio(2026);
  doc.querySelector('.tab[data-tab="resumen"]').click();
  let c = celdas();
  ok(c[13] === "1", "En 2026 Ana tiene 1 día cogido (sale " + c[13] + ")");
  ok(c[15] === "21", "Y le quedan 21 de 22 (sale " + c[15] + ")");
  ok(/Resumen de 2026/.test(doc.getElementById("resumenTitulo").textContent),
     "El título dice de qué año es: " + doc.getElementById("resumenTitulo").textContent);

  irAlAnio(2027);
  c = celdas();
  ok(c[13] === "2", "En 2027 tiene 2 días cogidos (sale " + c[13] + ")");
  ok(c[15] === "20", "Y le quedan 20, sin arrastrar los de 2026 (sale " + c[15] + ")");
  ok(/Resumen de 2027/.test(doc.getElementById("resumenTitulo").textContent), "El título cambia de año");

  console.log("\n[5] Festivos y vista anual por año");
  irA(2026, "Diciembre");
  const esFest = f => doc.querySelector(`#tablaCal td[data-fecha="${f}"]`)?.className.includes("festivo");
  ok(esFest("2026-12-25"), "Navidad de 2026 sale como festivo");
  irA(2027, "Diciembre");
  ok(!esFest("2027-12-25"), "La de 2027 no, porque aún no está dada de alta");
  ok(doc.querySelectorAll("#anioGrid .mini-mes").length === 12, "La vista anual sigue teniendo 12 meses");
  const hayDias2027 = [...doc.querySelectorAll("#anioGrid td[data-fecha]")].some(td => td.dataset.fecha.startsWith("2027-"));
  ok(hayDias2027, "Y sus días son del año que se está viendo");

  console.log("\n[5b] La lista de festivos de Ajustes es la del año que se ve");
  // en la base de datos de prueba hay dos de 2026 y uno de 2027
  const filasF = () => [...doc.querySelectorAll("#tablaFestivos tbody tr")]
    .map(tr => tr.dataset.fecha).filter(Boolean);
  irAlAnio(2026);
  doc.querySelector('.tab[data-tab="ajustes"]').click();
  ok(filasF().length === 2 && filasF().every(f => f.startsWith("2026-")),
     "En 2026 solo salen los de 2026 (" + filasF().join(", ") + ")");
  ok(doc.getElementById("tituloFestivos").textContent === "2026", "Y el título dice el año");
  doc.querySelector(".btn-anio-next").click();
  ok(filasF().length === 1 && filasF()[0] === "2027-01-01",
     "Al cambiar de año la lista se actualiza sola (" + filasF().join(", ") + ")");
  ok(doc.getElementById("tituloFestivos").textContent === "2027", "Y el título también");
  doc.querySelector(".btn-anio-next").click();
  ok(filasF().length === 0 && /No hay ningún festivo/.test(doc.getElementById("tablaFestivos").textContent),
     "En un año sin festivos lo dice, en vez de dejar la tabla vacía");
  doc.querySelector('.tab[data-tab="calendario"]').click();

  console.log("\n[6] Lo de siempre sigue funcionando");
  ok(doc.getElementById("depBox").style.display === "flex", "La admin ve el selector de departamento");
  ok(w.maxFueraDep() === 2, "Máximo de Programación: 2");
  doc.getElementById("depSelector").value = "2";
  doc.getElementById("depSelector").dispatchEvent(new w.Event("change"));
  await new Promise(r=>setTimeout(r,150));
  ok(w.maxFueraDep() === 3, "Máximo de Oficina Intermedia: 3");
  ok(doc.getElementById("portada").style.display === "block", "Al abrir la web se ve la portada");
  doc.querySelector("#portada .entrar-app").click();
  ok(doc.getElementById("appRoot").style.display === "block", "Y «Entrar en la app» lleva al calendario");

  w = await entrar("fran@ejemplo.com"); doc = w.document;
  ok(doc.getElementById("depBox").style.display === "none", "Un usuario normal no ve el selector");
  ok(doc.getElementById("tabUsuarios").style.display === "none", "Ni la pestaña Usuarios");
  w.renderAjustes();
  const miFila = doc.querySelector('#tablaPersonas tr[data-id="10"]');
  const otraF  = doc.querySelector('#tablaPersonas tr[data-id="8"]');
  ok(miFila && !miFila.querySelector(".e-dias").disabled, "Puede editar SUS días");
  ok(otraF && otraF.querySelector(".e-dias").disabled,    "Pero no los de otro");

  console.log(fallos ? `\n=== ${fallos} FALLO(S) ===` : "\n=== TODO CORRECTO ✅ ===");
  process.exitCode = fallos ? 1 : 0;
})();
