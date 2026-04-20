# import sys
# import os
# import json
# import cv2
# import base64
# import numpy as np
# from datetime import datetime

# import torch
# import torch.nn as nn
# from torchvision import models, transforms
# from PIL import Image

# # -----------------------------
# # INPUTS
# # -----------------------------
# if len(sys.argv) < 2:
#     print(json.dumps({"error": "No video path"}))
#     sys.exit(1)

# video_path = sys.argv[1]
# detection_type = sys.argv[2] if len(sys.argv) > 2 else "fight"

# BASE_DIR = os.path.dirname(__file__)
# detection_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

# device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# # -----------------------------
# # FRAME EXTRACTION
# # -----------------------------
# def extract_frames(video_path, stride=5):
#     cap = cv2.VideoCapture(video_path)
#     fps = cap.get(cv2.CAP_PROP_FPS) or 30

#     frames = []
#     times = []
#     frame_id = 0

#     while True:
#         ret, frame = cap.read()
#         if not ret:
#             break

#         if frame_id % stride == 0:
#             frames.append(frame)
#             times.append(frame_id / fps)

#         frame_id += 1

#     cap.release()
#     return frames, times


# frames, times = extract_frames(video_path, stride=5)

# if len(frames) == 0:
#     print(json.dumps({"error": "No frames extracted"}))
#     sys.exit(1)

# # =========================================================
# # ================== FIGHT DETECTION (YOUR ORIGINAL LOGIC)
# # =========================================================
# if detection_type == "fight":

#     from tensorflow.keras.models import load_model

#     model = load_model(
#         os.path.join(BASE_DIR, "models/fight_detection_model.keras"),
#         compile=False
#     )

#     fight_probs = []
#     segments = []
#     proof_frame = None

#     TARGET_SIZE = (128, 128)

#     for i in range(len(frames)):

#         frame = cv2.resize(frames[i], TARGET_SIZE)
#         frame = frame.astype("float32") / 255.0
#         frame = np.expand_dims(frame, axis=0)
#         frame = np.expand_dims(frame, axis=0)

#         pred = model.predict(frame, verbose=0)
#         prob = float(pred[0][0])

#         fight_probs.append(prob)

#         if prob < 0.5:
#             segments.append({
#                 "time": round(times[i], 2)
#             })

#             if proof_frame is None:
#                 _, buf = cv2.imencode(".jpg", frames[i])
#                 proof_frame = base64.b64encode(buf).decode()

#     avg_prob = np.mean(fight_probs)

#     detected = len(segments) > 0

#     # ✅ FIXED CONFIDENCE
#     confidence = (
#         avg_prob * 100 if detected
#         else (1 - avg_prob) * 100
#     )

#     result = {
#         "result": "FIGHT DETECTED" if detected else "NO FIGHT DETECTED",
#         "detection_time": detection_time,
#         "segments": segments if detected else [],
#         "confidence": round(confidence, 2),
#         "proof_frame": proof_frame if detected else None
#     }

# # =========================================================
# # ================== SMOKING DETECTION ====================
# # =========================================================
# elif detection_type == "smoking":

#     # ---------------- IMAGE MODEL ----------------
#     image_model = models.efficientnet_b0(weights=None)
#     image_model.classifier[1] = nn.Linear(
#         image_model.classifier[1].in_features, 2
#     )

#     image_model.load_state_dict(
#         torch.load(os.path.join(BASE_DIR, "models/image_model.pth"),
#                    map_location=device),
#         strict=False
#     )

#     image_model.eval().to(device)

#     transform = transforms.Compose([
#         transforms.Resize((224, 224)),
#         transforms.ToTensor()
#     ])

#     # ---------------- TEMPORAL MODEL ----------------
#     class TemporalModel(nn.Module):
#         def __init__(self):
#             super().__init__()
#             self.lstm = nn.LSTM(1280, 256, 2, batch_first=True, bidirectional=True)
#             self.fc = nn.Linear(512, 2)

#         def forward(self, x):
#             out, _ = self.lstm(x)
#             return self.fc(out[:, -1, :])

#     temporal = TemporalModel().to(device)
#     temporal.load_state_dict(
#         torch.load(os.path.join(BASE_DIR, "models/temporal_model.pth"),
#                    map_location=device)
#     )
#     temporal.eval()

#     # ---------------- FEATURE EXTRACTION ----------------
#     embeddings = []
#     frames_used = []

#     for frame in frames:

#         img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
#         img = transform(img).unsqueeze(0).to(device)

#         with torch.no_grad():
#             feat = image_model.features(img)
#             feat = nn.functional.adaptive_avg_pool2d(feat, 1).flatten(1)

#         embeddings.append(feat.cpu())
#         frames_used.append(frame)

#     if len(embeddings) == 0:
#         result = {
#             "result": "NO SMOKING DETECTED",
#             "detection_time": detection_time,
#             "segments": [],
#             "confidence": 0.0,
#             "proof_frame": None
#         }

#     else:

#         seq = torch.cat(embeddings, dim=0).unsqueeze(0).to(device)

#         with torch.no_grad():
#             out = temporal(seq)
#             prob = torch.softmax(out, dim=1)[0][1].item()

#         detected = prob > 0.5

#         # ✅ FIXED CONFIDENCE LOGIC
#         confidence = (
#             prob * 100 if detected
#             else (1 - prob) * 100
#         )

#         proof_frame = None
#         if detected:
#             _, buf = cv2.imencode(".jpg", frames_used[0])
#             proof_frame = base64.b64encode(buf).decode()

#         result = {
#             "result": "SMOKING DETECTED" if detected else "NO SMOKING DETECTED",
#             "detection_time": detection_time,
#             "segments": [],
#             "confidence": round(confidence, 2),
#             "proof_frame": proof_frame if detected else None
#         }

# else:
#     result = {"error": "Invalid detection type"}

# # -----------------------------
# # SAVE RESULT
# # -----------------------------
# output_path = os.path.join(BASE_DIR, "temp_result.json")

# with open(output_path, "w") as f:
#     json.dump(result, f)

# print("RESULT_FILE:", output_path)