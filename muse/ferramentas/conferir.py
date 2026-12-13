#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""conferir.py — verificação obrigatória antes de entregar qualquer vídeo.
Uso: python conferir.py video.mp4 [pasta_frames]
Faz ffprobe (durações/start_time), decode completo e extrai frames p/ olhar.
"""
import subprocess, sys, os, json

def main(path, outdir="frames-conferencia"):
    probe = subprocess.run(["ffprobe","-v","error","-show_streams","-show_format",
                            "-of","json",path], capture_output=True, text=True, check=True)
    info = json.loads(probe.stdout)
    for s in info["streams"]:
        print(s["codec_type"], s["codec_name"], "dur=", s.get("duration"),
              "start=", s.get("start_time"),
              (str(s.get("width"))+"x"+str(s.get("height"))) if s["codec_type"]=="video" else "")
    subprocess.run(["ffmpeg","-v","error","-i",path,"-f","null","-"], check=True)
    print("decode completo OK")
    os.makedirs(outdir, exist_ok=True)
    dur = float(info["format"]["duration"])
    for i, t in enumerate([dur*f for f in (0.05,0.25,0.5,0.75,0.95)]):
        subprocess.run(["ffmpeg","-y","-v","error","-ss",str(t),"-i",path,
                        "-frames:v","1",os.path.join(outdir,f"frame-{i}.jpg")], check=True)
    print("frames em", outdir, "— OLHE cada um antes de entregar")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "frames-conferencia")
