const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const rooms = {};

// Каталог фильмов: можно указывать прямые ссылки (.mp4 / .webm) или ссылки из интернета
const MOVIES = [
  {
    id: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    type: 'video',
    title: 'Большой кролик (Комедия)',
    genre: 'comedy',
    genreLabel: 'Комедия',
    origin: 'foreign',
    year: '2008',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg'
  },
  {
    id: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    type: 'video',
    title: 'Синтел — Фэнтези история',
    genre: 'anime',
    genreLabel: 'Фэнтези',
    origin: 'foreign',
    year: '2010',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/Sintel.jpg'
  },
  {
    id: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    type: 'video',
    title: 'Слёзы стали — Фантастика / Триллер',
    genre: 'horror',
    genreLabel: 'Ужасы / Триллер',
    origin: 'foreign',
    year: '2012',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/TearsOfSteel.jpg'
  },
  {
    id: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    type: 'video',
    title: 'Огни — Короткий метр',
    genre: 'romance',
    genreLabel: 'Романтика / Драма',
    origin: 'foreign',
    year: '2013',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg'
  },
  {
    id: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    type: 'video',
    title: 'Побег — Приключение',
    genre: 'comedy',
    genreLabel: 'Комедия',
    origin: 'ru',
    year: '2016',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerEscapes.jpg'
  },
  {
    id: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    type: 'video',
    title: 'Вечер вдвоём — Лёгкая история',
    genre: 'romance',
    genreLabel: 'Романтика',
    origin: 'ru',
    year: '2018',
    poster: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerFun.jpg'
  }
];

const DEFAULT_MOVIE = MOVIES[0];

const HTML_PAGE = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Sakura Cinema 🌸 Кино для двоих</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <script src="/socket.io/socket.io.js"></script>
  <style>
    :root {
      --bg: #fff5f8;
      --bg-grad: linear-gradient(180deg, #ffeef4 0%, #fff8fa 100%);
      --card: #ffffff;
      --sec: #ffe3ec;
      --accent: #ff6b9d;
      --accent-dark: #e0487b;
      --accent-soft: #ffc2d6;
      --txt: #4a2532;
      --hint: #9e6b7c;
      --border: #ffd1e0;
      --shadow: 0 4px 14px rgba(255, 107, 157, 0.14);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-tap-highlight-color: transparent;
    }

    body {
      background: var(--bg-grad);
      color: var(--txt);
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: hidden;
      position: relative;
    }

    .petals {
      position: fixed;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 0;
    }
    .petal {
      position: absolute;
      top: -10%;
      font-size: 14px;
      opacity: 0.45;
      animation: fall linear infinite;
    }
    @keyframes fall {
      0% { transform: translateY(-10vh) rotate(0deg); }
      100% { transform: translateY(110vh) rotate(360deg); }
    }

    .header {
      position: relative;
      z-index: 2;
      padding: 8px 12px;
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(8px);
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 800;
      font-size: 14px;
      color: var(--accent-dark);
    }
    .room-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .badge {
      background: var(--sec);
      color: var(--accent-dark);
      padding: 4px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
    }
    .btn-invite {
      background: linear-gradient(135deg, #ff7aa8, #ff528e);
      color: #fff;
      border: none;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(255, 82, 142, 0.3);
    }

    .player-wrap {
      position: relative;
      z-index: 2;
      width: 100%;
      aspect-ratio: 16 / 9;
      max-height: 29vh;
      background: #241017;
      flex-shrink: 0;
      border-bottom: 2px solid var(--border);
    }
    video, iframe {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
    }

    .now-bar {
      position: relative;
      z-index: 2;
      padding: 7px 12px;
      background: rgba(255, 255, 255, 0.9);
      display: flex;
      flex-direction: column;
      gap: 6px;
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
    }
    .now-title {
      font-size: 12px;
      font-weight: 700;
      color: var(--txt);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .custom-url-row {
      display: flex;
      gap: 6px;
    }
    input {
      flex: 1;
      padding: 7px 11px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: #fff;
      color: var(--txt);
      font-size: 12px;
      outline: none;
    }
    input::placeholder { color: #c497a6; }
    input:focus { border-color: var(--accent); }

    .btn-pink {
      padding: 7px 12px;
      border-radius: 12px;
      border: none;
      background: var(--accent);
      color: #fff;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn-pink:active { background: var(--accent-dark); }

    .tabs {
      position: relative;
      z-index: 2;
      display: flex;
      background: #fff;
      padding: 4px 10px 0;
      gap: 8px;
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
    }
    .tab {
      flex: 1;
      padding: 8px;
      text-align: center;
      font-size: 13px;
      font-weight: 700;
      color: var(--hint);
      cursor: pointer;
      border-bottom: 3px solid transparent;
    }
    .tab.active {
      color: var(--accent-dark);
      border-bottom-color: var(--accent);
    }

    .content {
      position: relative;
      z-index: 2;
      flex: 1;
      overflow-y: auto;
      padding: 10px 12px;
    }

    .filters {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-bottom: 10px;
    }
    .chips-row {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 2px;
      scrollbar-width: none;
    }
    .chips-row::-webkit-scrollbar { display: none; }

    .chip {
      padding: 5px 11px;
      border-radius: 999px;
      background: #fff;
      border: 1px solid var(--border);
      color: var(--hint);
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }
    .chip.active {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
      box-shadow: 0 2px 6px rgba(255, 107, 157, 0.25);
    }

    .catalog {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 9px;
      padding-bottom: 12px;
    }
    .movie-card {
      background: var(--card);
      border-radius: 14px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      cursor: pointer;
      border: 1.5px solid var(--border);
      box-shadow: var(--shadow);
    }
    .movie-card.selected {
      border-color: var(--accent-dark);
      box-shadow: 0 0 0 2px var(--accent-soft);
    }
    .poster-box {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: #ffdce7;
    }
    .movie-poster {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .tag-origin {
      position: absolute;
      top: 5px;
      left: 5px;
      background: rgba(255, 255, 255, 0.92);
      color: var(--accent-dark);
      font-size: 9px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 999px;
    }
    .movie-info {
      padding: 7px 9px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .movie-title {
      font-size: 12px;
      font-weight: 700;
      line-height: 1.25;
      color: var(--txt);
    }
    .movie-meta {
      font-size: 10px;
      color: var(--hint);
      font-weight: 600;
    }

    .chat-wrap {
      display: none;
      flex-direction: column;
      height: 100%;
    }
    .chat-wrap.active { display: flex; }
    .chat-msgs {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding-bottom: 8px;
    }
    .msg {
      background: #fff;
      border: 1px solid var(--border);
      padding: 7px 11px;
      border-radius: 14px 14px 14px 4px;
      font-size: 13px;
      max-width: 82%;
      word-wrap: break-word;
    }
    .msg.mine {
      align-self: flex-end;
      background: var(--sec);
      border-radius: 14px 14px 4px 14px;
    }
    .msg b {
      color: var(--accent-dark);
      font-size: 11px;
      display: block;
      margin-bottom: 2px;
    }
    .msg.sys {
      align-self: center;
      background: rgba(255, 227, 236, 0.7);
      border: none;
      color: var(--accent-dark);
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      max-width: 95%;
      text-align: center;
    }
    .reactions-bar {
      display: flex;
      gap: 6px;
      padding: 4px 0 6px;
      justify-content: center;
    }
    .react-btn {
      background: #fff;
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 14px;
      cursor: pointer;
    }
    .chat-bar {
      display: flex;
      gap: 6px;
      padding-top: 4px;
    }
  </style>
</head>
<body>
  <div class="petals" id="petals"></div>

  <div class="header">
    <div class="brand">🌸 Sakura Cinema</div>
    <div class="room-actions">
      <span class="badge" id="usersCount">💕 1</span>
      <button class="btn-invite" id="inviteBtn">Позвать девушку 💌</button>
    </div>
  </div>

  <div class="player-wrap" id="playerWrap"></div>

  <div class="now-bar">
    <div class="now-title" id="nowPlaying">🌸 Сейчас играет: загрузка...</div>
    <div class="custom-url-row">
      <input id="videoInput" type="text" placeholder="Любая ссылка на видео (.mp4, .webm или embed)..." />
      <button class="btn-pink" id="loadBtn">Включить ▶</button>
    </div>
  </div>

  <div class="tabs">
    <div class="tab active" id="tabCatalog">🎬 Фильмы</div>
    <div class="tab" id="tabChat">💬 Чат для двоих</div>
  </div>

  <div class="content">
    <div id="catalogSection">
      <div class="filters">
        <input id="searchInput" type="text" placeholder="🔍 Поиск фильма по названию..." />

        <div class="chips-row" id="originChips">
          <div class="chip active" data-origin="all">🌸 Все страны</div>
          <div class="chip" data-origin="ru">🇷🇺 Российские</div>
          <div class="chip" data-origin="foreign">🌍 Зарубежные</div>
        </div>

        <div class="chips-row" id="genreChips">
          <div class="chip active" data-genre="all">✨ Все жанры</div>
          <div class="chip" data-genre="comedy">😂 Комедии</div>
          <div class="chip" data-genre="horror">👻 Ужасы</div>
          <div class="chip" data-genre="romance">💖 Романтика</div>
          <div class="chip" data-genre="anime">⛩️ Фэнтези / Аниме</div>
        </div>
      </div>

      <div class="catalog" id="catalog"></div>
    </div>

    <div class="chat-wrap" id="chatWrap">
      <div class="chat-msgs" id="chat"></div>
      <div class="reactions-bar">
        <button class="react-btn" data-emoji="❤️">❤️</button>
        <button class="react-btn" data-emoji="🌸">🌸</button>
        <button class="react-btn" data-emoji="😂">😂</button>
        <button class="react-btn" data-emoji="😱">😱</button>
        <button class="react-btn" data-emoji="🥺">🥺</button>
      </div>
      <div class="chat-bar">
        <input id="msgInput" type="text" placeholder="Написать милое сообщение..." />
        <button class="btn-pink" id="sendBtn">💌</button>
      </div>
    </div>
  </div>

  <script>
    const petalsBox = document.getElementById('petals');
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('div');
      p.className = 'petal';
      p.textContent = '🌸';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = (8 + Math.random() * 10) + 's';
      p.style.animationDelay = (-Math.random() * 10) + 's';
      petalsBox.appendChild(p);
    }

    const MOVIES = ${JSON.stringify(MOVIES)};
    const DEFAULT_MOVIE = ${JSON.stringify(DEFAULT_MOVIE)};

    const tg = window.Telegram.WebApp;
    tg.expand();
    if (tg.setHeaderColor) tg.setHeaderColor('#ffeef4');
    if (tg.setBackgroundColor) tg.setBackgroundColor('#fff5f8');

    const BOT_USERNAME = tg.initDataUnsafe?.receiver?.username || 'YourCinemaBot';
    const socket = io();
    const chat = document.getElementById('chat');
    const catalogEl = document.getElementById('catalog');
    const nowPlayingEl = document.getElementById('nowPlaying');
    const playerWrap = document.getElementById('playerWrap');

    const tgUser = tg.initDataUnsafe?.user;
    const user = {
      id: tgUser?.id || Math.floor(Math.random() * 100000),
      name: tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : 'Зритель'
    };

    const roomId =
      tg.initDataUnsafe?.start_param ||
      new URLSearchParams(location.search).get('room') ||
      'love_' + Math.random().toString(36).slice(2, 8);

    let currentUrl = DEFAULT_MOVIE.id;
    let selectedGenre = 'all';
    let selectedOrigin = 'all';
    let searchQuery = '';
    let remoteSync = false;
    let activeVideoEl = null;

    function isDirectVideo(url) {
      return /\.(mp4|webm|ogg|mov)(\?|#|$)/i.test(url);
    }

    function normalizeExternalUrl(raw) {
      const url = raw.trim();
      if (!/^https?:\/\//i.test(url)) return null;
      const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/);
      if (ytMatch) {
        return { url: 'https://www.youtube.com/embed/' + ytMatch[1] + '?playsinline=1', type: 'iframe' };
      }
      if (isDirectVideo(url)) {
        return { url, type: 'video' };
      }
      return { url, type: 'iframe' };
    }

    function mountPlayer({ url, type, isPlaying, currentTime }) {
      playerWrap.innerHTML = '';
      activeVideoEl = null;

      if (type === 'video') {
        const video = document.createElement('video');
        video.controls = true;
        video.playsInline = true;
        video.src = url;
        activeVideoEl = video;
        playerWrap.appendChild(video);

        remoteSync = true;
        video.addEventListener('loadedmetadata', () => {
          if (typeof currentTime === 'number' && currentTime > 0) {
            video.currentTime = currentTime;
          }
          if (isPlaying) {
            video.play().catch(() => {});
          }
          setTimeout(() => { remoteSync = false; }, 350);
        });

        ['play', 'pause', 'seeked'].forEach((ev) => {
          video.addEventListener(ev, () => {
            if (remoteSync) return;
            const action = ev === 'play' ? 'play' : ev === 'pause' ? 'pause' : (video.paused ? 'pause' : 'play');
            socket.emit('player_action', {
              roomId,
              action,
              currentTime: video.currentTime,
              isPlaying: !video.paused
            });
          });
        });
      } else {
        const iframe = document.createElement('iframe');
        iframe.src = url;
        iframe.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
        iframe.allowFullscreen = true;
        playerWrap.appendChild(iframe);
      }
    }

    const tabCatalog = document.getElementById('tabCatalog');
    const tabChat = document.getElementById('tabChat');
    const catalogSection = document.getElementById('catalogSection');
    const chatWrap = document.getElementById('chatWrap');

    tabCatalog.onclick = () => {
      tabCatalog.classList.add('active');
      tabChat.classList.remove('active');
      catalogSection.style.display = 'block';
      chatWrap.classList.remove('active');
    };

    tabChat.onclick = () => {
      tabChat.classList.add('active');
      tabCatalog.classList.remove('active');
      catalogSection.style.display = 'none';
      chatWrap.classList.add('active');
      chat.scrollTop = chat.scrollHeight;
    };

    document.querySelectorAll('#originChips .chip').forEach((chip) => {
      chip.onclick = () => {
        document.querySelectorAll('#originChips .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        selectedOrigin = chip.dataset.origin;
        renderCatalog();
      };
    });

    document.querySelectorAll('#genreChips .chip').forEach((chip) => {
      chip.onclick = () => {
        document.querySelectorAll('#genreChips .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        selectedGenre = chip.dataset.genre;
        renderCatalog();
      };
    });

    document.getElementById('searchInput').oninput = (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderCatalog();
    };

    function launchMovie(url, title, type) {
      currentUrl = url;
      updateNowPlaying(title);
      renderCatalog();
      socket.emit('change_video', { roomId, videoUrl: url, title, mediaType: type || (isDirectVideo(url) ? 'video' : 'iframe') });
    }

    function updateNowPlaying(title) {
      nowPlayingEl.textContent = '🌸 Сейчас: ' + (title || 'Фильм');
    }

    function renderCatalog() {
      catalogEl.innerHTML = '';
      const filtered = MOVIES.filter((m) => {
        const matchGenre = selectedGenre === 'all' || m.genre === selectedGenre;
        const matchOrigin = selectedOrigin === 'all' || m.origin === selectedOrigin;
        const matchSearch = !searchQuery || m.title.toLowerCase().includes(searchQuery);
        return matchGenre && matchOrigin && matchSearch;
      });

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.style.gridColumn = '1 / -1';
        empty.style.textAlign = 'center';
        empty.style.color = 'var(--hint)';
        empty.style.padding = '20px';
        empty.style.fontSize = '13px';
        empty.textContent = 'Ничего не найдено 🌸 Вставьте любую ссылку в поле выше';
        catalogEl.appendChild(empty);
        return;
      }

      filtered.forEach((m) => {
        const card = document.createElement('div');
        card.className = 'movie-card' + (m.id === currentUrl ? ' selected' : '');
        card.onclick = () => launchMovie(m.id, m.title, m.type);

        const posterBox = document.createElement('div');
        posterBox.className = 'poster-box';

        const img = document.createElement('img');
        img.className = 'movie-poster';
        img.src = m.poster;
        img.alt = m.title;

        const originTag = document.createElement('span');
        originTag.className = 'tag-origin';
        originTag.textContent = m.origin === 'ru' ? '🇷🇺 РФ' : '🌍 Зарубеж.';

        posterBox.append(img, originTag);

        const info = document.createElement('div');
        info.className = 'movie-info';

        const title = document.createElement('div');
        title.className = 'movie-title';
        title.textContent = m.title;

        const meta = document.createElement('div');
        meta.className = 'movie-meta';
        meta.textContent = m.genreLabel + ' • ' + m.year;

        info.append(title, meta);
        card.append(posterBox, info);
        catalogEl.appendChild(card);
      });
    }

    renderCatalog();
    socket.emit('join_room', { roomId, user });

    socket.on('sync_state', ({ videoUrl, title, mediaType, isPlaying, currentTime }) => {
      currentUrl = videoUrl;
      updateNowPlaying(title);
      renderCatalog();
      mountPlayer({ url: videoUrl, type: mediaType, isPlaying, currentTime });
    });

    socket.on('video_changed', ({ videoUrl, title, mediaType }) => {
      currentUrl = videoUrl;
      updateNowPlaying(title);
      renderCatalog();
      mountPlayer({ url: videoUrl, type: mediaType, isPlaying: true, currentTime: 0 });
      addSys('🌸 Запущено: ' + (title || videoUrl));
    });

    socket.on('player_sync', ({ action, currentTime, isPlaying }) => {
      if (!activeVideoEl) return;
      remoteSync = true;
      if (Math.abs(activeVideoEl.currentTime - currentTime) > 1.5) {
        activeVideoEl.currentTime = currentTime;
      }
      if (action === 'play' || isPlaying) activeVideoEl.play().catch(() => {});
      else if (action === 'pause') activeVideoEl.pause();
      setTimeout(() => { remoteSync = false; }, 350);
    });

    document.getElementById('loadBtn').onclick = () => {
      const raw = document.getElementById('videoInput').value;
      const parsed = normalizeExternalUrl(raw);
      if (!parsed) {
        addSys('🌸 Введите корректную ссылку http(s)://');
        return;
      }
      launchMovie(parsed.url, 'Видео по ссылке', parsed.type);
      document.getElementById('videoInput').value = '';
    };

    document.getElementById('inviteBtn').onclick = () => {
      const link = 'https://t.me/' + BOT_USERNAME + '?startapp=' + roomId;
      const share = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent('🌸 Пойдём смотреть кино вдвоём!');
      tg.openTelegramLink(share);
    };

    socket.on('users_update', (users) => {
      document.getElementById('usersCount').textContent = '💕 ' + users.length;
    });

    socket.on('chat_message', (m) => {
      if (m.system) return addSys(m.text);
      const div = document.createElement('div');
      div.className = 'msg' + (m.userId === user.id ? ' mine' : '');
      const b = document.createElement('b');
      b.textContent = m.user;
      div.append(b, m.text);
      chat.appendChild(div);
      chat.scrollTop = chat.scrollHeight;
    });

    function addSys(text) {
      const div = document.createElement('div');
      div.className = 'msg sys';
      div.textContent = text;
      chat.appendChild(div);
      chat.scrollTop = chat.scrollHeight;
    }

    function sendMsg(customText) {
      const inp = document.getElementById('msgInput');
      const text = customText || inp.value;
      if (!text.trim()) return;
      socket.emit('send_message', { roomId, text });
      if (!customText) inp.value = '';
    }

    document.getElementById('sendBtn').onclick = () => sendMsg();
    document.getElementById('msgInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendMsg();
    });

    document.querySelectorAll('.react-btn').forEach((btn) => {
      btn.onclick = () => sendMsg(btn.dataset.emoji);
    });
  </script>
</body>
</html>`;

app.get('/', (_, res) => res.type('html').send(HTML_PAGE));

io.on('connection', (socket) => {
  socket.on('join_room', ({ roomId, user }) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.user = user || { id: socket.id, name: 'Зритель' };

    if (!rooms[roomId]) {
      rooms[roomId] = {
        videoUrl: DEFAULT_MOVIE.id,
        title: DEFAULT_MOVIE.title,
        mediaType: DEFAULT_MOVIE.type,
        isPlaying: false,
        currentTime: 0,
        lastUpdate: Date.now(),
        users: {}
      };
    }

    const r = rooms[roomId];
    r.users[socket.id] = socket.user;
    const actualTime = r.isPlaying ? r.currentTime + (Date.now() - r.lastUpdate) / 1000 : r.currentTime;

    socket.emit('sync_state', {
      videoUrl: r.videoUrl,
      title: r.title,
      mediaType: r.mediaType,
      isPlaying: r.isPlaying,
      currentTime: actualTime
    });
    io.to(roomId).emit('users_update', Object.values(r.users));
    io.to(roomId).emit('chat_message', { system: true, text: `🌸 ${socket.user.name} присоединился(ась)` });
  });

  socket.on('change_video', ({ roomId, videoUrl, title, mediaType }) => {
    const r = rooms[roomId];
    if (!r || !videoUrl) return;
    r.videoUrl = videoUrl;
    r.title = title || 'Видео';
    r.mediaType = mediaType || 'video';
    r.currentTime = 0;
    r.isPlaying = true;
    r.lastUpdate = Date.now();
    io.to(roomId).emit('video_changed', {
      videoUrl: r.videoUrl,
      title: r.title,
      mediaType: r.mediaType
    });
  });

  socket.on('player_action', ({ roomId, action, currentTime, isPlaying }) => {
    const r = rooms[roomId];
    if (!r) return;
    r.currentTime = currentTime;
    r.lastUpdate = Date.now();
    if (typeof isPlaying === 'boolean') r.isPlaying = isPlaying;
    socket.to(roomId).emit('player_sync', { action, currentTime, isPlaying: r.isPlaying });
  });

  socket.on('send_message', ({ roomId, text }) => {
    if (!rooms[roomId] || !text.trim()) return;
    io.to(roomId).emit('chat_message', {
      userId: socket.user.id,
      user: socket.user.name,
      text: text.trim()
    });
  });

  socket.on('disconnect', () => {
    const { roomId, user } = socket;
    const r = rooms[roomId];
    if (!r) return;
    delete r.users[socket.id];
    io.to(roomId).emit('users_update', Object.values(r.users));
    if (user) io.to(roomId).emit('chat_message', { system: true, text: `🌸 ${user.name} вышел(ла)` });
    if (Object.keys(r.users).length === 0) delete rooms[roomId];
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Sakura Cinema running on :' + PORT));
