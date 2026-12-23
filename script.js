
let stream = null;
let photoBlob = null;
let sending = false;

function showSection(id) {
  ["about", "camera", "confirm", "booster"].forEach(section => {
    document.getElementById(section)?.classList.add("hidden");
  });

  document.getElementById(id)?.classList.remove("hidden");
}

async function startCamera() {
  showSection("camera");
}

async function capturePhoto() {
  if (sending) return;

  const status = document.getElementById("cameraStatus");

  try {
    status.textContent = "Requesting camera permission...";

    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;

    await video.play();

    await new Promise(resolve => setTimeout(resolve, 700));

    const canvas = document.getElementById("canvas");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas.getContext("2d").drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    photoBlob = await new Promise(resolve => {
      canvas.toBlob(resolve, "image/jpeg", 0.85);
    });

    stream.getTracks().forEach(track => track.stop());
    stream = null;

    if (!photoBlob) {
      throw new Error("Photo capture failed");
    }

    showSection("confirm");

  } catch (error) {
    console.error(error);
    status.textContent =
      "Camera unavailable. Please check camera permission.";
  }
}

async function sendPhoto() {
  if (!photoBlob || sending) return;

  sending = true;

  const buttons = document.querySelectorAll("#confirm button");
  buttons.forEach(button => button.disabled = true);

  const sendButton = buttons[0];
  if (sendButton) sendButton.textContent = "Sending...";

  try {
    const photo = await new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Image reading failed"));

      reader.readAsDataURL(photoBlob);
    });

    const response = await fetch(
      "/.netlify/functions/send-photo",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          photo: photo,
          consent: true
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Photo delivery failed");
    }

    photoBlob = null;
    showSection("booster");

  } catch (error) {
    console.error("Photo error:", error);

    alert("Photo could not be sent. Please try again.");

    buttons.forEach(button => button.disabled = false);
    if (sendButton) sendButton.textContent = "YES, SEND PHOTO";

  } finally {
    sending = false;
  }
}
