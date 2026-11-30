"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const WISPR_AUTO_SUBMIT_MS = 1000;

export function useVoiceInput(onTranscript: (text: string) => void) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [text, setText] = useState("");
  const [isReadyToSpeak, setIsReadyToSpeak] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const clearDebounce = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const submitText = useCallback(
    (override?: string) => {
      clearDebounce();
      const value = (override ?? text).trim();
      if (!value) {
        onTranscript("");
        return;
      }
      onTranscript(value);
      if (override === undefined) {
        setText("");
      }
      setIsReadyToSpeak(false);
    },
    [clearDebounce, onTranscript, text]
  );

  const handleTextChange = useCallback(
    (nextVal: string) => {
      setText(nextVal);
      clearDebounce();

      // Auto-submit when Wispr Flow finishes inserting a phrase while dictation mode is armed
      if (isReadyToSpeak && nextVal.trim().length > 0) {
        debounceTimerRef.current = setTimeout(() => {
          onTranscript(nextVal.trim());
          setText("");
          setIsReadyToSpeak(false);
        }, WISPR_AUTO_SUBMIT_MS);
      }
    },
    [clearDebounce, isReadyToSpeak, onTranscript]
  );

  const toggleWisprMode = useCallback(() => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (isReadyToSpeak) {
      clearDebounce();
      setIsReadyToSpeak(false);
      setText("");
      inputRef.current?.blur();
      return;
    }

    setIsReadyToSpeak(true);
    inputRef.current?.focus();
  }, [clearDebounce, isListening, isReadyToSpeak]);

  const toggleBrowserMic = useCallback(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      toggleWisprMode();
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechCtor();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const result = event.results[0]?.[0]?.transcript ?? "";
      if (result.trim()) {
        onTranscript(result.trim());
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  }, [isListening, onTranscript, toggleWisprMode]);

  return {
    inputRef,
    text,
    setText: handleTextChange,
    isReadyToSpeak,
    isListening,
    speechSupported,
    toggleWisprMode,
    toggleBrowserMic,
    submitText,
  };
}
