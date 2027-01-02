// User photographs stay in IndexedDB on this browser. They are never sent to a server.
const DB = 'garage-part-photos';
let database;
function openDB() {
  return database ||= new Promise((resolve,reject) => {
    const request=indexedDB.open(DB,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('photos',{keyPath:'key'});
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
}
async function stored(key, value) {
  const db=await openDB();
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction('photos',value===undefined?'readonly':'readwrite');
    const request=value===undefined?transaction.objectStore('photos').get(key):value===null?transaction.objectStore('photos').delete(key):transaction.objectStore('photos').put(value);
    let result;request.onsuccess=()=>{result=request.result;};
    transaction.oncomplete=()=>resolve(result);transaction.onerror=()=>reject(transaction.error);
  });
}
async function photoBlob(file) {
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Elegí una foto JPG, PNG o WebP.');
  if(file.size>15*1024*1024)throw new Error('La foto supera 15 MB. Elegí una versión más liviana.');
  const bitmap=await createImageBitmap(file), scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
  if(!blob)throw new Error('No se pudo procesar la imagen.');return blob;
}
function element(tag,text,cls){const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;}
function gallery(container, items, name, base) {
  const old=container.querySelector('.atlas-photo-gallery');old?.remove();
  const group=element('div');group.className='atlas-photo-gallery';
  for(const photo of items){
    const figure=element('figure'),image=element('img');image.alt=(photo.kind==='owner'?'Foto de tu auto: ':photo.kind==='assembly'?'Foto del conjunto de referencia: ':'Foto de producto: ')+name;
    image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
    image.src=photo.local?new URL(photo.url,base).href:photo.url;
    const caption=element('figcaption',photo.caption);
    image.addEventListener('error',()=>{image.hidden=true;caption.textContent='La foto no está disponible. '+photo.caption;});
    const zoom=element('button','Ampliar foto');zoom.type='button';
    zoom.addEventListener('click',()=>{
      const dialog=element('dialog');dialog.className='atlas-photo-dialog';
      const close=element('button','Cerrar foto'),large=element('img');large.src=image.src;large.alt=image.alt;large.referrerPolicy='no-referrer';
      close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove());
      dialog.append(close,large,element('p',photo.caption));document.body.append(dialog);dialog.showModal();
    });
    figure.append(image,zoom,caption);
    if(photo.source){const link=element('a',photo.credit+' · fuente');link.href=photo.source;link.target='_blank';link.rel='noopener noreferrer';figure.append(link);}
    else figure.append(element('small',photo.credit));
    group.append(figure);
  }
  container.prepend(group);
}
export function partPhotos({key,name,photos=[],base}) {
  const section=element('section');section.className='atlas-photos';section.setAttribute('aria-label','Fotos de '+name);
  section.append(element('h3','Fotos e imágenes de referencia'));
  const host=element('div'),status=element('p');status.className='atlas-small';
  const upload=element('label','Agregar foto de mi pieza'),input=element('input');upload.className='atlas-photo-upload';input.type='file';input.accept='image/jpeg,image/png,image/webp';input.setAttribute('aria-label','Agregar foto de '+name);upload.append(input);
  const remove=element('button','Quitar mi foto local');remove.type='button';remove.hidden=true;
  let own=null,url=null;
  const cleanup=new MutationObserver(()=>{if(!section.isConnected){if(url)URL.revokeObjectURL(url);url=null;cleanup.disconnect();}});
  remove.addEventListener('click',async()=>{try{await stored(key,null);own=null;render();}catch{status.textContent='No se pudo quitar la foto del almacenamiento local.';}});
  function render(){
    if(url)URL.revokeObjectURL(url);url=null;
    const items=[...photos];
    if(own?.blob&&section.isConnected){cleanup.observe(document.body,{childList:true,subtree:true});url=URL.createObjectURL(own.blob);items.unshift({url,caption:'Foto aportada para esta pieza. Guardada sólo en este navegador; la asociación no verifica la referencia OE.',credit:'Tu foto local',kind:'own'});}
    gallery(host,items,name,base);remove.hidden=!own;
    status.textContent=items.length?(photos.some(p=>!p.local)?'Las imágenes de proveedores requieren conexión. El pie distingue piezas usadas de otras unidades y productos comerciales alternativos.':''):'Todavía no hay una fotografía identificada de esta pieza. Podés agregar la tuya.';
  }
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];if(!file)return;
    try{input.disabled=true;status.textContent='Guardando foto en este navegador…';own={key,blob:await photoBlob(file)};await stored(key,own);render();}
    catch(error){status.textContent=error.message || 'No se pudo guardar la foto; el navegador puede tener el almacenamiento restringido.';}
    finally{input.disabled=false;input.value='';}
  });
  section.append(host,status,upload,remove,element('p','Las fotos que agregues con este botón quedan sólo en este navegador. Las copias censuradas incluidas forman parte de la app publicada.','atlas-small'));
  render();stored(key).then(value=>{if(value){own=value;render();}}).catch(()=>{status.textContent+=' El almacenamiento de fotos personales no está disponible.';});
  return section;
}
