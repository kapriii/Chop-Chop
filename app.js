"use strict";

// ===== SHARED VALUES USED BY THE WHOLE FILE
// $('id') = get an element from index.html
// clips = your videos, frames = the captured pictures =====
const $ = (id) => document.getElementById(id);
const video = $("video");
const MAX = Infinity; // no limit
let clips = [],
  frames = [],
  busy = false,
  used = false;
let number = 1; // starts at 1 each time the page is opened
$("pname").placeholder = `e.g. Project ${number}`;

const say = (text) => {
  $("status").textContent = text;
};


// ===== Wait until the video is ready =====
function waitFor(event) {
  return new Promise((resolve, reject) => {
    const done = (error) => {
      clearTimeout(timer);
      video.removeEventListener(event, ok);
      video.removeEventListener("error", bad);
      error ? reject(error) : resolve();
    };
    const ok = () => done();
    const bad = () =>
      done(new Error("This browser cannot play that video. Try an MP4 (H.264) file."));
    const timer = setTimeout(
      () => done(new Error("The video took too long to respond. Try again or use an MP4 file.")),
      20000,
    );
    video.addEventListener(event, ok);
    video.addEventListener("error", bad);
  });
}


// ===== Update the buttons based on whether there is a video =====
function refresh() {
  $("hint").hidden = clips.length > 0;
  $("browse").hidden = clips.length >= MAX;
  $("browse").textContent = clips.length ? "Add file" : "Browse file";
  $("go").disabled = busy || !clips.length;
  $("reset").disabled = busy || !clips.length;
}


// ===== Clear the result from the screen (your file is not touched) =====
function clearResult() {
  frames = [];
  $("sheet").replaceChildren();
  $("result").hidden = true;
  say("");
}


// ===== When the × on a video is clicked =====
function removeClip(clip) {
  if (busy) return;
  URL.revokeObjectURL(clip.url); // frees browser memory only; your file is not touched
  clip.box.remove();
  clips = clips.filter((c) => c !== clip);
  clearResult();
  refresh();
}


// ===== When videos are added (any number) =====
function addFiles(list) {
  if (busy || !list.length) return;
  if (used) nextProject();
  clearResult();
  const room = MAX - clips.length;
  for (const file of [...list].slice(0, room)) {
    const url = URL.createObjectURL(file);
    const box = document.createElement("figure");
    const player = document.createElement("video");
    const info = document.createElement("figcaption");
    const x = document.createElement("button");
    Object.assign(player, {
      controls: true,
      muted: true,
      playsInline: true,
      preload: "metadata",
      src: url,
    });
    x.textContent = "×";
    x.className = "x";
    x.setAttribute("aria-label", "Remove video");
    const clip = { url, box };
    x.addEventListener("click", () => removeClip(clip));
    player.addEventListener("loadedmetadata", () => {
      const d = player.duration;
      const time = Number.isFinite(d)
        ? `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, "0")}, `
        : "";
      info.textContent = `${time}${player.videoWidth}x${player.videoHeight}`;
    });
    player.addEventListener("error", () => {
      info.textContent = "Cannot play this video. Try MP4 (H.264).";
    });
    box.append(x, player, info);
    $("clips").append(box);
    clips.push(clip);
  }
  $("file").value = "";
  if (list.length > room) say(`Only ${MAX} videos at a time.`);
  refresh();
}

// ===== Browse button and drag and drop =====
$("file").addEventListener("change", () => addFiles($("file").files));
$("browse").addEventListener("click", () => $("file").click());
for (const type of ["dragover", "dragleave", "drop"]) {
  $("drop").addEventListener(type, (e) => {
    e.preventDefault();
    $("drop").classList.toggle("over", type === "dragover");
    if (type === "drop") addFiles(e.dataTransfer.files);
  });
}
// Stop a missed drop from opening the video in the tab.
for (const type of ["dragover", "drop"]) addEventListener(type, (e) => e.preventDefault());


// ===== ANALYZE: capture frames at evenly spaced times =====
$("go").addEventListener("click", async () => {
  const total = Number($("count").value);
  const count = Math.ceil(total / clips.length); // frames per video, rounded up
  busy = true;
  $("go").disabled = $("browse").disabled = $("reset").disabled = true;
  clearResult();
  try {
    for (const [n, clip] of clips.entries()) {
      say(`Opening video ${n + 1}…`);
      const loaded = waitFor("loadeddata");
      video.src = clip.url;
      video.load();
      await loaded;
      const { duration, videoWidth: w, videoHeight: h } = video;
      if (!Number.isFinite(duration) || !duration || !w)
        throw new Error("Could not read a video. Try an MP4 file.");
      for (let i = 0; i < count; i++) {
        say(`Video ${n + 1}: frame ${i + 1} of ${count}…`);
        const seeked = waitFor("seeked");
        video.currentTime = (duration * (i + 0.5)) / count;
        await seeked;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(video, 0, 0);
        frames.push(canvas);
      }
    }
    // Every row must be full. Videos of different sizes also cannot share a row.
    const same = frames.every((f) => f.width === frames[0].width && f.height === frames[0].height);
    const per = same ? frames.length : count;
    const options = [...Array(per).keys()].map((i) => i + 1).filter((c) => per % c === 0);
    $("cols").replaceChildren(...options.map((c) => new Option(c, c)));
    $("cols").value = Math.max(...options.filter((c) => c <= 4));
    $("result").hidden = false;
    layout();
    say(`${frames.length} frames extracted.`);
  } catch (error) {
    frames = [];
    say(error.message);
  }
  busy = false;
  $("browse").disabled = false;
  refresh();
});

// Every frame gets the widest video's width, so two sizes still meet with no gaps.

// ===== Where each frame goes in the sheet (no gaps) =====
function places(cols) {
  const width = Math.max(...frames.map((f) => f.width));
  let height = 0;
  const list = [];
  for (let i = 0; i < frames.length; i += cols) {
    const rowHeight = Math.round((width * frames[i].height) / frames[i].width);
    frames
      .slice(i, i + cols)
      .forEach((f, c) => list.push([f, c * width, height, width, rowHeight]));
    height += rowHeight;
  }
  return { list, width: cols * width, height };
}


// ===== Contact sheet preview =====
function layout() {
  const cols = Number($("cols").value);
  const { width, height } = places(cols);
  $("sheet").style.gridTemplateColumns = `repeat(${cols},1fr)`;
  $("sheet").replaceChildren(...frames);
  // Fit the preview inside the screen. The downloaded picture stays full size.
  $("sheet").style.width = `min(100%, ${Math.round((innerHeight * 0.65 * width) / height)}px)`;
}
$("cols").addEventListener("change", layout);


// ===== DOWNLOAD: join the frames into one picture =====
$("png").addEventListener("click", () => {
  const cols = Number($("cols").value);
  const plan = places(cols);
  const sheet = document.createElement("canvas");
  // "Small file" shrinks the sheet to about 4 million pixels. 0 = keep full size.
  const limit = Number($("size").value);
  const scale = limit ? Math.min(1, Math.sqrt(limit / (plan.width * plan.height))) : 1;
  sheet.width = Math.round(plan.width * scale);
  sheet.height = Math.round(plan.height * scale);
  const fail = () =>
    say("This sheet is too large for your browser. Choose fewer frames or use a desktop computer.");
  const ctx = sheet.getContext("2d");
  if (!ctx) return fail();
  ctx.scale(sheet.width / plan.width, sheet.height / plan.height);
  ctx.imageSmoothingQuality = "high";
  for (const [f, x, y, w, h] of plan.list) ctx.drawImage(f, x, y, w, h);
  // An oversized canvas can silently stay blank, so check the last pixel was drawn.
  if (ctx.getImageData(sheet.width - 1, sheet.height - 1, 1, 1).data[3] === 0) return fail();
  const format = $("format").value;
  sheet.toBlob(
    (blob) => {
      if (!blob) return fail();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      const title =
        $("pname")
          .value.trim()
          .replace(/[\\/:*?"<>|]/g, "-") || `Project ${number}`;
      link.download = `${title}.${format === "jpeg" ? "jpg" : "png"}`;
      link.click();
      used = true;
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      say(`Download started (${(blob.size / 1048576).toFixed(2)} MB).`);
    },
    `image/${format}`,
    limit ? 0.82 : 0.95,
  );
});


// ===== Switch between New analysis and Settings =====
function show(view) {
  for (const v of ["new", "set"]) {
    $("v-" + v).hidden = v !== view;
    $("n-" + v).toggleAttribute("aria-current", v === view);
  }
}
$("n-new").addEventListener("click", () => show("new"));
$("n-set").addEventListener("click", () => show("set"));
$("theme").value = theme;
$("theme").addEventListener("change", () => {
  theme = $("theme").value;
  setPref("theme", theme);
  look();
});


// ===== Next project number, and Reset (Confirm / Cancel) =====
function nextProject() {
  number++;
  used = false;
  $("pname").value = "";
  $("pname").placeholder = `e.g. Project ${number}`;
}

// Clears this page only. Nothing on the device is deleted.
function nextProject() {
  number++;
  used = false;
  $("pname").value = "";
  $("pname").placeholder = `e.g. Project ${number}`;
}
$("reset").addEventListener("click", () => $("ask").showModal());
$("no").addEventListener("click", () => $("ask").close());
$("yes").addEventListener("click", () => {
  $("ask").close();
  [...clips].forEach(removeClip);
  if (used) nextProject();
});
