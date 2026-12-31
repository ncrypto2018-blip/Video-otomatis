import asyncio
import json
import math
import os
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

bgm_file = ""
for m_url in MUSIC_URLS:
    if download_file(m_url, "public/bgm.mp3", min_bytes=20000):
        bgm_file = "bgm.mp3"
        break

suara_choice = os.environ.get("SUARA", "Wanita (Gadis)")
voice_map = {
    "Wanita (Gadis)": "id-ID-GadisNeural",
    "Pria (Ardi)": "id-ID-ArdiNeural",
}
selected_voice = voice_map.get(suara_choice)

async def make_edge_tts(text, voice, out_path):
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(out_path)

raw_slides = [
    (os.environ.get("S1_JUDUL", ""), os.environ.get("S1_ISI", "")),
    (os.environ.get("S2_JUDUL", ""), os.environ.get("S2_ISI", "")),
    (os.environ.get("S3_JUDUL", ""), os.environ.get("S3_ISI", "")),
    (os.environ.get("S4_JUDUL", ""), os.environ.get("S4_ISI", "")),
]

slides_out = []
for idx, (judul, isi) in enumerate(raw_slides):
    bg_name = f"bg_{idx}.jpg"
    has_bg = download_file(IMAGE_URLS[idx], f"public/{bg_name}", min_bytes=5000)

    vo_name = ""
    duration_frames = 120
    narration = f"{judul}. {isi}".strip()

    if selected_voice and narration:
        vo_path = f"public/vo_{idx}.mp3"
        ok = False
        try:
            asyncio.run(make_edge_tts(narration, selected_voice, vo_path))
            if os.path.exists(vo_path) and os.path.getsize(vo_path) > 1000:
                ok = True
        except Exception as e:
            print(f"edge-tts error slide {idx}: {e}")

        if not ok:
            try:
                gTTS(text=narration, lang="id").save(vo_path)
                if os.path.exists(vo_path) and os.path.getsize(vo_path) > 1000:
                    ok = True
            except Exception as e2:
                print(f"gTTS error slide {idx}: {e2}")

        if ok:
            try:
                dur = MP3(vo_path).info.length
                duration_frames = max(90, math.ceil((dur + 0.6) * 30))
                vo_name = f"vo_{idx}.mp3"
            except Exception as e3:
                print(f"Mutagen error slide {idx}: {e3}")

    slides_out.append({
        "judul": judul,
        "isi": isi,
        "bg": bg_name if has_bg else "",
        "vo": vo_name,
        "durationInFrames": duration_frames,
    })

props = {
    "kategori": os.environ.get("KATEGORI", "EDUKASI KEUANGAN"),
    "warnaAksen": os.environ.get("WARNA", "#10b981"),
    "bgm": bgm_file,
    "slides": slides_out,
}

with open("props.json", "w", encoding="utf-8") as f:
    json.dump(props, f, ensure_ascii=False, indent=2)

print("Props siap:", json.dumps(props, ensure_ascii=False))
