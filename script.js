
let stream;
let photoBlob;

async function startCamera(){
 document.getElementById("about").classList.add("hidden");
 document.getElementById("camera").classList.remove("hidden");
}

async function capturePhoto(){
 const status=document.getElementById("cameraStatus");

 try{
  stream=await navigator.mediaDevices.getUserMedia({
   video:{facingMode:"user"},
   audio:false
  });

  const video=document.createElement("video");
  video.srcObject=stream;
  await video.play();

  await new Promise(resolve=>setTimeout(resolve,500));

  const canvas=document.getElementById("canvas");
  canvas.width=video.videoWidth;
  canvas.height=video.videoHeight;

  canvas.getContext("2d").drawImage(
   video,0,0,canvas.width,canvas.height
  );

  photoBlob=await new Promise(resolve=>
   canvas.toBlob(resolve,"image/jpeg",0.85)
  );

  stream.getTracks().forEach(track=>track.stop());

  document.getElementById("camera").classList.add("hidden");
  document.getElementById("confirm").classList.remove("hidden");

 }catch(error){
  status.textContent="Camera permission denied or unavailable.";
 }
}

async function sendPhoto(){
 if(!photoBlob)return;

 alert("Photo delivery needs your Telegram bot endpoint configuration.");

 document.getElementById("confirm").classList.add("hidden");
 document.getElementById("booster").classList.remove("hidden");
}
