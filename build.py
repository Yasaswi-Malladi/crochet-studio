"""Assembles src/ into one self-contained page: python3 build.py [output.html]"""
import json, os, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
def read(name):
    with open(os.path.join(ROOT, 'src', name), encoding='utf-8') as f:
        return f.read()
projects = read('projects.js')
for key, name in (('FLOPPY', 'p_floppy.js'), ('STANDING', 'p_standing.js'), ('MANTA', 'p_manta.js')):
    projects = projects.replace('/*%s*/' % key, read(name))
page = read('app.html')
for key, code in (('YARN', read('yarn3d.js')), ('LAB', read('stitchanim.js')), ('LESSONS', read('lessons.js')), ('PROJECTS', projects),
                  ('YARDAGE', read('yardage.js')), ('PATTERN', read('pattern.js')), ('GRAPH', read('graph.js')), ('FABRIC', read('fabric.js')), ('FORMER', read('former.js')),
                  ('IMPORTER', read('importer.js').replace("/*EXAMPLE*/''", json.dumps(read('example.txt')))), ('SHAPES', read('shapes.js')), ('WRITER', read('writer.js')), ('SOLID', read('solid.js')), ('MESH', read('mesh.js')),
                  ('UNRAVEL', read('unravel.js')), ('CONVERT', read('convert.js')), ('CALC', read('calc.js')), ('APP', read('app.js'))):
    page = page.replace('/*%s*/' % key, code)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'index.html')
with open(out, 'w', encoding='utf-8') as f:
    f.write(page)
print('Wrote', out)
