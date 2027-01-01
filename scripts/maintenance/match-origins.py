"""Adds an `origin` record (repo, path, commit, license, upstream name) to every
imported item in src/content/data/**.json by matching each item's content to
the upstream files it was ported from.

Usage (from any working directory):
    python /path/to/aistack/scripts/maintenance/match-origins.py --sources /path/to/upstreams

The AiStack root is resolved relative to this script. --sources must contain
the original repositories using the folder names in PACKS below, plus
f_awesome-chatgpt-prompts, modelcontextprotocol_servers (if those catalogs are
present), and affectui.
All required folders and inputs are checked before any catalog files are changed.
"""
import json, os, re, subprocess, csv, difflib
import argparse
from pathlib import Path
csv.field_size_limit(10**9)
A = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description="Match AiStack items to local upstream repositories.")
parser.add_argument("--sources", type=Path, required=True, help="directory containing the upstream repository checkouts")
SRC = parser.parse_args().sources.expanduser().resolve()

def sha(repo_dir):
    try: return subprocess.check_output(['git','-C',repo_dir,'rev-parse','HEAD'],text=True).strip()
    except Exception: return None

def lic(pack):
    t = open(f'{A}/third-party/{pack}.LICENSE.txt', encoding='utf-8').read()
    for name, key in [('MIT','MIT License'),('Apache-2.0','Apache License'),('CC0-1.0','CC0'),('CC0-1.0','Creative Commons Legal Code'),('MIT / Apache-2.0 / CC-BY-4.0','licensing transition')]:
        if key in t[:400]: return name
    return 'see third-party/'+pack+'.LICENSE.txt'

TOK = re.compile(r'[A-Za-z_][A-Za-z0-9_]{2,}')
def toks(s): return set(t.lower() for t in TOK.findall(s))
def jac(a,b): return len(a&b)/max(1,len(a|b))
def norm(s): return re.sub(r'[^a-z0-9]','',s.lower())

# pack -> (repo dir, list of candidate globs relative to repo, kind)
PACKS = {
 'fx':('magicuidesign_magicui',['apps/www/registry/magicui/*.tsx']),
 'motion':('ibelick_motion-primitives',['components/core/*.tsx']),
 'chat':('ibelick_prompt-kit',['components/prompt-kit/*.tsx']),
 'anim':('codse_animata',['animata/**/*.tsx']),
 'kits':('kokonut-labs_kokonutui',['components/kokonutui/**/*.tsx']),
 'studio':('nolly-studio_cult-ui',['apps/www/registry/default/ui/*.tsx']),
 'glow':('karthikmudunuri_eldoraui',['apps/www/registry/eldoraui/*.tsx']),
 'css':('uiverse-io_galaxy',['**/*.html']),
 'instructions':('github_awesome-copilot',['instructions/*.md']),
 'cursor':('PatrickJS_awesome-cursorrules',['rules/**/*.mdc','rules/**/.cursorrules','rules/**/*.md']),
 'subagents':('VoltAgent_awesome-claude-code-subagents',['categories/**/*.md']),
 'crew':('wshobson_agents',['plugins/*/agents/*.md']),
 'copilot-agents':('github_awesome-copilot',['agents/*.md','chatmodes/*.md']),
}
# Fail before writing even the first catalog file if an input is missing.
catalog_files = sorted((A / "src/content/data").glob("*/*.json"))
catalog_packs = {f.stem for f in catalog_files}
active_packs = sorted(catalog_packs & PACKS.keys())
license_packs = active_packs + (["library"] if "library" in catalog_packs else []) + (["mcp"] if "directory" in catalog_packs else [])
repo_names = {PACKS[pack][0] for pack in active_packs} | {"affectui"}
if "library" in catalog_packs:
    repo_names.add("f_awesome-chatgpt-prompts")
if "directory" in catalog_packs:
    repo_names.add("modelcontextprotocol_servers")

required_dirs = [A / "src/content/data", A / "third-party", SRC]
required_dirs += [SRC / name for name in sorted(repo_names)]
required_files = [A / "src/content/data/ui-kit.json"]
if "library" in catalog_packs:
    required_files.append(SRC / "f_awesome-chatgpt-prompts/prompts.csv")
required_files += [A / "third-party" / f"{pack}.LICENSE.txt" for pack in license_packs]
missing = [f"missing folder: {path}" for path in required_dirs if not path.is_dir()]
missing += [f"missing file: {path}" for path in required_files if not path.is_file()]
if missing:
    parser.error("; ".join(missing) + ". No catalog data changed.")

def candidates(repo, patterns):
    for pattern in patterns:
        for path in repo.glob(pattern):
            if path.is_file() and not any(x in ('/' + path.relative_to(repo).as_posix())
                    for x in ('.stories.', 'node_modules', '/example', '-demo')):
                yield path

for pack in active_packs:
    name, patterns = PACKS[pack]
    repo = SRC / name
    if not any(candidates(repo, patterns)):
        parser.error(f"no matching source files for {pack} in {repo}. No catalog data changed.")

REPO_URL = {p: (A / "third-party" / f"{p}.LICENSE.txt").read_text(encoding="utf-8").splitlines()[0].split("Source:")[1].strip() for p in license_packs}

def item_text(kind, pack, it):
    if kind=='components':
        if it.get('html') is not None: return it['html']+'\n'+it.get('cssCode','')
        p=f'{A}/src/registry/aistack/{pack}/{it["slug"]}.tsx'
        return open(p, encoding='utf-8').read() if os.path.exists(p) else it.get('title','')
    return it.get('prompt') or it.get('content') or ''

def cand_name(path):
    b=os.path.basename(path)
    return re.sub(r'(\.(agent|chatmode|instructions|prompt))?\.(tsx|md|mdc|html|cursorrules)$','',b) or os.path.basename(os.path.dirname(path))

stats={}
for f in catalog_files:
    kind=f.parent.name; pack=f.stem
    items=json.load(open(f, encoding='utf-8'))
    if pack=='library':
        repo=f'{SRC}/f_awesome-chatgpt-prompts'
        rows=list(csv.DictReader(open(f'{repo}/prompts.csv',encoding='utf-8')))
        by_act={norm(r['act']):r['act'] for r in rows}
        prompts=[(r['act'],toks(r['prompt'])) for r in rows]
        commit=sha(repo); ok=0
        for it in items:
            act=by_act.get(norm(it['title']))
            if not act:
                t=toks(it['prompt']); best=max(prompts,key=lambda r: jac(t,r[1])); act=best[0] if jac(t,best[1])>0.5 else None
            it['origin']={'repo':REPO_URL['library'],'path':'prompts.csv','name':act,'commit':commit,'license':'CC0-1.0'}
            ok+= act is not None
        stats[pack]=(ok,len(items))
    elif pack=='directory':
        commit=sha(f'{SRC}/modelcontextprotocol_servers')
        for it in items:
            ref=it.get('url')
            it['origin']={'repo':REPO_URL['mcp'],'path':'README.md (server list, before commit 5914f61)' if it.get('category')!='reference' else f"src/{it['slug'].replace('-','')}",'name':it['title'],'url':ref,'commit':commit,'license':'CC-BY-4.0 (docs) / MIT'}
        stats[pack]=(len(items),len(items))
    elif pack in PACKS:
        rdir,globs=PACKS[pack]; repo=SRC / rdir
        cands=[]
        for p in candidates(repo, globs):
            try: cands.append((p.relative_to(repo).as_posix(),cand_name(p),toks(p.read_text(encoding='utf-8', errors='ignore'))))
            except Exception: pass
        commit=sha(repo); license=lic(pack); ok=0
        for it in items:
            t=toks(item_text(kind,pack,it)); s=norm(it['slug'])
            best=None;bs=0
            for rel,name,ct in cands:
                sc=jac(t,ct)+0.35*difflib.SequenceMatcher(None,s,norm(name)).ratio()
                if sc>bs: bs,best=sc,(rel,name)
            conf='high' if bs>0.75 else 'medium' if bs>0.5 else 'low'
            it['origin']={'repo':REPO_URL[pack],'path':best[0] if best else None,'name':best[1] if best else None,'commit':commit,'license':license,'match':conf}
            ok+= conf!='low'
        stats[pack]=(ok,len(items))
    else:
        print('no mapping for',pack); continue
    json.dump(items,open(f,'w', encoding='utf-8'),indent=2,ensure_ascii=False); open(f,'a', encoding='utf-8').write('\n')
# ui-kit (affectUI) by name
uk=f'{A}/src/content/data/ui-kit.json'; items=json.load(open(uk, encoding='utf-8')); c=sha(f'{SRC}/affectui')
for it in items:
    sec={'Components':'components','Blocks':'blocks','Illustrations':'illustrations','Motion':'motion'}[it['section']]
    fn = f"{it['slug']}-clean.tsx" if it.get('classic') or os.path.exists(f"{SRC}/affectui/{sec}/{it['slug']}-clean.tsx") else f"{it['slug']}.tsx"
    it['origin']={'repo':'https://github.com/flohoeller/affectui','path':f'{sec}/{fn}','name':it['name'],'commit':c,'license':'MIT'}
json.dump(items,open(uk,'w', encoding='utf-8'),indent=2,ensure_ascii=False); open(uk,'a', encoding='utf-8').write('\n')
for k,(a,b) in stats.items(): print(f'{k:16} matched {a}/{b}')
