"""Original instrumental score. All sequences, orchestration, patches and effects are
defined in this and render.py, without sample libraries, reference recordings or MIDI.
Four 8-bar progressions per cue, bass inversions after /, upper melody cells in eighths.
A dot rests. + sustains the prior note. Each cell spans two bars. A slash on a
chord is a bass note, not a change in the harp or string voicing.
"""

from dataclasses import dataclass

@dataclass(frozen=True)
class Cue:
    slug: str
    title: str
    mode: str
    bpm: int
    form: str                # sections, eight bars each. lower-case = restrained
    keys: str                # four chord progressions
    lines: tuple             # four written motifs
    timbre: str              # lead, answer, figuration, bed
    walk: str                # chord indices in eighths
    drums: tuple             # kick, snare/rim, metallic ticks per 16th
    swing: float = 0         # offset in fractions of a beat
    meter: int = 4

SCORE = (
    Cue('daybreak', 'Daybreak on Pier Seven', 'calm', 83, 'iabAbCBao',
        'D9 A/F# G9 G6 Bm7 A9 G9 As '
        'D/F# Em7 G9 A Bm7 A/C# G9 G6 '
        'Em7 G Bm7 A G9 D/F# Em7 As '
        'G9 G6 D9 D',
        ('F#4 + . A4 + E5 + . D5 + + . B4 + . A4',
         'D5 + . A4 G4 + . E4 G4 . B4 + . D5 + .',
         '. E4 . G4 A4 + D5 + F#5 + E5 D5 + . . A4',
         'B4 + A4 . D5 + + + A4 + . . F#4 + . .'),
        'felt bell harp silk', '0-2-134-', ('X.........x.....','........x.......','..X...x...x..x..'), .07),
    Cue('strata', 'Strata', 'calm', 72, 'iacbACBo',
        'Fm9 Eb6 Db9 Db9 Fm9 Ab/C Bbm7 Eb9 '
        'Ab9 Eb/G Fm9 Cm7 Db9 Ab/C Bbm7 Eb6 '
        'Bbm7 Db9 Fm7 Cm7 Db9 Eb6 Fm9 Fm7 '
        'Db9 Eb6 Fm9 Fm9',
        ('Ab4 + + . C5 . G5 + F5 + + + . . Eb5 +',
         '. C5 + . Bb4 . Ab4 + F4 + . . C5 + Eb5 .',
         'F4 + Ab4 + Eb5 + + . C5 . G4 . + . F4 +',
         '. . C5 + Eb5 + G5 . Bb5 + Ab5 + . . F5 +'),
        'vox felt felt silk', '0-1--3-2', ('X........x..x...','....x.......x...','...x..x...X....x'), .09),
    Cue('cafeteria', 'Cafeteria at 03:10', 'calm', 92, 'iaBacAbCao',
        'C9 G/B Am7 F9 Dm7 Em7 F6 Gs '
        'Am9 Em7 F9 C/E Dm7 Am/C F9 G6 '
        'Dm7 G6 Em7 Am7 Dm7 C/E F6 Gs '
        'C9 Am7 F9 C6',
        ('E4 + G4 . B4 + . G4 E4 G4 A4 + D5 . C5 +',
         '. A4 C5 E5 + D5 . C5 B4 . G4 + . . E4 G4',
         '. F4 + A4 . C5 E5 G5 D5 . G4 A4 + . . .',
         'G4 . B4 C5 + . D5 + . G4 . E4 + . . .'),
        'keys plink nylon air', '0-321-42', ('X......x..X....x','....X.......X...','x.X.x.X.xxX.x.X.'), .08),
    Cue('interchange', 'The Interchange', 'calm', 106, 'iaAbAcBCaAo',
        'Bm7 G9 D A9 Em7 G9 Bm7 A6 '
        'D9 D/F# G9 G6 Bm9 A9 G9 A6 '
        'Em9 D/F# G9 A9 F#m7 Bm7 Em7 A/C# '
        'G9 A6 Bm9 Bm',
        ('B4 F#4 A4 + . B4 + D5 A4 + F#4 . . E4 F#4 G4',
         'F#4 . . A4 + D5 + E5 F#5 + A4 B4 . D5 + .',
         'E4 F#4 + G4 A4 + . D5 B4 A4 . G4 . E4 . .',
         'B4 . . D5 . A4 G4 B4 . D5 + A4 . G4 F#4 +'),
        'harp vox plink strings', '012-4312', ('X.....x..xX.....','....X.......x...','x.x.x.x.xxx.X.xx'), .02),
    Cue('cast', 'Die Cast', 'build', 112, 'iaAbCaBcABo',
        'Am7 Am7 G6 Em7 Am7 C9 F9 G6 '
        'F9 Dm7 Am7 Ams F9 G6 Em7 Am9 '
        'Am7 C/G D9/F# F9 Dm7 Am/E F9 G6 '
        'F9 Am7 G6 Am9',
        ('A3 + . E4 + A4 . C5 A4 + . G4 . E4 G4 .',
         'F4 A4 . C5 + E5 . . D5 C5 . A4 F4 . . .',
         'C4 . E4 A4 . B4 C5 A4 . . E4 B4 + . G4 +',
         'A4 . B4 + E5 . C5 + . A4 + . G4 . E4 .'),
        'reed metal harp strings', '01231423', ('X..x..x.X.x..x..','....X...x...X..x','X.x.X.xxX.x.xxx.'), .015),
    Cue('switchyard', 'Switchyard', 'build', 124, 'iaAcBCaAbCBo',
        'Em9 Em7 C9 D6 Em9 G6 Am7 Bm7 '
        'C9 D6 Em7 G6 C9 D6 Bm7 Em9 '
        'Am7 C9 Em9 D6 Am7 G/B C9 D6 '
        'C9 D6 Em7 Em',
        ('E4 + G4 E4 B4 . A4 + E4 . G4 . B4 + D5 B4',
         '. E4 G4 . E5 + D5 + . A4 . + B4 G4 . A4',
         'A4 . G4 + E4 . C5 . E5 . G5 + D5 . C5 +',
         'B4 . A4 . G4 + E4 . E5 . . D5 B4 . E4 .'),
        'pluck keys metal brass', '03124231', ('X...X...X...X..x','....X.......X...','..X...X...X...X.'), .02),
    Cue('press', 'Steel and Steam', 'build', 102, 'iacBACaCbo',
        'Dm9 Dm9 Bb9 C9 Dm7 F6 Gm7 Ams '
        'Bb9 F9 C9 Dm7 Bb9 Gm7 Dm/A Ams '
        'Gm9 Bb6 Dm7 C9 Gm7 F9 Eh A7 '
        'Bb9 C9 Dm9 Dm7',
        ('D4 A3 D4 + . F4 A4 + . C5 D5 + . A4 G4 .',
         'Bb3 . D4 F4 + A4 . C5 D5 . G4 . . A4 F4 +',
         'G4 + . D4 G4 . Bb4 C5 . D5 C5 . A4 . . .',
         '. F4 G4 . A4 + . C5 . A4 + D5 . . F5 D5'),
        'brass reed nylon strings', '0-12-324', ('X.....X...x.x...','........X.....x.','X.xxX...X.xxX...'), .085),
    Cue('tensor', 'Eigenspace', 'lab', 87, 'iacbACaBo',
        'E9 B/D# C#m9 A9 E9 G#m7 A9 Bs '
        'C#m7 E9 A9 A6 F#m7 E/G# A9 B6 '
        'F#m7 G#m7 A9 B6 C#m7 A9 F#m7 Bs '
        'E9 C#m7 A9 E9',
        ('. G#4 + B4 E5 . F#5 + D#5 . + B4 . . C#5 +',
         'C#5 + . G#4 . E5 . B4 + . F#5 E5 C#5 . . .',
         'A4 + F#4 . C#5 E5 . . B4 G#4 + . D#5 + F#5 .',
         'E5 + . F#5 + B4 . G#4 . B4 . C#5 + . . .'),
        'bell vox harp air', '0321-342', ('X.....x.........','........x.......','....x..x..x.x...'), .035),
    Cue('ion', 'Ion Garden', 'lab', 79, 'iaBCaAbCBo',
        'G9 D/F# Em7 C9 G/B C9 Am7 Ds '
        'C9 D6 Em7 G6 C9 Am7 G/B D6 '
        'Em7 Bm7 C9 G9 Am7 Bm7 C9 D6 '
        'G9 C9 D6 G6',
        ('B4 . D5 A5 + . F#5 + D5 . B4 .',
         'G4 + B4 . E5 . . D5 + A4 + .',
         'G4 B4 + D5 . E5 F#5 . B4 G4 . .',
         '. G4 . B4 D5 + B4 . A4 . G4 +'),
        'nylon bell keys silk', '012-43', ('X.....x.....','......x.....','..x..x..x..x'), .026,3),
    Cue('observatory', 'The Observatory', 'lab', 98, 'iaBcAbACBo',
        'F9 C/E Dm7 Bb9 F9 Am7 Gm7 C6 '
        'Bb9 C9 Dm7 F6 Bb9 F/A Gm7 Cs '
        'Gm7 Am7 Bb9 F6 Dm7 C/E Bb9 C6 '
        'F9 Dm9 Bb9 F',
        ('A4 . C5 + . F5 G5 + E5 + . C5 + . . .',
         'Bb4 + . F4 . D5 + . C5 + E5 G5 . . E5 +',
         'G4 . Bb4 . D5 . F5 + E5 + . A4 C5 + . .',
         'F4 A4 + G4 . C5 F5 + . . A4 G4 F4 + . .'),
        'vox harp felt strings', '01234321', ('X.....x...x.....','....x.......x...','x.X..xx...X...x.'), .045),
    Cue('faultline', 'Fault Line', 'risk', 93, 'iaCaBCaAbo',
        'F#m7 F#m7 D9 C#7 F#m7 A6 D9 Bm7 '
        'D9 Bm7 F#m7 C#7 D9 E9 F#m7 F#m7 '
        'Bm7 G9 F#m7 F#m7 Bm7 D9 E9 C#7 '
        'D9 C#7 F#m7 F#m',
        ('F#3 + C#4 . F#4 . A4 + . C#5 . A4 G#4 + . .',
         'F#4 + A4 + . E5 . D5 . B4 F#4 + . . F#4 .',
         'D4 . F#4 B4 . D5 C#5 . B4 . F#4 D4 + . C#4 .',
         'D4 . C#4 . F#4 + . G#4 F#4 + C#4 . . A3 + .'),
        'reed felt pluck strings', '0-22-134', ('X.....xxX....x..','........X......x','..x..xx...x..x.x'), .02),
    Cue('deficit', 'Negative Space', 'risk', 119, 'iaAbCaABcbAo',
        'Cm7 Cm7 Ab9 G7 Cm7 Eb6 Db9 Gs '
        'Ab9 Fm7 Cm7 Bb6 Ab9 G7 Cm7 Cm7 '
        'Fm7 Eb/G Ab9 Gs Cm7 Ab9 Bbh G7 '
        'Ab9 G7 Cm9 Cm',
        ('C4 . . Eb4 + . G4 + C5 . G4 Eb4 . C4 . C4',
         '. Ab4 + G4 . C5 . G4 F4 . Eb4 . C4 + . .',
         'F4 . C5 . . Ab4 G4 Eb4 . . G4 C5 . G4 + .',
         'Ab3 . C4 Eb4 + . G4 . C4 + . D4 . Eb4 C4 .'),
        'metal pluck reed brass', '02-13410', ('X..x..x..XX...x.','....X.......X...','X.xxX.x.X.xxX.x.'), .025),
    Cue('outage', 'Under Voltage', 'risk', 76, 'icaBcAao',
        'Bm7 G9 Em9 F#7 Bm9 A6 G9 F#7 '
        'G9 Em7 Bm7 Bm7 G9 Em7 F#7 F#7 '
        'Em7 Bm/D G9 F#7 Em9 D9 C9 F#7 '
        'G9 F#7 Bm7 Bm',
        ('F#4 + B4 . A4 + B4 . G4 D4 + . . . F#4 +',
         'D4 + A4 . B3 . D4 + E4 + + . . G4 F#4 +',
         'E4 + B4 . . G4 F#4 + . D4 . A3 F#4 + . .',
         'B3 + + . F#4 A4 + B4 . . A4 F#4 D4 . B3 +'),
        'felt reed bell silk', '0-2-1--3', ('X.........x.....','........X.......','X..x..x.X..x..x.'), .055),
)
