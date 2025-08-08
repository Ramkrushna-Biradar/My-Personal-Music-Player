// === DOM Elements ===
const audio = document.getElementById('audio');
const playPauseBtn = document.getElementById('play-pause');
const songTitleEl = document.getElementById('song-title');
const artistNameEl = document.getElementById('artist-name');
const albumArtEl = document.getElementById('album-art');
const currentTimeEl = document.getElementById('current-time');
const totalDurationEl = document.getElementById('total-duration');
const seekBar = document.getElementById('seek-bar');
const volumeBar = document.getElementById('volume-bar');
const playlistEl = document.getElementById('playlist');
const searchBar = document.getElementById('search-bar');

// === Data ===
let songs = [];
let currentIndex = 0;
let isPlaying = false;
let recentlyPlayed = [];
let favorites = [];

try {
  favorites = JSON.parse(localStorage.getItem('favorites')) || [];
  favorites = favorites.filter(f => f && f.title && f.artist); // remove null/invalid
} catch {
  favorites = [];
}

// === Load Songs from JSON ===
fetch('songs.json')
  .then(res => res.json())
  .then(data => {
    songs = data || [];
    if (songs.length > 0) {
      loadSong(currentIndex);
      renderPlaylist();
    } else {
      console.error("songs.json is empty.");
    }
  })
  .catch(err => {
    console.error("Failed to load songs.json:", err);
  });

// === Load & Play Song ===
function loadSong(index) {
  const song = songs[index];
  if (!song) return;

  audio.src = song.filePath;
  songTitleEl.textContent = song.title;
  artistNameEl.textContent = song.artist;
  albumArtEl.src = song.albumImage;

  audio.load();
  audio.onloadedmetadata = () => {
    totalDurationEl.textContent = formatTime(audio.duration);
  };

  addToRecentlyPlayed(song);
}

// === Playback Controls ===
function togglePlayPause() {
  if (!audio.src) return;

  if (isPlaying) {
    audio.pause();
    playPauseBtn.textContent = 'Play';
  } else {
    audio.play().then(() => {
      playPauseBtn.textContent = 'Pause';
    }).catch(err => {
      alert("Error playing audio: " + err.message);
    });
  }

  isPlaying = !isPlaying;
}

function prevSong() {
  currentIndex = (currentIndex - 1 + songs.length) % songs.length;
  loadSong(currentIndex);
  if (isPlaying) audio.play();
}

function nextSong() {
  currentIndex = (currentIndex + 1) % songs.length;
  loadSong(currentIndex);
  if (isPlaying) audio.play();
}

// === Time & Seek ===
audio.ontimeupdate = () => {
  if (!isNaN(audio.duration)) {
    seekBar.value = (audio.currentTime / audio.duration) * 100;
    currentTimeEl.textContent = formatTime(audio.currentTime);
  }
};

seekBar.addEventListener('input', () => {
  if (!isNaN(audio.duration)) {
    audio.currentTime = (seekBar.value / 100) * audio.duration;
  }
});

volumeBar.addEventListener('input', () => {
  audio.volume = volumeBar.value;
});

// === Format Time ===
function formatTime(time) {
  const minutes = Math.floor(time / 60) || 0;
  const seconds = Math.floor(time % 60) || 0;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// === Playlist, Favorites, Recently Played ===
function renderPlaylist(filteredSongs = songs) {
  playlistEl.innerHTML = '';
  filteredSongs.forEach((song, index) => {
    if (!song || !song.title || !song.artist) return;

    const div = document.createElement('div');
    div.textContent = `${song.title} - ${song.artist}`;
    div.classList.add('playlist-item');

    const isFav = favorites.some(f => f && f.title === song.title && f.artist === song.artist);
    if (isFav) div.classList.add('favorite');

    div.onclick = () => {
      currentIndex = songs.findIndex(s => s.title === song.title && s.artist === song.artist);
      loadSong(currentIndex);
      togglePlayPause();
    };
    playlistEl.appendChild(div);
  });
}

function toggleFavorite() {
  const song = songs[currentIndex];
  if (!song) return;

  const exists = favorites.find(fav => fav && fav.title === song.title && fav.artist === song.artist);
  if (exists) {
    favorites = favorites.filter(fav => !(fav && fav.title === song.title && fav.artist === song.artist));
    alert("Removed from favorites.");
  } else {
    favorites.push(song);
    alert("Added to favorites!");
  }

  localStorage.setItem('favorites', JSON.stringify(favorites));
  renderPlaylist();
}

function showFavorites() {
  const validFavorites = favorites.filter(f => f && f.title && f.artist);
  if (validFavorites.length === 0) {
    alert("No favorite songs yet.");
    return;
  }
  renderPlaylist(validFavorites);
}

function addToRecentlyPlayed(song) {
  if (!song) return;
  recentlyPlayed = recentlyPlayed.filter(s => !(s.title === song.title && s.artist === song.artist));
  recentlyPlayed.unshift(song);
  if (recentlyPlayed.length > 10) recentlyPlayed.pop();
}

function showRecentlyPlayed() {
  if (recentlyPlayed.length === 0) {
    alert("No recently played songs.");
    return;
  }
  renderPlaylist(recentlyPlayed);
}

// === Voice Search ===
function startVoiceSearch() {
  if (!('webkitSpeechRecognition' in window)) {
    alert("Voice search not supported in this browser.");
    return;
  }

  const recognition = new webkitSpeechRecognition();
  recognition.lang = 'en-US';
  recognition.start();

  recognition.onresult = function (event) {
    const transcript = event.results[0][0].transcript.toLowerCase();
    searchBar.value = transcript;
    searchBar.dispatchEvent(new Event('input'));
  };
}

// === Search ===
searchBar.addEventListener('input', () => {
  const keyword = searchBar.value.toLowerCase();
  const filtered = songs.filter(song =>
    song.title.toLowerCase().includes(keyword) ||
    song.artist.toLowerCase().includes(keyword)
  );
  renderPlaylist(filtered);
});
albumArtEl.onerror = () => {
  albumArtEl.src = "images/default.jpeg"; // Add a default image
};


// === Expose for HTML buttons ===
window.togglePlayPause = togglePlayPause;
window.prevSong = prevSong;
window.nextSong = nextSong;
window.toggleFavorite = toggleFavorite;
window.showFavorites = showFavorites;
window.showRecentlyPlayed = showRecentlyPlayed;
window.startVoiceSearch = startVoiceSearch;
