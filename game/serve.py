"""เซิร์ฟเวอร์ static ในเครื่อง:  python serve.py [พอร์ต] [--lan]

ใช้แทน `python -m http.server` เพราะตัวนั้นรับคิวเชื่อมต่อได้แค่ 5
บน Windows จึงปฏิเสธไฟล์บางส่วนเมื่อเปิดหลายหน้าพร้อมกัน
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Server(ThreadingHTTPServer):
    request_queue_size = 128


args = [a for a in sys.argv[1:] if a != "--lan"]
port = int(args[0]) if args else 8080
host = "0.0.0.0" if "--lan" in sys.argv else "127.0.0.1"
GAME = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # /design/... = ชุดภาพใน ../design ที่ rooms.json อ้างถึง นอกนั้นอยู่ในโฟลเดอร์เกม
        local = Path(super().translate_path(path))
        inside = local.relative_to(GAME) if local.is_relative_to(GAME) else Path()
        return str(GAME.parent / inside) if inside.parts[:1] == ("design",) else str(local)


handler = partial(Handler, directory=str(GAME))
print(f"http://127.0.0.1:{port}/  (Ctrl+C to stop)", flush=True)
try:
    Server((host, port), handler).serve_forever()
except KeyboardInterrupt:
    pass
