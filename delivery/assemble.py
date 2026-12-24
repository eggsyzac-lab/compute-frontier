from pathlib import Path
from io import BytesIO
import zlib,json
for kind in ['apk','aab']:
    data=BytesIO(Path('delivery/'+kind+'.payload').read_bytes())
    with open('Compute-Frontier-v4.6.0.'+kind,'wb') as out:
        for length,path,level in json.loads(Path('delivery/'+kind+'.json').read_text()):
            out.write(data.read(length))
            block=Path(path).read_bytes()
            if level:
                encoder=zlib.compressobj(level,zlib.DEFLATED,-15)
                block=encoder.compress(block)+encoder.flush()
            out.write(block)
        out.write(data.read())
