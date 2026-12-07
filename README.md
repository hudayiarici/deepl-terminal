# deepl-terminal

> Resmi olmayan bir araçtır; DeepL SE ile bağlantısı yoktur.

Terminalden [DeepL](https://www.deepl.com) ile çeviri. Metni argüman olarak verebilir, pipe ile gönderebilir ya da panodaki metni tek komutla çevirip sonucu yine panoya alabilirsin.

```bash
$ deepl good morning
günaydın

$ deepl tr de merhaba dünya
Hallo Welt

$ cat notlar.txt | deepl

$ deepl            # panodaki metni çevirir, sonucu panoya yazar
```

## Kurulum

Node.js 18 veya üstü gerekir.

```bash
git clone https://github.com/<kullanici-adi>/deepl-terminal.git
cd deepl-terminal
npm install -g .
```

### DeepL API anahtarı

[DeepL API](https://www.deepl.com/pro-api) sayfasından ücretsiz bir anahtar al ve kaydet:

```bash
deepl --anahtar <API_ANAHTARI>
```

Anahtar `~/.config/deepl/auth_key` dosyasına sadece senin okuyabileceğin izinlerle yazılır. İstersen bunun yerine ortam değişkeni de kullanabilirsin:

```bash
export DEEPL_AUTH_KEY=<API_ANAHTARI>
```

## Kullanım

| Komut | Ne yapar |
|---|---|
| `deepl <metin>` | Metni Türkçeye çevirir (kaynak dil otomatik algılanır) |
| `deepl <kaynak> <hedef> <metin>` | Belirtilen dillerle çevirir, ör. `deepl en de hello` |
| `komut \| deepl` | Pipe ile gelen metni çevirir |
| `komut \| deepl <kaynak> <hedef>` | Pipe ile, dil belirterek |
| `deepl` | Panodaki metni çevirir ve sonucu panoya kopyalar |
| `deepl --anahtar <key>` | API anahtarını kaydeder |
| `deepl --help` | Yardım |

Dil kodları iki harflidir (`en`, `de`, `fr`, `ja`…). Hedef `en` olunca `en-US`, `pt` olunca `pt-BR` kullanılır.

Varsayılan hedef dil Türkçe'dir. Değiştirmek için:

```bash
export DEEPL_HEDEF=en
```

### Pano desteği

Pano modu sistemdeki araca göre çalışır:

- **Wayland:** `wl-clipboard`
- **X11:** `xclip` veya `xsel`
- **macOS:** `pbpaste` / `pbcopy` (hazır gelir)
- **Windows:** PowerShell / `clip` (hazır gelir)

Arch tabanlı sistemlerde: `sudo pacman -S wl-clipboard` veya `sudo pacman -S xclip`

**İpucu:** `deepl` komutunu bir klavye kısayoluna bağlarsan, metni kopyalayıp kısayola basman yeterli olur; çeviri panoya gelir.

## Lisans

MIT
