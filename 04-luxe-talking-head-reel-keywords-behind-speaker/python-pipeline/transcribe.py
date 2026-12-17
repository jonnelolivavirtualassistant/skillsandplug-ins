"""Word-timed transcript of a video's audio. Usage: python transcribe.py in.mp4 out.json
Audio is decoded with the ffmpeg CLI (the PyAV decoder DLL is blocked by this PC's app-control policy)."""
import sys, types, json, subprocess
import numpy as np
sys.modules['av'] = types.ModuleType('av')
from faster_whisper import WhisperModel

src, out = sys.argv[1], sys.argv[2]
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'],
                     capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, np.float32)
model = WhisperModel('small.en', device='cpu', compute_type='int8')
segs, info = model.transcribe(audio, word_timestamps=True, vad_filter=True, beam_size=5)
res = []
for s in segs:
    res.append({'start': s.start, 'end': s.end, 'text': s.text.strip(),
                'words': [{'w': w.word.strip(), 's': w.start, 'e': w.end, 'p': w.probability} for w in s.words]})
    print(f'[{s.start:6.1f}-{s.end:6.1f}] {s.text.strip()}', flush=True)
json.dump(res, open(out, 'w'), indent=1)
