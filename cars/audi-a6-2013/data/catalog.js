import extra from './catalog-extra.js';
import photos from './photos.js';
// A catalogue record identifies a reference, not the part fitted to this specific car.
const initial = [
  {
    number: '4G0 821 134 D',
    modelPart: 'liner_front_right',
    previous: ['4G0 821 134 A'],
    name: 'Revestimiento del pasarruedas delantero derecho',
    side: 'Derecha del vehículo, mirando en el sentido de marcha',
    fitment: 'Pendiente de confirmar por identificación de fábrica, códigos PR o referencia montada',
    geometry: 'Malla esquemática; no reproduce la forma ni las fijaciones exactas de la pieza comercial',
    source: 'https://www.lllparts.co.uk/product/4g0821134d/wheel-housing-liner-4g0821134d',
    crosscheck: 'https://audi.oempartsonline.com/oem-parts/audi-fender-splash-shield-4g0821134d',
    checked: '2026-12-28',
  },
];

// Catalogue positions and quantities describe the published illustration, not verified fitment.
const groups = [
 ['133/133050','Admisión y filtro de aire','CGWB / CGWD / CGXB / CTUA',[
 ['1','4G0133836R','Caja del filtro de aire','1',''],
 ['2','4G0133843','Elemento filtrante de aire','1',''],
 ['5','4G0133567','Apoyo elástico del filtro','3',''],
 ['6','06E129615H','Manguito de admisión','1',''],
 ['7','N0245133','Abrazadera','1','90–110 × 9'],
 ['8','N0245184','Abrazadera','1','AL70–90'],
 ['9','4G0129624D','Conducto de entrada de aire','1','Delantero derecho'],
 ['10','4G0129618B','Guía de aire','1','Delantero derecho'],
 ['11','WHT002310','Tornillo con collar','2','6 × 50 × 20'],
 ['12','4G0133634','Tubo amortiguador de admisión','1',''],
 ]],
 ['145/145002','Bomba de vacío','CGWB / CGWD / CGXB / CHVA / CTUA',[
 ['1','06E145100R','Bomba de vacío','1',''],
 ['2','06E145417A','Junta de bomba de vacío','1',''],
 ['3','N10124306','Tornillo de cabeza ovalada','3','M6 × 20'],
 ]],
 ['121/121003','Bomba de agua y termostato','V6 gasolina 3.0; variantes de bomba pendientes de seleccionar',[
 ['1','06E121016Q','Bomba de refrigerante con conexión de vacío','1','La tabla indica usar también 06E133714AA'],
 ['1','06E121016QX','Bomba de refrigerante con conexión de vacío, variante QX','1','Alternativa de catálogo; no sumar con otras bombas. Usar también 06E133714AA'],
 ['1','06E121018N','Bomba de refrigerante con conexión de vacío, variante N','1','Alternativa de catálogo; no sumar con otras bombas. Usar también 06E133714AA'],
 ['2 / 13','N91071701','Tornillo de cabeza plana','7 / 6','M6 × 25; cantidades por posición, no por auto'],
 ['3','06E121031B','Polea de bomba de agua','1',''],
 ['4','N91052201','Tornillo con collar y alojamiento multipunta','3','M8 × 12'],
 ['7','06E121111AL','Termostato de refrigerante','1',''],
 ['8','N91068001','Tornillo de cabeza plana','7','M6 × 28'],
 ['9','06E121119B','Junta del termostato','1','Incluida en posición 7 según catálogo'],
 ['11','06E121161AN','Tapa con racor de refrigerante','1','Aluminio'],
 ['12','06E121139H','Junta moldeada','1',''],
 ]],
 ['199/199010','Soportes del motor','CGWB / CGWD / CGXB / CTUA; depende de PR y mercado',[
 ['1','4G0199307H','Soporte izquierdo del motor','1','Izquierdo'],
 ['2','4G0199308N','Soporte derecho del motor','1','Derecho'],
 ['5','4H0199340B','Tope elástico del motor','2',''],
 ['6','4G0199381ML','Apoyo hidráulico izquierdo del motor','1','PR G1D'],
 ['7','4G0199381MM','Apoyo hidráulico derecho del motor','1','PR G1D'],
 ['6','4G0199381LE','Apoyo hidráulico izquierdo del motor','1','PR G1G; desde 14-02-2011'],
 ]],
];
const researched = groups.flatMap(([path, group, application, rows]) => rows.map(([position, number, name, quantity, note]) => ({
 number, name, group, position, quantity,
 side: note || 'Sin indicación adicional en la fila consultada',
 fitment: application + '. Identificación de fábrica, PR y sustituciones de esta unidad pendientes de confirmar.',
 geometry: 'Sin malla individual verificada',
 source: 'https://www.lllparts.co.uk/catalogs/audi/ALL/A6Q/717/1/' + path,
 checked: '2026-12-29',
})));
const extraRecords = extra.flatMap(({source, crosscheck, group, scope, rows, checked, translations}) => rows.map(([position, number, name, quantity, note]) => ({
 number, name, group, position, quantity, side: note || 'Sin indicación adicional',
 ...(translations?.en ? {translations:{en:{name:translations.en.name, group:translations.en.group,
  position:position==='No publicada'?'Not published':position, quantity:quantity==='No publicada'?'Not published':quantity,
  side:translations.en.note, fitment:translations.en.scope+' Fitment on this car requires factory identification, PR codes and the installed revision.',
  geometry:'No individually verified mesh'}}} : {}),
 fitment: scope.replace(/[.\s]+$/, '') + '. Aplicación a la unidad pendiente de identificación de fábrica, PR y revisión montada.',
 geometry: 'Sin malla individual verificada', source, ...(crosscheck ? {crosscheck} : {}), checked: checked || '2026-12-29',
})));
const unique = new Map();
for (const row of [...initial, ...researched, ...extraRecords]) {
 const key = row.number.replace(/[^a-z0-9]/gi, '').toUpperCase();
 const application = { group:row.group || 'Carrocería', position:row.position, quantity:row.quantity, note:row.side, fitment:row.fitment, source:row.source, ...(row.crosscheck ? {crosscheck:row.crosscheck} : {}), ...(row.translations ? {translations:{en:{group:row.translations.en.group,position:row.translations.en.position,quantity:row.translations.en.quantity,note:row.translations.en.side,fitment:row.translations.en.fitment}}} : {}) };
 if (unique.has(key)) {
  const record=unique.get(key); record.applications.push(application);
 }
 else unique.set(key, {...row, applications:[application], photos:photos.products[key] || []});
}
// A link to the existing schematic envelope is not a VIN fitment confirmation.
const links = { '4G0831051':'front_door_left', '4G0831052':'front_door_right', '4G5833051':'rear_door_left', '4G5833052':'rear_door_right', '4G0823029A':'hood', '4G0821101':'fender_left', '4G0821102':'fender_right', '4G5827023C':'trunk_lid', '4G0133836R':'airbox', '06E103011BS':'engine_block', '4G0133843':'air_filter', '06E121111AL':'thermostat', '03C906051F':'charge_pressure_sensor_rear', '06E103213':'breather_line' };
Object.assign(links, {
 '06E103065Q':'cylinder_head_left', '06E103066P':'cylinder_head_right',
 '06E103471P':'valve_cover_left', '06E103472N':'valve_cover_right',
 '06E103600C':'oil_pan', '06E145601L':'supercharger', '4G0121403G':'coolant_tank',
});
for (const [code, part] of Object.entries(links)) if (unique.has(code)) {unique.get(code).modelPart = part;unique.get(code).geometry='Malla ilustrativa; forma y posición aproximadas, sin validar sobre la unidad.';if(unique.get(code).translations?.en)unique.get(code).translations.en.geometry='Illustrative mesh; approximate shape and position, unverified on this car.';}
const coil = unique.get('06E905115G');
if (coil) {
 coil.modelParts = ['left','right'].flatMap(side => [0,1,2].map(index => 'ignition_coil_'+side+'_'+index));
 coil.modelPart = coil.modelParts[0];
 coil.geometry = 'Seis bobinas ilustrativas de la misma función; referencia y fabricante montados pendientes de confirmar.';
}
export default [...unique.values()];
