import { car, parts, files, handbook, catalog, photoLibrary, shown } from './car.js';
import { partPhotos } from './part-photos.js';
import { createAtlas } from './atlas-view.js?v=20261229';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const codeKey = s => normalize(s || '').replace(/[^a-z0-9]/g, '');
const labels = car.assemblyLabels || {};
let viewer, tab = 'parts', selected = null, activeGuide = null, stepIndex = 0, guideLayers = null, catalogGroup = '', photoOnly = false, previewLayers = null, previewView = null;
const content = handbook || { chapters: [], guides: [], photoReferences: [], limitation: 'Sin contenido técnico cargado.' };

function button(text, action, cls) { const b = el('button', text, cls); b.addEventListener('click', action); return b; }
function badge(text) { return el('p', text, 'atlas-badge'); }
function facts(list) {
  const dl = el('dl'); for (const [label, value] of list || []) { dl.append(el('dt',label),el('dd',value)); } return dl;
}
function provenance(sources = []) {
  const box = el('details', null, 'atlas-sources'); box.append(el('summary','Fuentes y trazabilidad'));
  box.append(el('p','El contenido de esta ficha está incorporado en la aplicación. Los enlaces siguientes permiten revisar su procedencia.'));
  for (const s of sources) { const a = el('a', s.title); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; box.append(a); }
  return box;
}
function resetGuide() {
  if (previewLayers) for (const [key,on] of Object.entries(previewLayers)) {
    viewer?.layer(key,on); const box=$('atlas-layers').querySelector(`[data-layer="${key}"]`); if(box)box.checked=on;
  }
  previewLayers = null; previewView = null;
  if (activeGuide) {
    viewer?.showAll();
    for (const [key, on] of Object.entries(guideLayers || {})) {
      viewer?.layer(key,on); const box=$('atlas-layers').querySelector(`[data-layer="${key}"]`); if(box)box.checked=on;
    }
  }
  activeGuide = null; guideLayers = null; stepIndex = 0;
}
function welcome() {
  const r = $('atlas-reader'); r.replaceChildren(el('div','TU BIBLIOTECA DE TALLER','atlas-eyebrow'),el('h2','Explorá el auto por conjuntos'),el('p','Seleccioná una pieza del modelo o de la lista. Abrí Manual para leer el contenido técnico sin salir de esta pantalla. Las Guías ofrecen operaciones paso a paso incorporadas.'),badge('Alcance parcial, visible y documentado'),el('p',content.limitation));
  r.append(el('h3','Qué contiene esta versión'),facts([['Referencias OE',String(catalog.length)],['Referencias con imagen de proveedor',String(catalog.filter(c=>c.photos?.length).length)],['Objetos visuales',String(Object.keys(parts).length)],['Conjuntos',String(Object.keys(files).length)],['Capítulos locales',String(content.chapters.length)],['Guías locales',String(content.guides.length)]]));
  const coverage = content.chapters.find(chapter => chapter.id === content.coverageChapter);
  if (coverage) r.append(button('Ver cobertura del catálogo',()=>openChapter(coverage),'atlas-related'));
  const observed = content.chapters.find(chapter => chapter.id === content.photoReferenceChapter);
  if (observed) r.append(button('Detalles observados en tu auto',()=>openChapter(observed),'atlas-related'));
  if (photoLibrary.owner?.length) r.append(button('Fotos de tu auto',()=>{document.querySelector('[data-tab="photos"]')?.click();openOwnerPhoto(photoLibrary.owner[0]);},'atlas-related'));
  const photos = el('details'); photos.append(el('summary','Cómo se construyó el modelo'));
  photos.append(el('p',content.modelBasis || 'Exterior paramétrico construido observando fotos reales de otra unidad y dimensiones Audi. Los componentes internos no fotografiados son esquemáticos. No es fotogrametría ni una réplica verificada de tu auto.'));
  for (const p of content.photoReferences) { photos.append(el('h4',p.name),el('p',p.used)); }
  r.append(photos,button('Leer alcance del desarme',()=>openChapter(content.chapters.find(c=>c.id==='disassembly'))));
}
function selectPart(id) {
  if (!id || !parts[id]) return;
  selected = id; viewer?.select(id);
  const p = parts[id], r = $('atlas-reader'), record=catalog.find(c=>c.modelPart===id || c.modelParts?.includes(id));
  r.replaceChildren(el('div',labels[p.file] || p.file,'atlas-eyebrow'),el('h2',p.name),badge('Geometría aproximada'));
  const photoKey = record ? 'oe:'+codeKey(record.number)+(record.modelParts?.length?':part:'+id:'') : 'part:'+id;
  const ownerPhotos=(photoLibrary.owner||[]).filter(photo=>photo.parts?.includes(id));
  r.append(partPhotos({key:photoKey,name:p.name,photos:[...ownerPhotos,...(record?.photos?.length?record.photos:ownerPhotos.length?[]:(photoLibrary.assemblies[p.file]||[]))],base:new URL('../'+shown.at,import.meta.url)}));
  r.append(el('p',p.does),facts(p.specs?.map(([a,b])=>[a,b])));
  r.append(el('h3','Número de pieza Audi / OE'));
  if(record)r.append(button(record.number,()=>openCatalog(record),'atlas-oe-number'),el('p','Referencia documentada en catálogo; no confirma que sea la pieza montada en tu auto.'));
  else if(p.number)r.append(el('p',p.number,'atlas-oe-number'));
  else r.append(el('p','Sin referencia verificada para esta unidad. No se asignó un número por semejanza de la malla.','atlas-small'));

  const actions = el('div',null,'atlas-actions');
  actions.append(button('Acercar',()=>viewer?.zoom(id)),button(viewer?.hidden(id)?'Mostrar':'Ocultar',()=>{viewer?.hide(id,!viewer.hidden(id));selectPart(id);}),button('Aislar',()=>viewer?.isolate(true)),button('Ver conjunto',()=>viewer?.isolate(false)));
  r.append(actions,el('h3','Lectura relacionada'));
  const related=content.chapters.filter(c=>c.part===id || (c.id==='engine'&&p.file==='base') || (c.id==='running'&&p.file==='running') || (c.id==='body'&&p.file==='body'));
  for (const c of related.slice(0,3)) r.append(button(c.title,()=>openChapter(c),'atlas-related'));
  r.append(el('p','No se han documentado todas las fijaciones y conexiones de esta pieza. Ocultarla en el visor no constituye una instrucción para desmontarla.','atlas-small'));
}
function openCatalog(record) {
  resetGuide();selected=record.modelPart;
  viewer?.isolate(false);viewer?.select(parts[selected]?selected:null);
  if(parts[selected])viewer?.zoom(selected);else viewer?.zoom();
  const r=$('atlas-reader');r.replaceChildren(el('div','CATÁLOGO AUDI / OE','atlas-eyebrow'),el('h2',record.name),el('p',record.number,'atlas-oe-number'),badge('Referencia documentada · compatibilidad de la unidad pendiente'));
  r.append(partPhotos({key:'oe:'+codeKey(record.number),name:record.name,photos:record.photos||[],base:new URL('../'+shown.at,import.meta.url)}));
  if(parts[selected]){const actions=el('div',null,'atlas-actions');actions.append(button('Aislar pieza en 3D',()=>{viewer?.select(selected);viewer?.isolate(true);viewer?.zoom(selected);}),button('Ver auto completo',()=>viewer?.isolate(false)));r.append(actions);}
  r.append(facts([['Número sin espacios',codeKey(record.number).toUpperCase()],['Referencias anteriores publicadas',(record.previous||[]).join(' · ')||'No documentadas'],['Conjunto',record.group || 'Carrocería'],['Posición en lámina',record.position || 'No registrada'],['Cantidad en posición de catálogo',record.quantity || 'No registrada'],['Notas de la fila',record.side],['Compatibilidad',record.fitment],['Representación 3D',record.geometry],['Consulta de la fuente',record.checked]]));
  for (const application of (record.applications||[]).slice(1)) r.append(el('h3','También figura en '+application.group),facts([['Posición',application.position],['Cantidad de esa posición',application.quantity],['Notas',application.note],['Aplicación',application.fitment]]));
  r.append(el('p','La referencia identifica un producto de catálogo. Antes de usarla como repuesto de este auto deben coincidir la aplicación, los códigos PR y las sustituciones vigentes. La malla es una ilustración.'),provenance([...new Set([record.source,...(record.applications || []).map(application=>application.source)].filter(Boolean))].map((url,index)=>({title:'Fuente de catálogo '+(index+1),url})).concat(record.crosscheck ? [{title:'Contraste de posición y referencia',url:record.crosscheck}] : [])));
}
function openChapter(c) {
  if (!c) return; resetGuide(); selected = c.part; viewer?.select(c.part);
  if (c.layers) previewLayers=Object.fromEntries([...$('atlas-layers').querySelectorAll('input')].map(box=>[box.dataset.layer,box.checked]));
  if (c.layers) for (const [key,on] of Object.entries(c.layers)) {
    viewer?.layer(key,on); const box=$('atlas-layers').querySelector(`[data-layer="${key}"]`); if(box)box.checked=on;
  }
  previewView = c.view || null; if (previewView) viewer?.view(previewView);
  const r=$('atlas-reader');r.replaceChildren(el('div',c.category,'atlas-eyebrow'),el('h2',c.title),badge(c.status),el('p',c.intro));
  for (const s of c.sections)r.append(el('h3',s.title),el('p',s.text));
  if(c.facts.length)r.append(facts(c.facts));
  for (const id of c.related || []) { const chapter=content.chapters.find(item=>item.id===id); if(chapter)r.append(button(chapter.title,()=>openChapter(chapter),'atlas-related')); }
  r.append(provenance(c.sources));
}
function openGuide(g, resume = false) {
  if (!g) return; resetGuide(); activeGuide=g;
  guideLayers=Object.fromEntries([...$('atlas-layers').querySelectorAll('input')].map(box=>[box.dataset.layer,box.checked]));
  if(resume)try{const saved=JSON.parse(localStorage.getItem('atlas-guide-'+car.id+'-'+g.id));if(saved?.version===content.version)stepIndex=Math.max(0,Math.min(saved.step||0,g.steps.length-1));}catch{}
  viewer?.explode(0);$('atlas-explosion').value=0;viewer?.isolate(false);viewer?.layer('body',false);
  const bodyBox=$('atlas-layers').querySelector('[data-layer="body"]');if(bodyBox)bodyBox.checked=false;
  guideStep();
}
function guideStep() {
  const g=activeGuide;if(!g)return;viewer?.showAll();
  for(let i=0;i<=stepIndex;i++)viewer?.pose(g.steps[i]);
  const s=g.steps[stepIndex];selected=s.part;viewer?.select(s.part);viewer?.zoom(s.part);
  const r=$('atlas-reader');r.replaceChildren(el('div','GUÍA LOCAL · '+g.category,'atlas-eyebrow'),el('h2',g.title),badge(g.status),el('p',g.caution,'atlas-caution'));
  r.append(el('div',`${stepIndex+1} / ${g.steps.length}`,'atlas-step-number'),el('h3',s.text));
  const actions=el('div',null,'atlas-actions');
  const prev=button('Anterior',()=>{stepIndex--;guideStep();});prev.disabled=stepIndex===0;
  const next=button(stepIndex===g.steps.length-1?'Marcar revisión terminada':'Siguiente',()=>{
    if(stepIndex<g.steps.length-1){stepIndex++;guideStep();}else{resetGuide();r.replaceChildren(el('h2','Revisión de la guía terminada'),el('p','Esto registra que recorriste los pasos; no certifica una reparación física ni valida los anclajes de la unidad.'),button('Volver al manual',()=>{resetGuide();welcome();}));try{localStorage.removeItem('atlas-guide-'+car.id+'-'+g.id);}catch{}}
  });actions.append(prev,next,button('Salir de la guía',()=>{resetGuide();welcome();}));r.append(actions);
  r.append(el('h3','Herramientas y montaje'),el('p',g.tools.join(' · ')),el('p',g.torque),provenance(g.sources));
  try{localStorage.setItem('atlas-guide-'+car.id+'-'+g.id,JSON.stringify({step:stepIndex,version:content.version}));}catch{}
}
function openOwnerPhoto(photo) {
  resetGuide();
  const r=$('atlas-reader');r.replaceChildren(el('div','Fotos de tu auto','atlas-eyebrow'),el('h2',photo.title));
  r.append(partPhotos({key:'owner:'+photo.id,name:photo.title,photos:[photo],base:new URL('../'+shown.at,import.meta.url)}),el('h3','Piezas visibles en esta foto'));
  for(const id of photo.parts||[])if(parts[id])r.append(button(parts[id].name,()=>{selectPart(id);viewer?.layer(parts[id].file,true);const box=$('atlas-layers').querySelector(`[data-layer="${parts[id].file}"]`);if(box)box.checked=true;viewer?.isolate(true);viewer?.zoom(id);},'atlas-related'));
}
function drawList() {
  const q=normalize($('atlas-query').value.trim()), list=$('atlas-list');list.replaceChildren();
  if(tab==='parts'){
    for(const key of Object.keys(files)){
      const ids=Object.keys(parts).filter(id=>parts[id].file===key&&(normalize(parts[id].name+' '+id).includes(q)||(parts[id].number&&codeKey(parts[id].number).includes(codeKey(q)))));if(!ids.length)continue;
      list.append(el('h3',(labels[key]||files[key].name)+' · '+ids.length));
      for(const id of ids)list.append(button(parts[id].name,()=>{resetGuide();selectPart(id);},'atlas-list-row'));
    }
  }else if(tab==='photos'){
    for(const photo of (photoLibrary.owner||[]).filter(photo=>normalize(photo.title+' '+(photo.parts||[]).map(id=>parts[id]?.name||id).join(' ')).includes(q))){
      const b=button('',()=>openOwnerPhoto(photo),'atlas-list-row'),image=el('img');image.src=new URL(photo.url,new URL('../'+shown.at,import.meta.url)).href;image.alt=photo.title;image.loading='lazy';image.className='atlas-catalog-thumb';b.append(image,el('strong',photo.title));list.append(b);
    }
  }else if(tab==='catalog'){
    list.append(el('p',`${catalog.length} referencias documentadas. Catálogo parcial; las variantes no equivalen a piezas instaladas.`,'atlas-small'));
    const filters=el('div',null,'atlas-catalog-filters'),groupSelect=el('select');groupSelect.setAttribute('aria-label','Filtrar catálogo por conjunto');
    for(const name of ['',...new Set(catalog.flatMap(c=>(c.applications||[{group:c.group}]).map(a=>a.group)).filter(Boolean))]){const option=el('option',name||'Todos los conjuntos');option.value=name;groupSelect.append(option);}groupSelect.value=catalogGroup;groupSelect.addEventListener('change',()=>{catalogGroup=groupSelect.value;drawList();});
    const photoFilter=el('label'),check=el('input');check.type='checkbox';check.checked=photoOnly;check.addEventListener('change',()=>{photoOnly=check.checked;drawList();});photoFilter.append(check,document.createTextNode('Con imagen de proveedor'));filters.append(groupSelect,photoFilter);list.append(filters);
    const matches=catalog.filter(c=>(!catalogGroup||c.applications?.some(a=>a.group===catalogGroup))&&(!photoOnly||c.photos?.length)).filter(c=>normalize([c.name,c.group||'',c.side||'',c.fitment,...(c.applications||[]).map(a=>a.group+' '+a.note+' '+a.fitment)].join(' ')).includes(q)||codeKey(c.number).includes(codeKey(q))||(c.previous||[]).some(n=>codeKey(n).includes(codeKey(q))));
    for(const record of matches){const b=button('',()=>openCatalog(record),'atlas-list-row');
      if(record.photos?.length){const image=el('img');image.src=record.photos[0].url;image.alt='Imagen de proveedor de '+record.name;image.loading='lazy';image.referrerPolicy='no-referrer';image.className='atlas-catalog-thumb';image.addEventListener('error',()=>image.hidden=true);b.append(image);}
      b.append(el('strong',record.number),el('small',record.name+(record.group ? ' · '+record.group : '')+(record.photos?.length?' · Foto':'')));list.append(b);}
    if(!matches.length)list.append(el('p','No hay una referencia documentada para esa búsqueda.'));
  }else{
    const data=tab==='chapters'?content.chapters:content.guides;
    for(const item of data.filter(c=>normalize(c.title+' '+c.category+' '+(c.intro||'')).includes(q))){
      const b=button('',()=>tab==='chapters'?openChapter(item):openGuide(item,true),'atlas-list-row');b.append(el('strong',item.title),el('small',item.category));list.append(b);
    }
  }
  if(!list.children.length)list.append(el('p','No hay resultados para esta búsqueda.'));
}
for(const b of document.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>{tab=b.dataset.tab;for(const other of document.querySelectorAll('[data-tab]'))other.setAttribute('aria-selected',String(other===b));drawList();});
$('atlas-query').addEventListener('input',drawList);
for(const [key,file] of Object.entries(files)){
  const label=el('label'),box=el('input');box.type='checkbox';box.checked=true;box.dataset.layer=key;
  box.addEventListener('change',()=>viewer?.layer(key,box.checked));label.append(box,document.createTextNode(labels[key]||file.name));$('atlas-layers').append(label);
}
$('atlas-explosion').addEventListener('input',e=>{resetGuide();viewer?.explode(Number(e.target.value));});
$('atlas-reset').addEventListener('click',()=>{resetGuide();selected=null;viewer?.reset();$('atlas-explosion').value=0;for(const box of $('atlas-layers').querySelectorAll('input'))box.checked=true;welcome();});
welcome();drawList();
try{
  viewer=await createAtlas($('atlas-canvas'),{parts,files,onPick:id=>{resetGuide();selectPart(id);},onStatus:msg=>{$('load').textContent=msg;}});
  for (const box of $('atlas-layers').querySelectorAll('input')) viewer.layer(box.dataset.layer,box.checked);
  if (previewView) viewer.view(previewView);
  if(selected)viewer.select(selected);
  $('load').hidden=true;
}catch(error){$('load').textContent='No se pudo abrir el visor 3D. El manual local sigue disponible.';console.error(error);}
