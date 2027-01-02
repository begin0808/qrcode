"""python video/finish.py <work dir> <output dir>
Puts film, voice and captions together (MP4 + SRT + script) and checks the result: where the
sound really starts is measured in the finished file and compared with every caption."""
import json, os, re, subprocess, sys
import imageio_ffmpeg

FF, out = imageio_ffmpeg.get_ffmpeg_exe(), os.path.abspath(sys.argv[2])
os.makedirs(out, exist_ok=True)
os.chdir(sys.argv[1])
film, voice = json.load(open('film.json')), json.load(open('voice.json', encoding='utf-8'))
lines, end = voice['lines'], film['end']
cues = [{'text': c['text'], 'start': film['starts'][l['id']] + c['start'], 'end': film['starts'][l['id']] + c['end']} for l in lines for c in l['cues']]
for c, after in zip(cues, cues[1:] + [None]):  # stays a moment, never over the next one
    c['until'] = min(c['end'] + 0.4, after['start'] if after else end)

def clock(t, sep):
    ms = round(t * 1000)
    return f'{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d}{sep}{ms%1000:03d}'

name = os.path.join(out, voice['file'])
with open(name + '.srt', 'w', encoding='utf-8') as f:
    f.write('\n'.join(f"{i}\n{clock(c['start'], ',')} --> {clock(c['until'], ',')}\n{c['text']}\n" for i, c in enumerate(cues, 1)))
with open(name + '.txt', 'w', encoding='utf-8') as f:
    f.write(voice['title'] + '\n\n' + '\n'.join(l['written'] for l in lines) + '\n')
events = '\n'.join(f"Dialogue: 0,{clock(c['start'], '.')[1:-1]},{clock(c['until'], '.')[1:-1]},S,,0,0,0,,{c['text']}" for c in cues)
open('captions.ass', 'w', encoding='utf-8').write(f'''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: S,Microsoft JhengHei,54,&H00171F2A,&H00E9F8FF,&H00000000,1,1,0,0,2,40,40,26
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
{events}
''')
inputs = [a for l in lines for a in ('-i', l['id'] + '.mp3')]
delays = ';'.join(f"[{i}:a]aresample=48000,adelay={round(film['starts'][l['id']]*1000)}:all=1[a{i}]" for i, l in enumerate(lines, 1))
mix = ''.join(f'[a{i}]' for i in range(1, len(lines) + 1)) + f'amix=inputs={len(lines)}:normalize=0,loudnorm=I=-16:TP=-1.5,aresample=48000,apad[a]'
picture = '[0:v]scale=1920:972:out_range=tv,pad=1920:1080:0:0:color=0xfff8e9,drawbox=x=0:y=972:w=1920:h=4:color=0x2a1f17:t=fill,fps=30,ass=captions.ass,format=yuv420p[v]'
run = subprocess.run([FF, '-y', '-v', 'error', '-f', 'concat', '-i', 'frames.txt', *inputs, '-filter_complex', f'{picture};{delays};{mix}',
    '-map', '[v]', '-map', '[a]', '-t', f'{end:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', name + '.mp4'], capture_output=True, text=True)
if run.returncode: sys.exit(run.stderr[-2000:])

info = subprocess.run([FF, '-i', name + '.mp4', '-af', 'silencedetect=n=-38dB:d=0.1', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8').stderr
sounds = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', info)]
gaps = [(min((s - c['start'] for s in sounds), key=abs), c['text']) for c in cues]
after_pause = [(g, t) for g, t in gaps if abs(g) < 0.5]  # the others follow the phrase before without a pause
print(re.search(r'Duration: [\d:.]+', info).group(), f"{os.path.getsize(name + '.mp4') / 1e6:.1f} MB, {len(cues)} captions")
print(f"{len(after_pause)} captions start after a pause; largest difference to the sound: {max(abs(g) for g, _ in after_pause):.2f} s")
# The picture itself: the caption strip must change when a caption starts, and never stay behind
strip = subprocess.run([FF, '-v', 'error', '-i', name + '.mp4', '-vf', 'crop=1920:90:0:985,scale=480:22,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
size = 480 * 22
rows = [strip[i:i + size] for i in range(0, len(strip), size)]
changed = [i / 30 for i in range(1, len(rows)) if sum(abs(a - b) for a, b in zip(rows[i], rows[i - 1])) > 6000]
print(f"captions seen in the picture: largest delay {max(min(abs(t - c['start']) for t in changed) for c in cues):.2f} s")
print('longest caption:', max(cues, key=lambda c: len(c['text']))['text'], '| shortest on screen:', round(min(c['until'] - c['start'] for c in cues), 2), 's')
