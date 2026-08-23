import os
import subprocess
import sys
import tkinter as tk

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))

WINDOW_WIDTH = 420
WINDOW_HEIGHT = 220

root = tk.Tk()
root.title('DREN Cargando')
root.geometry(f'{WINDOW_WIDTH}x{WINDOW_HEIGHT}')
root.resizable(False, False)
root.configure(bg='#1b1d23')
root.attributes('-topmost', True)

frame = tk.Frame(root, bg='#1b1d23')
frame.pack(expand=True, fill='both')

label_title = tk.Label(frame, text='DREN IDE', fg='#ffffff', bg='#1b1d23', font=('Segoe UI', 24, 'bold'))
label_title.pack(pady=(30, 10))

label_subtitle = tk.Label(frame, text='Cargando...', fg='#9aa5c3', bg='#1b1d23', font=('Segoe UI', 12))
label_subtitle.pack(pady=(0, 18))

progress = tk.Canvas(frame, width=320, height=12, bg='#2b2f3b', highlightthickness=0)
progress.pack()
progress_rect = progress.create_rectangle(0, 0, 0, 12, fill='#6ea8ff', width=0)

step = 0


def animate():
    global step
    step = (step + 20) % 340
    progress.coords(progress_rect, 0, 0, step, 12)
    root.after(80, animate)


def launch_electron():
    command = 'npm run start-electron'
    try:
        subprocess.Popen(command, cwd=PROJECT_ROOT, shell=True)
    except Exception:
        pass
    root.destroy()

root.after(2200, launch_electron)
root.after(100, animate)
root.mainloop()
