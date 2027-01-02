"""Enregistre les voix livrées avec Lira Deck dans resources/voices.

À relancer seulement si une phrase ou un effet change (test/tts.test.js le signale) :
  pip install sherpa-onnx==1.12.26 numpy
  python3 scripts/make-voices.py <dossier kokoro-int8-multi-lang-v1_0> <dossier de cache> [--tout]

Les extraits déjà livrés sont repris tels quels. --tout refait tout, après un changement d'effet.

Kokoro 82M v1.0 est sous licence Apache 2.0. Le modèle et ffmpeg servent uniquement ici,
ils ne sont pas livrés avec l'application.
"""
import concurrent.futures as cf
import hashlib
import json
import os
import subprocess
import sys

import numpy as np

RATE = 24000
OUT = 'resources/voices'
# Numéros des voix Kokoro : ff_siwis, af_heart, bf_emma.
SIWIS, HEART, EMMA = 30, 3, 21
SPEAKERS = {
    'ordinateur': {'fr': SIWIS, 'en': HEART},
    'intercom': {'fr': SIWIS, 'en': EMMA},
    'synthetique': {'fr': SIWIS, 'en': HEART},
    'doux': {'fr': SIWIS, 'en': EMMA},
}
END = 'alimiter=limit=0.84:level=false'
EFFECTS = {
    'ordinateur': 'highpass=f=110,treble=g=3:f=3000,acompressor=threshold=-22dB:ratio=3:attack=5:release=80:makeup=2,'
    'aecho=1:0.9:22|41:0.28|0.16',
    'intercom': 'rubberband=pitch=0.944,highpass=f=330,highpass=f=330,lowpass=f=3700,lowpass=f=3700,'
    'acompressor=threshold=-28dB:ratio=8:attack=2:release=60:makeup=5,asoftclip=type=tanh',
    'synthetique': 'highpass=f=120,rubberband=pitch=0.97,aecho=1:0.75:5.8|11.6|17.4:0.72|0.35|0.18,treble=g=2:f=3000',
    'doux': 'treble=g=2:f=4000,aecho=1:0.9:60|95:0.25|0.15',
}
TAIL = {'ordinateur': 0.12, 'intercom': 0.04, 'synthetique': 0.06, 'doux': 0.2}
LEVEL = 0.12


def raw(job):
    model, cache, lang, sid, texts = job
    import sherpa_onnx as so

    kokoro = so.OfflineTtsKokoroModelConfig(
        model=model + '/model.int8.onnx',
        voices=model + '/voices.bin',
        tokens=model + '/tokens.txt',
        data_dir=model + '/espeak-ng-data',
        lang='fr' if lang == 'fr' else 'en-us',
        lexicon='' if lang == 'fr' else model + '/lexicon-us-en.txt',
    )
    tts = so.OfflineTts(
        so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=kokoro, num_threads=1))
    )
    for text in texts:
        path = source(cache, lang, sid, text)
        if os.path.exists(path):
            continue
        sound = tts.generate(text, sid=sid, speed=1.0)
        assert sound.sample_rate == RATE
        x = np.array(sound.samples, dtype=np.float32)
        loud = np.flatnonzero(np.abs(x) > 0.01 * np.abs(x).max())
        x = x[max(0, loud[0] - 480) : loud[-1] + 1200]
        x *= LEVEL / np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2))
        x.tofile(path + '.tmp')
        os.replace(path + '.tmp', path)


def source(cache, lang, sid, text):
    return cache + '/' + hashlib.sha1(f'{lang}|{sid}|{text}'.encode()).hexdigest() + '.f32'


def encode(job):
    path, voice = job
    filters = f'apad=pad_dur={TAIL[voice]},{EFFECTS[voice]},volume=5dB,{END}'
    pcm = ['-f', 'f32le', '-ar', str(RATE), '-ac', '1']
    # Sans réservoir ni en-tête, les MP3 se lisent bout à bout comme un seul fichier.
    mp3 = ['-c:a', 'libmp3lame', '-b:a', '48k', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0']
    cmd = ['ffmpeg', '-v', 'error', *pcm, '-i', path, '-af', filters, '-ar', str(RATE), *mp3, '-f', 'mp3', '-']
    return subprocess.run(cmd, check=True, capture_output=True).stdout


def shipped(name):
    with open(name + '.mp3s', 'rb') as f:
        sound = f.read()
    with open(name + '.json') as f:
        return {key: sound[start : start + size] for key, (start, size) in json.load(f).items()}


def main(model, cache, everything=False):
    os.makedirs(cache, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    lines = json.loads(subprocess.check_output(['node', 'scripts/voice-lines.mjs']))
    names = {(voice, lang): f'{OUT}/{voice}-{lang}' for voice in SPEAKERS for lang in lines}
    kept = {} if everything else {pair: shipped(name) for pair, name in names.items()}
    jobs = []
    for lang, rows in lines.items():
        texts = [text for key, text in rows if any(key not in kept.get((voice, lang), {}) for voice in SPEAKERS)]
        for sid in sorted({by[lang] for by in SPEAKERS.values()}):
            jobs += [(model, cache, lang, sid, texts[i::2]) for i in range(2)]
    with cf.ProcessPoolExecutor(3) as pool:
        list(pool.map(raw, jobs))
    with cf.ThreadPoolExecutor(4) as pool:
        for voice, speakers in SPEAKERS.items():
            for lang, rows in lines.items():
                old = kept.get((voice, lang), {})
                new = [(key, text) for key, text in rows if key not in old]
                paths = [(source(cache, lang, speakers[lang], text), voice) for _, text in new]
                old.update(zip([key for key, _ in new], pool.map(encode, paths)))
                clips = [old[key] for key, _ in rows]
                index, offset = {}, 0
                for (key, _), clip in zip(rows, clips):
                    index[key] = [offset, len(clip)]
                    offset += len(clip)
                name = names[voice, lang]
                with open(name + '.mp3s', 'wb') as f:
                    f.write(b''.join(clips))
                with open(name + '.json', 'w') as f:
                    json.dump(index, f, ensure_ascii=False, separators=(',', ':'))
                print(name, len(clips), offset)


if __name__ == '__main__':
    main(*sys.argv[1:3], '--tout' in sys.argv)
