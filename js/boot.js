// Classic script also runs for file://, where module imports and fetch cannot load the app.
if (location.protocol === 'file:') {
  document.body.style.cssText = 'display:block;margin:0;padding:10vh 8vw;background:#101b23;color:#e2edf2;font:16px/1.7 system-ui;overflow:auto';
  document.body.replaceChildren();
  const title = document.createElement('h1'); title.textContent = 'Abrí A6 Garage con su iniciador';
  const message = document.createElement('p'); message.textContent = 'El archivo HTML abierto directamente no puede cargar todos los módulos y modelos. En la carpeta de entrega, abrí “Iniciar Audi.command” y dejá su ventana abierta mientras usás la app.';
  const link = document.createElement('a'); link.href = 'http://localhost:8765/cars/audi-a6-2013/atlas.html'; link.textContent = 'Abrir la aplicación si el servidor ya está iniciado'; link.style.color = '#8cdbef';
  document.body.append(title,message,link);
}
