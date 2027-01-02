"""python video/narrate.py <unit.json> <work dir>
Makes one MP3 per narration line with the HsiaoChen voice and keeps the time of every spoken
word (voice.json), which the recorder and the captions follow. "|" in a line starts a new caption;
"read" in the unit says how a written word is pronounced. The captions keep the written form.
The text is sent to Microsoft's speech service: keep personal data out of it."""
import asyncio, json, os, sys
import edge_tts

async def speak(unit, line, out):
    written = line['say'].split('|')
    parts = written
    for word, sound in unit.get('read', {}).items():
        parts = [part.replace(word, sound) for part in parts]
    text, words = ''.join(parts), []
    with open(os.path.join(out, line['id'] + '.mp3'), 'wb') as f:
        async for chunk in edge_tts.Communicate(text, unit['voice'], rate=unit['rate'], boundary='WordBoundary').stream():
            if chunk['type'] == 'audio':
                f.write(chunk['data'])
            else:
                words.append({'text': chunk['text'], 'start': chunk['offset'] / 1e7, 'end': (chunk['offset'] + chunk['duration']) / 1e7})
    pos = 0
    for w in words:  # where the word sits in the line
        w['at'] = text.index(w['text'], pos)
        pos = w['at'] + len(w['text'])
    cues, start = [], 0
    for part, shown in zip(parts, written):
        spoken = [w for w in words if start <= w['at'] < start + len(part)]
        caption = shown.strip().rstrip('，。').replace('，', '　').replace('。', '　')
        cues.append({'text': caption, 'start': spoken[0]['start'], 'end': spoken[-1]['end']})
        start += len(part)
    return {'id': line['id'], 'say': text, 'written': ''.join(written), 'words': words, 'cues': cues, 'end': words[-1]['end']}

async def main():
    unit, out = json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2]
    os.makedirs(out, exist_ok=True)
    gate = asyncio.Semaphore(4)
    async def one(line):
        async with gate:
            return await speak(unit, line, out)
    lines = await asyncio.gather(*[one(line) for line in unit['lines']])
    json.dump({**unit, 'lines': lines}, open(os.path.join(out, 'voice.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('narration', round(sum(line['end'] for line in lines), 1), 's')

asyncio.run(main())
