# Audi A6 C7 3.0 TFSI quattro 2013

Adaptación de [Garage por iprotsiuk y colaboradores](https://github.com/iprotsiuk/garage).
Código MIT; modelo y biblioteca derivada CC BY-SA 4.0. Modificaciones: Audi, atlas de conjuntos, contenido local y arranque. Proyecto independiente de Audi.

## Abrir la app

En la carpeta de entrega, abrir **Iniciar Audi.command**. Requiere Python 3 y abre la app en el navegador. Mantener la ventana del servidor abierta; Ctrl+C lo detiene.

También se puede ejecutar desde la carpeta principal `audi-garage`:

    python3 car-src/audi-a6-2013/serve.py --open

Dirección habitual: http://localhost:8765/cars/audi-a6-2013/atlas.html . Si ese puerto está ocupado, el iniciador elige otro y muestra la dirección correcta. No abrir el HTML con doble clic: `file://` no permite cargar el conjunto de módulos y modelos.

El servidor se limita a la computadora local. Envía `Cache-Control: no-store` para evitar versiones mezcladas durante el desarrollo. No hay compilación, paquetes que instalar ni dependencia de Internet para cargar modelos, capítulos y guía incluidos. Se necesita el servidor local en funcionamiento. Los enlaces externos son procedencia opcional.

## Contenido incorporado

- Atlas con inglés por defecto y selector inglés/español, con cuatro conjuntos: carrocería, grupo propulsor, interior y tren rodante.
- 215 objetos visuales seleccionables; incluye detalles gráficos, no equivale a 197 piezas mecánicas documentadas.
- Rotación, zoom, búsqueda, capas, aislamiento, ocultación y vista explotada. La explosión es una separación ilustrativa, no una dirección u orden de desarme real.
- Trece capítulos originales locales y una guía de siete pasos para retirar y volver a colocar las cubiertas decorativas de motor. El progreso se conserva localmente, sin VIN ni datos personales.
- Perfil y 33 registros bibliográficos con alcance, estado de lectura y URL de procedencia.

El contenido tiene una única fuente de datos: `cars/audi-a6-2013/data/handbook.js`. No se reeditan manuales de terceros ni se redistribuyen sus dibujos. La guía de cubiertas se basa en hechos del manual 3.0 TFSI, redactados de nuevo: https://workshop-manuals.com/audi/a6_c7/6_cylinder_direct_injection_engine_with/engine_cover_panel/removing_and_installing_engine_cover_panel/ . Requiere confirmar que los anclajes de la unidad coinciden.

## Modelo y referencias reales

El exterior se construyó observando la galería de un Audi A6 3.0T 2013 real, en vistas frontal, lateral y posterior:
https://www.fairwayautobrokers.com/pre-owned-cars/detail/2013-Audi-A6/702084

Se contrastó una fotografía exterior en https://www.caranddriver.com/audi/a6/specs/2013/audi_a6_audi-a6_2013 . La ficha 2.0T no se usó para datos mecánicos. Esas fuentes externas siguen siendo referencia del exterior. Las fotos privadas del propietario ahora aportan los detalles visibles del interior, admisión y bobinas; no identifican componentes ocultos ni códigos de repuesto. No se distribuyen fotos ni texturas tomadas de ellas.

Dimensiones de escala: largo 4915 mm, ancho sin espejos 1874 mm, alto 1455 mm, distancia entre ejes 2912 mm y voladizo delantero 912 mm. Fuente: folleto Audi A6/S6 2013, Dimensions, https://xr793.com/wp-content/uploads/2022/10/2013-Audi-A6-S6-Saloon-Avant-UK.pdf . Arquitectura: SSP 486 y SSP 990613, registrados en `data/references.js`.

Todas las superficies son paramétricas y aproximadas; no es fotogrametría ni CAD. Paneles, contornos y radios de rueda se estiman visualmente. Los internos no fotografiados son envolventes esquemáticas. No se inventaron fijaciones, conexiones ni pares de apriete para rellenar el modelo.

## Límite del desarme

**No es un desarme mecánico completo.** Faltan internos de motor y caja, todas las fijaciones y conexiones, mazos, tuberías, climatización, retenciones, herramientas especiales, secuencias completas, piezas de un solo uso, pares/ángulos y comprobaciones de montaje. Hay sólo dos brazos esquemáticos por esquina; no representan todos los brazos reales. Los puntos de elevación no se modelaron ni verificaron. No usar las posiciones o formas como referencia para ejecutar reparaciones.

El número informado contiene el prefijo CGW y serie, no la cuarta letra del código. La caja y los códigos PR siguen pendientes de identificación. vPIC fue inconcluso: no se usaron sus campos parciales para asignar motor ni transmisión. La identificación de fábrica o evidencia equivalente sigue siendo necesaria para instrucciones dependientes de variante. El VIN y la serie no se distribuyen.

La ficha comercial de LLLParts bloqueó la consulta directa; se localizaron tablas indexadas de su catálogo A6Q/717 y se incorporaron datos de referencia. Se contrastó 4G0 821 134 D como pasarruedas delantero derecho, referencia previa 4G0 821 134 A; no se confirma compatibilidad con la unidad. VAGLinks permitió localizar SSP y Ross-Tech. Los detalles y estados están en `data/references.js` y `data/catalog.js`.

## Reconstruir y verificar

    python3 car-src/audi-a6-2013/build.py
    node scripts/check-data.mjs cars/audi-a6-2013
    node scripts/check-layout.mjs

`build.py`, `mesh.py` y `forms.py` usan sólo Python estándar y regeneran las cuatro mallas y los datos de piezas. El atlas se implementa en `js/atlas.js` y `js/atlas-view.js`, sin otro framework. Las comprobaciones de datos y estructura no certifican exactitud mecánica ni validación sobre un vehículo real.

## Cobertura del catálogo

El botón Ver cobertura del catálogo y el capítulo homónimo del Manual calculan los códigos únicos por conjunto a partir del catálogo cargado. Enumeran sistemas pendientes, distinguen referencias, fotos, mallas y procedimientos, y explican por qué no hay porcentaje hasta determinar el inventario aplicable a la unidad. Las fuentes alternativas conservan su editor, fecha de consulta y cantidades no publicadas explícitas.

## Fotos y referencias OE

La pestaña Piezas OE muestra referencias documentadas, antecedentes, posición y estado de compatibilidad. La búsqueda acepta números sin espacios. Una referencia asociada a una malla no acredita el montaje de esa referencia en el auto. Hay 2634 referencias documentadas de carrocería, admisión, lubricación, distribución, inyección, compresor, refrigeración, vacío, soportes, suspensión, frenos, aire secundario, escape, dirección, carga eléctrica, cerraduras, cristales, iluminación, transmisión 0B5, cardán, diferencial, homocinéticas e interior. Se conservan posición, cantidad y condiciones publicadas. Son candidatas: las variantes no equivalen a piezas instaladas. Hay mallas ilustrativas enlazadas a capó, guardabarros, puertas, tapa de baúl, pasarruedas, bloque, caja de filtro, filtro de aire, termostato, sensor de presión trasero y tubo de respiración. Hay 1466 referencias con imágenes de proveedores. Las fotos de piezas usadas de otras unidades conservan el código anunciado y su fuente; las imágenes comerciales indican fabricante y cruces alternativos. Las referencias usadas se contrastan con la tabla pública para A6 quattro sedán 2013 V6 3.0 sobrealimentado. Los números grabados o anunciados no prueban una sustitución de servicio ni su instalación en esta unidad. Las fotos externas requieren conexión; sus archivos no se incluyen en el paquete. Las alternativas no se presentan como Genuine. El capítulo local Fotos de tu auto y números de pieza explica la captura exterior, de interiores, vano motor y etiquetas accesibles sin desmontaje.


## Fotografías y revisión visual

Las fotos se describen en [créditos y alcance](../../cars/audi-a6-2013/photos/README.md). Cada pieza permite agregar o quitar una foto propia en IndexedDB. Las fotos cargadas con ese botón no salen del navegador; las 25 copias censuradas autorizadas de la galería sí se incluyen en la app y el ZIP. No hay sincronización entre dispositivos; borrar los datos del sitio elimina esas fotos. Las fotos comerciales requieren conexión y dependen del proveedor.

La carrocería tiene normales suavizadas, curvatura de capó y laterales, paragolpes y retrovisores redondeados, pintura con capa transparente y luces ajustadas a la escala. Sigue siendo una aproximación; los nuevos componentes de servicio tienen posiciones sin verificar. No son un despiece CAD completo.

## Detalles de las fotos del propietario

`observed.py`, llamado por `build.py`, construye formas originales para cuero negro estándar, molduras marrones, revestimiento claro del techo, volante de tres radios con levas, pantalla recogida, paneles de puertas con rejillas y consola trasera con aireadores y dos mandos. La admisión ECS tiene acabado carbono aproximado y las seis bobinas se muestran rojas, sin atribuir fabricante por el color. No se copian fotos ni texturas, marcas de identificación, números privados o datos del entorno. Dimensiones, superficies y ubicaciones siguen siendo estimaciones visuales, sin fotogrametría ni CAD. El emblema BOSE es una observación de la foto; no verifica qué altavoces o amplificador están montados. Se retiraron los enlaces automáticos de admisión y bobinas a referencias OE no identificadas. El capítulo de detalles observados abre una vista interior; Restablecer recupera todas las capas.

Owner photographs inform the visible interior finishes, three-spoke wheel and paddles, retracted display, door cards and rear climate console, plus carbon-finish ECS intake and red coils. Only authored approximate meshes are exported; original photographs, private identifiers and photo textures are excluded. Colours and badges do not establish OE identity. Hidden assemblies remain schematic.

## Refinamiento de formas visibles

`realism.py` refina la parrilla de panal negra, las diez palas curvas de cada llanta, los reflectores y proyectores de las ópticas, la carcasa y conducto ECS, las cubiertas decorativas y el depósito de expansión con tapón azul según las fotos suministradas. Mantiene los 215 identificadores seleccionables y las asociaciones fotográficas. No reconstruye números, marcas privadas ni componentes ocultos. Las dimensiones de estos detalles siguen siendo estimaciones; la carrocería y el interior necesitan mayor refinamiento para una réplica fiel. La revisión de mallas por rasterización fuera del navegador no verifica el resultado WebGL en cada dispositivo.

Las once vistas adicionales del propietario refinan el arco del techo, el panel de techo solar, los cristales laterales con sección triangular trasera, el marco cromado, las franjas de las luces traseras y el emblema posterior. El interior incorpora moldura de tablero más ancha, lamas centrales y pantalla desplegada. La foto anterior documenta también la posición recogida. Estas nuevas imágenes se usan como referencia privada y sus archivos, nombres e identificadores no se incorporan a la publicación. No se deducen referencias OE o medidas nuevas de sus textos.
