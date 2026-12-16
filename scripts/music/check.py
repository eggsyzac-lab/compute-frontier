"""Inspect the shipped masters with FFmpeg and print measured durations and levels."""
from pathlib import Path
import re, subprocess, json, hashlib
from score import SCORE

ROOT=Path(__file__).resolve().parents[2]
DIR=ROOT/'public'/'sound'

def check():
    length=size=0
    hashes=set()
    assert {p.slug for p in SCORE}=={f.stem for f in DIR.glob('*.ogg')}
    for q in SCORE:
        path=DIR/(q.slug+'.ogg')
        meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format',
                                    '-of','json',str(path)]))
        stream=meta['streams'][0]
        assert stream['codec_name']=='opus' and stream['sample_rate']=='48000' and stream['channels']==2
        assert stream['tags']['title']==q.title and stream['tags']['artist']=='DETECH'
        duration=float(meta['format']['duration'])
        assert abs(duration-(60*8*q.meter*len(q.form)/q.bpm+5))<.1
        total=path.stat().st_size
        assert total<8_000_000
        p=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-xerror','-i',str(path),
                          '-af','ebur128=peak=true','-f','null','-'],capture_output=True,check=True)
        report=p.stderr.decode().split('Summary:')[-1]
        lufs=float(re.search(r'I:\s*([-\d.]+) LUFS',report).group(1))
        peak=float(re.search(r'Peak:\s*([-\d.]+) dBFS',report).group(1))
        print(f'| {q.slug}.ogg | {q.title} | {q.mode} | {q.bpm} | {duration:.2f} | {total:,} | {lufs} | {peak} |',flush=True)
        assert -32<lufs<-8 and peak<0, f'Unexpected master level in {path}'
        length+=duration
        size+=total
        hashes.add(hashlib.sha256(path.read_bytes()).hexdigest())
    assert len(hashes)==len(SCORE)
    print(f'\n{len(SCORE)} cues, {length:.2f}s, {size:,} bytes.')
if __name__=='__main__':
    check()
