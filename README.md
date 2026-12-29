# Audi A6 Garage

Aplicación local en español para explorar un Audi A6 C7 3.0 TFSI quattro de 2013. Adaptación independiente de [Garage](https://github.com/iprotsiuk/garage), de iprotsiuk y colaboradores.

## Abrir desde un enlace

[Usar Audi A6 Garage en el navegador](https://peco2000.github.io/CarGarage/) sin instalar nada ni abrir una terminal. GitHub Pages se actualiza automáticamente después de cada cambio en la rama `main`.

## Ejecutar

Requiere Python 3. Desde la carpeta del repositorio:

```sh
python3 car-src/audi-a6-2013/serve.py --open
```

Abre el atlas en el navegador y sirve los archivos sólo en la computadora local. No abrir los HTML mediante `file://`. Los modelos, fichas y capítulos incluidos se cargan localmente; los enlaces de fuentes son opcionales.

## Estado actual

- Atlas con rotación, zoom, capas, selección, búsqueda, aislamiento y separación visual de conjuntos.
- Cuatro archivos 3D con 193 objetos gráficos seleccionables.
- 31 referencias OE documentadas, con posiciones, cantidades y condiciones de aplicación cuando la fuente las publica.
- Once capítulos locales y una guía de cubiertas decorativas del motor.

**Es un prototipo parcial.** El modelo es paramétrico y esquemático, sin texturas fotográficas. No incluye el despiece completo, fotos individuales de cada pieza ni instrucciones completas de reparación. Los objetos gráficos no equivalen a piezas mecánicas documentadas. Las referencias OE no acreditan compatibilidad con una unidad concreta; motor, caja y códigos PR requieren confirmación.

Consultar [alcance, fuentes y reconstrucción](car-src/audi-a6-2013/README.md). No usar la geometría ni la separación visual como instrucciones de desarme.

## Verificar

```sh
node scripts/check-data.mjs cars/audi-a6-2013
node scripts/check-layout.mjs
```

Estas comprobaciones revisan datos y estructura; no certifican exactitud mecánica.

## Créditos y licencias

Se conservan las licencias y atribuciones del proyecto original: código MIT; modelos y biblioteca bajo CC BY-SA 4.0, según los archivos de licencia incluidos. Esta adaptación agrega el perfil Audi, modelos paramétricos, atlas y contenido local. No está afiliada a Audi. No se incluyen manuales, fotografías de terceros ni identificadores privados del vehículo.
