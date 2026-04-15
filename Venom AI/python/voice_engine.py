import os, sys, webbrowser, threading, json, requests
from datetime import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler
import pyttsx3

# ═══════════════════════════════════════════════════════════════════════════
# CONFIG
# ═══════════════════════════════════════════════════════════════════════════
USER = os.environ.get('USERPROFILE', f"C:\\Users\\{os.environ.get('USERNAME','User')}")

# ═══════════════════════════════════════════════════════════════════════════
# WEATHER
# ═══════════════════════════════════════════════════════════════════════════
WEATHER_KEY = os.environ.get('OPENWEATHER_KEY', 'your_key_here')

def get_weather_voice(city='Mumbai'):
    try:
        url  = f'https://api.openweathermap.org/data/2.5/weather?q={city}&appid={WEATHER_KEY}&units=metric'
        data = requests.get(url, timeout=5).json()
        if data.get('cod') == 200:
            temp  = round(data['main']['temp'])
            feels = round(data['main']['feels_like'])
            desc  = data['weather'][0]['description']
            humid = data['main']['humidity']
            wind  = round(data['wind']['speed'])
            reply = f"Weather in {city}: {temp} degrees Celsius, feels like {feels}. {desc}. Humidity {humid} percent, wind {wind} meters per second."
            # Extra tips
            d = desc.lower()
            if 'rain' in d:   reply += ' Carry an umbrella.'
            if 'storm' in d:  reply += ' Stay indoors if possible.'
            if 'clear' in d:  reply += ' Clear skies today.'
            return reply
        return f"Could not get weather for {city}."
    except Exception as e:
        return f"Weather error: {e}"

# ═══════════════════════════════════════════════════════════════════════════
# APPS
# ═══════════════════════════════════════════════════════════════════════════
APPS = {
    'file manager':       'explorer',
    'file explorer':      'explorer',
    'explorer':           'explorer',
    'task manager':       'taskmgr',
    'control panel':      'control',
    'settings':           'start ms-settings:',
    'recycle bin':        'explorer.exe shell:RecycleBinFolder',
    'vs code':            'code',
    'vscode':             'code',
    'visual studio code': 'code',
    'notepad':            'notepad',
    'terminal':           'start cmd',
    'command prompt':     'start cmd',
    'cmd':                'start cmd',
    'word':               'start winword',
    'ms word':            'start winword',
    'excel':              'start excel',
    'ms excel':           'start excel',
    'powerpoint':         'start powerpnt',
    'ms powerpoint':      'start powerpnt',
    'power point':        'start powerpnt',
    'onenote':            'start onenote',
    'outlook':            'start outlook',
    'calculator':         'calc',
    'paint':              'mspaint',
    'snipping tool':      'snippingtool',
    'camera':             'start microsoft.windows.camera:',
    'chrome':             'start "" "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"',
    'google chrome':      'start "" "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"',
    'firefox':            'start "" "C:\\Program Files\\Mozilla Firefox\\firefox.exe"',
    'edge':               'start msedge',
    'microsoft edge':     'start msedge',
    'browser':            'start msedge',
    'discord':            f'start "" "{USER}\\AppData\\Local\\Discord\\Update.exe" --processStart Discord.exe',
    'telegram':           f'start "" "{USER}\\AppData\\Roaming\\Telegram Desktop\\Telegram.exe"',
    'zoom':               f'start "" "{USER}\\AppData\\Roaming\\Zoom\\bin\\Zoom.exe"',
    'spotify':            f'start "" "{USER}\\AppData\\Roaming\\Spotify\\Spotify.exe"',
    'steam':              'start "" "C:\\Program Files (x86)\\Steam\\Steam.exe"',
    'downloads':          f'explorer "{USER}\\Downloads"',
    'desktop':            f'explorer "{USER}\\Desktop"',
    'documents':          f'explorer "{USER}\\Documents"',
    'pictures':           f'explorer "{USER}\\Pictures"',
}

# ═══════════════════════════════════════════════════════════════════════════
# WEBSITES
# ═══════════════════════════════════════════════════════════════════════════
SITES = {
    'chatgpt':         'https://chatgpt.com',
    'chat gpt':        'https://chatgpt.com',
    'claude':          'https://claude.ai',
    'gemini':          'https://gemini.google.com',
    'copilot':         'https://copilot.microsoft.com',
    'perplexity':      'https://perplexity.ai',
    'hugging face':    'https://huggingface.co',
    'google':          'https://www.google.com',
    'youtube':         'https://www.youtube.com',
    'wikipedia':       'https://www.wikipedia.org',
    'reddit':          'https://www.reddit.com',
    'github':          'https://www.github.com',
    'stackoverflow':   'https://stackoverflow.com',
    'stack overflow':  'https://stackoverflow.com',
    'gmail':           'https://mail.google.com',
    'google drive':    'https://drive.google.com',
    'google docs':     'https://docs.google.com',
    'google sheets':   'https://sheets.google.com',
    'notion':          'https://www.notion.so',
    'trello':          'https://trello.com',
    'linkedin':        'https://www.linkedin.com',
    'outlook':         'https://outlook.live.com',
    'office':          'https://www.office.com',
    'twitter':         'https://www.twitter.com',
    'instagram':       'https://www.instagram.com',
    'netflix':         'https://www.netflix.com',
    'amazon':          'https://www.amazon.in',
    'flipkart':        'https://www.flipkart.com',
    'whatsapp':        'https://web.whatsapp.com',
    'spotify':         'https://open.spotify.com',
}

# ═══════════════════════════════════════════════════════════════════════════
# TTS
# ═══════════════════════════════════════════════════════════════════════════
engine = pyttsx3.init()
voices = engine.getProperty('voices')
for v in voices:
    if 'david' in v.name.lower() or 'mark' in v.name.lower():
        engine.setProperty('voice', v.id)
        break
engine.setProperty('rate', 165)
engine.setProperty('volume', 1.0)
speak_lock = threading.Lock()

def speak(text):
    print(f'VENOM: {text}')
    with speak_lock:
        engine.say(text)
        engine.runAndWait()

# ═══════════════════════════════════════════════════════════════════════════
# TIME-BASED GREETING
# ═══════════════════════════════════════════════════════════════════════════
def get_greeting():
    hour = datetime.now().hour
    if 5 <= hour < 12:
        period = 'Good morning'
    elif 12 <= hour < 16:
        period = 'Good afternoon'
    elif 16 <= hour < 23:
        period = 'Good evening'
    else:
        period = 'Good Evening, You Need Some Rest'
    return f"{period}! I am VENOM AI. System is online and ready."

# ═══════════════════════════════════════════════════════════════════════════
# COMMAND PROCESSOR
# ═══════════════════════════════════════════════════════════════════════════
def process_command(q):
    q = q.lower().strip()

    # Time / Date
    if 'time' in q:
        return 'The time is ' + datetime.now().strftime('%I:%M %p')
    if 'date' in q:
        return 'Today is ' + datetime.now().strftime('%d %B %Y')
    if 'day' in q:
        return 'Today is ' + datetime.now().strftime('%A')
    if 'month' in q:
        return 'The month is ' + datetime.now().strftime('%B')
    if 'year' in q:
        return 'The year is ' + datetime.now().strftime('%Y')

    # Weather
    if 'weather' in q:
        import re
        match = re.search(r'weather(?:\s+in)?\s+([a-zA-Z\s]+)', q)
        city  = match.group(1).strip() if match else 'Mumbai'
        return get_weather_voice(city)

    # Volume
    if 'volume up' in q or 'louder' in q or 'increase volume' in q:
        os.system('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]175)"')
        return 'Volume increased.'
    if 'volume down' in q or 'quieter' in q or 'decrease volume' in q:
        os.system('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]174)"')
        return 'Volume decreased.'
    if 'mute' in q:
        os.system('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]173)"')
        return 'Muted.'

    # System
    if ('shutdown' in q or 'shut down' in q or 'power off' in q) and 'cancel' not in q:
        os.system('shutdown /s /t 10')
        return 'Shutting down in 10 seconds.'
    if 'cancel shutdown' in q:
        os.system('shutdown /a')
        return 'Shutdown cancelled.'
    if 'restart' in q or 'reboot' in q:
        os.system('shutdown /r /t 10')
        return 'Restarting in 10 seconds.'
    if 'lock' in q:
        os.system('rundll32.exe user32.dll,LockWorkStation')
        return 'Screen locked.'
    if 'sleep mode' in q or 'hibernate' in q:
        os.system('rundll32.exe powrprof.dll,SetSuspendState 0,1,0')
        return 'Sleeping.'

    # Open website
    for name, url in SITES.items():
        if f'open {name}' in q or f'go to {name}' in q or f'launch {name}' in q:
            webbrowser.open(url)
            return f'Opening {name.title()}.'

    # Open app
    for name, cmd in APPS.items():
        if f'open {name}' in q or f'launch {name}' in q or f'start {name}' in q:
            os.system(cmd)
            return f'Opening {name.title()}.'

    # Close app
    close_map = {
        'chrome': 'chrome.exe', 'firefox': 'firefox.exe',
        'edge': 'msedge.exe', 'notepad': 'notepad.exe',
        'vs code': 'Code.exe', 'vscode': 'Code.exe',
        'discord': 'Discord.exe', 'spotify': 'Spotify.exe',
        'steam': 'steam.exe', 'calculator': 'Calculator.exe',
    }
    for name, proc in close_map.items():
        if f'close {name}' in q or f'kill {name}' in q:
            os.system(f'taskkill /f /im {proc}')
            return f'Closing {name.title()}.'

    return None

# ═══════════════════════════════════════════════════════════════════════════
# HTTP API — HUD quick buttons call this
# ═══════════════════════════════════════════════════════════════════════════
class VoiceAPIHandler(BaseHTTPRequestHandler):
    def log_message(self, f, *a): pass

    def send_json(self, d, c=200):
        self.send_response(c)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(d).encode())

    def do_OPTIONS(self): self.send_json({})

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))

        if self.path == '/quick':
            cmd   = body.get('cmd', '')
            reply = process_command(cmd) or 'Done.'
            threading.Thread(target=speak, args=(reply,), daemon=True).start()
            self.send_json({'ok': True, 'reply': reply})

        elif self.path == '/greet':
            greeting = get_greeting()
            threading.Thread(target=speak, args=(greeting,), daemon=True).start()
            self.send_json({'ok': True, 'greeting': greeting})

        else:
            self.send_json({'ok': False}, 404)

# ═══════════════════════════════════════════════════════════════════════════
if __name__ == '__main__':
    print('VENOM Voice Engine started')
    greeting = get_greeting()
    threading.Thread(target=speak, args=(greeting,), daemon=True).start()
    server = HTTPServer(('127.0.0.1', 5050), VoiceAPIHandler)
    print('API running on http://127.0.0.1:5050')
    server.serve_forever()