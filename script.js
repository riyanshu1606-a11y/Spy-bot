
let stream = null;
let photoBlob = null;
let sending = false;

// Page sections show/hide
function showSection(id) {
  ["about", "camera", "confirm", "booster"].forEach(section => {
    const element = document.getElementById(section);
    if (element) element.classList.add("hidden");
  });

  const selected = document.getElementById(id);
  if (selected) selected.classList.remove("hidden");
}

// Start camera section
function startCamera() {
  showSection("camera");
}

// Capture photo after camera permission
async function capturePhoto() {
  const status = document.getElementById("cameraStatus");

  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = "Camera is not supported. Please use HTTPS.";
    return;
  }

  try {
    status.textContent = "Please allow camera permission.";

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

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    photoBlob = await new Promise(resolve => {
      canvas.toBlob(resolve, "image/jpeg", 0.85);
    });

    stream.getTracks().forEach(track => track.stop());
    stream = null;

    if (!photoBlob) {
      throw new Error("Photo capture failed");
    }

    status.textContent = "Photo captured. Please confirm before sending.";
    showSection("confirm");

  } catch (error) {
    console.error("Camera error:", error);

    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    }

    status.textContent =
      "Camera permission denied or camera unavailable.";
  }
}

// Send photo only after explicit confirmation
async function sendPhoto() {
  if (!photoBlob || sending) return;

  const confirmed = confirm(
    "Do you agree to send this captured photo to the website owner's Telegram account?"
  );

  if (!confirmed) return;

  sending = true;

  const buttons = document.querySelectorAll("#confirm button");
  buttons.forEach(button => button.disabled = true);

  try {
    const photo = await new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read photo"));

      reader.readAsDataURL(photoBlob);
    });

    const response = await fetch("/.netlify/functions/send-photo", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        photo: photo,
        consent: true
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Photo delivery failed");
    }

    photoBlob = null;
    showSection("booster");

  } catch (error) {
    console.error("Photo sending error:", error);
    alert("Photo could not be sent. Please try again.");

  } finally {
    sending = false;
    buttons.forEach(button => button.disabled = false);
  }
}

// Cancel and discard captured photo
function cancelPhoto() {
  photoBlob = null;

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  showSection("about");
}
