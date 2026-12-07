"""Single local camera frame. No continuous recording."""
from cyberwave import Cyberwave
import base64, sys, cv2
client = Cyberwave()
try:
    camera = client.twin("logitech/c920")
    frame = camera.get_frame("numpy", source="local")
    h, w = frame.shape[:2]
    frame = frame[h//3:2*h//3, w//8:7*w//8]
    ok, encoded = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
    if not ok:
        raise RuntimeError("Camera encoding failed")
    print(base64.b64encode(encoded).decode())
finally:
    client.disconnect()
