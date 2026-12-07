import os
import re
import subprocess
import sys
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory


def quote_sftp(path):
    value = str(path)
    if any(character in value for character in ('"', '\\', '\n', '\r', '\0')):
        raise ValueError('Unexpected character in a deployment path')
    return f'"{value}"'


def upload_commands(release, web_root, run_id):
    root = PurePosixPath(web_root)
    if not root.is_absolute() or len(root.parts) < 4 or '..' in root.parts:
        raise ValueError('DREAMHOST_WEB_ROOT must be the absolute path to the site’s web directory')
    if not re.fullmatch(r'[0-9]+-[0-9]+', run_id):
        raise ValueError('Invalid GitHub Actions run identifier')
    for required in ('index.html', 'definitions/index.html', 'assets/site.css', 'assets/scroll-print.js'):
        if not (release / required).is_file():
            raise ValueError(f'Release is missing {required}')

    files = []
    for path in release.rglob('*'):
        if path.is_symlink():
            raise ValueError(f'Unexpected link in release: {path.relative_to(release)}')
        if path.is_file():
            files.append(path.relative_to(release))

    # Upload everything before replacing the live files. Publish the homepage last.
    files.sort(key=lambda path: (path.suffix == '.html', path == Path('index.html'), path))
    directories = sorted({parent for file in files for parent in file.parents if parent != Path('.')})
    commands = [f'cd {quote_sftp(root)}']
    commands.extend(f'-mkdir {quote_sftp(path)}' for path in directories)
    for path in files:
        temporary = quote_sftp(f'{path}.upload-{run_id}')
        commands.append(f'put {quote_sftp(path)} {temporary}')
    for path in files:
        temporary = quote_sftp(f'{path}.upload-{run_id}')
        commands.append(f'rename {temporary} {quote_sftp(path)}')
    return '\n'.join(commands) + '\n'


def deploy(release, run_id):
    config = {}
    for name in ('DREAMHOST_SFTP_KEY', 'DREAMHOST_KNOWN_HOSTS', 'DREAMHOST_WEB_ROOT'):
        config[name] = os.environ.get(name, '').strip()
        if not config[name]:
            raise SystemExit(f'Set {name} in GitHub Actions before deploying.')

    web_root = PurePosixPath(config['DREAMHOST_WEB_ROOT'])
    commands = upload_commands(release, web_root, run_id)
    if web_root.parts[:2] != ('/', 'home') or not re.fullmatch(r'[a-zA-Z0-9_][a-zA-Z0-9_-]*', web_root.parts[2]):
        raise ValueError('Use the full DreamHost web directory, such as /home/username/example.org')
    account = web_root.parts[2]
    print(f'Deploying as {account} to {web_root}', flush=True)
    with TemporaryDirectory(prefix='dreamhost-sftp-') as directory:
        key = Path(directory) / 'identity'
        known_hosts = Path(directory) / 'known_hosts'
        key.touch(mode=0o600, exist_ok=False)
        key.write_text(config['DREAMHOST_SFTP_KEY'] + '\n', encoding='utf-8')
        known_hosts.write_text(config['DREAMHOST_KNOWN_HOSTS'] + '\n', encoding='utf-8')
        subprocess.run(
            ['sftp', '-F', '/dev/null', '-b', '-', '-P', '22', '-i', str(key),
             '-o', 'IdentitiesOnly=yes', '-o', 'StrictHostKeyChecking=yes',
             '-o', f'UserKnownHostsFile={known_hosts}', '-o', 'ConnectTimeout=15',
             f'{account}@iad1-shared-e1-11.dreamhost.com'],
            input=commands, text=True, cwd=release, check=True,
        )


if __name__ == '__main__':
    deploy(Path(sys.argv[1]), sys.argv[2])
