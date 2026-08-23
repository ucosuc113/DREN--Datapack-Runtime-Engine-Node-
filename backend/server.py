import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST = '127.0.0.1'
PORT = 5000

class BackendHandler(BaseHTTPRequestHandler):
    def set_headers(self, status=200, length=0):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Content-Length', str(length))
        self.end_headers()

    def do_OPTIONS(self):
        self.set_headers(200, 0)

    def do_GET(self):
        if self.path == '/status':
            payload = json.dumps({'status': 'ok'}).encode('utf-8')
            self.set_headers(200, len(payload))
            self.wfile.write(payload)
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')
        try:
            data = json.loads(body) if body else {}
        except json.JSONDecodeError:
            self.send_error(400, 'JSON inválido')
            return

        if self.path == '/create-project':
            result = self.create_project(data)
        elif self.path == '/create-from-world':
            result = self.create_from_world(data)
        else:
            self.send_error(404, 'Ruta no encontrada')
            return

        response = json.dumps(result).encode('utf-8')
        self.set_headers(200, len(response))
        self.wfile.write(response)

    def create_project(self, data):
        dest_path = data.get('destPath')
        version = data.get('version', '1.20.1')
        if not dest_path:
            return {'success': False, 'error': 'Falta la ruta de destino.'}

        try:
            project_name = os.path.basename(os.path.abspath(dest_path)) or 'datapack'
            os.makedirs(dest_path, exist_ok=True)
            self.build_datapack(dest_path, project_name, version)
            return {
                'success': True,
                'path': dest_path,
                'version': version,
                'datapackName': project_name
            }
        except Exception as error:
            return {'success': False, 'error': str(error)}

    def create_from_world(self, data):
        world_path = data.get('worldPath')
        version = data.get('version', '1.20.1')
        if not world_path:
            return {'success': False, 'error': 'Falta la ruta del mundo.'}

        datapacks_folder = os.path.join(world_path, 'datapacks')
        if not os.path.isdir(datapacks_folder):
            return {'success': False, 'error': 'La carpeta seleccionada no es un mundo válido de Minecraft.'}

        project_name = 'dren_datapack'
        dest_path = os.path.join(datapacks_folder, project_name)
        try:
            os.makedirs(dest_path, exist_ok=True)
            self.build_datapack(dest_path, project_name, version)
            return {
                'success': True,
                'path': dest_path,
                'version': version,
                'datapackName': project_name
            }
        except Exception as error:
            return {'success': False, 'error': str(error)}

    def build_datapack(self, dest_path, name, version):
        pack_mcmeta = {
            'pack': {
                'pack_format': 15,
                'description': f'DREN datapack para Minecraft {version}'
            }
        }
        with open(os.path.join(dest_path, 'pack.mcmeta'), 'w', encoding='utf-8') as handle:
            json.dump(pack_mcmeta, handle, indent=2)

        data_folder = os.path.join(dest_path, 'data')
        minecraft_functions = os.path.join(data_folder, 'minecraft', 'tags', 'functions')
        namespace_functions = os.path.join(data_folder, name, 'functions')
        os.makedirs(minecraft_functions, exist_ok=True)
        os.makedirs(namespace_functions, exist_ok=True)

        load_tag = {'values': [f'{name}:load']}
        tick_tag = {'values': [f'{name}:tick']}

        with open(os.path.join(minecraft_functions, 'load.json'), 'w', encoding='utf-8') as handle:
            json.dump(load_tag, handle, indent=2)
        with open(os.path.join(minecraft_functions, 'tick.json'), 'w', encoding='utf-8') as handle:
            json.dump(tick_tag, handle, indent=2)

        main_function = '# Este es un datapack de ejemplo creado por DREN\n'
        main_function += 'say Hola desde DREN IDE!\n'
        with open(os.path.join(namespace_functions, 'load.mcfunction'), 'w', encoding='utf-8') as handle:
            handle.write(main_function)
        with open(os.path.join(namespace_functions, 'tick.mcfunction'), 'w', encoding='utf-8') as handle:
            handle.write('# Función de tick creada por DREN\n')

    def log_message(self, format, *args):
        return


def run_server():
    server = HTTPServer((HOST, PORT), BackendHandler)
    print(f'Python backend activo en http://{HOST}:{PORT}')
    server.serve_forever()

if __name__ == '__main__':
    run_server()
