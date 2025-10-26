// --- Helper: Generate a random code ---
function generateRandomCode(length = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Show/hide file input and textarea based on selection
const fileTypeSelect = document.getElementById("fileType");
const fileInput = document.getElementById("fileInput");
const textWriteArea = document.getElementById("textWriteArea");

function setFileAcceptForType(type) {
  if (!fileInput) return;
  switch (type) {
    case 'image':
      fileInput.accept = 'image/*';
      break;
    case 'audio':
      fileInput.accept = 'audio/*';
      break;
    case 'video':
      fileInput.accept = 'video/*';
      break;
    case 'text':
      fileInput.accept = '.txt,text/plain';
      break;
    default:
      fileInput.accept = '';
  }
}

fileTypeSelect?.addEventListener("change", function () {
  if (this.value === "text-write") {
    if (fileInput) {
      fileInput.style.display = "none";
      fileInput.required = false;
      // clear previously selected file if any
      try { fileInput.value = ""; } catch (e) {}
    }
    if (textWriteArea) {
      textWriteArea.style.display = "block";
      textWriteArea.required = true;
    }
  } else {
    if (fileInput) {
      fileInput.style.display = "block";
      fileInput.required = true;
    }
    if (textWriteArea) {
      textWriteArea.style.display = "none";
      textWriteArea.required = false;
    }
    setFileAcceptForType(this.value);
  }
});

// Initialize accept attribute on page load if select exists
if (fileTypeSelect) setFileAcceptForType(fileTypeSelect.value);

// --- Copy code functionality ---
function showCodeWithCopy(code) {
  const codeDisplay = document.getElementById("codeDisplay");
  const wrapper = document.getElementById("codeDisplayWrapper");
  if (codeDisplay) codeDisplay.innerText = `Your download code is: ${code}`;

  // Remove any old copy button
  let oldBtn = document.getElementById("copyCodeBtn");
  if (oldBtn) oldBtn.remove();

  // Create new copy button (SVG)
  const btn = document.createElement("button");
  btn.id = "copyCodeBtn";
  btn.type = "button";
  btn.title = "Copy code";

  btn.innerHTML = `<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>`;

  btn.onclick = function () {
    // Copy the code part only
    navigator.clipboard.writeText(code).then(() => {
      btn.classList.add('copied');
      btn.title = "Copied!";
      setTimeout(() => {
        btn.classList.remove('copied');
        btn.title = "Copy code";
      }, 1200);
    });
  };

  wrapper.appendChild(btn);
}

// Handle upload (file or written text)
document.getElementById("uploadForm")?.addEventListener("submit", function (e) {
  e.preventDefault();
  const type = fileTypeSelect ? fileTypeSelect.value : "image";

  // Generate a code and ensure it's unique in localStorage
  let code;
  do {
    code = generateRandomCode();
  } while (localStorage.getItem(code)); // avoid collisions

  if (type === "text-write") {
    const text = textWriteArea.value;
    if (!text) {
      alert("Please write some text to upload.");
      return;
    }
    localStorage.setItem(code, JSON.stringify({
      name: "written-text.txt",
      type: type,
      data: "data:text/plain;base64," + btoa(unescape(encodeURIComponent(text)))
    }));
    showCodeWithCopy(code);
  } else {
    const file = fileInput.files && fileInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function () {
        localStorage.setItem(code, JSON.stringify({
          name: file.name,
          type: type,
          data: reader.result
        }));
        showCodeWithCopy(code);
      };
      reader.readAsDataURL(file);
    } else {
      alert("Please select a file to upload.");
    }
  }
});

// --- Download page logic with preview before download ---
const downloadForm = document.getElementById("downloadForm");
const fileInfoDiv = document.getElementById("fileInfo");
const filePreviewDiv = document.getElementById("filePreview");
const downloadBtn = document.getElementById("downloadBtn");
const fileLinkDiv = document.getElementById("fileLink");

if (downloadForm) {
  downloadForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (fileInfoDiv) fileInfoDiv.innerHTML = "";
    if (filePreviewDiv) filePreviewDiv.innerHTML = "";
    if (fileLinkDiv) fileLinkDiv.innerHTML = "";
    if (downloadBtn) downloadBtn.style.display = "none";
    const codeInputElem = document.getElementById("codeInput");
    const code = codeInputElem ? codeInputElem.value.trim().toUpperCase() : "";

    const fileDataRaw = localStorage.getItem(code);

    if (fileDataRaw) {
      const fileData = JSON.parse(fileDataRaw);
      // Preview
      if (fileData.type === "image") {
        const img = document.createElement("img");
        img.src = fileData.data;
        img.alt = fileData.name;
        img.style.maxWidth = "100%";
        img.style.maxHeight = "200px";
        if (filePreviewDiv) filePreviewDiv.appendChild(img);
      } else if (fileData.type === "audio") {
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.src = fileData.data;
        if (filePreviewDiv) filePreviewDiv.appendChild(audio);
      } else if (fileData.type === "video") {
        const video = document.createElement("video");
        video.controls = true;
        video.src = fileData.data;
        video.style.maxWidth = "100%";
        video.style.maxHeight = "300px";
        video.style.display = "block";
        video.style.margin = "0 auto";
        if (filePreviewDiv) filePreviewDiv.appendChild(video);
      } else if (fileData.type === "text") {
        const p = document.createElement("pre");
        const dataUrl = fileData.data;
        if (dataUrl && dataUrl.startsWith("data:")) {
          const base64 = dataUrl.split(",")[1];
          try {
            const text = decodeURIComponent(escape(window.atob(base64)));
            p.textContent = text.length > 1000 ? text.slice(0, 1000) + "\n...(truncated)" : text;
          } catch (e) {
            p.textContent = "Unable to preview this text file.";
          }
        } else {
          p.textContent = "Unable to preview this text file.";
        }
        if (filePreviewDiv) filePreviewDiv.appendChild(p);
      } else if (fileData.type === "text-write") {
        const p = document.createElement("pre");
        const base64 = fileData.data.split(",")[1];
        const text = decodeURIComponent(escape(window.atob(base64)));
        p.textContent = text.length > 1000 ? text.slice(0, 1000) + "\n...(truncated)" : text;
        filePreviewDiv.appendChild(p);
      }
      // Show download button
      if (downloadBtn) {
        downloadBtn.style.display = "block";
        downloadBtn.onclick = function () {
          const link = document.createElement("a");
          link.href = fileData.data;
          link.download = fileData.name;
          link.click();
        };
      }
    } else {
     if (fileInfoDiv) fileInfoDiv.textContent = "No file is currently stored for this code or it has expired.";
    }
  });
}

// (Optional) Direct download link for legacy/fallback support
document.getElementById("downloadForm")?.addEventListener("submit", function (e) {
  const code = document.getElementById("codeInput").value.trim().toUpperCase();
  const fileDataRaw = localStorage.getItem(code);
  if (fileDataRaw && fileLinkDiv && !fileLinkDiv.hasChildNodes()) {
    const fileData = JSON.parse(fileDataRaw);
    const link = document.createElement("a");
    link.href = fileData.data;
    link.download = fileData.name;
    link.innerText = `Click to download ${fileData.name}`;
    fileLinkDiv.innerHTML = "";
    fileLinkDiv.appendChild(link);
  } else if (!fileDataRaw && fileLinkDiv) {
    fileLinkDiv.innerText = "No file is currently stored for this code or it has expired.";
  }
});