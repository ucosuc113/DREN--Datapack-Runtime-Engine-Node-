# DREN Minecraft Datapack IDE

Proyecto inicial con:

- Frontend: Electron con HTML/CSS/JS
- Backend: Python 100% encargado de crear datapacks
- Splash screen en Python con Tkinter
- Soporte básico de creación de datapacks para Minecraft `1.20.1`

## Ejecutar

1. Instala dependencias de Node:

```bash
npm install
```

2. Ejecuta la aplicación:

```bash
npm start
```

## Funciones básicas

- `File > Crear proyecto`
- `File > Crear desde mundo`
- `File > Abrir proyecto`
- `Salir`

## Notas

- La pantalla de carga se muestra dentro de Electron al iniciar la app.
- El servidor Python local está en `backend/server.py`.
- El editor es una interfaz inicial con árbol de proyecto, bloques y terminal.
