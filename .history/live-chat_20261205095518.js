import { auth, db, ADMIN_EMAIL } from "./firebase-config.js";
import { onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { ref, push, set, onValue, update } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

(function () {
  "use strict";
  if (window.__fsChatInitialized) return;
  window.__fsChatInitialized = true;

  let launcher = document.getElementById("fs-chat-launcher");
  let panel = document.getElementById("fs-chat-panel");

  if (!launcher) {
    launcher = document.createElement("button");
    launcher.id = "fs-chat-launcher";
    launcher.type = "button";
    launcher.innerHTML = '<span class="fs-chat-dot"></span><span>Chat with us</span>';
    document.body.append(launcher);
  }

  if (!panel) {
    panel = document.createElement("section");
    panel.id = "fs-chat-panel";
    panel.innerHTML =
      '<div class="fs-chat-head">' +
        '<div><strong>FedEx Support</strong><small>Send us a message</small></div>' +
        '<button id="fs-chat-close" type="button">×</button>' +
      '</div>' +
      '<div id="fs-chat-messages" aria-live="polite">' +
        '<div class="fs-chat-msg fs-admin">Hi! How can we help you today?</div>' +
      '</div>' +
      '<div class="fs-chat-note" id="fs-chat-status">Connecting to support…</div>' +
      '<form id="fs-chat-form">' +
        '<textarea id="fs-chat-input" rows="1" maxlength="1500" placeholder="Type your message…" required></textarea>' +
        '<button id="fs-chat-send" type="submit">Send</button>' +
      '</form>';
    document.body.append(panel);
  }

  const messagesEl = panel.querySelector("#fs-chat-messages");
  const form = panel.querySelector("#fs-chat-form");
  const input = panel.querySelector("#fs-chat-input");
  const send = panel.querySelector("#fs-chat-send");
  const status = panel.querySelector("#fs-chat-status");

  let currentUser = null;
  let chatId = null;
  let unsubMessages = null;
  let busy = false;

  document.addEventListener("click", (e) => {
    if (e.target.closest("#fs-chat-launcher")) {
      panel.classList.toggle("fs-open");
      if (panel.classList.contains("fs-open")) input.focus();
      return;
    }
    if (e.target.closest("#fs-chat-close")) {
      panel.classList.remove("fs-open");
    }
  });

  function safeTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return isNaN(d) ? "" : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function watchMessages() {
    if (!chatId) return;
    if (unsubMessages) unsubMessages();
    const msgsRef = ref(db, `liveChats/${chatId}/messages`);
    unsubMessages = onValue(msgsRef, (snapshot) => {
      messagesEl.innerHTML = "";
      const data = snapshot.val();
      if (data) {
        Object.keys(data).forEach((key) => {
          const msg = data[key];
          const bubble = document.createElement("div");
          bubble.className = "fs-chat-msg " + (msg.senderRole === "admin" ? "fs-admin" : "fs-user");
          const body = document.createElement("span");
          body.textContent = String(msg.text || "");
          bubble.append(body);
          const time = document.createElement("span");
          time.className = "fs-chat-time";
          time.textContent = safeTime(msg.createdAt);
          bubble.append(time);
          messagesEl.append(bubble);
        });
      }
      if (!data) {
        const empty = document.createElement("div");
        empty.className = "fs-chat-msg fs-admin";
        empty.textContent = "Hi! Send us a message and our team will reply here.";
        messagesEl.append(empty);
      }
      messagesEl.scrollTop = messagesEl.scrollHeight;
      status.textContent = "Connected · Replies appear here";
    }, (err) => {
      console.error("Firebase read error:", err);
      status.textContent = "Database error: Please check Firebase Rules.";
    });
  }

  async function setup(user) {
    currentUser = user;
    if (!user) return;
    if (user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      launcher.style.display = "none";
      panel.remove();
      return;
    }
    chatId = user.uid;
    watchMessages();
    status.textContent = "Send a message to start a conversation.";
  }

  onAuthStateChanged(auth, async (user) => {
    if (user) { await setup(user); return; }
    try {
      const result = await signInAnonymously(auth);
      await setup(result.user);
    } catch (err) {
      console.error("Auth error:", err);
      if (err.code === 'auth/admin-restricted-operation') {
        status.textContent = "Chat Error: Enable 'Anonymous' login in Firebase Console.";
      } else {
        status.textContent = "Chat is unavailable right now. (Auth Failed)";
      }
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || !currentUser || !chatId || busy) return;
    busy = true; send.disabled = true;
    try {
      const msgRef = push(ref(db, `liveChats/${chatId}/messages`));
      await set(msgRef, { text, senderUid: currentUser.uid, senderRole: "user", createdAt: Date.now() });
      await update(ref(db, `liveChats/${chatId}`), { ownerUid: currentUser.uid, lastMessage: text, updatedAt: Date.now() });
      input.value = "";
    } catch (err) {
      console.error(err);
      status.textContent = "Message couldn't send: " + err.message;
    } finally {
      busy = false; send.disabled = false; input.focus();
    }
  });
})();