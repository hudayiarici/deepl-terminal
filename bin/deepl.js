#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const VERSION = require('../package.json').version;

// ---------- Anahtar ----------

function configDir() {
    const base = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
    return path.join(base, 'deepl');
}

function keyFile() {
    return path.join(configDir(), 'auth_key');
}

function getAuthKey() {
    if (process.env.DEEPL_AUTH_KEY) return process.env.DEEPL_AUTH_KEY.trim();
    try {
        const key = fs.readFileSync(keyFile(), 'utf8').trim();
        if (key) return key;
    } catch { /* dosya yok */ }
    console.error(
        'DeepL API anahtari bulunamadi.\n' +
        '  Kaydetmek icin:  deepl --anahtar <API_ANAHTARI>\n' +
        '  veya ortam degiskeni:  export DEEPL_AUTH_KEY=<API_ANAHTARI>\n' +
        'Ucretsiz anahtar: https://www.deepl.com/pro-api'
    );
    process.exit(1);
}

function saveAuthKey(key) {
    fs.mkdirSync(configDir(), { recursive: true, mode: 0o700 });
    fs.writeFileSync(keyFile(), key.trim() + '\n', { mode: 0o600 });
    fs.chmodSync(keyFile(), 0o600);
    console.log('Anahtar kaydedildi: ' + keyFile());
}

// ---------- Pano ----------

function hasCmd(cmd) {
    try {
        execSync(`command -v ${cmd}`, { stdio: 'ignore', shell: '/bin/sh' });
        return true;
    } catch {
        return false;
    }
}

function clipboardTools() {
    if (process.platform === 'darwin') {
        return { read: 'pbpaste', write: 'pbcopy' };
    }
    if (process.platform === 'win32') {
        return {
            read: 'powershell -NoProfile -Command Get-Clipboard -Raw',
            write: 'clip',
        };
    }
    if (process.env.WAYLAND_DISPLAY && hasCmd('wl-paste') && hasCmd('wl-copy')) {
        return { read: 'wl-paste --no-newline', primary: 'wl-paste --primary --no-newline', write: 'wl-copy' };
    }
    if (hasCmd('xclip')) {
        return { read: 'xclip -selection clipboard -o', primary: 'xclip -selection primary -o', write: 'xclip -selection clipboard -i' };
    }
    if (hasCmd('xsel')) {
        return { read: 'xsel --clipboard --output', primary: 'xsel --primary --output', write: 'xsel --clipboard --input' };
    }
    return null;
}

function readClipboard(tools) {
    return execSync(tools.read, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

// Secili metin (PRIMARY secimi). Sadece Linux'ta vardir.
function readSelection(tools) {
    if (!tools.primary) return null;
    try {
        return execSync(tools.primary, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 3000 });
    } catch {
        return null;
    }
}

function writeClipboard(tools, text) {
    execSync(tools.write, { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
}

// Secili metni kopyalamak icin sanal Ctrl+C (ydotool, Wayland/X11).
// Kisayol tuslari (Meta/Shift/Alt) hala basili olabilecegi icin once kisa
// bir sure bekler ve bu tuslari birakir; yoksa Ctrl+C yerine
// Meta+Shift+Ctrl+C gibi bir kombinasyon gider.
function sleepMs(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function copySelectionWithYdotool() {
    if (process.platform !== 'linux' || process.env.DEEPL_YDOTOOL === '0') return false;
    if (!hasCmd('ydotool')) return false;
    try {
        sleepMs(Number(process.env.DEEPL_YDOTOOL_BEKLE) || 250);
        // 125/126 Meta, 42/54 Shift, 56/100 Alt birak; 29 Ctrl + 46 C bas-birak
        execSync('ydotool key 125:0 126:0 42:0 54:0 56:0 100:0 29:1 46:1 46:0 29:0', {
            stdio: 'ignore',
            timeout: 3000,
        });
        sleepMs(200);
        return true;
    } catch {
        return false;
    }
}

// ---------- Bildirim ----------

let notifyEnabled = false;

function notify(title, body) {
    if (!notifyEnabled) return;
    const { spawnSync } = require('child_process');
    const short = body.length > 400 ? body.slice(0, 400) + '…' : body;
    if (process.platform === 'darwin') {
        const esc = (x) => x.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        spawnSync('osascript', ['-e', `display notification "${esc(short)}" with title "${esc(title)}"`]);
    } else if (hasCmd('notify-send')) {
        spawnSync('notify-send', ['-a', 'deepl', title, short]);
    }
}

function fail(msg) {
    console.error(msg);
    notify('deepl: hata', msg);
    process.exit(1);
}

// ---------- Yardim ----------

const HELP = `deepl ${VERSION} - DeepL ile terminalden ceviri

Kullanim:
  deepl <metin>                   Metni Turkceye cevirir
  deepl <kaynak> <hedef> <metin>  Dil belirterek: deepl en de merhaba dunya
  cat dosya.txt | deepl           Pipe ile gelen metni cevirir
  cat dosya.txt | deepl en tr     Pipe ile, dil belirterek
  deepl                           Panodaki metni cevirir, sonucu panoya yazar
  deepl -p                        Ayni, ama bildirim gosterir (klavye kisayolu icin)
  deepl -s                        Secili metni kopyalamadan cevirir (Linux), bildirim gosterir

Secenekler:
  -p, --pano        Panoyu cevirir ve sonucu bildirim olarak gosterir
  -s, --secim       Secili metni cevirir; secim yoksa panoya duser (Linux)
  --anahtar <key>   DeepL API anahtarini kaydeder
  -h, --help        Bu yardimi gosterir
  -v, --version     Surumu gosterir

Varsayilan hedef dil Turkce'dir; DEEPL_HEDEF ortam degiskeniyle degistirilebilir.`;

// ---------- Ana akis ----------

const isLang = (s) => /^[a-zA-Z]{2}$/.test(s);

function normalizeTarget(lang) {
    const t = lang.toUpperCase();
    if (t === 'EN') return 'en-US';
    if (t === 'PT') return 'pt-BR';
    return t;
}

async function main() {
    let args = process.argv.slice(2);
    const stdinPiped = !process.stdin.isTTY;

    if (args[0] === '-h' || args[0] === '--help') {
        console.log(HELP);
        return;
    }
    if (args[0] === '-v' || args[0] === '--version') {
        console.log(VERSION);
        return;
    }
    if (args[0] === '--anahtar') {
        if (!args[1]) {
            console.error('Kullanim: deepl --anahtar <API_ANAHTARI>');
            process.exit(1);
        }
        saveAuthKey(args[1]);
        return;
    }

    let forceClipboard = false;
    let useSelection = false;
    if (args.includes('-s') || args.includes('--secim')) {
        useSelection = true;
    }
    if (useSelection || args.includes('-p') || args.includes('--pano')) {
        forceClipboard = true;
        notifyEnabled = true;
        args = args.filter((a) => !['-p', '--pano', '-s', '--secim'].includes(a));
    }

    let sourceLang = null;
    let targetLang = process.env.DEEPL_HEDEF || 'tr';

    if (args.length >= 2 && isLang(args[0]) && isLang(args[1]) && (args.length >= 3 || stdinPiped || forceClipboard)) {
        sourceLang = args[0].toUpperCase();
        targetLang = args[1];
        args = args.slice(2);
    }

    let mode;
    let text;
    let clip = null;

    if (forceClipboard && args.length > 0) {
        fail('-p/-s ile metin verilmez. Ornek: deepl -s  veya  deepl -s tr en');
    }

    if (args.length > 0) {
        mode = 'args';
        text = args.join(' ');
    } else if (stdinPiped && !forceClipboard) {
        mode = 'stdin';
        text = fs.readFileSync(0, 'utf8');
    } else {
        mode = 'clipboard';
        clip = clipboardTools();
        if (!clip) {
            fail('Pano araci bulunamadi. Wayland icin wl-clipboard, X11 icin xclip veya xsel kur.');
        }
        if (useSelection) {
            // Once sanal Ctrl+C dene (her uygulamada, arka planda da calisir);
            // olmazsa PRIMARY secimini oku.
            if (!copySelectionWithYdotool()) {
                text = readSelection(clip);
            }
        }
        if (!text || !text.trim()) {
            try {
                text = readClipboard(clip);
            } catch {
                fail('Pano okunamadi.');
            }
        }
    }

    if (!text || !text.trim()) {
        fail(mode === 'clipboard'
            ? (useSelection ? 'Secili metin yok ve pano bos.' : 'Pano bos.')
            : 'Cevrilecek metin yok. Yardim icin: deepl --help');
    }

    const deepl = require('deepl-node');
    const translator = new deepl.Translator(getAuthKey());

    const result = await translator.translateText(text, sourceLang, normalizeTarget(targetLang));
    const out = Array.isArray(result) ? result.map((r) => r.text).join('\n') : result.text;

    console.log(out);

    if (mode === 'clipboard') {
        try {
            writeClipboard(clip, out);
            console.error('(Panoya kopyalandi)');
            notify('Ceviri panoya kopyalandi', out);
        } catch {
            console.error('(Sonuc panoya yazilamadi)');
        }
    }
}

main().catch((err) => {
    fail('Hata: ' + err.message);
});
