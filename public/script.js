"use strict";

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
let autoPlay = false;
let unlockedCategories = new Set(); // Track unlocked restricted categories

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

// Restricted categories
const restrictedCategories = ["romantic", "Political", "Sadness", "gaming"];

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
  if (id === "login") {
    initializeSpeechRecognition();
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

// Password prompt for restricted category
window.promptPasswordForCategory = (category) => {
  const popup = document.createElement("div");
  popup.className = "popup";
  popup.innerHTML = `
    <div class="otp-animation">
      <h3>Age Restricted Content</h3>
      <p>Enter your current password to unlock "${category}"</p>
      <input type="password" id="unlockPassword" placeholder="Current Password">
      <p id="unlockError" class="error" style="display: none;"></p>
      <div class="otp-buttons">
        <button onclick="unlockCategory('${category.replace(/'/g, "\\'")}')">Unlock</button>
        <button onclick="this.closest('.popup').remove()">Cancel</button>
      </div>
    </div>
  `;
  document.body.appendChild(popup);
  document.getElementById("unlockPassword").focus();
};

window.unlockCategory = async (category) => {
  const password = document.getElementById("unlockPassword")?.value;
  if (!password) {
    document.getElementById("unlockError").textContent = "Password required";
    document.getElementById("unlockError").style.display = "block";
    return;
  }
  try {
    const res = await fetch("/verify-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      unlockedCategories.add(category.toLowerCase());
      document.querySelector(".popup")?.remove();
      selectCategory(category);
    } else {
      document.getElementById("unlockError").textContent = data.error || "Invalid password";
      document.getElementById("unlockError").style.display = "block";
    }
  } catch (error) {
    console.error("Unlock error:", error);
    document.getElementById("unlockError").textContent = "Unlock failed";
    document.getElementById("unlockError").style.display = "block";
  }
};

// Update like/dislike counts in navbar and add click handlers
async function updateUserStats() {
  const likeCount = document.getElementById("likeCount");
  const dislikeCount = document.getElementById("dislikeCount");
  const likeCountFull = document.getElementById("likeCountFull");
  const dislikeCountFull = document.getElementById("dislikeCountFull");
  if (!user) return;
  if (likeCount) {
    likeCount.innerText = `Likes: ${user.likedVideos?.length || 0}`;
    likeCount.style.cursor = "pointer";
    likeCount.onclick = () => showLikedDislikedVideos("liked");
  }
  if (dislikeCount) {
    dislikeCount.innerText = `Dislikes: ${user.dislikedVideos?.length || 0}`;
    dislikeCount.style.cursor = "pointer";
    dislikeCount.onclick = () => showLikedDislikedVideos("disliked");
  }
  if (likeCountFull) {
    likeCountFull.innerText = `Likes: ${user.likedVideos?.length || 0}`;
    likeCountFull.style.cursor = "pointer";
    likeCountFull.onclick = () => showLikedDislikedVideos("liked");
  }
  if (dislikeCountFull) {
    dislikeCountFull.innerText = `Dislikes: ${
      user.dislikedVideos?.length || 0
    }`;
    dislikeCountFull.style.cursor = "pointer";
    dislikeCountFull.onclick = () => showLikedDislikedVideos("disliked");
  }
}

// Show liked or disliked videos in profile section
function showLikedDislikedVideos(type) {
  showSection("profileScreen");
  const profileScreen = document.getElementById("profileScreen");
  if (!profileScreen) return;

  // Hide profile header and content
  const header = profileScreen.querySelector("header");
  if (header) header.classList.add("hidden");
  const profileContent = profileScreen.querySelector(".profile-content");
  if (profileContent) profileContent.classList.add("hidden");

  // Create or update liked/disliked list container
  let listContainer = profileScreen.querySelector(".liked-disliked-container");
  if (!listContainer) {
    listContainer = document.createElement("div");
    listContainer.className = "liked-disliked-container";
    profileScreen.appendChild(listContainer);
  }
  listContainer.innerHTML = `
    <div class="liked-disliked-header">
      <button class="back-btn" onclick="hideLikedDislikedVideos()">←</button>
      <h3>${type === "liked" ? "Liked" : "Disliked"} Reels</h3>
    </div>
    <div class="liked-disliked-content">
      <ul id="likedDislikedList"></ul>
    </div>
  `;

  const list = listContainer.querySelector("#likedDislikedList");
  const videos = type === "liked" ? user.likedVideos : user.dislikedVideos;
  if (!videos || videos.length === 0) {
    list.innerHTML = "<li>No videos found.</li>";
    return;
  }
  videos.forEach((url, index) => {
    const li = document.createElement("li");
    li.className = "liked-disliked-item";
    li.style.animationDelay = `${index * 0.1}s`; // Staggered animation
    const icon = url.endsWith(".mp4") ? "🎥" : "📷";
    li.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <img src="${
          url.endsWith(".mp4") ? "/thumbnail-placeholder.png" : url
        }" alt="Thumbnail" style="width: 40px; height: 40px; object-fit: cover; border-radius: 5px;">
        ${icon} ${url.split("/").pop()}
      </div>
    `;
    li.onclick = () => {
      loadInReels(url);
      hideLikedDislikedVideos();
      showSection("main");
    };
    list.appendChild(li);
  });
}

// Hide liked/disliked videos and restore profile content
window.hideLikedDislikedVideos = () => {
  const profileScreen = document.getElementById("profileScreen");
  if (!profileScreen) return;
  const listContainer = profileScreen.querySelector(
    ".liked-disliked-container"
  );
  if (listContainer) listContainer.remove();
  const header = profileScreen.querySelector("header");
  if (header) header.classList.remove("hidden");
  const profileContent = profileScreen.querySelector(".profile-content");
  if (profileContent) profileContent.classList.remove("hidden");
  loadProfileScreen();
};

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

// Show play/pause/seek overlay
function showOverlay(reel, type) {
  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.style.fontSize = "3em"; // Slightly smaller and professional size
  overlay.style.transition = "opacity 0.5s ease"; // Smoother fade
  overlay.innerText =
    type === "play"
      ? "▶️"
      : type === "pause"
      ? "⏸️"
      : type === "seek-forward"
      ? "⏩ +5"
      : "⏪ -5";
  reel.appendChild(overlay);
  setTimeout(() => {
    overlay.style.opacity = "0";
  }, 500); // Shorter display time for professionalism
  setTimeout(() => {
    overlay.remove();
  }, 1000);
}

// Initialize speech recognition for login form
function initializeSpeechRecognition() {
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

  // Initialize speech recognition only if login section is visible
  const loginSection = document.getElementById("login");
  if (loginSection && !loginSection.classList.contains("hidden")) {
    initializeSpeechRecognition();
  }

  const searchBar = document.getElementById("searchBar");
  if (searchBar) {
    searchBar.addEventListener("input", async (e) => {
      const query = e.target.value.trim();
      const queryLower = query.toLowerCase();
      // Remove highlights first
      document
        .querySelectorAll("#categoriesList li, #hamburgerCategoriesList li")
        .forEach((li) => {
          li.classList.remove("highlight");
        });
      if (!query) {
        // Reset to default if query empty
        videoList = [];
        currentIndex = 0;
        if (container) container.innerHTML = "";
        await loadMoreReels();
        return;
      }
      // Highlight matching categories (case insensitive)
      document
        .querySelectorAll("#categoriesList li, #hamburgerCategoriesList li")
        .forEach((li) => {
          if (li.innerText.toLowerCase().includes(queryLower)) {
            li.classList.add("highlight");
          }
        });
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

  // Dark mode toggle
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
  if (imagesBtn) imagesBtn.onclick = () => toggleMediaList("image");
  if (videosBtn) videosBtn.onclick = () => toggleMediaList("video");
  if (imagesBtnFull)
    imagesBtnFull.onclick = () => toggleMediaList("image", true);
  if (videosBtnFull)
    videosBtnFull.onclick = () => toggleMediaList("video", true);
  if (imagesBtnMobile)
    imagesBtnMobile.onclick = () => toggleMediaList("image", false, true);
  if (videosBtnMobile)
    videosBtnMobile.onclick = () => toggleMediaList("video", false, true);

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
    let lastLeftClick = 0;
    let lastRightClick = 0;
    window.addEventListener("keydown", (e) => {
      const activeElement = document.activeElement;
      const isCommentInput =
        activeElement && activeElement.id.startsWith("commentInput-");
      if (isCommentInput) return; // Skip keydown handling for space bar in comment input
      const now = Date.now();
      if (e.key === "ArrowDown") {
        loadMoreReels("next");
      } else if (e.key === "ArrowUp") {
        loadMoreReels("prev");
      } else if (e.key === "ArrowLeft") {
        if (now - lastLeftClick < 300) {
          e.preventDefault();
          const video = container.querySelector("video");
          if (video) {
            video.currentTime = Math.max(0, video.currentTime - 5);
            showOverlay(container.querySelector(".reel"), "seek-backward");
            const progress = document.getElementById(
              `progress-${currentIndex}`
            );
            if (progress) {
              const percent = (video.currentTime / video.duration) * 100;
              progress.style.width = `${percent}%`;
            }
          }
          lastLeftClick = 0;
        } else {
          lastLeftClick = now;
        }
      } else if (e.key === "ArrowRight") {
        if (now - lastRightClick < 300) {
          e.preventDefault();
          const video = container.querySelector("video");
          if (video) {
            video.currentTime = Math.min(video.duration, video.currentTime + 5);
            showOverlay(container.querySelector(".reel"), "seek-forward");
            const progress = document.getElementById(
              `progress-${currentIndex}`
            );
            if (progress) {
              const percent = (video.currentTime / video.duration) * 100;
              progress.style.width = `${percent}%`;
            }
          }
          lastRightClick = 0;
        } else {
          lastRightClick = now;
        }
      } else if (e.key === " ") {
        e.preventDefault();
        const video = container.querySelector("video");
        if (video) {
          if (video.paused) {
            video.play();
            showOverlay(container.querySelector(".reel"), "play");
          } else {
            video.pause();
            showOverlay(container.querySelector(".reel"), "pause");
          }
        }
      }
    });
  }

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

  // Client-side validation for name, password (server will also validate)
  const name = formData.get("name");
  if (name && !/^[a-zA-Z\s]+$/.test(name.trim())) {
    registerErrorEl.textContent = "Name must contain only characters (letters and spaces)";
    removeSpinner();
    return;
  }
  const password = formData.get("password");
  if (password && password.length < 6) {
    registerErrorEl.textContent = "Password must be at least 6 characters";
    removeSpinner();
    return;
  }
  if (password && !/[a-zA-Z]/.test(password)) {
    registerErrorEl.textContent = "Password must contain at least one letter";
    removeSpinner();
    return;
  }
  if (password && !/[\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    registerErrorEl.textContent = "Password must contain at least one digit or special character";
    removeSpinner();
    return;
  }

  try {
    console.log("Registering with phone:", phone);
    const res = await fetch("/register", {
      method: "POST",
      body: formData,
    });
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

  // Client-side validation for name, password
  const name = formData.get("name");
  if (name && !/^[a-zA-Z\s]+$/.test(name.trim())) {
    editErrorEl.textContent = "Name must contain only characters (letters and spaces)";
    removeSpinner();
    return;
  }
  const password = formData.get("password");
  if (password && password.length < 6) {
    editErrorEl.textContent = "Password must be at least 6 characters";
    removeSpinner();
    return;
  }
  if (password && !/[a-zA-Z]/.test(password)) {
    editErrorEl.textContent = "Password must contain at least one letter";
    removeSpinner();
    return;
  }
  if (password && !/[\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    editErrorEl.textContent = "Password must contain at least one digit or special character";
    removeSpinner();
    return;
  }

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
    // Reload categories if age changed
    await loadCategories();
  } catch (error) {
    console.error("Error editing profile:", error.message);
    editErrorEl.textContent = error.message || "Profile update failed";
  } finally {
    removeSpinner();
  }
}

// Shuffle function to randomize array without mutating original
function shuffle(array) {
  const shuffled = [...array];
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
    await loadMoreReels();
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
        cats.map(c => c.name).join(", ") || "None"
      }`;
    if (categoriesList) {
      categoriesList.innerHTML = "";
      cats.forEach((catObj) => {
        const li = document.createElement("li");
        const catName = catObj.name.charAt(0).toUpperCase() + catObj.name.slice(1);
        li.innerText = catName;
        const isRestricted = catObj.isRestricted && !unlockedCategories.has(catObj.name.toLowerCase());
        if (isRestricted) {
          li.innerHTML += " 🔒"; // Lock icon
          li.style.opacity = "0.6";
          li.style.cursor = "pointer";
          li.title = "Age restricted. Enter password to unlock.";
          li.onclick = () => promptPasswordForCategory(catObj.name);
        } else {
          li.onclick = () => selectCategory(catObj.name);
        }
        categoriesList.appendChild(li);
      });
    }
    if (hamburgerCategoriesList) {
      hamburgerCategoriesList.innerHTML = "";
      cats.forEach((catObj) => {
        const li = document.createElement("li");
        const catName = catObj.name.charAt(0).toUpperCase() + catObj.name.slice(1);
        li.innerText = catName;
        const isRestricted = catObj.isRestricted && !unlockedCategories.has(catObj.name.toLowerCase());
        if (isRestricted) {
          li.innerHTML += " 🔒"; // Lock icon
          li.style.opacity = "0.6";
          li.style.cursor = "pointer";
          li.title = "Age restricted. Enter password to unlock.";
          li.onclick = () => {
            promptPasswordForCategory(catObj.name);
            document.getElementById("categoryMenu").classList.add("hidden");
          };
        } else {
          li.onclick = () => {
            selectCategory(catObj.name);
            document.getElementById("categoryMenu").classList.add("hidden");
          };
        }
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
    videoList = shuffle(videoList);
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
      // Filter non-restricted or unlocked
      const availableCats = cats.filter(catObj => 
        !catObj.isRestricted || unlockedCategories.has(catObj.name.toLowerCase())
      );
      if (availableCats.length === 0) {
        container.innerHTML = "<p>No accessible categories available.</p>";
        removeSpinner();
        return;
      }
      const randomCat = availableCats[Math.floor(Math.random() * availableCats.length)].name;
      const vidRes = await fetch(`/videos/${randomCat}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!vidRes.ok) throw new Error("Videos fetch failed");
      videoList = await vidRes.json();
      currentCategory = randomCat;
      await selectCategory(currentCategory);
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
    currentIndex = 0;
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
  const isVideo = url.endsWith(".mp4");
  const autoPlayIcon = autoPlay ? "⏭️" : "🔁";
  const autoPlayClass = autoPlay ? " autoplay-active" : "";

  reelDiv.innerHTML = `
    ${
      isVideo
        ? `<video playsinline${autoplayAttr}><source src="${url}" type="video/mp4"></video>`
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
      ${
        isVideo
          ? `<button id="mute-btn-${idx}" onclick="toggleMute(${idx})">🔊</button>
             <button id="autoplay-btn-${idx}" class="autoplay-btn${autoPlayClass}" onclick="toggleAutoPlay(${idx})">${autoPlayIcon}</button>`
          : ""
      }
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
      video.pause();
    }
    video.loop = !autoPlay;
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
      if (autoPlay) {
        loadMoreReels("next");
      }
    });

    const seekBar = reelDiv.querySelector(".seek-bar");
    if (seekBar) {
      seekBar.addEventListener("click", (e) => {
        const rect = seekBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const seekBarWidth = rect.width;
        const seekRatio = clickX / seekBarWidth;
        const newTime = seekRatio * video.duration;
        video.currentTime = newTime;
        const progress = document.getElementById(`progress-${idx}`);
        if (progress) {
          progress.style.width = `${seekRatio * 100}%`;
        }
      });
    }

    let clickTimer = null;
    reelDiv.addEventListener("click", (e) => {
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
      // Updated to handle enriched comment objects from backend
      commentsDiv.innerHTML = (data.comments || [])
        .map((c) => `<p>${c.name}: ${c.comment}</p>`)
        .join("");
      const hasComments = data.comments && data.comments.length > 0;
      commentsDiv.classList.toggle("hidden", !hasComments);
      if (toggleButton) {
        toggleButton.classList.toggle("hidden", !hasComments);
        // Set initial icon based on visibility
        toggleButton.innerText = commentsDiv.classList.contains("hidden") ? "💬" : "🙈";
      }
    }
    // Update button states based on user's interaction history
    updateInteractionButtonStates(video, index);
  } catch (error) {
    console.error("Error loading interaction:", error.message);
  }
}

function updateInteractionButtonStates(video, index) {
  const likeButton = document.getElementById(`like-btn-${index}`);
  const dislikeButton = document.getElementById(`dislike-btn-${index}`);

  if (likeButton) {
    const isLiked = user.likedVideos?.includes(video);
    likeButton.disabled = false; // Always clickable
    likeButton.style.opacity = isLiked ? "0.8" : "1";
    likeButton.title = isLiked ? "Unlike (Click to remove)" : "Like";
    if (isLiked) {
      likeButton.classList.add("active");
    } else {
      likeButton.classList.remove("active");
    }
  }

  if (dislikeButton) {
    const isDisliked = user.dislikedVideos?.includes(video);
    dislikeButton.disabled = false; // Always clickable
    dislikeButton.style.opacity = isDisliked ? "0.8" : "1";
    dislikeButton.title = isDisliked
      ? "Undislike (Click to remove)"
      : "Dislike";
    if (isDisliked) {
      dislikeButton.classList.add("active");
    } else {
      dislikeButton.classList.remove("active");
    }
  }
}

window.likeVideo = async (video, index) => {
  if (!user) {
    alert("Please log in to like videos.");
    showSection("login");
    return;
  }

  const isCurrentlyLiked = user.likedVideos?.includes(video);
  const action = isCurrentlyLiked ? "remove_like" : "add_like";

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
      body: JSON.stringify({ video, type: action }),
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || "Like toggle failed");
    }
    const data = await res.json();
    const likes = document.getElementById(`likes-${index}`);
    if (likes) likes.innerText = data.likes || 0;
    await loadUser();
    await updateUserStats();
    updateInteractionButtonStates(video, index);
  } catch (error) {
    console.error("Error toggling like:", error.message);
    alert(`Failed to toggle like: ${error.message}`);
  }
};

window.dislikeVideo = async (video, index) => {
  if (!user) {
    alert("Please log in to dislike videos.");
    showSection("login");
    return;
  }

  const isCurrentlyDisliked = user.dislikedVideos?.includes(video);
  const action = isCurrentlyDisliked ? "remove_dislike" : "add_dislike";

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
      body: JSON.stringify({ video, type: action }),
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || "Dislike toggle failed");
    }
    const data = await res.json();
    const dislikes = document.getElementById(`dislikes-${index}`);
    if (dislikes) dislikes.innerText = data.dislikes || 0;
    await loadUser();
    await updateUserStats();
    updateInteractionButtonStates(video, index);
  } catch (error) {
    console.error("Error toggling dislike:", error.message);
    alert(`Failed to toggle dislike: ${error.message}`);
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
      // Updated to handle enriched comment objects from backend
      commentsDiv.innerHTML = (data.comments || [])
        .map((c) => `<p>${c.name}: ${c.comment}</p>`)
        .join("");
      const hasComments = data.comments && data.comments.length > 0;
      commentsDiv.classList.toggle("hidden", !hasComments);
      if (toggleButton) {
        toggleButton.classList.toggle("hidden", !hasComments);
        // Set icon based on visibility after update
        toggleButton.innerText = commentsDiv.classList.contains("hidden") ? "💬" : "🙈";
      }
      commentInput.value = "";
      // Scroll to comments if shown
      if (!commentsDiv.classList.contains("hidden")) {
        commentsDiv.scrollIntoView({ behavior: "smooth" });
      }
    }
  } catch (error) {
    console.error("Error adding comment:", error.message);
    alert(`Failed to add comment: ${error.message}`);
  }
};

window.toggleComments = async (index) => {
  const commentsDiv = document.getElementById(`comments-${index}`);
  const toggleButton = document.getElementById(`toggle-comment-${index}`);
  if (commentsDiv && toggleButton) {
    const isHidden = commentsDiv.classList.contains("hidden");
    commentsDiv.classList.toggle("hidden");
    toggleButton.innerText = commentsDiv.classList.contains("hidden")
      ? "💬"
      : "🙈";
    if (isHidden) {
      // Was hidden, now showing: reload fresh data
      await loadInteraction(videoList[currentIndex], index);
      // Scroll to comments
      commentsDiv.scrollIntoView({ behavior: "smooth" });
    }
    // No need to reload when hiding, just toggle visibility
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

window.toggleAutoPlay = (index) => {
  autoPlay = !autoPlay;
  const button = document.getElementById(`autoplay-btn-${index}`);
  if (button) {
    button.innerText = autoPlay ? "⏭️" : "🔁";
    button.classList.toggle("autoplay-active", autoPlay);
  }
  const video = document.querySelector(".reel video");
  if (video) {
    video.loop = !autoPlay;
    if (autoPlay && video.currentTime >= video.duration) {
      loadMoreReels("next");
    }
  }
};

window.showEditProfile = () => {
  const editProfile = document.getElementById("editProfile");
  if (editProfile) editProfile.classList.remove("hidden");
};

window.hideEditProfile = () => {
  const editProfile = document.getElementById("editProfile");
  if (editProfile) editProfile.classList.add("hidden");
  loadUser();
};

window.confirmLogout = () => {
  const popup = document.createElement("div");
  popup.className = "popup";
  popup.innerHTML = `
    <div class="otp-animation">
      <h3>Confirm Logout</h3>
      <p>Are you sure you want to logout?</p>
      <div class="otp-buttons">
        <button onclick="logout(); this.closest('.popup').remove()">Yes</button>
        <button onclick="this.closest('.popup').remove()">No</button>
      </div>
    </div>
  `;
  document.body.appendChild(popup);
};

window.logout = () => {
  localStorage.removeItem("token");
  user = null;
  unlockedCategories.clear(); // Reset unlocks
  showSection("welcome");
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

window.toggleMediaList = (type, full = false, mobile = false) => {
  let list;
  if (mobile) {
    list = document.getElementById("mediaListMobile");
  } else if (full) {
    list = document.getElementById("mediaListFull");
  } else {
    list = document.getElementById("mediaList");
  }
  if (!list) return;
  if (list.classList.contains("hidden")) {
    showMedia(type, full, mobile);
  } else {
    list.classList.add("hidden");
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
        <div style="display: flex; align-items: center; gap: 10px; position: relative;">
          <img src="${
            type === "video" ? "/thumbnail-placeholder.png" : path
          }" alt="Thumbnail" style="width: 40px; height: 40px; object-fit: cover; border-radius: 5px;">
          ${icon} ${path.split("/").pop()}
          <button class="delete-btn" onclick="confirmDelete('${path.replace(
            /'/g,
            "\\'"
          )}')">×</button>
        </div>
      `;
      li.onclick = (e) => {
        if (e.target.classList.contains("delete-btn")) return;
        loadInReels(path);
        list.classList.add("hidden");
        if (full) showSection("main");
      };
      list.appendChild(li);
    });
}

window.confirmDelete = (path) => {
  const popup = document.createElement("div");
  popup.className = "popup";
  popup.innerHTML = `
    <div class="otp-animation">
      <h3>Confirm Delete</h3>
      <p>Are you sure you want to delete this media?</p>
      <div class="otp-buttons">
        <button onclick="deleteMedia('${path.replace(
          /'/g,
          "\\'"
        )}'); this.closest('.popup').remove()">OK</button>
        <button onclick="this.closest('.popup').remove()">Cancel</button>
      </div>
    </div>
  `;
  document.body.appendChild(popup);
};

window.deleteMedia = async (path) => {
  const token = localStorage.getItem("token");
  if (!token) return;
  try {
    const res = await fetch("/delete-media", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ path }),
    });
    if (!res.ok) throw new Error("Delete failed");
    await loadUser();
    const successPopup = document.createElement("div");
    successPopup.className = "popup";
    successPopup.innerHTML = `
      <div class="otp-animation">
        <h3>Success</h3>
        <p>Media deleted successfully!</p>
        <button onclick="this.closest('.popup').remove()">OK</button>
      </div>
    `;
    document.body.appendChild(successPopup);
    setTimeout(() => successPopup.remove(), 3000);
  } catch (error) {
    console.error("Error deleting media:", error.message);
    const errorPopup = document.createElement("div");
    errorPopup.className = "popup";
    errorPopup.innerHTML = `
      <div class="otp-animation">
        <h3>Error</h3>
        <p>Failed to delete media: ${error.message}</p>
        <button onclick="this.closest('.popup').remove()">OK</button>
      </div>
    `;
    document.body.appendChild(errorPopup);
    setTimeout(() => errorPopup.remove(), 3000);
  }
};

function loadInReels(path) {
  if (!container) return;
  container.innerHTML = "";
  const reelDiv = document.createElement("div");
  reelDiv.classList.add("reel", "hidden");

  const idx = currentIndex;
  const isVideo = path.endsWith(".mp4");
  const autoPlayIcon = autoPlay ? "⏭️" : "🔁";
  const autoPlayClass = autoPlay ? " autoplay-active" : "";
  if (isVideo) {
    reelDiv.innerHTML = `
      <video autoplay playsinline>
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
        <button id="autoplay-btn-${idx}" class="autoplay-btn${autoPlayClass}" onclick="toggleAutoPlay(${idx})">${autoPlayIcon}</button>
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
      <img src="${path}" alt="reel image">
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
    video.loop = !autoPlay;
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
      if (autoPlay) {
        loadMoreReels("next");
      }
    });

    const seekBar = reelDiv.querySelector(".seek-bar");
    if (seekBar) {
      seekBar.addEventListener("click", (e) => {
        const rect = seekBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const seekBarWidth = rect.width;
        const seekRatio = clickX / seekBarWidth;
        const newTime = seekRatio * video.duration;
        video.currentTime = newTime;
        const progress = document.getElementById(`progress-${idx}`);
        if (progress) {
          progress.style.width = `${seekRatio * 100}%`;
        }
      });
    }

    let clickTimer = null;
    reelDiv.addEventListener("click", (e) => {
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
        likeVideo(path, idx);
      }
    });
  }
}

