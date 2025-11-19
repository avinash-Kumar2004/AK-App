<!-- "use strict";

let currentCategory = null;
let videoList = [];
let currentIndex = 0;
let user = null;
let loginAttempts = 0;
const maxAttempts = 3;

let container = null;
let confettiCanvas = null;
let confettiCtx = null;
let spaceCanvas = null;
let spaceCtx = null;
let isInitialLoad = true;
let fullReelMode = false;

// Colors for confetti
const colors = [
  "#ff6f61",
  "#4a90e2",
  "#9b59b6",
  "#ffcc00",
  "#22c55e",
  "#f97316",
  "#ff33a1",
];

// Non-destructive loading spinner
function showLoading(el) {
  if (!el) return () => {};
  if (el.querySelector && el.querySelector(".loading-spinner")) {
    return () => {};
  }
  const spinner = document.createElement("div");
  spinner.className = "loading-spinner";
  spinner.style.margin = "10px auto";
  if (el.appendChild) el.appendChild(spinner);
  return () => {
    try {
      if (spinner && spinner.parentNode)
        spinner.parentNode.removeChild(spinner);
    } catch (e) {
      /* ignore */
    }
  };
}

// Normalize phone safely
function normalizePhone(phone) {
  if (!phone) return "";
  return String(phone).replace(/^\+/, "").replace(/\D/g, "").slice(-10);
}

// Confetti animation
function showConfetti() {
  if (!confettiCtx || !confettiCanvas) return;
  const confettiCount = 300;
  const confetti = [];
  for (let i = 0; i < confettiCount; i++) {
    confetti.push({
      x: Math.random() * confettiCanvas.width,
      y: Math.random() * confettiCanvas.height - confettiCanvas.height,
      speed: Math.random() * 8 + 4,
      angle: Math.random() * 360,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 12 + 8,
    });
  }
  let frame = 0;
  const timer = setInterval(() => {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confetti.forEach((p) => {
      p.y += p.speed;
      p.x += Math.sin(p.angle) * 4;
      p.angle += 0.1;
      if (p.y > confettiCanvas.height + p.size) return;
      confettiCtx.fillStyle = p.color;
      confettiCtx.beginPath();
      confettiCtx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
      confettiCtx.fill();
    });
    frame++;
    if (frame > 200) {
      clearInterval(timer);
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }, 16);
}

// Welcome animation
function initWelcomeAnimation() {
  const canvas = document.getElementById("welcomeCanvas");
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext("2d");
  const particles = [];
  for (let i = 0; i < 150; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 6 + 3,
      color: `hsl(${Math.random() * 360}, 100%, 50%)`,
      speed: Math.random() * 4 + 2,
      angle: Math.random() * Math.PI * 2,
    });
  }
  function animate() {
    requestAnimationFrame(animate);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.x += Math.cos(p.angle) * p.speed;
      p.y += Math.sin(p.angle) * p.speed;
      if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
        p.x = Math.random() * canvas.width;
        p.y = Math.random() * canvas.height;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    });
  }
  animate();
}

// Space animation with only blinking stars
function initSpaceAnimation() {
  spaceCanvas = document.getElementById("spaceCanvas");
  if (!spaceCanvas) return;
  spaceCanvas.width = window.innerWidth;
  spaceCanvas.height = window.innerHeight;
  spaceCtx = spaceCanvas.getContext("2d");
  const stars = [];
  for (let i = 0; i < 200; i++) {
    // Stars
    stars.push({
      x: Math.random() * spaceCanvas.width,
      y: Math.random() * spaceCanvas.height,
      radius: Math.random() * 2 + 1,
      opacity: Math.random(),
      blinkSpeed: Math.random() * 0.02 + 0.01,
    });
  }
  function animate() {
    requestAnimationFrame(animate);
    spaceCtx.clearRect(0, 0, spaceCanvas.width, spaceCanvas.height);
    // Stars with blink
    stars.forEach((s) => {
      s.opacity += s.blinkSpeed * (Math.random() > 0.5 ? 1 : -1);
      if (s.opacity > 1) s.opacity = 1;
      if (s.opacity < 0.2) s.opacity = 0.2;
      spaceCtx.beginPath();
      spaceCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      spaceCtx.fillStyle = `rgba(255, 255, 255, ${s.opacity})`;
      spaceCtx.fill();
    });
  }
  animate();
}

// Show/hide sections
function showSection(id) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.add("hidden"));
  const section = document.getElementById(id);
  if (section) section.classList.remove("hidden");
  if (id === "main") {
    initSpaceAnimation();
  }
  if (id === "profileScreen") {
    loadProfileScreen();
  }
}

// OTP handling
let otpGen = "";

function showOTP() {
  const otpPopup = document.getElementById("otpPopup");
  if (!otpPopup) return;
  otpPopup.classList.remove("hidden");
  const chars = "0123456789";
  otpGen = "";
  for (let i = 0; i < 5; i++)
    otpGen += chars[Math.floor(Math.random() * chars.length)];
  const otpCode = document.getElementById("otpCode");
  if (otpCode) otpCode.innerText = otpGen;
}

window.verifyOTP = async () => {
  const otpInput = document.getElementById("otpInput");
  const otpError = document.getElementById("otpError");
  if (!otpInput || !otpError) return;
  const input = otpInput.value;
  if (input === otpGen) {
    document.getElementById("otpPopup")?.classList.add("hidden");
    showSection("main");
    showConfetti();
    await initMain();
  } else {
    otpError.innerText = "Invalid OTP. Try again.";
  }
};

window.retryOTP = () => {
  const otpInput = document.getElementById("otpInput");
  const otpError = document.getElementById("otpError");
  if (otpInput) otpInput.value = "";
  if (otpError) otpError.innerText = "";
  showOTP();
};

window.exitOTP = () => {
  document.getElementById("otpPopup")?.classList.add("hidden");
  localStorage.removeItem("token");
  showSection("welcome");
};

// Update like/dislike counts in navbar
async function updateUserStats() {
  const likeCount = document.getElementById("likeCount");
  const dislikeCount = document.getElementById("dislikeCount");
  const likeCountFull = document.getElementById("likeCountFull");
  const dislikeCountFull = document.getElementById("dislikeCountFull");
  if (!user) return;
  if (likeCount)
    likeCount.innerText = `Likes: ${user.likedVideos?.length || 0}`;
  if (dislikeCount)
    dislikeCount.innerText = `Dislikes: ${user.dislikedVideos?.length || 0}`;
  if (likeCountFull)
    likeCountFull.innerText = `Likes: ${user.likedVideos?.length || 0}`;
  if (dislikeCountFull)
    dislikeCountFull.innerText = `Dislikes: ${
      user.dislikedVideos?.length || 0
    }`;
}

// Check user on load
async function checkUser() {
  const token = localStorage.getItem("token");
  if (token) {
    try {
      const res = await fetch("/user", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`User fetch failed: ${res.status}`);
      user = await res.json();
      if (user && user.name) {
        showSection("main");
        await initMain();
      } else {
        localStorage.removeItem("token");
        showSection("welcome");
        const welcome = document.getElementById("welcome");
        if (welcome) {
          const err = document.createElement("p");
          err.className = "error";
          err.innerText = "User data invalid. Please register.";
          welcome.appendChild(err);
        }
      }
    } catch (error) {
      console.error("Error checking user:", error.message);
      localStorage.removeItem("token");
      showSection("welcome");
      const welcome = document.getElementById("welcome");
      if (welcome) {
        const err = document.createElement("p");
        err.className = "error";
        err.innerText = "User not found. Please register or try logging in.";
        welcome.appendChild(err);
      }
    }
  } else {
    showSection("welcome");
  }
}

// Toggle search bar on double-click
window.toggleSearchBar = () => {
  const searchBar = document.getElementById("searchBar");
  if (searchBar) {
    searchBar.classList.toggle("hidden");
    if (!searchBar.classList.contains("hidden")) {
      searchBar.focus();
    }
  }
};

// Full Reel Mode Toggle
window.toggleFullReel = () => {
  fullReelMode = !fullReelMode;
  document.body.classList.toggle("full-reel", fullReelMode);
  const btn = document.querySelector(".full-screen-btn");
  if (btn) {
    btn.innerHTML = fullReelMode ? "❌" : "⛶";
  }
};

// Show play/pause overlay
function showOverlay(reel, type) {
  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.innerText = type === "play" ? "▶️" : "⏸️";
  reel.appendChild(overlay);
  setTimeout(() => {
    overlay.style.opacity = "0";
  }, 1000);
  setTimeout(() => {
    overlay.remove();
  }, 1500);
}

// DOMContentLoaded handler
document.addEventListener("DOMContentLoaded", () => {
  container = document.getElementById("reelsContainer");
  confettiCanvas = document.getElementById("confettiCanvas");
  if (confettiCanvas) {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    confettiCtx = confettiCanvas.getContext("2d");
  }
  if (document.getElementById("welcomeCanvas")) initWelcomeAnimation();

  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const editForm = document.getElementById("editForm");

  if (loginForm) loginForm.addEventListener("submit", handleLoginSubmit);
  if (registerForm)
    registerForm.addEventListener("submit", handleRegisterSubmit);
  if (editForm) editForm.addEventListener("submit", handleEditSubmit);

  const searchBar = document.getElementById("searchBar");
  if (searchBar) {
    searchBar.addEventListener("input", async (e) => {
      const query = e.target.value.trim();
      if (!query) return;
      try {
        const res = await fetch(`/search?query=${encodeURIComponent(query)}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (!res.ok) throw new Error("Search failed");
        videoList = await res.json();
        currentIndex = 0;
        if (container) container.innerHTML = "";
        await loadMoreReels();
      } catch (err) {
        console.error("Search error:", err.message);
      }
    });
  }

  // Add search icon dynamically and attach double-click event
  const header = document.querySelector("header");
  if (header) {
    const searchIcon = document.createElement("button");
    searchIcon.id = "searchIcon";
    searchIcon.className = "search-icon";
    searchIcon.innerHTML = "🔍";
    searchIcon.ondblclick = window.toggleSearchBar;
    header.insertBefore(searchIcon, searchBar);
  }

  const darkModeToggle = document.getElementById("darkModeToggle");
  if (darkModeToggle) {
    darkModeToggle.addEventListener("change", () => {
      document.body.classList.toggle("dark-mode");
      localStorage.setItem(
        "darkMode",
        document.body.classList.contains("dark-mode")
      );
    });
    if (localStorage.getItem("darkMode") === "true") {
      document.body.classList.add("dark-mode");
      darkModeToggle.checked = true;
    }
  }

  const imagesBtn = document.getElementById("imagesBtn");
  const videosBtn = document.getElementById("videosBtn");
  const imagesBtnFull = document.getElementById("imagesBtnFull");
  const videosBtnFull = document.getElementById("videosBtnFull");
  const imagesBtnMobile = document.getElementById("imagesBtnMobile");
  const videosBtnMobile = document.getElementById("videosBtnMobile");
  if (imagesBtn) imagesBtn.onclick = () => showMedia("image");
  if (videosBtn) videosBtn.onclick = () => showMedia("video");
  if (imagesBtnFull) imagesBtnFull.onclick = () => showMedia("image", true);
  if (videosBtnFull) videosBtnFull.onclick = () => showMedia("video", true);
  if (imagesBtnMobile)
    imagesBtnMobile.onclick = () => showMedia("image", false, true);
  if (videosBtnMobile)
    videosBtnMobile.onclick = () => showMedia("video", false, true);

  const categoryHamburger = document.getElementById("categoryHamburger");
  const categoryMenu = document.getElementById("categoryMenu");
  if (categoryHamburger) {
    categoryHamburger.onclick = () => {
      categoryMenu.classList.toggle("hidden");
    };
  }

  const profileHamburger = document.getElementById("profileHamburger");
  const profileMenu = document.getElementById("profileMenu");
  if (profileHamburger) {
    profileHamburger.onclick = () => {
      profileMenu.classList.toggle("hidden");
      loadMobileProfile();
    };
  }

  if (container) {
    let touchStartY = 0;
    container.addEventListener(
      "touchstart",
      (e) => (touchStartY = e.touches[0].clientY)
    );
    container.addEventListener("touchend", (e) => {
      const touchEndY = e.changedTouches[0].clientY;
      if (touchStartY - touchEndY > 50) loadMoreReels("next");
      else if (touchEndY - touchStartY > 50) loadMoreReels("prev");
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") loadMoreReels("next");
      else if (e.key === "ArrowUp") loadMoreReels("prev");
      else if (e.key === " ") {
        e.preventDefault();
        const video = container.querySelector("video");
        if (video) {
          if (video.paused) {
            video.play();
          } else {
            video.pause();
          }
        }
      }
    });
  }

  const recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition
      ? new (window.SpeechRecognition || window.webkitSpeechRecognition)()
      : null;
  const speechSynth = window.speechSynthesis;
  let isRecognitionActive = false;

  document.querySelectorAll(".animated-form input").forEach((input) => {
    input.addEventListener("focus", () => {
      if (!recognition) return;
      const utterance = new SpeechSynthesisUtterance(
        `Please enter your ${input.placeholder.toLowerCase()}`
      );
      speechSynth.speak(utterance);
      if (isRecognitionActive) {
        try {
          recognition.stop();
        } catch {}
        isRecognitionActive = false;
      }
      setTimeout(() => {
        try {
          recognition.start();
          isRecognitionActive = true;
        } catch (error) {
          console.error("SpeechRecognition start error:", error.message);
          isRecognitionActive = false;
        }
      }, 100);
      recognition.onresult = (e) => {
        input.value = e.results[0][0].transcript;
        try {
          recognition.stop();
        } catch {}
        isRecognitionActive = false;
      };
      recognition.onend = () => {
        isRecognitionActive = false;
      };
      recognition.onerror = (e) => {
        console.error("SpeechRecognition error:", e.error);
        try {
          recognition.stop();
        } catch {}
        isRecognitionActive = false;
      };
    });
  });

  checkUser();
});

// Close menu function
window.closeMenu = (menuId) => {
  const menu = document.getElementById(menuId);
  if (menu) menu.classList.add("hidden");
};

// Login/Register/Edit handlers
async function handleLoginSubmit(e) {
  e.preventDefault();
  const loginSection = document.getElementById("login");
  const loginAttemptsEl = document.getElementById("loginAttempts");
  if (!loginSection) return;
  const removeSpinner = showLoading(loginSection);

  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData.entries());

  if (!data.phone || !data.password) {
    if (loginAttemptsEl)
      loginAttemptsEl.textContent = "Phone and password are required.";
    removeSpinner();
    return;
  }

  try {
    const normalizedPhone = normalizePhone(data.phone);
    console.log("Logging in with phone:", normalizedPhone);
    const res = await fetch("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: normalizedPhone, password: data.password }),
    });
    const response = await res.json();
    if (!res.ok) throw new Error(response.error || "Invalid credentials");
    user = response.user;
    localStorage.setItem("token", response.token);
    loginAttempts = 0;
    if (loginAttemptsEl) loginAttemptsEl.textContent = "";
    showSection("verification");
    setTimeout(showOTP, 2000);
  } catch (error) {
    loginAttempts++;
    if (loginAttemptsEl)
      loginAttemptsEl.textContent =
        loginAttempts >= maxAttempts
          ? "Max attempts reached. Please register."
          : `Invalid phone or password. Attempts left: ${
              maxAttempts - loginAttempts
            }`;
    if (loginAttempts >= maxAttempts) {
      setTimeout(() => showSection("register"), 2000);
    }
    console.error("Login error:", error.message);
  } finally {
    removeSpinner();
  }
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  const registerSection = document.getElementById("register");
  if (!registerSection) return;
  let registerErrorEl = document.getElementById("registerError");
  if (!registerErrorEl) {
    registerErrorEl = document.createElement("p");
    registerErrorEl.id = "registerError";
    registerErrorEl.className = "error";
    const form = registerSection.querySelector(".form-container");
    if (form) form.appendChild(registerErrorEl);
    else registerSection.appendChild(registerErrorEl);
  }
  registerErrorEl.textContent = "";

  const removeSpinner = showLoading(registerSection);
  const formData = new FormData(e.target);
  const phone = normalizePhone(formData.get("phone"));
  formData.set("phone", phone);

  try {
    console.log("Registering with phone:", phone);
    const res = await fetch("/register", { method: "POST", body: formData });
    const response = await res.json();
    if (!res.ok) throw new Error(response.error || "Registration failed");
    user = response.user;
    localStorage.setItem("token", response.token);
    showSection("verification");
    setTimeout(showOTP, 2000);
  } catch (error) {
    console.error("Error registering:", error.message);
    registerErrorEl.textContent = error.message || "Registration failed";
  } finally {
    removeSpinner();
  }
}

async function handleEditSubmit(e) {
  e.preventDefault();
  const editProfile = document.getElementById("editProfile");
  if (!editProfile) return;

  let editErrorEl = editProfile.querySelector(".error");
  if (!editErrorEl) {
    editErrorEl = document.createElement("p");
    editErrorEl.className = "error";
    editProfile.appendChild(editErrorEl);
  }
  editErrorEl.textContent = "";

  const removeSpinner = showLoading(editProfile);
  const formData = new FormData(e.target);

  try {
    const res = await fetch("/edit-profile", {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: formData,
    });
    const response = await res.json();
    if (!res.ok) throw new Error(response.error || "Profile update failed");
    user = response;
    await loadUser();
    hideEditProfile();
  } catch (error) {
    console.error("Error editing profile:", error.message);
    editErrorEl.textContent = error.message || "Profile update failed";
  } finally {
    removeSpinner();
  }
}

// Shuffle function to randomize array without mutating original if needed
function shuffle(array) {
  const shuffled = [...array]; // Copy to avoid mutating original
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Main / data loading functions
async function initMain() {
  await loadUser();
  if (!user) return;
  await loadCategories();
  if (videoList.length === 0) {
    await loadMoreReels(); // Ensure a video loads by default
  }
  await updateUserStats();
  isInitialLoad = false;
}

async function loadUser() {
  const token = localStorage.getItem("token");
  if (!token) {
    showSection("welcome");
    return;
  }
  try {
    const res = await fetch("/user", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`User fetch failed: ${res.status}`);
    user = await res.json();
    if (user && user.name) {
      const profileImg = document.getElementById("profileImg");
      const profileName = document.getElementById("profileName");
      const profileUsername = document.getElementById("profileUsername");
      const profileAge = document.getElementById("profileAge");
      if (profileImg)
        profileImg.src = user.profileImage || "/default-profile.png";
      if (profileName) profileName.innerText = user.name || "Unknown";
      if (profileUsername)
        profileUsername.innerText = `@${user.username || "unknown"}`;
      if (profileAge) profileAge.innerText = `Age: ${user.age || "N/A"}`;
      await updateUserStats();
      loadMobileProfile();
    } else {
      throw new Error("Invalid user data");
    }
  } catch (error) {
    console.error("Error loading user:", error.message);
    localStorage.removeItem("token");
    showSection("welcome");
    const welcome = document.getElementById("welcome");
    if (welcome) {
      const err = document.createElement("p");
      err.className = "error";
      err.innerText = "User not found. Please register or try logging in.";
      welcome.appendChild(err);
    }
  }
}

function loadMobileProfile() {
  const profileImgMobile = document.getElementById("profileImgMobile");
  const profileNameMobile = document.getElementById("profileNameMobile");
  const profileUsernameMobile = document.getElementById(
    "profileUsernameMobile"
  );
  const profileAgeMobile = document.getElementById("profileAgeMobile");
  if (profileImgMobile)
    profileImgMobile.src = user.profileImage || "/default-profile.png";
  if (profileNameMobile) profileNameMobile.innerText = user.name || "Unknown";
  if (profileUsernameMobile)
    profileUsernameMobile.innerText = `@${user.username || "unknown"}`;
  if (profileAgeMobile)
    profileAgeMobile.innerText = `Age: ${user.age || "N/A"}`;
}

async function loadProfileScreen() {
  if (!user) return;
  const profileImgFull = document.getElementById("profileImgFull");
  const profileNameFull = document.getElementById("profileNameFull");
  const profileUsernameFull = document.getElementById("profileUsernameFull");
  const profileEmailFull = document.getElementById("profileEmailFull");
  const profileAgeFull = document.getElementById("profileAgeFull");
  if (profileImgFull)
    profileImgFull.src = user.profileImage || "/default-profile.png";
  if (profileNameFull) profileNameFull.innerText = user.name || "Unknown";
  if (profileUsernameFull)
    profileUsernameFull.innerText = `@${user.username || "unknown"}`;
  if (profileEmailFull)
    profileEmailFull.innerText = `Email: ${user.email || "N/A"}`;
  if (profileAgeFull) profileAgeFull.innerText = `Age: ${user.age || "N/A"}`;
  await updateUserStats();
}

async function loadCategories() {
  try {
    const res = await fetch("/categories", {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (!res.ok) throw new Error("Categories fetch failed");
    const cats = await res.json();
    const categorySummary = document.getElementById("categorySummary");
    const categoriesList = document.getElementById("categoriesList");
    const hamburgerCategoriesList = document.getElementById(
      "hamburgerCategoriesList"
    );
    if (categorySummary)
      categorySummary.innerText = `Explore Categories: ${
        cats.join(", ") || "None"
      }`;
    if (categoriesList) {
      categoriesList.innerHTML = "";
      cats.forEach((cat) => {
        const li = document.createElement("li");
        li.innerText = cat.charAt(0).toUpperCase() + cat.slice(1);
        li.onclick = () => selectCategory(cat);
        categoriesList.appendChild(li);
      });
    }
    if (hamburgerCategoriesList) {
      hamburgerCategoriesList.innerHTML = "";
      cats.forEach((cat) => {
        const li = document.createElement("li");
        li.innerText = cat.charAt(0).toUpperCase() + cat.slice(1);
        li.onclick = () => {
          selectCategory(cat);
          document.getElementById("categoryMenu").classList.add("hidden");
        };
        hamburgerCategoriesList.appendChild(li);
      });
    }
  } catch (error) {
    console.error("Error loading categories:", error.message);
    const categorySummary = document.getElementById("categorySummary");
    if (categorySummary)
      categorySummary.innerText = "Failed to load categories.";
  }
}

async function selectCategory(cat) {
  currentCategory = cat;
  document
    .querySelectorAll(".category-buttons li")
    .forEach((li) => li.classList.remove("active"));
  const lis = document.querySelectorAll(`.category-buttons li`);
  lis.forEach((li) => {
    if (li.innerText.toLowerCase() === cat.toLowerCase())
      li.classList.add("active");
  });
  try {
    const res = await fetch(`/videos/${cat}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (!res.ok) throw new Error("Videos fetch failed");
    videoList = await res.json();
    videoList = shuffle(videoList); // Shuffle the video list for random order without immediate repeats
    currentIndex = 0;
    if (container) container.innerHTML = "";
    await loadMoreReels();
  } catch (error) {
    console.error("Error loading videos:", error.message);
    if (container)
      container.innerHTML = "<p>Error loading videos. Please try again.</p>";
  }
}

async function loadMoreReels(direction = "next") {
  if (!container) return;
  const removeSpinner = showLoading(container);

  try {
    if (!Array.isArray(videoList) || videoList.length === 0) {
      const catRes = await fetch("/categories", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!catRes.ok) throw new Error("Categories fetch failed");
      const cats = await catRes.json();
      const randomCat = cats[Math.floor(Math.random() * cats.length)];
      const vidRes = await fetch(`/videos/${randomCat}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!vidRes.ok) throw new Error("Videos fetch failed");
      videoList = await vidRes.json();
      currentCategory = randomCat;
      await selectCategory(currentCategory); // which will shuffle
    }
  } catch (err) {
    console.error("Error loading reels:", err.message);
    container.innerHTML = "<p>Error loading videos. Please try again.</p>";
    removeSpinner();
    return;
  }

  if (!Array.isArray(videoList) || videoList.length === 0) {
    container.innerHTML = "<p>No videos available.</p>";
    removeSpinner();
    return;
  }

  const hasAnyReel = !!container.querySelector(".reel");
  if (!hasAnyReel) {
    currentIndex = 0; // Start at first video for initial load
  } else {
    if (direction === "next")
      currentIndex = (currentIndex + 1) % videoList.length;
    else
      currentIndex = (currentIndex - 1 + videoList.length) % videoList.length;
  }

  const url = videoList[currentIndex];
  container.innerHTML = "";
  const reelDiv = document.createElement("div");
  reelDiv.classList.add("reel", "hidden");

  const idx = currentIndex;
  const autoplayAttr = hasAnyReel || !isInitialLoad ? " autoplay" : "";

  reelDiv.innerHTML = `
        ${
          url.endsWith(".mp4")
            ? `<video loop playsinline${autoplayAttr}><source src="${url}" type="video/mp4"></video>`
            : `<img src="${url}" alt="reel image">`
        }
        <div class="seek-bar"><div class="progress" id="progress-${idx}"></div></div>
        <div class="interactions">
            <button id="like-btn-${idx}" onclick="likeVideo('${url.replace(
    /'/g,
    "\\'"
  )}', ${idx})">👍 <span id="likes-${idx}">0</span></button>
            <button id="dislike-btn-${idx}" onclick="dislikeVideo('${url.replace(
    /'/g,
    "\\'"
  )}', ${idx})">👎 <span id="dislikes-${idx}">0</span></button>
            <button id="mute-btn-${idx}" onclick="toggleMute(${idx})">🔊</button>
            <input id="commentInput-${idx}" placeholder="Add a comment...">
            <button class="comment-btn" onclick="addComment('${url.replace(
              /'/g,
              "\\'"
            )}', ${idx})">Post</button>
            <button class="comment-toggle hidden" id="toggle-comment-${idx}" onclick="toggleComments(${idx})">💬</button>
        </div>
        <div id="comments-${idx}" class="comments hidden"></div>
    `;
  container.appendChild(reelDiv);
  setTimeout(() => reelDiv.classList.remove("hidden"), 50);
  await loadInteraction(url, idx);

  // Add full-screen button
  const fullScreenBtn = document.createElement("button");
  fullScreenBtn.className = "full-screen-btn";
  fullScreenBtn.innerHTML = fullReelMode ? "❌" : "⛶";
  fullScreenBtn.onclick = (e) => {
    e.stopPropagation();
    toggleFullReel();
  };
  reelDiv.appendChild(fullScreenBtn);

  const video = reelDiv.querySelector("video");
  if (video) {
    if (!hasAnyReel && isInitialLoad) {
      video.pause(); // Ensure initial is paused
    }
    video.addEventListener("timeupdate", () => {
      const progress = document.getElementById(`progress-${idx}`);
      if (progress) {
        const percent = (video.currentTime / video.duration) * 100;
        progress.style.width = `${percent}%`;
      }
    });
    video.addEventListener("ended", () => {
      const progress = document.getElementById(`progress-${idx}`);
      if (progress) progress.style.width = "0%";
    });

    // Add click event listener for seek bar
    const seekBar = reelDiv.querySelector(".seek-bar");
    if (seekBar) {
      seekBar.addEventListener("click", (e) => {
        const rect = seekBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left; // Get click position relative to seek bar
        const seekBarWidth = rect.width;
        const seekRatio = clickX / seekBarWidth; // Calculate ratio (0 to 1)
        const newTime = seekRatio * video.duration; // Calculate new time
        video.currentTime = newTime; // Update video time
        const progress = document.getElementById(`progress-${idx}`);
        if (progress) {
          progress.style.width = `${seekRatio * 100}%`; // Update progress bar
        }
      });
    }

    // Add single tap for play/pause and double tap for like/fullscreen toggle
    let clickTimer = null;
    reelDiv.addEventListener("click", (e) => {
      // Ignore if target is interaction elements
      if (
        e.target.closest(".interactions") ||
        e.target.closest(".full-screen-btn") ||
        e.target.closest(".seek-bar")
      )
        return;

      if (clickTimer) return;
      clickTimer = setTimeout(() => {
        if (video.paused) {
          video.play();
          showOverlay(reelDiv, "play");
        } else {
          video.pause();
          showOverlay(reelDiv, "pause");
        }
        if (navigator.vibrate) navigator.vibrate(50);
        clickTimer = null;
      }, 250);
    });

    reelDiv.addEventListener("dblclick", (e) => {
      // Ignore if target is interaction elements
      if (
        e.target.closest(".interactions") ||
        e.target.closest(".full-screen-btn") ||
        e.target.closest(".seek-bar")
      )
        return;

      clearTimeout(clickTimer);
      clickTimer = null;
      if (fullReelMode) {
        toggleFullReel();
      } else {
        likeVideo(videoList[currentIndex], currentIndex);
      }
    });
  }
  removeSpinner();
}

async function loadInteraction(video, index) {
  try {
    const res = await fetch(`/interaction/${encodeURIComponent(video)}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (!res.ok) throw new Error("Interaction fetch failed");
    const data = await res.json();
    const likes = document.getElementById(`likes-${index}`);
    const dislikes = document.getElementById(`dislikes-${index}`);
    const commentsDiv = document.getElementById(`comments-${index}`);
    const toggleButton = document.getElementById(`toggle-comment-${index}`);
    if (likes) likes.innerText = data.likes || 0;
    if (dislikes) dislikes.innerText = data.dislikes || 0;
    if (commentsDiv) {
      commentsDiv.innerHTML = (data.comments || [])
        .map((c) => `<p>${c}</p>`)
        .join("");
      if (data.comments && data.comments.length > 0) {
        commentsDiv.classList.remove("hidden");
        if (toggleButton) toggleButton.classList.remove("hidden");
      } else {
        commentsDiv.classList.add("hidden");
        if (toggleButton) toggleButton.classList.add("hidden");
      }
    }
  } catch (error) {
    console.error("Error loading interaction:", error.message);
  }
}

window.likeVideo = async (video, index) => {
  try {
    const button = document.getElementById(`like-btn-${index}`);
    if (button) {
      button.classList.add("liked");
      setTimeout(() => button.classList.remove("liked"), 300);
    }
    const res = await fetch("/interaction", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ video, type: "like" }),
    });
    if (!res.ok) throw new Error("Like failed");
    const data = await res.json();
    const likes = document.getElementById(`likes-${index}`);
    if (likes) likes.innerText = data.likes || 0;
    await loadUser();
    await updateUserStats();
  } catch (error) {
    console.error("Error liking video:", error.message);
  }
};

window.dislikeVideo = async (video, index) => {
  try {
    const button = document.getElementById(`dislike-btn-${index}`);
    if (button) {
      button.classList.add("disliked");
      setTimeout(() => button.classList.remove("disliked"), 300);
    }
    const res = await fetch("/interaction", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ video, type: "dislike" }),
    });
    if (!res.ok) throw new Error("Dislike failed");
    const data = await res.json();
    const dislikes = document.getElementById(`dislikes-${index}`);
    if (dislikes) dislikes.innerText = data.dislikes || 0;
    await loadUser();
    await updateUserStats();
  } catch (error) {
    console.error("Error disliking video:", error.message);
  }
};

window.addComment = async (video, index) => {
  const commentInput = document.getElementById(`commentInput-${index}`);
  if (!commentInput) return;
  const comment = commentInput.value.trim();
  if (!comment) return;
  try {
    const res = await fetch("/interaction", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ video, comment }),
    });
    if (!res.ok) throw new Error("Comment failed");
    const data = await res.json();
    const commentsDiv = document.getElementById(`comments-${index}`);
    const toggleButton = document.getElementById(`toggle-comment-${index}`);
    if (commentsDiv) {
      commentsDiv.innerHTML = (data.comments || [])
        .map((c) => `<p>${c}</p>`)
        .join("");
      commentsDiv.classList.remove("hidden");
      if (toggleButton) toggleButton.classList.remove("hidden");
      commentInput.value = "";
    }
  } catch (error) {
    console.error("Error adding comment:", error.message);
  }
};

window.toggleComments = (index) => {
  const commentsDiv = document.getElementById(`comments-${index}`);
  if (commentsDiv) {
    commentsDiv.classList.toggle("hidden");
    const toggleButton = document.getElementById(`toggle-comment-${index}`);
    if (toggleButton) {
      toggleButton.innerText = commentsDiv.classList.contains("hidden")
        ? "💬"
        : "🙈";
    }
  }
};

window.toggleMute = (index) => {
  const video = document.querySelector(".reel video");
  const muteButton = document.getElementById(`mute-btn-${index}`);
  if (video && muteButton) {
    video.muted = !video.muted;
    muteButton.innerText = video.muted ? "🔇" : "🔊";
    muteButton.classList.toggle("muted", video.muted);
  }
};

window.showEditProfile = () => {
  const editProfile = document.getElementById("editProfile");
  if (editProfile) editProfile.classList.remove("hidden");
};

window.hideEditProfile = () => {
  const editProfile = document.getElementById("editProfile");
  if (editProfile) editProfile.classList.add("hidden");
  loadUser(); // Refresh profile
};

window.uploadMedia = async () => {
  const input =
    document.getElementById("mediaUpload") ||
    document.getElementById("mediaUploadFull") ||
    document.getElementById("mediaUploadMobile");
  const file = input?.files?.[0];
  if (!file) {
    alert("Please select a file to upload.");
    return;
  }
  const token = localStorage.getItem("token");
  if (!token) {
    alert("Session expired. Please log in again.");
    showSection("welcome");
    return;
  }
  const formData = new FormData();
  formData.append("media", file);
  const removeSpinner = showLoading(
    document.getElementById("main") ||
      document.getElementById("profileScreen") ||
      document.body
  );
  try {
    const res = await fetch("/upload-media", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const response = await res.json();
    if (!res.ok) throw new Error(response.error || "Upload failed");
    await loadUser();
    showMedia(file.type.startsWith("video") ? "video" : "image");
  } catch (error) {
    console.error("Error uploading media:", error.message);
    alert("Upload failed: " + error.message);
  } finally {
    removeSpinner();
  }
};

function showMedia(type, full = false, mobile = false) {
  let list;
  if (mobile) {
    list = document.getElementById("mediaListMobile");
  } else if (full) {
    list = document.getElementById("mediaListFull");
  } else {
    list = document.getElementById("mediaList");
  }
  if (!list) return;
  list.innerHTML = "";
  list.classList.remove("hidden");
  if (!user || !Array.isArray(user.uploads)) return;
  user.uploads
    .filter((path) =>
      type === "video" ? path.endsWith(".mp4") : !path.endsWith(".mp4")
    )
    .forEach((path) => {
      const li = document.createElement("li");
      const icon = type === "video" ? "🎥" : "📷";
      li.innerHTML = `
                <div style="display: flex; align-items: center; gap: 10px;">
                    <img src="${
                      type === "video" ? "/thumbnail-placeholder.png" : path
                    }" alt="Thumbnail" style="width: 40px; height: 40px; object-fit: cover; border-radius: 5px;">
                    ${icon} ${path.split("/").pop()}
                </div>
            `;
      li.onclick = () => loadInReels(path);
      list.appendChild(li);
    });
}

function loadInReels(path) {
  if (!container) return;
  container.innerHTML = "";
  const reelDiv = document.createElement("div");
  reelDiv.classList.add("reel", "hidden");

  const idx = currentIndex;
  if (path.endsWith(".mp4")) {
    reelDiv.innerHTML = `
            <video autoplay loop playsinline>
                <source src="${path}" type="video/mp4">
            </video>
            <div class="seek-bar"><div class="progress" id="progress-${idx}"></div></div>
            <div class="interactions">
                <button id="like-btn-${idx}" onclick="likeVideo('${path.replace(
      /'/g,
      "\\'"
    )}', ${idx})">👍 <span id="likes-${idx}">0</span></button>
                <button id="dislike-btn-${idx}" onclick="dislikeVideo('${path.replace(
      /'/g,
      "\\'"
    )}', ${idx})">👎 <span id="dislikes-${idx}">0</span></button>
                <button id="mute-btn-${idx}" onclick="toggleMute(${idx})">🔊</button>
                <input id="commentInput-${idx}" placeholder="Add a comment...">
                <button class="comment-btn" onclick="addComment('${path.replace(
                  /'/g,
                  "\\'"
                )}', ${idx})">Post</button>
                <button class="comment-toggle hidden" id="toggle-comment-${idx}" onclick="toggleComments(${idx})">💬</button>
            </div>
            <div id="comments-${idx}" class="comments hidden"></div>
        `;
  } else {
    reelDiv.innerHTML = `
            <img src="${path}" alt="Uploaded Image">
            <div class="interactions">
                <button id="like-btn-${idx}" onclick="likeVideo('${path.replace(
      /'/g,
      "\\'"
    )}', ${idx})">👍 <span id="likes-${idx}">0</span></button>
                <button id="dislike-btn-${idx}" onclick="dislikeVideo('${path.replace(
      /'/g,
      "\\'"
    )}', ${idx})">👎 <span id="dislikes-${idx}">0</span></button>
                <input id="commentInput-${idx}" placeholder="Add a comment...">
                <button class="comment-btn" onclick="addComment('${path.replace(
                  /'/g,
                  "\\'"
                )}', ${idx})">Post</button>
                <button class="comment-toggle hidden" id="toggle-comment-${idx}" onclick="toggleComments(${idx})">💬</button>
            </div>
            <div id="comments-${idx}" class="comments hidden"></div>
        `;
  }
  container.appendChild(reelDiv);
  setTimeout(() => reelDiv.classList.remove("hidden"), 50);
  loadInteraction(path, idx);

  // Add full-screen button for uploaded media
  const fullScreenBtn = document.createElement("button");
  fullScreenBtn.className = "full-screen-btn";
  fullScreenBtn.innerHTML = fullReelMode ? "❌" : "⛶";
  fullScreenBtn.onclick = (e) => {
    e.stopPropagation();
    toggleFullReel();
  };
  reelDiv.appendChild(fullScreenBtn);

  const video = reelDiv.querySelector("video");
  if (video) {
    video.addEventListener("timeupdate", () => {
      const progress = document.getElementById(`progress-${idx}`);
      if (progress) {
        const percent = (video.currentTime / video.duration) * 100;
        progress.style.width = `${percent}%`;
      }
    });
    video.addEventListener("ended", () => {
      const progress = document.getElementById(`progress-${idx}`);
      if (progress) progress.style.width = "0%";
    });

    // Add single tap for play/pause and double tap for like/fullscreen toggle for uploaded media
    let clickTimer = null;
    reelDiv.addEventListener("click", (e) => {
      // Ignore if target is interaction elements
      if (
        e.target.closest(".interactions") ||
        e.target.closest(".full-screen-btn") ||
        e.target.closest(".seek-bar")
      )
        return;

      if (clickTimer) return;
      clickTimer = setTimeout(() => {
        if (video.paused) {
          video.play();
          showOverlay(reelDiv, "play");
        } else {
          video.pause();
          showOverlay(reelDiv, "pause");
        }
        if (navigator.vibrate) navigator.vibrate(50);
        clickTimer = null;
      }, 250);
    });

    reelDiv.addEventListener("dblclick", (e) => {
      // Ignore if target is interaction elements
      if (
        e.target.closest(".interactions") ||
        e.target.closest(".full-screen-btn") ||
        e.target.closest(".seek-bar")
      )
        return;

      clearTimeout(clickTimer);
      clickTimer = null;
      if (fullReelMode) {
        toggleFullReel();
      } else {
        likeVideo(videoList[currentIndex], currentIndex);
      }
    });
  }
  currentIndex++;
} -->
<!-- isme bs ye randome tak play pause ka nhi hai  -->