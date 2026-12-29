// The car itself. `size` in cm.
export default {
  id: 'audi-a6-2013',
  name: '2013 Audi A6 3.0 TFSI quattro — preliminary model',
  size: { length: 491.5, width: 187.4, height: 145.5, wheelbase: 291.2 },
  saveCar: true,
  profilePage: 'profile.html',
  notice: 'Exterior referenciado con fotos; internos esquemáticos. El desarme mecánico completo aún no está validado.',
  assemblyLabels: { body: 'Carrocería', base: 'Motor y transmisión', cabin: 'Interior', running: 'Tren rodante' },
  atlasPage: 'atlas.html',
  profile: [
    ['Modelo', 'Audi A6 3.0 TFSI quattro · 2013 · C7/4G pre-facelift', 'Informado por el propietario'],
    ['Carrocería', 'Sedán, 4 puertas · no S-line · plata metalizado', 'Informado por el propietario'],
    ['Mercado actual', 'Argentina', 'Informado por el propietario; no confirma el mercado de origen'],
    ['Motor', 'EA837 V6 · 2.995 cm³ · compresor Eaton TVS R1320', 'Informado por el propietario'],
    ['Identificación de motor', 'Prefijo CGW leído en el número informado', 'CGW más la serie no identifica la cuarta letra. CGWB y CGWD permanecen como variantes posibles; CGWD no está confirmado.'],
    ['Transmisión', 'S tronic 7 velocidades · DL501 / 0B5 · doble embrague húmedo', 'Pendiente de confirmar; falta código específico de caja'],
    ['Potencia y torque originales', 'CGWB: 220 kW / 440 Nm · CGWD: 228 kW / 440 Nm', 'Valores documentados de cada variante; falta asignar la variante de esta unidad. No representan el rendimiento con Stage 1.'],
    ['ECU actual', 'Stage 1 Jackal Motorsports', 'Informado por el propietario; potencia y torque actuales sin verificar'],
    ['Multimedia', 'RMC_EU_P11474', 'Informado por el propietario'],
  ],
  research: {
    checked: '2026-12-28',
    identification: 'La documentación distingue el prefijo mecánico de tres letras del código completo de cuatro. Consultar la etiqueta de datos o identificación de ECU para resolver la última letra.',
    vin: 'Consulta pública vPIC inconclusa: devolvió advertencias y no identificó motor ni transmisión. No confirma ni descarta el VIN; se requiere identificación de fábrica para validar la unidad.',
    transmission: 'Se localizaron manuales 0B5 y 0BK. La caja S tronic previamente indicada sigue pendiente: el mercado actual y el prefijo CGW no permiten seleccionarla con certeza.',
    tuning: 'Jackal publica una recomendación de bujías NGK BKR8EIX con luz 0,026 pulgadas (aprox. 0,66 mm) para sus archivos staged de esta plataforma. Es una recomendación del preparador, no una especificación Audi ni confirmación del archivo instalado.',
  },
};
