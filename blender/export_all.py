"""Run with blender --background --python-exit-code 1 --python blender/export_all.py."""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from primitives import export, reset
import generate_characters
import generate_props
import generate_tree
import generate_village

ASSETS = {
    'village': generate_village.build,
    'characters': generate_characters.build,
    'tree': generate_tree.build,
    'props': generate_props.build,
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('asset', nargs='?', choices=ASSETS)
    parser.add_argument('--posters', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    for name, build in ASSETS.items():
        if args.asset is None or args.asset == name:
            reset()
            build()
            export(name)
    if args.posters:
        import subprocess
        subprocess.run(['node', str(Path(__file__).with_name('render_posters.cjs'))], check=True)


if __name__ == '__main__':
    main()
