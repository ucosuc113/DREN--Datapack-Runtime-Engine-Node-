const fileButton = document.getElementById('fileButton');
const editButton = document.getElementById('editButton');
const fileMenu = document.getElementById('fileMenu');
const editMenu = document.getElementById('editMenu');
const editorCanvas = document.getElementById('editorCanvas');
const projectTree = document.getElementById('projectTree');
const terminalPanel = document.getElementById('terminalPanel');
const problemsPanel = document.getElementById('problemsPanel');
const tabs = document.querySelectorAll('.tab');
const splash = document.getElementById('splash');

let currentProject = null;

function toggleDropdown(dropdown) {
  const visible = dropdown.style.display === 'block';
  document.querySelectorAll('.dropdown').forEach((menu) => (menu.style.display = 'none'));
  dropdown.style.display = visible ? 'none' : 'block';
}

fileButton.addEventListener('click', () => toggleDropdown(fileMenu));
editButton.addEventListener('click', () => toggleDropdown(editMenu));
window.addEventListener('click', (event) => {
  if (!event.target.closest('.top-toolbar')) {
    document.querySelectorAll('.dropdown').forEach((menu) => (menu.style.display = 'none'));
  }
});

document.querySelectorAll('.dropdown button').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'exit') window.close();
    else handleAction(action);
    document.querySelectorAll('.dropdown').forEach((menu) => (menu.style.display = 'none'));
  });
});

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((item) => item.classList.remove('active'));
    tab.classList.add('active');
    const panelToShow = tab.dataset.panel;
    document.querySelectorAll('.panel-pane').forEach((pane) => {
      pane.classList.toggle('hidden', pane.id !== panelToShow);
    });
  });
});

function logTerminal(message) {
  terminalPanel.textContent += `\n${message}`;
  terminalPanel.scrollTop = terminalPanel.scrollHeight;
}

function logProblem(message) {
  problemsPanel.textContent += `\n${message}`;
  problemsPanel.scrollTop = problemsPanel.scrollHeight;
}

function setProjectTree(path) {
  currentProject = path;
  projectTree.innerHTML = `
    <div class="project-file">
      <strong>Ruta:</strong>
      ${path}
    </div>
    <div class="project-file">
      <strong>Versión:</strong>
      1.20.1
    </div>
    <div class="project-file">
      <strong>Estado:</strong>
      Datapack creado correctamente
    </div>
  `;
}

function setEditorMessage(message) {
  editorCanvas.innerHTML = `<div class="placeholder">${message}</div>`;
}

async function handleAction(action) {
  switch (action) {
    case 'create-project':
      await createProject();
      break;
    case 'create-from-world':
      await createFromWorld();
      break;
    case 'open-project':
      await openProject();
      break;
    case 'undo':
      logTerminal('Undo ejecutado');
      break;
    case 'redo':
      logTerminal('Redo ejecutado');
      break;
    default:
      break;
  }
}

async function createProject() {
  const folder = await window.api.selectFolder();
  if (!folder) return;
  logTerminal(`Seleccionada carpeta: ${folder}`);
  const response = await window.api.createProject({ destPath: folder, version: '1.20.1' });
  if (response.success) {
    logTerminal('Proyecto creado correctamente.');
    setProjectTree(folder);
    setEditorMessage('Editor de bloques listo. Arrastra y suelta bloques desde la izquierda.');
  } else {
    logTerminal(`Error: ${response.error}`);
    logProblem(response.error || 'Error al crear proyecto');
  }
}

async function createFromWorld() {
  const worldFolder = await window.api.selectFolder();
  if (!worldFolder) return;
  logTerminal(`Seleccionado mundo: ${worldFolder}`);
  const response = await window.api.createFromWorld({ worldPath: worldFolder, version: '1.20.1' });
  if (response.success) {
    logTerminal('Datapack creado en el mundo seleccionado.');
    setProjectTree(`${worldFolder}/datapacks/${response.datapackName}`);
    setEditorMessage('Editor de bloques listo. Trabajando dentro del datapack del mundo.');
  } else {
    logTerminal(`Error: ${response.error}`);
    logProblem(response.error || 'Error al crear desde mundo');
  }
}

async function openProject() {
  const response = await window.api.openProject();
  if (!response || !response.projectPath) return;
  logTerminal(`Proyecto abierto: ${response.projectPath}`);
  setProjectTree(response.projectPath);
  setEditorMessage('Editor de bloques listo. Puedes continuar tu proyecto.');
}

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    splash.style.display = 'none';
  }, 1800);
});

window.api.onMenuAction(handleAction);
