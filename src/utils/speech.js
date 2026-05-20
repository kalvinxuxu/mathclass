function pickChineseVoice(voices) {
  const preferred = voices.find((voice) => /zh|cmn|Chinese/i.test(voice.lang || voice.name));
  if (preferred) {
    return preferred;
  }

  return voices[0] || null;
}

export function isSpeechSupported() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

async function fetchServerNarrationPackage(lessonId) {
  const response = await fetch(`/api/tts/lesson?id=${encodeURIComponent(lessonId)}`);
  if (!response.ok) {
    throw new Error(`TTS package request failed with ${response.status}`);
  }

  return response.json();
}

function createBrowserNarrationPlayer(callbacks) {
  const {
    onLineStart,
    onLineEnd,
    onFinish,
    onError,
    onStatusChange,
  } = callbacks;

  let activeLines = [];
  let currentIndex = 0;
  let currentUtterance = null;
  let cancelled = false;
  let paused = false;
  let selectedVoice = null;

  function updateStatus(status) {
    onStatusChange?.(status, "browser");
  }

  function getVoice() {
    if (!isSpeechSupported()) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!selectedVoice) {
      selectedVoice = pickChineseVoice(voices);
    }
    return selectedVoice || pickChineseVoice(voices);
  }

  function speakIndex(index) {
    if (!isSpeechSupported() || cancelled || index >= activeLines.length) {
      updateStatus(cancelled ? "idle" : "finished");
      onFinish?.();
      return;
    }

    const line = activeLines[index];
    const utterance = new SpeechSynthesisUtterance(line.text);
    currentUtterance = utterance;
    utterance.lang = "zh-CN";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    const voice = getVoice();
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => {
      currentIndex = index;
      updateStatus("speaking");
      onLineStart?.(line, index);
    };

    utterance.onend = () => {
      onLineEnd?.(line, index);
      if (cancelled) {
        updateStatus("idle");
        return;
      }
      if (paused) {
        updateStatus("paused");
        return;
      }
      speakIndex(index + 1);
    };

    utterance.onerror = (event) => {
      currentUtterance = null;
      updateStatus("error");
      onError?.(event);
    };

    window.speechSynthesis.speak(utterance);
  }

  function play(lines, startIndex = 0) {
    if (!isSpeechSupported()) {
      updateStatus("unavailable");
      onError?.(new Error("Speech synthesis is not supported in this browser."));
      return false;
    }

    if (!Array.isArray(lines) || lines.length === 0) {
      updateStatus("idle");
      return false;
    }

    cancel();
    activeLines = lines.slice();
    currentIndex = Math.min(Math.max(startIndex, 0), activeLines.length - 1);
    cancelled = false;
    paused = false;
    updateStatus("speaking");
    speakIndex(currentIndex);
    return true;
  }

  function pause() {
    if (!isSpeechSupported()) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      paused = true;
      updateStatus("paused");
    }
  }

  function resume() {
    if (!isSpeechSupported()) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      paused = false;
      updateStatus("speaking");
    }
  }

  function cancel() {
    if (isSpeechSupported()) {
      window.speechSynthesis.cancel();
    }
    cancelled = true;
    paused = false;
    currentUtterance = null;
    updateStatus("idle");
  }

  return {
    backend: "browser",
    supported: isSpeechSupported(),
    play,
    pause,
    resume,
    cancel,
    replay(lines) {
      return play(lines, 0);
    },
    destroy() {
      cancel();
    },
    get isSpeaking() {
      return Boolean(currentUtterance) && !paused && !cancelled;
    },
    get currentIndex() {
      return currentIndex;
    },
  };
}

function createServerNarrationPlayer(callbacks, fallbackPlayer) {
  const {
    onLineStart,
    onLineEnd,
    onFinish,
    onError,
    onStatusChange,
  } = callbacks;

  let activeLines = [];
  let currentIndex = 0;
  let currentAudio = null;
  let cancelled = false;
  let paused = false;
  let lessonId = "";
  let packageLoaded = false;
  let backend = "server";

  function updateStatus(status) {
    onStatusChange?.(status, backend);
  }

  function cleanupAudio() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.src = "";
      currentAudio = null;
    }
  }

  function playLine(index) {
    if (cancelled || index >= activeLines.length) {
      updateStatus(cancelled ? "idle" : "finished");
      onFinish?.();
      return;
    }

    const line = activeLines[index];
    const audio = new Audio(line.url);
    currentAudio = audio;

    audio.onplay = () => {
      currentIndex = index;
      updateStatus("speaking");
      onLineStart?.(line, index);
    };

    audio.onended = () => {
      onLineEnd?.(line, index);
      if (cancelled) {
        updateStatus("idle");
        return;
      }
      if (paused) {
        updateStatus("paused");
        return;
      }
      playLine(index + 1);
    };

    audio.onerror = (event) => {
      cleanupAudio();
      if (fallbackPlayer) {
        backend = "browser";
        updateStatus("idle");
        void fallbackPlayer.play(activeLines, currentIndex);
        return;
      }
      updateStatus("error");
      onError?.(event);
    };

    audio.play().catch((error) => {
      cleanupAudio();
      if (fallbackPlayer) {
        backend = "browser";
        updateStatus("idle");
        void fallbackPlayer.play(activeLines, currentIndex);
        return;
      }
      updateStatus("error");
      onError?.(error);
    });
  }

  async function prepare(lines, nextLessonId, startIndex = 0) {
    if (!Array.isArray(lines) || lines.length === 0) {
      updateStatus("idle");
      return false;
    }

    lessonId = nextLessonId;
    activeLines = lines.slice();
    currentIndex = Math.min(Math.max(startIndex, 0), activeLines.length - 1);
    cancelled = false;
    paused = false;
    packageLoaded = false;

    updateStatus("buffering");

    const payload = await fetchServerNarrationPackage(lessonId);
    if (!payload?.lines?.length) {
      throw new Error("Server narration package is empty.");
    }

    activeLines = payload.lines;
    packageLoaded = true;
    backend = "server";
    return true;
  }

  async function play(lines, nextLessonId, startIndex = 0) {
    try {
      const ready = await prepare(lines, nextLessonId, startIndex);
      if (!ready) {
        return false;
      }
      cancel(false);
      cancelled = false;
      paused = false;
      updateStatus("speaking");
      playLine(currentIndex);
      return true;
    } catch (error) {
      cleanupAudio();
      backend = "browser";
      if (fallbackPlayer) {
        updateStatus("idle");
        return fallbackPlayer.play(activeLines, currentIndex);
      }
      updateStatus("unavailable");
      onError?.(error);
      return false;
    }
  }

  function pause() {
    if (currentAudio && !currentAudio.paused) {
      currentAudio.pause();
      paused = true;
      updateStatus("paused");
    }
  }

  function resume() {
    if (currentAudio && currentAudio.paused) {
      currentAudio.play().catch((error) => {
        updateStatus("error");
        onError?.(error);
      });
      paused = false;
      updateStatus("speaking");
    }
  }

  function cancel(emitStatus = true) {
    cancelled = true;
    paused = false;
    cleanupAudio();
    if (emitStatus) {
      updateStatus("idle");
    }
  }

  return {
    get backend() {
      return backend;
    },
    supported: typeof window !== "undefined" && typeof Audio !== "undefined",
    play,
    pause,
    resume,
    cancel,
    replay(lines, nextLessonId) {
      return play(lines, nextLessonId, 0);
    },
    destroy() {
      cancel();
    },
    get isSpeaking() {
      return Boolean(currentAudio) && !paused && !cancelled;
    },
    get currentIndex() {
      return currentIndex;
    },
    get packageLoaded() {
      return packageLoaded;
    },
  };
}

function replayFrom(lines, startIndex = 0, lessonId = "") {
  if (backend === "server") {
    return play(lines, lessonId, startIndex);
  }
  return play(lines, startIndex);
}

export function createNarrationPlayer(callbacks = {}) {
  const browserFallback = createBrowserNarrationPlayer(callbacks);

  if (typeof window !== "undefined" && typeof Audio !== "undefined") {
    const serverPlayer = createServerNarrationPlayer(callbacks, browserFallback);
    return {
      get backend() {
        return serverPlayer.backend;
      },
      supported: serverPlayer.supported || browserFallback.supported,
      play(lines, lessonId, startIndex = 0) {
        if (serverPlayer.backend === "browser") {
          return browserFallback.play(lines, startIndex);
        }
        return serverPlayer.play(lines, lessonId, startIndex);
      },
      pause() {
        if (serverPlayer.backend === "browser") {
          browserFallback.pause();
          return;
        }
        serverPlayer.pause();
      },
      resume() {
        if (serverPlayer.backend === "browser") {
          browserFallback.resume();
          return;
        }
        serverPlayer.resume();
      },
      cancel() {
        serverPlayer.cancel();
        browserFallback.cancel();
      },
      replay(lines, lessonId) {
        if (serverPlayer.backend === "browser") {
          return browserFallback.replay(lines);
        }
        return serverPlayer.replay(lines, lessonId);
      },
      replayFrom(lines, startIndex = 0, lessonId = "") {
        if (serverPlayer.backend === "browser") {
          return browserFallback.play(lines, startIndex);
        }
        return serverPlayer.play(lines, lessonId, startIndex);
      },
      seek(lines, lessonId, index) {
        this.cancel();
        return this.replayFrom(lines, index, lessonId);
      },
      destroy() {
        serverPlayer.destroy();
        browserFallback.destroy();
      },
      get isSpeaking() {
        return serverPlayer.isSpeaking || browserFallback.isSpeaking;
      },
      get currentIndex() {
        return serverPlayer.backend === "browser"
          ? browserFallback.currentIndex
          : serverPlayer.currentIndex;
      },
    };
  }

  return browserFallback;
}
