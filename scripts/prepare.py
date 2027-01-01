import asyncio
import json
import math
import os
import re
import shutil
import subprocess
import urllib.parse
import urllib.request
import edge_tts
from gtts import gTTS
from mutagen.mp3 import MP3

os.makedirs("public", exist_ok=True)

FALLBACK_IMAGE_URLS = [
    "https://images.unsplash.com/photo-1635321856029-68a8cbae50fe?auto=format&fit=crop&w=1920&q=80",
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1920&q=80",
    "https://images.unsplash.com/photo-1542831371-29b0f74f9713?auto=format&fit=crop&w=1920&q=80",
    "https://images.unsplash.com/photo-1752742111841-f490c48aa668?auto=format&fit=crop&w=1920&q=80",
    "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=1920&q=80",
    "https://images.unsplash.com/photo-1750365919878-2735d30fa3d8?auto=format&fit=crop&w=1920&q=80",
]

MUSIC_URLS = [
    "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Inspired.mp3",
    "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Heartwarming.mp3",
]

AUDIO_EXTS = (".mp3", ".m4a", ".wav", ".aac", ".ogg", ".flac", ".3gp", ".amr", ".mp4", ".webm")
VIDEO_EXTS = (".mp4", ".mov", ".webm", ".m4v")
IMAGE_EXTS = (".jpg", ".jpeg", ".png", ".webp")

def make_sfx_sounds():
    stabilo_name = ""
    pop_name = ""
    try:
        # Suara gesekan spidol/stabilo di atas kertas ("shhhk!")
        res1 = subprocess.run(
            [
                "ffmpeg", "-y", "-f", "lavfi",
                "-i", "anoisesrc=color=pink:duration=0.40:sample_rate=44100",
                "-af", "highpass=f=1200,lowpass=f=4800,afade=t=in:ss=0:d=0.04,afade=t=out:st=0.14:d=0.26,volume=2.0",
                "-acodec", "libmp3lame", "-b:a", "192k", "public/sfx_stabilo.mp3",
            ],
            capture_output=True,
            text=True,
        )
        if res1.returncode == 0 and os.path.exists("public/sfx_stabilo.mp3"):
            stabilo_name = "sfx_stabilo.mp3"

        # Suara pop halus saat kartu masuk
        res2 = subprocess.run(
            [
                "ffmpeg", "-y", "-f", "lavfi",
                "-i", "anoisesrc=color=brown:duration=0.18:sample_rate=44100",
                "-af", "lowpass=f=750,afade=t=in:ss=0:d=0.02,afade=t=out:st=0.05:d=0.13,volume=2.0",
                "-acodec", "libmp3lame", "-b:a", "192k", "public/sfx_pop.mp3",
            ],
            capture_output=True,
            text=True,
        )
        if res2.returncode == 0 and os.path.exists("public/sfx_pop.mp3"):
            pop_name = "sfx_pop.mp3"
    except Exception as e:
        print(f"SFX gagal dibuat: {e}")
    return stabilo_name, pop_name

def download_file(url, dest, min_bytes=5000):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=35) as resp:
            data = resp.read()
        if len(data) >= min_bytes:
            with open(dest, "wb") as f:
                f.write(data)
            return True
    except Exception as e:
        print(f"Gagal download {url}: {e}")
    return False

def prepare_video_file(src_path, dest_mp4):
    try:
        res = subprocess.run(
            [
                "ffmpeg", "-y", "-t", "20", "-i", src_path,
                "-an", "-vf", "scale='min(1920,iw)':-2",
                "-c:v", "libx264", "-preset", "fast", "-crf", "23",
                "-pix_fmt", "yuv420p", "-movflags", "+faststart", dest_mp4
            ],
            capture_output=True,
            text=True,
        )
        if res.returncode == 0 and os.path.exists(dest_mp4) and os.path.getsize(dest_mp4) > 10000:
            return True
        print(f"ffmpeg video error {src_path}: {res.stderr}")
    except Exception as e:
        print(f"Video convert error {src_path}: {e}")
    if src_path.lower().endswith(".mp4") and os.path.exists(src_path) and os.path.getsize(src_path) > 10000:
        shutil.copyfile(src_path, dest_mp4)
        return True
    return False

def search_pexels_video(query, api_key, dest_mp4):
    if not api_key or not query:
        return False
    try:
        q = urllib.parse.quote(query)
        url = f"https://api.pexels.com/videos/search?query={q}&orientation=landscape&per_page=3"
        req = urllib.request.Request(url, headers={"Authorization": api_key, "User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for vid in data.get("videos", []):
            files = sorted(
                vid.get("video_files", []),
                key=lambda x: abs((x.get("width") or 0) - 1280),
            )
            for vf in files:
                link = vf.get("link")
                if link and link.endswith(".mp4"):
                    tmp_raw = dest_mp4 + ".raw.mp4"
                    if download_file(link, tmp_raw, min_bytes=30000):
                        ok = prepare_video_file(tmp_raw, dest_mp4)
                        if os.path.exists(tmp_raw):
                            os.remove(tmp_raw)
                        if ok:
                            return True
    except Exception as e:
        print(f"Pexels video error ({query}): {e}")
    return False

def find_user_media_for_slide(idx):
    if not os.path.isdir("media"):
        return None
    pattern = re.compile(rf"^(?:slide[_-]?)?0*{idx+1}(?:$|[_\-\s.])")
    for fname in sorted(os.listdir("media")):
        full = os.path.join("media", fname)
        if not os.path.isfile(full):
            continue
        stem, ext = os.path.splitext(fname)
        if ext.lower() not in (VIDEO_EXTS + IMAGE_EXTS):
            continue
        if pattern.match(stem.lower()):
            return full
    return None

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

    if src_path.lower().endswith(".mp3") and os.path.exists(src_path) and os.path.getsize(src_path) > 1000:
        try:
            shutil.copyfile(src_path, dest_path)
            return True
        except Exception:
            pass
    return False

def merge_mp3_files(part_paths, dest_path):
    if len(part_paths) == 1:
        shutil.copyfile(part_paths[0], dest_path)
        return True
    inputs = []
    filter_parts = []
    for i, p in enumerate(part_paths):
        inputs.extend(["-i", p])
        filter_parts.append(f"[{i}:a]")
    filter_str = "".join(filter_parts) + f"concat=n={len(part_paths)}:v=0:a=1[outa]"
    try:
        res = subprocess.run(
            ["ffmpeg", "-y", *inputs, "-filter_complex", filter_str, "-map", "[outa]", "-acodec", "libmp3lame", "-ar", "44100", "-ac", "2", "-b:a", "192k", dest_path],
            capture_output=True,
            text=True,
        )
        if res.returncode == 0 and os.path.exists(dest_path) and os.path.getsize(dest_path) > 1000:
            return True
        print(f"ffmpeg gagal gabung audio: {res.stderr}")
    except Exception as e:
        print(f"Error gabung audio: {e}")
    return False

def list_user_audio():
    if not os.path.isdir("audio"):
        return []
    return [
        f for f in sorted(os.listdir("audio"))
        if os.path.isfile(os.path.join("audio", f)) and f.lower().endswith(AUDIO_EXTS)
    ]

def load_slides_from_naskah(path="naskah.txt"):
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()

    blocks = [b.strip() for b in text.split("=== SLIDE ===") if b.strip()]
    parsed = []
    for b in blocks:
        judul = ""
        isi = ""
        teks_tengah = ""
        sub_tengah = ""
        keyword = ""
        url = ""
        bagian = 1
        bobot = 10.0
        muncul_detik = 0.25
        sorot_detik = []
        for line in b.splitlines():
            s = line.strip()
            up = s.upper()
            if up.startswith("TEKS_TENGAH:") or up.startswith("KATA_KUNCI:"):
                teks_tengah = s.split(":", 1)[1].strip()
            elif up.startswith("SUB_TENGAH:"):
                sub_tengah = s.split(":", 1)[1].strip()
            elif up.startswith("JUDUL:"):
                judul = s.split(":", 1)[1].strip()
            elif up.startswith("ISI:"):
                isi = s.split(":", 1)[1].strip()
            elif up.startswith("KEYWORD:"):
                keyword = s.split(":", 1)[1].strip()
            elif up.startswith("URL:"):
                url = s.split(":", 1)[1].strip()
            elif up.startswith("BAGIAN:"):
                try:
                    bagian = int(s.split(":", 1)[1].strip())
                except ValueError:
                    bagian = 1
            elif up.startswith("DURASI:") or up.startswith("BOBOT:"):
                try:
                    bobot = max(2.0, float(s.split(":", 1)[1].strip()))
                except ValueError:
                    bobot = 10.0
            elif up.startswith("MUNCUL_DETIK:"):
                try:
                    muncul_detik = max(0.0, float(s.split(":", 1)[1].strip()))
                except ValueError:
                    muncul_detik = 0.25
            elif up.startswith("SOROT_DETIK:"):
                raw_nums = s.split(":", 1)[1].strip()
                for part_n in raw_nums.split(","):
                    part_n = part_n.strip()
                    if part_n:
                        try:
                            sorot_detik.append(max(0.0, float(part_n)))
                        except ValueError:
                            pass
        parsed.append({
            "judul": judul,
            "isi": isi,
            "teksTengah": teks_tengah,
            "subTengah": sub_tengah,
            "munculDetik": muncul_detik,
            "sorotDetik": sorot_detik,
            "keyword": keyword,
            "url": url,
            "bagian": bagian,
            "bobot": bobot,
        })
    return parsed

def distribute_frames(total_frames, weights):
    w_sum = max(1.0, sum(weights))
    durs = [max(60, round(total_frames * w / w_sum)) for w in weights]
    diff = total_frames - sum(durs)
    durs[-1] = max(60, durs[-1] + diff)
    return durs

def generate_word_captions(audio_path, offset_sec=0.0, prompt_hint="", model_obj=None):
    groups = []
    try:
        if model_obj is None:
            from faster_whisper import WhisperModel
            model_obj = WhisperModel("small", device="cpu", compute_type="int8")

        segments, _ = model_obj.transcribe(
            audio_path,
            language="id",
            word_timestamps=True,
            vad_filter=True,
            initial_prompt=prompt_hint or None,
        )

        words = []
        for seg in segments:
            if not seg.words:
                continue
            for w in seg.words:
                txt = (w.word or "").strip()
                if not txt:
                    continue
                words.append({
                    "text": txt,
                    "start": float(w.start) + offset_sec,
                    "end": float(w.end) + offset_sec,
                })

        buf = []
        for w in words:
            gap = (w["start"] - buf[-1]["end"]) if buf else 0.0
            if buf and (len(buf) >= 4 or gap > 0.55):
                groups.append({
                    "startFrame": max(0, round(buf[0]["start"] * 30)),
                    "endFrame": max(round(buf[0]["start"] * 30) + 6, round((buf[-1]["end"] + 0.12) * 30)),
                    "words": [
                        {
                            "text": item["text"],
                            "startFrame": max(0, round(item["start"] * 30)),
                            "endFrame": max(round(item["start"] * 30) + 3, round(item["end"] * 30)),
                        }
                        for item in buf
                    ],
                })
                buf = []
            buf.append(w)
            if len(buf) >= 2 and w["text"][-1:] in (".", "?", "!", ","):
                groups.append({
                    "startFrame": max(0, round(buf[0]["start"] * 30)),
                    "endFrame": max(round(buf[0]["start"] * 30) + 6, round((buf[-1]["end"] + 0.12) * 30)),
                    "words": [
                        {
                            "text": item["text"],
                            "startFrame": max(0, round(item["start"] * 30)),
                            "endFrame": max(round(item["start"] * 30) + 3, round(item["end"] * 30)),
                        }
                        for item in buf
                    ],
                })
                buf = []

        if buf:
            groups.append({
                "startFrame": max(0, round(buf[0]["start"] * 30)),
                "endFrame": max(round(buf[0]["start"] * 30) + 6, round((buf[-1]["end"] + 0.15) * 30)),
                "words": [
                    {
                        "text": item["text"],
                        "startFrame": max(0, round(item["start"] * 30)),
                        "endFrame": max(round(item["start"] * 30) + 3, round(item["end"] * 30)),
                    }
                    for item in buf
                ],
            })
    except Exception as e:
        print(f"Whisper subtitle dilewati karena error: {e}")
    return groups, model_obj

sfx_stabilo, sfx_pop = make_sfx_sounds()
print(f"SFX siap -> stabilo: {sfx_stabilo}, pop: {sfx_pop}")

musik_choice = os.environ.get("MUSIK_LATAR", "Musik Pelan (Otomatis)")
bgm_file = ""
if musik_choice != "Tanpa Musik (Hanya Voiceover)":
    for m_url in MUSIC_URLS:
        if download_file(m_url, "public/bgm.mp3", min_bytes=20000):
            bgm_file = "bgm.mp3"
            break

teks_mode = os.environ.get("TEKS_MODE", "Subtitle Otomatis + Teks Besar Tengah")
show_subs = "Subtitle Otomatis" in teks_mode
show_center = "Teks Besar Tengah" in teks_mode

sumber_materi = os.environ.get("SUMBER_MATERI", "Dari naskah.txt (Video Panjang)")
pexels_key = os.environ.get("PEXELS_KEY", "").strip()
raw_slides = []

if sumber_materi == "Dari naskah.txt (Video Panjang)":
    raw_slides = load_slides_from_naskah("naskah.txt")

if not raw_slides:
    for idx in range(1, 5):
        j = os.environ.get(f"S{idx}_JUDUL", "").strip()
        i = os.environ.get(f"S{idx}_ISI", "").strip()
        if j or i:
            raw_slides.append({
                "judul": j,
                "isi": i,
                "teksTengah": j,
                "subTengah": "",
                "munculDetik": 0.25,
                "sorotDetik": [],
                "keyword": "",
                "url": "",
                "bagian": 1,
                "bobot": max(3, len(f"{j} {i}".split())),
            })

suara_choice = os.environ.get("SUARA", "Suara Sendiri (1 File Utuh)")
user_files = list_user_audio()
print(f"Jumlah slide: {len(raw_slides)} | File audio ditemukan: {user_files} | Mode teks: {teks_mode}")
full_vo = ""
slides_out = []
captions_out = []

bg_files = []
for idx, s in enumerate(raw_slides):
    chosen_bg = ""
    local_media = find_user_media_for_slide(idx)
    if local_media:
        ext = os.path.splitext(local_media)[1].lower()
        if ext in VIDEO_EXTS:
            dest_mp4 = f"public/bg_{idx}.mp4"
            if prepare_video_file(local_media, dest_mp4):
                chosen_bg = f"bg_{idx}.mp4"
        else:
            dest_img = f"public/bg_{idx}{ext}"
            shutil.copyfile(local_media, dest_img)
            chosen_bg = f"bg_{idx}{ext}"

    if not chosen_bg and pexels_key and s.get("keyword"):
        dest_mp4 = f"public/bg_{idx}.mp4"
        if search_pexels_video(s["keyword"], pexels_key, dest_mp4):
            chosen_bg = f"bg_{idx}.mp4"

    if not chosen_bg and s.get("url"):
        u = s["url"]
        if u.lower().split("?")[0].endswith(VIDEO_EXTS):
            tmp_raw = f"public/_raw_{idx}.mp4"
            dest_mp4 = f"public/bg_{idx}.mp4"
            if download_file(u, tmp_raw, min_bytes=30000):
                if prepare_video_file(tmp_raw, dest_mp4):
                    chosen_bg = f"bg_{idx}.mp4"
            if os.path.exists(tmp_raw):
                os.remove(tmp_raw)
        else:
            dest_img = f"public/bg_{idx}.jpg"
            if download_file(u, dest_img, min_bytes=5000):
                chosen_bg = f"bg_{idx}.jpg"

    if not chosen_bg:
        fb_url = FALLBACK_IMAGE_URLS[idx % len(FALLBACK_IMAGE_URLS)]
        dest_img = f"public/bg_{idx}.jpg"
        if download_file(fb_url, dest_img, min_bytes=5000):
            chosen_bg = f"bg_{idx}.jpg"

    bg_files.append(chosen_bg)

prompt_terms = ", ".join(
    [s["teksTengah"].replace("==", "") for s in raw_slides if s.get("teksTengah")]
    + ["Anthropic", "Claude 3 Sonnet", "Golden Gate", "Sparse Autoencoders", "Circuit Tracing", "Apollo Research", "Linear Probes", "LLaMA", "Sleeper Agent", "Azdi Kerlly"]
)

if suara_choice == "Suara Sendiri (1 File Utuh)":
    durations = [150 for _ in raw_slides]
    if user_files:
        part_paths = []
        part_durs = []
        for idx, fname in enumerate(user_files):
            src = os.path.join("audio", fname)
            tmp_mp3 = f"public/_part_{idx}.mp3"
            if convert_to_mp3(src, tmp_mp3):
                try:
                    d = MP3(tmp_mp3).info.length
                    part_paths.append(tmp_mp3)
                    part_durs.append(d)
                except Exception as e:
                    print(f"Error baca durasi {fname}: {e}")

        if part_paths and merge_mp3_files(part_paths, "public/vo_full.mp3"):
            full_vo = "vo_full.mp3"
            unique_parts = []
            for s in raw_slides:
                if s["bagian"] not in unique_parts:
                    unique_parts.append(s["bagian"])

            if len(part_durs) == len(unique_parts) and len(unique_parts) > 1:
                durations = [0] * len(raw_slides)
                for p_idx, part_id in enumerate(unique_parts):
                    extra = 0.5 if p_idx == len(unique_parts) - 1 else 0.0
                    p_frames = max(60, math.ceil((part_durs[p_idx] + extra) * 30))
                    indices = [i for i, s in enumerate(raw_slides) if s["bagian"] == part_id]
                    w = [raw_slides[i]["bobot"] for i in indices]
                    d_list = distribute_frames(p_frames, w)
                    for i, d_val in zip(indices, d_list):
                        durations[i] = d_val
            else:
                total_dur = MP3("public/vo_full.mp3").info.length
                total_frames = max(120, math.ceil((total_dur + 0.5) * 30))
                durations = distribute_frames(total_frames, [s["bobot"] for s in raw_slides])

            if show_subs:
                captions_out, _ = generate_word_captions("public/vo_full.mp3", 0.0, prompt_terms)

        for p in part_paths:
            if os.path.exists(p):
                os.remove(p)

    for idx, s in enumerate(raw_slides):
        slides_out.append({
            "judul": s["judul"],
            "isi": s["isi"],
            "teksTengah": s["teksTengah"] if show_center else "",
            "subTengah": s["subTengah"] if show_center else "",
            "munculDetik": s["munculDetik"],
            "sorotDetik": s["sorotDetik"],
            "bg": bg_files[idx],
            "vo": "",
            "durationInFrames": durations[idx],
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

    offset_frames = 0
    whisper_model = None
    for idx, s in enumerate(raw_slides):
        vo_name = ""
        dur_frames = 150
        narration = f"{s['judul']}. {s['isi']}".strip()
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
                    if show_subs:
                        slide_caps, whisper_model = generate_word_captions(
                            vo_path, offset_frames / 30.0, prompt_terms, whisper_model
                        )
                        captions_out.extend(slide_caps)
                except Exception:
                    pass

        slides_out.append({
            "judul": s["judul"],
            "isi": s["isi"],
            "teksTengah": s["teksTengah"] if show_center else "",
            "subTengah": s["subTengah"] if show_center else "",
            "munculDetik": s["munculDetik"],
            "sorotDetik": s["sorotDetik"],
            "bg": bg_files[idx],
            "vo": vo_name,
            "durationInFrames": dur_frames,
        })
        offset_frames += dur_frames

props = {
    "kategori": os.environ.get("KATEGORI", "RISET & TEKNOLOGI AI"),
    "warnaAksen": os.environ.get("WARNA", "#facc15"),
    "bgm": bgm_file,
    "fullVo": full_vo,
    "sfxStabilo": sfx_stabilo,
    "sfxPop": sfx_pop,
    "captions": captions_out,
    "slides": slides_out,
}

with open("props.json", "w", encoding="utf-8") as f:
    json.dump(props, f, ensure_ascii=False, indent=2)

print("Props siap! Slide:", len(slides_out), "| Subtitle grup:", len(captions_out))
