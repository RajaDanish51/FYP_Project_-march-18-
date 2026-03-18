import sys
import os
import numpy as np
import cv2
import json
from tensorflow.keras.models import load_model
from datetime import datetime
import base64

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models/fight_detection_model.keras")
model = load_model(MODEL_PATH, compile=False)

TARGET_FPS = 8          # <-- SAME AS TRAINING
FRAMES_PER_CLIP = 16    # <-- SAME AS TRAINING
TARGET_SIZE = (128, 128)

def preprocess_clip(frames):
    clip = []
    for frame in frames:
        frame = cv2.resize(frame, TARGET_SIZE)
        frame = frame.astype("float32") / 255.0
        clip.append(frame)
    return np.array(clip)

def extract_frames_at_fps(video_path, target_fps=8):
    cap = cv2.VideoCapture(video_path)
    video_fps = cap.get(cv2.CAP_PROP_FPS) or 30
    step = int(round(video_fps / target_fps))

    frames = []
    count = 0
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        if count % step == 0:
            frames.append(frame)
        count += 1

    cap.release()
    return frames

if len(sys.argv) < 2:
    print(json.dumps({"error": "No video path"}))
    sys.exit(1)

video_path = sys.argv[1]


# 1) Extract frames using *training style*

frames = extract_frames_at_fps(video_path, TARGET_FPS)

num_frames = len(frames)
num_clips = num_frames // FRAMES_PER_CLIP

fight_segments = []
fight_confidences = []
proof_frame_base64 = None

for clip_idx in range(num_clips):
    start = clip_idx * FRAMES_PER_CLIP
    end = start + FRAMES_PER_CLIP

    clip_frames = frames[start:end]
    clip = preprocess_clip(clip_frames)
    clip = np.expand_dims(clip, axis=0)

    pred = model.predict(clip, verbose=0)
    prob = float(pred[0][0])
    is_fight = prob < 0.5
    confidence = (1 - prob) * 100 if is_fight else prob * 100

    
    # TIMING = clip number × clip_duration
    # clip duration = 16 frames / 8 fps = 2 sec
   
    start_time = clip_idx * (FRAMES_PER_CLIP / TARGET_FPS)
    end_time = (clip_idx + 1) * (FRAMES_PER_CLIP / TARGET_FPS)

    if is_fight:
        fight_segments.append({
            "start": round(start_time, 2),
            "end": round(end_time, 2)
        })
        fight_confidences.append(confidence)

        if proof_frame_base64 is None:
            mid_frame = clip_frames[len(clip_frames)//2]
            _, buf = cv2.imencode(".jpg", mid_frame)
            proof_frame_base64 = base64.b64encode(buf).decode("utf-8")

# ------------------------------------------
# Build Result JSON
# ------------------------------------------
detection_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

if fight_segments:
    result = {
        "result": "FIGHT DETECTED",
        "detection_time": detection_time,
        "segments": fight_segments,
        "confidence": round(np.mean(fight_confidences), 2),
        "proof_frame": proof_frame_base64
    }
else:
    result = {
        "result": "NO FIGHT DETECTED",
        "detection_time": detection_time,
        "segments": [],
        "confidence": 100.0,
        "proof_frame": None
    }

# Save output
output_path = os.path.join(os.path.dirname(__file__), "temp_result.json")
with open(output_path, "w") as f:
    json.dump(result, f)

print("RESULT_FILE:", output_path)
