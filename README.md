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

Doğrudan GitHub'dan kur:

```bash
npm install -g github:hudayiarici/deepl-terminal
```

Ya da klonlayıp yerelden kur:

```bash
git clone https://github.com/hudayiarici/deepl-terminal.git
cd deepl-terminal
npm install -g "$(npm pack)"
rm deepl-terminal-*.tgz
```

> **Not:** `npm install -g .` kullanma. Npm yerel klasörü kopyalamak yerine ona symlink oluşturur ve bağımlılıkları kurmaz; komut `Cannot find module 'deepl-node'` hatası verir.
>
> **fish** kullanıyorsan `"$(npm pack)"` yerine `(npm pack)` yaz.

Kurulumdan sonra `deepl: command not found` hatası alırsan npm'in global `bin` klasörü PATH'inde değildir:

```bash
# bash / zsh (~/.bashrc veya ~/.zshrc içine)
export PATH="$(npm prefix -g)/bin:$PATH"

# fish
fish_add_path (npm prefix -g)/bin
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

### Klavye kısayolu

`deepl -p` panodaki metni çevirir, sonucu panoya yazar ve bir masaüstü bildirimi olarak gösterir. Terminal açmadan çalıştığı için kısayola bağlamak için bunu kullan:

1. Bir metni seçip `Ctrl+C` ile kopyala.
2. Kısayola bas.
3. Çeviri bildirimde görünür ve `Ctrl+V` ile yapıştırılmaya hazırdır.

Kısayol komutunda tam yolu kullan, çünkü masaüstü ortamı kabuğundaki PATH'i görmeyebilir:

```bash
# Tam yolu öğren
command -v deepl
```

**KDE Plasma:** Sistem Ayarları → Klavye → Kısayollar → *Yeni Ekle* → *Komut veya Betik* → komut olarak `/home/<kullanici>/.npm-global/bin/deepl -p` gir ve bir tuş ata.

**GNOME:** Ayarlar → Klavye → Klavye Kısayollarını Görüntüle → Özel Kısayollar → `+`.

#### Kopyalamadan çeviri (Linux)

`deepl -s` seçili metni (Linux'taki *PRIMARY* seçimi) doğrudan çevirir; `Ctrl+C`'ye gerek kalmaz. Metni fareyle seç, kısayola bas. Seçili metin yoksa panodakini çevirir. Sonuç yine panoya yazılır ve bildirimde gösterilir.

Not: Çoğu uygulama, seçimi kaldırsan bile son seçilen metni hatırlar. Yeni bir şey seçmeden `-s` kullanırsan önceki seçim çevrilebilir.

**KDE Plasma (Wayland) ve kısayol:** KDE, arka planda çalışan programlara seçimi vermediği için kısayoldan çalışan `-s` seçimi okuyamayabilir ve son kopyalanan metni çevirir. Çözüm: [`ydotool`](https://github.com/ReimuNotMoe/ydotool) kur. `-s`, `ydotool` bulursa önce sanal bir `Ctrl+C` gönderip seçili metni kopyalar, sonra çevirir:

```bash
sudo pacman -S ydotool            # Arch / CachyOS
systemctl --user enable --now ydotool
```

`ydotool` kullanılmasın istiyorsan `DEEPL_YDOTOOL=0` ayarla. Kısayol tuşlarını geç bırakıyorsan bekleme süresini artır: `DEEPL_YDOTOOL_BEKLE=400` (ms, varsayılan 250).

Hedef dili değiştirmek için `deepl -p en de` veya `deepl -s tr en` gibi dil kodlarını da ekleyebilirsin. Bildirimler Linux'ta `notify-send` (`libnotify`) ile gösterilir.

## Lisans

MIT
