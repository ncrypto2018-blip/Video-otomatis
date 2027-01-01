import asyncio
import json
import math
import os
import shutil
import subprocess
import urllib.request
import edge_tts
from gtts import gTTS
from mutagen.mp3 import MP3

os.makedirs("public", exist_ok=True)

IMAGE_URLS = [
    "https://images.unsplash.com/photo-1559523182-a284c3fb7cff?auto=format&fit=crop&w=1080&q=80",
    "https://images.unsplash.com/photo-1633158829585-23ba8f7c8caf?auto=format&fit=crop&w=1080&q=80",
    "https://images.unsplash.com/photo-1641932971241-df935a6d16e1?auto=format&fit=crop&w=1080&q=80",
    "https://images.unsplash.com/photo-1691404819847-dab7d769aca7?auto=format&fit=crop&w=1080&q=80",
]

MUSIC_URLS = [
    "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Inspired.mp3",
    "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Heartwarming.mp3",
]

AUDIO_EXTS = (".mp3", ".m4a", ".wav", ".aac", ".ogg", ".flac", ".3gp", ".amr", ".mp4", ".webm")

def download_file(url, dest, min_bytes=5000):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = resp.read()
        if len(data) >= min_bytes:
            with open(dest, "wb") as f:
                f.write(data)
            return True
    except Exception as e:
        print(f"Gagal download {url}: {e}")
    return False

def convert_to_mp3(src_path, dest_path):
    try:
        res = subprocess.run(
            ["ffmpeg", "-y", "-i", src_path, "-vn", "-acodec", "libmp3lame", "-ar", "44100", "-ac", "2", "-b:a", "192k", dest_path],
            capture_output=True,
            text=True,
        )
        if res.returncode == 0 and os.path.exists(dest_path) and os.path.getsize(dest_path) > 1000:
            return True
        print(f"ffmpeg gagal konversi {src_path}: {res.stderr}")
    except Exception as e:
        print(f"ffmpeg error untuk {src_path}: {e}")

    # Fallback: jika file sumber sudah .mp3, salin langsung
    if src_path.lower().endswith(".mp3") and os.path.exists(src_path) and os.path.getsize(src_path) > 1000:
        try:
            shutil.copyfile(src_path, dest_path)
            print(f"Salin langsung file MP3: {src_path} -> {dest_path}")
            return True
        except Exception as e:
            print(f"Gagal salin langsung {src_path}: {e}")
    return False

def list_user_audio():
    if not os.path.isdir("audio"):
        return []
    return [
        f for f in sorted(os.listdir("audio"))
        if os.path.isfile(os.path.join("audio", f)) and f.lower().endswith(AUDIO_EXTS)
    ]

bgm_file = ""
for m_url in MUSIC_URLS:
    if download_file(m_url, "public/bgm.mp3", min_bytes=20000):
        bgm_file = "bgm.mp3"
        break

raw_slides = [
    (os.environ.get("S1_JUDUL", ""), os.environ.get("S1_ISI", "")),
    (os.environ.get("S2_JUDUL", ""), os.environ.get("S2_ISI", "")),
    (os.environ.get("S3_JUDUL", ""), os.environ.get("S3_ISI", "")),
    (os.environ.get("S4_JUDUL", ""), os.environ.get("S4_ISI", "")),
]

suara_choice = os.environ.get("SUARA", "Suara Sendiri (1 File Utuh)")
user_files = list_user_audio()
print("File audio ditemukan di folder audio/:", user_files)
full_vo = ""
slides_out = []

bg_files = []
for idx in range(len(raw_slides)):
    bg_name = f"bg_{idx}.jpg"
    has_bg = download_file(IMAGE_URLS[idx], f"public/{bg_name}", min_bytes=5000)
    bg_files.append(bg_name if has_bg else "")

if suara_choice == "Suara Sendiri (1 File Utuh)":
    chosen = None
    for f in user_files:
        if os.path.splitext(f)[0].lower() in ("suara", "voice", "narasi", "audio"):
            chosen = f
            break
    if not chosen and user_files:
        chosen = user_files[0]

    durations = [120, 120, 120, 120]
    if chosen:
        src = os.path.join("audio", chosen)
        dest = "public/vo_full.mp3"
        if convert_to_mp3(src, dest):
            try:
                dur = MP3(dest).info.length
                total_frames = max(120, math.ceil((dur + 0.5) * 30))
                weights = [max(3, len(f"{j} {i}".split())) for j, i in raw_slides]
                w_sum = sum(weights)
                durations = [max(60, round(total_frames * w / w_sum)) for w in weights]
                diff = total_frames - sum(durations)
                durations[-1] = max(60, durations[-1] + diff)
                full_vo = "vo_full.mp3"
                print(f"Pakai suara sendiri utuh: {chosen} ({dur:.1f}s)")
            except Exception as e:
                print(f"Error baca durasi {chosen}: {e}")
    else:
        print("PERINGATAN: Folder audio/ masih kosong, video dirender tanpa suara.")

    for idx, (judul, isi) in enumerate(raw_slides):
        slides_out.append({
            "judul": judul,
            "isi": isi,
            "bg": bg_files[idx],
            "vo": "",
            "durationInFrames": durations[idx],
        })

elif suara_choice == "Suara Sendiri (Per Slide)":
    for idx, (judul, isi) in enumerate(raw_slides):
        vo_name = ""
        dur_frames = 120
        matched = None
        for f in user_files:
            stem = os.path.splitext(f)[0].lower()
            if stem in (f"slide{idx+1}", f"slide_{idx+1}", f"vo{idx+1}", f"{idx+1}"):
                matched = f
                break
        if not matched and idx < len(user_files):
            matched = user_files[idx]

        if matched:
            src = os.path.join("audio", matched)
            dest = f"public/vo_{idx}.mp3"
            if convert_to_mp3(src, dest):
                try:
                    dur = MP3(dest).info.length
                    dur_frames = max(90, math.ceil((dur + 0.5) * 30))
                    vo_name = f"vo_{idx}.mp3"
                except Exception as e:
                    print(f"Error baca durasi slide {idx}: {e}")

        slides_out.append({
            "judul": judul,
            "isi": isi,
            "bg": bg_files[idx],
            "vo": vo_name,
            "durationInFrames": dur_frames,
        })

else:
    voice_map = {
        "AI Wanita (Gadis)": "id-ID-GadisNeural",
        "AI Pria (Ardi)": "id-ID-ArdiNeural",
    }
    selected_voice = voice_map.get(suara_choice)

    async def make_edge_tts(text, voice, out_path):
        communicate = edge_tts.Communicate(text, voice)
        await communicate.save(out_path)

    for idx, (judul, isi) in enumerate(raw_slides):
        vo_name = ""
        dur_frames = 120
        narration = f"{judul}. {isi}".strip()
        if selected_voice and narration:
            vo_path = f"public/vo_{idx}.mp3"
            ok = False
            try:
                asyncio.run(make_edge_tts(narration, selected_voice, vo_path))
                if os.path.exists(vo_path) and os.path.getsize(vo_path) > 1000:
                    ok = True
            except Exception:
                pass
            if not ok:
                try:
                    gTTS(text=narration, lang="id").save(vo_path)
                    if os.path.exists(vo_path) and os.path.getsize(vo_path) > 1000:
                        ok = True
                except Exception:
                    pass
            if ok:
                try:
                    dur = MP3(vo_path).info.length
                    dur_frames = max(90, math.ceil((dur + 0.6) * 30))
                    vo_name = f"vo_{idx}.mp3"
                except Exception:
                    pass

        slides_out.append({
            "judul": judul,
            "isi": isi,
            "bg": bg_files[idx],
            "vo": vo_name,
            "durationInFrames": dur_frames,
        })

props = {
    "kategori": os.environ.get("KATEGORI", "EDUKASI KEUANGAN"),
    "warnaAksen": os.environ.get("WARNA", "#10b981"),
    "bgm": bgm_file,
    "fullVo": full_vo,
    "slides": slides_out,
}

with open("props.json", "w", encoding="utf-8") as f:
    json.dump(props, f, ensure_ascii=False, indent=2)

print("Props siap:", json.dumps(props, ensure_ascii=False))
