from pathlib import Path
p=Path('index.html').read_text().replace('<link rel="stylesheet" href="css/style.css">','<style>'+Path('css/style.css').read_text()+'</style>')
for name in ('js/converter.js','js/app.js'):
 p=p.replace('<script src="'+name+'"></script>','<script>'+Path(name).read_text()+'</script>')
assert '<script src' not in p and p.count('</script>')==2
Path('csv-json-converter.html').write_text(p)
