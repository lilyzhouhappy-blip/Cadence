import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type GestureResponderEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon, type IconName } from '../components/Icon';
import { HostAvatar } from '../components/HostAvatar';
import { Waveform } from '../components/Waveform';
import { InteractionButton } from '../components/InteractionButton';
import { SheetModal } from '../components/SheetModal';
import { SpeedControl } from '../components/SpeedControl';
import { SleepTimer } from '../components/SleepTimer';
import { NoteInput } from '../components/NoteInput';
import { StatusCard } from '../components/StatusCard';
import { useApp } from '../store/AppContext';
import { fmtMinutes, useT, type TKey } from '../i18n';
import {
  askQuestion,
  clarify as aiClarify,
  deepDive as aiDeepDive,
  estimateSeconds,
  generateQuiz,
  isAIError,
  type AskTurn,
  type DeepDive,
} from '../services/ai';
import { aiErrorText } from '../services/aiErrors';
import { ensureDialogue, isGenerating } from '../services/courseGen';
import { speak, stopSpeaking } from '../services/speech';
import { submitReport, type ReportReason } from '../services/report';
import type { DialogueLine, NoteColor, QuizQuestion } from '../types';
import type { Nav } from '../navigation';

interface Props {
  courseId: string;
  startSection?: number;
  startLine?: number;
  autoplay?: boolean;
  /** Changes when the player is re-targeted (e.g. from the outline or a note). */
  ts?: number;
  nav: Nav;
}

const HOST_NAME = { A: 'Maya', B: 'Theo' } as const;

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

type Sheet = null | 'clarify' | 'deep' | 'ask' | 'speed' | 'sleep' | 'note' | 'more' | 'report';

export function PlayerScreen({ courseId, startSection, startLine, autoplay, ts, nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const app = useApp();
  const { updateSection, updateCourse, addNote, addBookmark, deleteBookmark, addListening, settings } = app;
  const course = app.courses.find((c) => c.id === courseId);

  const [sectionIndex, setSectionIndex] = useState(() =>
    Math.min(startSection ?? course?.currentSection ?? 0, Math.max(0, (course?.sections.length ?? 1) - 1)),
  );
  const section = course?.sections[sectionIndex];
  const lines: DialogueLine[] = useMemo(() => section?.dialogue ?? [], [section?.dialogue]);
  const lang = course?.prefs.language ?? 'en';
  const solo = course?.prefs.format === 'solo';

  const [lineIndex, setLineIndex] = useState(() => {
    const pos = startLine ?? section?.position ?? 0;
    return section?.completed && startLine === undefined ? 0 : pos;
  });
  const [playing, setPlaying] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [speed, setSpeedState] = useState(settings.defaultSpeed);
  const [subtitles, setSubtitles] = useState(settings.subtitles);
  const [sleepMode, setSleepMode] = useState(0); // minutes; -1 = end of section
  const [sleepRemaining, setSleepRemaining] = useState(0);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Transcript search
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  // Refs mirrored for the speech callback chain.
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const lineRef = useRef(lineIndex);
  const speedRef = useRef(speed);
  const sleepModeRef = useRef(sleepMode);
  sleepModeRef.current = sleepMode;
  const playingRef = useRef(false);
  const chainToken = useRef(0);
  const errorStreak = useRef(0);

  const haptic = useCallback(() => {
    if (settings.haptics && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  }, [settings.haptics]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((m) => (m === msg ? null : m)), 1800);
  }, []);

  // ---- Load / generate the current section's script --------------------
  const loadSection = useCallback(async () => {
    if (!course || !section) return;
    if (section.dialogue && section.dialogue.length > 0) return;
    setLoading(true);
    setLoadError(null);
    try {
      await ensureDialogue(course, sectionIndex, updateSection);
    } catch (e) {
      setLoadError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id, sectionIndex, section?.dialogue]);

  useEffect(() => {
    loadSection();
  }, [loadSection]);

  // Remember where we are.
  useEffect(() => {
    if (!course) return;
    updateCourse(course.id, (c) => ({ ...c, currentSection: sectionIndex }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionIndex]);

  // Prefetch the next section in the background once this one plays.
  useEffect(() => {
    if (!course || !playing) return;
    const next = course.sections[sectionIndex + 1];
    if (next && !next.dialogue && !isGenerating(course.id, sectionIndex + 1)) {
      ensureDialogue(course, sectionIndex + 1, updateSection).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, sectionIndex]);

  // ---- Playback chain ---------------------------------------------------
  const setLine = useCallback(
    (i: number) => {
      lineRef.current = i;
      setLineIndex(i);
      if (course) updateSection(course.id, sectionIndex, { position: i });
    },
    [course, sectionIndex, updateSection],
  );

  const stop = useCallback(() => {
    chainToken.current++;
    playingRef.current = false;
    stopSpeaking();
    setPlaying(false);
  }, []);

  const onSectionEnd = useCallback(() => {
    stop();
    if (!course) return;
    updateSection(course.id, sectionIndex, { completed: true, position: 0 });
    lineRef.current = 0;
    setLineIndex(0);
    if (sleepModeRef.current === -1) {
      setSleepMode(0);
    }
    setShowCompletion(true);
  }, [course, sectionIndex, stop, updateSection]);

  const speakFrom = useCallback(
    (i: number) => {
      const token = ++chainToken.current;
      const all = linesRef.current;
      if (i >= all.length) {
        onSectionEnd();
        return;
      }
      setLine(i);
      const line = all[i];
      const startedAt = Date.now();
      const advance = (ok: boolean) => {
        if (token !== chainToken.current || !playingRef.current) return;
        addListening(Math.min((Date.now() - startedAt) / 1000, 120));
        errorStreak.current = ok ? 0 : errorStreak.current + 1;
        if (errorStreak.current >= 3) {
          stop();
          flash(t('player.ttsError'));
          return;
        }
        speakFrom(i + 1);
      };
      speak({
        text: line.text,
        lang,
        speaker: line.speaker,
        rate: speedRef.current,
        onDone: () => advance(true),
        onError: () => advance(false),
      });
    },
    [addListening, flash, lang, onSectionEnd, setLine, stop, t],
  );

  const play = useCallback(() => {
    if (linesRef.current.length === 0) return;
    playingRef.current = true;
    setPlaying(true);
    errorStreak.current = 0;
    if (course) updateCourse(course.id, (c) => ({ ...c, lastPlayedAt: new Date().toISOString() }));
    speakFrom(Math.min(lineRef.current, linesRef.current.length - 1));
  }, [course, speakFrom, updateCourse]);

  const togglePlay = () => {
    haptic();
    if (playingRef.current) stop();
    else play();
  };

  const seek = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(linesRef.current.length - 1, i));
      if (playingRef.current) speakFrom(clamped);
      else setLine(clamped);
    },
    [setLine, speakFrom],
  );

  const setSpeed = (s: number) => {
    speedRef.current = s;
    setSpeedState(s);
    if (playingRef.current) speakFrom(lineRef.current);
  };

  // Stop speech when leaving the screen.
  useEffect(() => () => stopSpeaking(), []);

  // Stop when switching sections; reset line.
  const pendingLine = useRef<number | null>(null);
  const pendingAutoplay = useRef(false);
  const prevSection = useRef(sectionIndex);
  useEffect(() => {
    if (prevSection.current === sectionIndex) return;
    prevSection.current = sectionIndex;
    stop();
    const sec = course?.sections[sectionIndex];
    const pos = pendingLine.current ?? (sec?.completed ? 0 : sec?.position ?? 0);
    pendingLine.current = null;
    lineRef.current = pos;
    setLineIndex(pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionIndex]);

  // Autoplay (native only — browsers block speech without a gesture).
  const autoplayed = useRef(false);
  useEffect(() => {
    if (autoplay && !autoplayed.current && lines.length > 0 && Platform.OS !== 'web') {
      autoplayed.current = true;
      play();
    }
  }, [autoplay, lines.length, play]);

  // Re-target when opened again at a specific position.
  const lastTs = useRef(ts);
  useEffect(() => {
    if (ts === undefined || ts === lastTs.current) return;
    lastTs.current = ts;
    stop();
    const targetSection = startSection ?? sectionIndex;
    const targetLine = startLine ?? 0;
    pendingLine.current = targetLine;
    if (targetSection !== sectionIndex) {
      if (autoplay) pendingAutoplay.current = true;
      setSectionIndex(targetSection);
    } else {
      pendingLine.current = null;
      lineRef.current = targetLine;
      setLineIndex(targetLine);
      if (autoplay && linesRef.current.length > 0) setTimeout(play, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ts]);

  // Sleep timer countdown.
  useEffect(() => {
    if (!playing || sleepMode <= 0) return;
    const id = setInterval(() => {
      setSleepRemaining((r) => {
        if (r <= 1) {
          stop();
          setSleepMode(0);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [playing, sleepMode, stop]);

  // ---- Derived timeline ---------------------------------------------------
  const { starts, total } = useMemo(() => {
    const st: number[] = [];
    let acc = 0;
    for (const l of lines) {
      st.push(acc);
      acc += estimateSeconds(l.text, lang);
    }
    return { starts: st, total: acc };
  }, [lines, lang]);
  const currentTime = starts[lineIndex] ?? 0;
  const progress = total > 0 ? currentTime / total : 0;
  const complexMarkers = useMemo(
    () => lines.map((l, i) => (l.complex && total > 0 ? starts[i] / total : null)).filter((x): x is number => x !== null),
    [lines, starts, total],
  );

  const trackWidth = useRef(0);
  const seekToFraction = (frac: number) => {
    const target = Math.max(0, Math.min(1, frac)) * total;
    let idx = 0;
    for (let i = 0; i < starts.length; i++) if (starts[i] <= target) idx = i;
    seek(idx);
  };
  const onTrackPress = (e: GestureResponderEvent) => {
    if (trackWidth.current > 0) seekToFraction(e.nativeEvent.locationX / trackWidth.current);
  };

  // Mini player shown once the main card scrolls out of view.
  const [showMini, setShowMini] = useState(false);
  const cardBottom = useRef(0);

  // Auto-scroll transcript.
  const scrollRef = useRef<ScrollView>(null);
  const itemYs = useRef<number[]>([]);
  const transcriptY = useRef(0);
  useEffect(() => {
    if (!playing) return;
    const y = itemYs.current[lineIndex];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, transcriptY.current + y - 200), animated: true });
  }, [lineIndex, playing]);

  // ---- Bookmarks ------------------------------------------------------------
  const currentBookmark = app.bookmarks.find(
    (b) => b.courseId === courseId && b.sectionIndex === sectionIndex && b.lineIndex === lineIndex,
  );
  const toggleBookmark = () => {
    if (!course || !section) return;
    haptic();
    if (currentBookmark) {
      deleteBookmark(currentBookmark.id);
      flash(t('player.bookmarkRemoved'));
    } else {
      const text = lines[lineIndex]?.text ?? '';
      addBookmark({
        courseId,
        courseTitle: course.title,
        sectionIndex,
        lineIndex,
        label: text.length > 60 ? `${text.slice(0, 60)}…` : text,
      });
      flash(t('player.bookmarkAdded'));
    }
  };

  // ---- Clarify ---------------------------------------------------------------
  const [clarifyText, setClarifyText] = useState<string | null>(null);
  const [clarifyErr, setClarifyErr] = useState<unknown>(null);
  const [clarifyLine, setClarifyLine] = useState(0);
  const openClarify = async () => {
    if (!course || lines.length === 0) return;
    stop();
    // Use the nearest "complex" line at or before the current one, else the current line.
    let target = lineIndex;
    for (let i = lineIndex; i >= Math.max(0, lineIndex - 4); i--) {
      if (lines[i]?.complex) {
        target = i;
        break;
      }
    }
    setClarifyLine(target);
    setClarifyText(null);
    setClarifyErr(null);
    setSheet('clarify');
    try {
      setClarifyText(await aiClarify(course, lines, target));
    } catch (e) {
      setClarifyErr(e);
    }
  };

  // ---- Deep dive -------------------------------------------------------------
  const [dive, setDive] = useState<DeepDive | null>(null);
  const [diveErr, setDiveErr] = useState<unknown>(null);
  const openDeepDive = async () => {
    if (!course || lines.length === 0) return;
    stop();
    setDive(null);
    setDiveErr(null);
    setSheet('deep');
    try {
      setDive(await aiDeepDive(course, sectionIndex, lines, lineIndex));
    } catch (e) {
      setDiveErr(e);
    }
  };
  const insertDeepDive = () => {
    if (!course || !dive) return;
    const at = lineIndex + 1;
    const branchLines = dive.lines.map((l) => ({ ...l, branch: dive.title || t('player.deepDive') }));
    const nextLines = [...lines.slice(0, at), ...branchLines, ...lines.slice(at)];
    updateSection(course.id, sectionIndex, { dialogue: nextLines });
    linesRef.current = nextLines;
    setSheet(null);
    playingRef.current = true;
    setPlaying(true);
    speakFrom(at);
  };

  // ---- Ask -------------------------------------------------------------------
  const [askHistory, setAskHistory] = useState<AskTurn[]>([]);
  const [askInput, setAskInput] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askErr, setAskErr] = useState<unknown>(null);
  const askScroll = useRef<ScrollView>(null);
  const openAsk = () => {
    stop();
    setSheet('ask');
  };
  const sendAsk = async () => {
    const q = askInput.trim();
    if (!q || !course || askLoading) return;
    setAskInput('');
    setAskErr(null);
    const history = [...askHistory, { role: 'user' as const, content: q }];
    setAskHistory(history);
    setAskLoading(true);
    try {
      const a = await askQuestion(course, sectionIndex, lines, lineIndex, askHistory, q);
      setAskHistory([...history, { role: 'assistant', content: a }]);
    } catch (e) {
      setAskErr(e);
    } finally {
      setAskLoading(false);
      setTimeout(() => askScroll.current?.scrollToEnd({ animated: true }), 50);
    }
  };
  const readAloud = (text: string) => {
    stop();
    speak({ text, lang, speaker: 'A', rate: speedRef.current });
  };

  // ---- Notes -----------------------------------------------------------------
  const sectionNotes = app.notes.filter((n) => n.courseId === courseId && n.sectionIndex === sectionIndex);
  const saveNote = (text: string, color: NoteColor) => {
    if (!course) return;
    addNote({
      courseId,
      courseTitle: course.title,
      sectionIndex,
      lineIndex,
      quote: lines[lineIndex]?.text,
      text,
      color,
    });
    setSheet(null);
    flash(t('note.saved'));
  };

  // ---- Share / report / regenerate ------------------------------------------
  const share = () => {
    if (!course) return;
    setSheet(null);
    Share.share({ message: t('player.shareMessage', { title: course.title }) }).catch(() => {});
  };

  const [reportReason, setReportReason] = useState<ReportReason>('inaccurate');
  const [reportComment, setReportComment] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const sendReport = async () => {
    if (!course || !section) return;
    setReportSending(true);
    const from = Math.max(0, lineIndex - 2);
    const excerpt = lines
      .slice(from, lineIndex + 2)
      .map((l) => `${HOST_NAME[l.speaker]}: ${l.text}`)
      .join('\n');
    await submitReport({
      reason: reportReason,
      courseTitle: course.title,
      topic: course.topic,
      sectionTitle: section.title,
      excerpt,
      comment: reportComment.trim() || undefined,
    });
    setReportSending(false);
    setReportComment('');
    setSheet(null);
    flash(t('report.thanks'));
  };

  const regenerateSection = () => {
    if (!course) return;
    stop();
    setSheet(null);
    updateSection(course.id, sectionIndex, { dialogue: undefined, position: 0, completed: false, quiz: undefined });
    lineRef.current = 0;
    setLineIndex(0);
  };

  // ---- Completion + quiz ----------------------------------------------------
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [quizErr, setQuizErr] = useState<unknown>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  useEffect(() => {
    if (!showCompletion || !course || !section) return;
    setAnswers({});
    if (section.quiz && section.quiz.length > 0) {
      setQuiz(section.quiz);
      return;
    }
    let alive = true;
    setQuiz(null);
    setQuizErr(null);
    generateQuiz(course, sectionIndex)
      .then((q) => {
        if (!alive) return;
        setQuiz(q);
        updateSection(course.id, sectionIndex, { quiz: q });
      })
      .catch((e) => alive && setQuizErr(e));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCompletion, sectionIndex]);

  const answeredAll = quiz !== null && Object.keys(answers).length === quiz.length;
  const score = quiz ? quiz.filter((q, i) => answers[i] === q.correctIndex).length : 0;
  useEffect(() => {
    if (answeredAll && quiz && course) {
      const s = score / quiz.length;
      if (s > (section?.quizScore ?? -1)) updateSection(course.id, sectionIndex, { quizScore: s });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answeredAll]);

  const isLastSection = course ? sectionIndex === course.sections.length - 1 : true;
  const goNextSection = () => {
    setShowCompletion(false);
    if (!course) return;
    if (isLastSection) {
      nav.back();
      return;
    }
    setSectionIndex(sectionIndex + 1);
    pendingAutoplay.current = true;
  };

  // Start playing the next section once its script is ready.
  useEffect(() => {
    if (pendingAutoplay.current && lines.length > 0 && !playingRef.current) {
      pendingAutoplay.current = false;
      play();
    }
  }, [lines, play]);

  // Auto-advance countdown on the completion screen.
  const [countdown, setCountdown] = useState<number | null>(null);
  useEffect(() => {
    if (!showCompletion || isLastSection || !settings.autoplayNext) {
      setCountdown(null);
      return;
    }
    setCountdown(10);
  }, [showCompletion, isLastSection, settings.autoplayNext]);
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      goNextSection();
      return;
    }
    const id = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  // ---------------------------------------------------------------------------

  if (!course || !section) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        <StatusCard
          kind="error"
          title={t('player.notFound')}
          actionLabel={t('common.back')}
          onAction={nav.back}
          style={{ marginHorizontal: space.edge }}
        />
      </View>
    );
  }

  const trimmed = query.trim().toLowerCase();
  const visible = lines
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !trimmed || item.text.toLowerCase().includes(trimmed));

  const ready = lines.length > 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={nav.back} accessibilityLabel={t('common.back')}>
          <Icon name="chevronLeft" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {course.title}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              stop();
              nav.push({ name: 'outline', courseId });
            }}
            accessibilityLabel={t('outline.title')}
          >
            <Icon name="map" size={20} color={colors.ink} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setSheet('more')} accessibilityLabel={t('common.more')}>
            <Icon name="more" size={20} color={colors.ink} />
          </TouchableOpacity>
        </View>
      </View>

      {showMini && ready && (
        <View style={styles.miniBar}>
          <TouchableOpacity
            style={styles.miniPlay}
            onPress={togglePlay}
            accessibilityLabel={playing ? t('player.pause') : t('player.play')}
          >
            <Icon name={playing ? 'pause' : 'play'} size={16} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.miniText} numberOfLines={1}>
            <Text style={{ color: lines[lineIndex]?.speaker === 'B' ? colors.hostB : colors.hostA }}>
              {lines[lineIndex] ? HOST_NAME[lines[lineIndex].speaker] : ''}
            </Text>
            {lines[lineIndex] ? `  ${lines[lineIndex].text}` : ''}
          </Text>
          <Text style={styles.miniTime}>{fmtTime(currentTime)}</Text>
          <View style={[styles.miniProgress, { width: `${progress * 100}%` }]} />
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 180 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={64}
        onScroll={(e) => {
          const next = cardBottom.current > 0 && e.nativeEvent.contentOffset.y > cardBottom.current - 40;
          if (next !== showMini) setShowMini(next);
        }}
      >
        <Text style={[type.micro, styles.sectionInfo]}>
          {t('player.sectionOf', { n: sectionIndex + 1, total: course.sections.length })}
          {ready ? ` · ${fmtMinutes(t, total / 60)}` : ''}
        </Text>
        <Text style={[type.title2, styles.courseTitle]}>{section.title}</Text>

        {/* Player card */}
        <View
          style={styles.playerCard}
          onLayout={(e) => {
            cardBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height;
          }}
        >
          <View style={styles.hostArea}>
            <View style={[styles.hostWrap, playing && lines[lineIndex]?.speaker === 'A' && styles.hostSpeaking]}>
              <HostAvatar variant="A" size={56} />
              <Text style={styles.hostName}>Maya</Text>
            </View>
            <View style={styles.waveformArea}>
              <Waveform active={playing} color={colors.primary} height={32} />
            </View>
            {!solo && (
              <View style={[styles.hostWrap, playing && lines[lineIndex]?.speaker === 'B' && styles.hostSpeaking]}>
                <HostAvatar variant="B" size={56} />
                <Text style={styles.hostName}>Theo</Text>
              </View>
            )}
          </View>

          {subtitles && ready && lines[lineIndex] && (
            <View style={styles.subtitleBar}>
              <Text style={styles.subtitleText}>{lines[lineIndex].text}</Text>
            </View>
          )}

          {/* Timeline */}
          <View
            style={styles.timelineHit}
            onLayout={(e) => {
              trackWidth.current = e.nativeEvent.layout.width;
            }}
            onStartShouldSetResponder={() => ready}
            onMoveShouldSetResponder={() => ready}
            onResponderGrant={onTrackPress}
            onResponderMove={onTrackPress}
            accessibilityRole="adjustable"
            accessibilityLabel={t('player.timeline')}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => seek(lineIndex + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          >
            <View style={styles.timelineTrack} pointerEvents="none">
              <View style={[styles.timelineProgress, { width: `${progress * 100}%` }]} />
              {complexMarkers.map((m, i) => (
                <View key={i} style={[styles.complexMarker, { left: `${m * 100}%` }]} />
              ))}
              <View style={[styles.timelineThumb, { left: `${progress * 100}%` }]} />
            </View>
          </View>
          <View style={styles.timeRow}>
            <Text style={[type.micro, styles.time]}>{fmtTime(currentTime)}</Text>
            <Text style={[type.micro, styles.time]}>{fmtTime(total)}</Text>
          </View>

          {/* Main controls */}
          <View style={styles.controls}>
            <TouchableOpacity
              style={styles.controlBtn}
              onPress={() => setSectionIndex(Math.max(0, sectionIndex - 1))}
              disabled={sectionIndex === 0}
              accessibilityLabel={t('player.prevSection')}
            >
              <Icon name="skipPrev" size={20} color={sectionIndex === 0 ? colors.faint : colors.ink} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.controlBtn}
              onPress={() => seek(lineIndex - 1)}
              disabled={!ready}
              accessibilityLabel={t('player.prevLine')}
            >
              <Icon name="prevLine" size={22} color={colors.ink} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.playBtn, !ready && { opacity: 0.4 }]}
              onPress={togglePlay}
              disabled={!ready}
              accessibilityRole="button"
              accessibilityLabel={playing ? t('player.pause') : t('player.play')}
            >
              <Icon name={playing ? 'pause' : 'play'} size={26} color={colors.surface} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.controlBtn}
              onPress={() => seek(lineIndex + 1)}
              disabled={!ready}
              accessibilityLabel={t('player.nextLine')}
            >
              <Icon name="nextLine" size={22} color={colors.ink} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.controlBtn}
              onPress={() => setSectionIndex(Math.min(course.sections.length - 1, sectionIndex + 1))}
              disabled={isLastSection}
              accessibilityLabel={t('player.nextSection')}
            >
              <Icon name="skipNext" size={20} color={isLastSection ? colors.faint : colors.ink} />
            </TouchableOpacity>
          </View>

          {/* Secondary controls */}
          <View style={styles.secondaryControls}>
            <SmallBtn label={speed === 1 ? '1x' : `${speed}x`} onPress={() => setSheet('speed')} a11y={t('player.speed')} />
            <SmallBtn
              icon="clock"
              label={
                sleepMode > 0
                  ? fmtTime(sleepRemaining)
                  : sleepMode === -1
                    ? t('sleep.endShort')
                    : t('player.sleep')
              }
              active={sleepMode !== 0}
              onPress={() => setSheet('sleep')}
              a11y={t('player.sleepTimer')}
            />
            <SmallBtn icon="cc" label={t('player.subtitles')} active={subtitles} onPress={() => setSubtitles((v) => !v)} />
            <SmallBtn icon="edit" label={t('player.note')} onPress={() => setSheet('note')} disabled={!ready} />
          </View>
        </View>

        {/* Script states */}
        {!ready && (loading || isGenerating(courseId, sectionIndex)) && (
          <StatusCard
            kind="loading"
            style={{ marginTop: space.xl }}
            title={t('player.preparing')}
            body={t('player.preparingBody')}
          />
        )}
        {!ready && !loading && loadError !== null && (
          <StatusCard
            kind="error"
            style={{ marginTop: space.xl }}
            title={t('player.loadFailed')}
            body={aiErrorText(t, loadError)}
            actionLabel={t('common.retry')}
            onAction={loadSection}
          />
        )}

        {/* Transcript */}
        {ready && (
          <View
            onLayout={(e) => {
              transcriptY.current = e.nativeEvent.layout.y;
            }}
          >
            <View style={styles.dialogueHeaderRow}>
              <Text style={[type.headline, styles.dialogueTitle]}>{solo ? t('player.transcriptSolo') : t('player.transcript')}</Text>
              <View style={styles.dialogueHeaderActions}>
                {sectionNotes.length > 0 && (
                  <TouchableOpacity style={styles.noteAddBtn} onPress={() => nav.push({ name: 'notes', courseId })}>
                    <Text style={styles.noteAddText}>{t('player.notesCount', { n: sectionNotes.length })}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.searchToggleBtn, searchOpen && styles.searchToggleBtnActive]}
                  onPress={() => {
                    setSearchOpen((v) => !v);
                    setQuery('');
                  }}
                  accessibilityLabel={t('player.searchTranscript')}
                >
                  <Icon name="search" size={14} color={searchOpen ? colors.primary : colors.muted} />
                </TouchableOpacity>
              </View>
            </View>

            {searchOpen && (
              <View style={styles.transcriptSearchRow}>
                <Icon name="search" size={16} color={colors.muted} />
                <TextInput
                  style={styles.transcriptSearchInput}
                  placeholder={t('player.searchTranscript')}
                  placeholderTextColor={colors.faint}
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                  autoFocus
                />
                {query.length > 0 && (
                  <TouchableOpacity onPress={() => setQuery('')} style={styles.transcriptSearchClear}>
                    <Icon name="close" size={14} color={colors.muted} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {visible.length === 0 ? (
              <View style={styles.transcriptEmpty}>
                <Text style={styles.transcriptEmptyText}>{t('player.noMatches', { q: query.trim() })}</Text>
              </View>
            ) : (
              visible.map(({ item, index }) => {
                const isCurrent = index === lineIndex;
                const isPast = index < lineIndex;
                const prevBranch = index > 0 ? lines[index - 1].branch : undefined;
                const showBranchHeader = item.branch && item.branch !== prevBranch;
                return (
                  <View
                    key={index}
                    onLayout={(e) => {
                      itemYs.current[index] = e.nativeEvent.layout.y;
                    }}
                  >
                    {showBranchHeader ? (
                      <View style={styles.branchHeader}>
                        <Icon name="dive" size={12} color={colors.purple} />
                        <Text style={styles.branchHeaderText}>
                          {t('player.deepDive')} · {item.branch}
                        </Text>
                      </View>
                    ) : null}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => seek(index)}
                      style={[
                        styles.dialogueItem,
                        isCurrent && styles.dialogueItemCurrent,
                        item.branch ? styles.dialogueItemBranch : null,
                        trimmed ? styles.dialogueItemMatch : null,
                      ]}
                      accessibilityHint={t('player.tapToJump')}
                    >
                      <View style={styles.dialogueRow}>
                        <HostAvatar variant={item.speaker} size={isCurrent ? 36 : 30} ring={!isCurrent} />
                        <View style={styles.dialogueContent}>
                          <View style={styles.dialogueHeader}>
                            <Text
                              style={[styles.speakerName, { color: item.speaker === 'A' ? colors.hostA : colors.hostB }]}
                            >
                              {HOST_NAME[item.speaker]}
                            </Text>
                            <Text style={styles.lineTime}>{fmtTime(starts[index] ?? 0)}</Text>
                          </View>
                          <Text
                            style={[type.bodyLg, styles.dialogueText, !isCurrent && !isPast && styles.dialogueTextFuture]}
                          >
                            {item.text}
                          </Text>
                          {item.complex && (
                            <View style={styles.complexBadge}>
                              <Icon name="clarify" size={10} color={colors.orange} />
                              <Text style={styles.complexText}>{t('player.complex')}</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}

            <Text style={styles.aiFootnote}>{t('player.aiFootnote')}</Text>
          </View>
        )}
      </ScrollView>

      {/* Interaction bar */}
      <View style={[styles.interactionBar, { paddingBottom: insets.bottom + space.md }]}>
        <InteractionButton
          icon="clarify"
          label={t('player.clarify')}
          tone="green"
          badge={lines.slice(Math.max(0, lineIndex - 4), lineIndex + 1).some((l) => l.complex)}
          onPress={openClarify}
          style={styles.flex1}
        />
        <InteractionButton icon="dive" label={t('player.deepDive')} tone="purple" onPress={openDeepDive} style={styles.flex1} />
        <InteractionButton icon="ask" label={t('player.ask')} tone="pink" onPress={openAsk} style={styles.flex1} />
        <InteractionButton
          icon={currentBookmark ? 'bookmarkFill' : 'bookmark'}
          label={currentBookmark ? t('player.saved') : t('player.bookmark')}
          tone="primary"
          active={!!currentBookmark}
          onPress={toggleBookmark}
          style={styles.flex1}
        />
      </View>

      {toast && (
        <View style={[styles.toast, { bottom: insets.bottom + 110 }]} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {/* Clarify */}
      <SheetModal visible={sheet === 'clarify'} onClose={() => setSheet(null)}>
        <Text style={[type.title2, styles.sheetTitle]}>{t('player.clarifyTitle')}</Text>
        <ScrollView style={styles.sheetScroll}>
          <Text style={styles.quote} numberOfLines={4}>
            “{lines[clarifyLine]?.text}”
          </Text>
          {clarifyErr ? (
            <Text style={[type.body, styles.errorText]}>{aiErrorText(t, clarifyErr)}</Text>
          ) : clarifyText === null ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.loadingText}>{t('player.simplifying')}</Text>
            </View>
          ) : (
            <Text style={[type.bodyLg, styles.modalText]}>{clarifyText}</Text>
          )}
        </ScrollView>
        <View style={styles.modalBtnRow}>
          {clarifyText ? (
            <TouchableOpacity style={styles.modalBtnOutline} onPress={() => readAloud(clarifyText)}>
              <Icon name="speaker" size={16} color={colors.ink} />
              <Text style={styles.modalBtnOutlineText}>{t('player.readAloud')}</Text>
            </TouchableOpacity>
          ) : clarifyErr ? (
            <TouchableOpacity style={styles.modalBtnOutline} onPress={openClarify}>
              <Text style={styles.modalBtnOutlineText}>{t('common.retry')}</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={styles.modalBtn}
            onPress={() => {
              setSheet(null);
              play();
            }}
          >
            <Text style={styles.modalBtnText}>{t('player.gotItContinue')}</Text>
          </TouchableOpacity>
        </View>
      </SheetModal>

      {/* Deep dive */}
      <SheetModal visible={sheet === 'deep'} onClose={() => setSheet(null)}>
        <Text style={[type.title2, styles.sheetTitle]}>{t('player.deepDive')}</Text>
        {diveErr ? (
          <Text style={[type.body, styles.errorText]}>{aiErrorText(t, diveErr)}</Text>
        ) : !dive ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>{t('player.diving')}</Text>
          </View>
        ) : (
          <ScrollView style={styles.sheetScroll}>
            <Text style={[type.labelLg, styles.deepTitle]}>{dive.title}</Text>
            {dive.lines.slice(0, 3).map((l, i) => (
              <Text key={i} style={[type.body, styles.modalText]} numberOfLines={3}>
                <Text style={{ color: l.speaker === 'A' ? colors.hostA : colors.hostB }}>{HOST_NAME[l.speaker]}: </Text>
                {l.text}
              </Text>
            ))}
            <Text style={styles.deepMeta}>
              {t('player.diveMeta', { n: dive.lines.length })}
            </Text>
          </ScrollView>
        )}
        <View style={styles.modalBtnRow}>
          <TouchableOpacity style={styles.modalBtnOutline} onPress={diveErr ? openDeepDive : () => setSheet(null)}>
            <Text style={styles.modalBtnOutlineText}>{diveErr ? t('common.retry') : t('common.later')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modalBtn, !dive && { opacity: 0.5 }]} disabled={!dive} onPress={insertDeepDive}>
            <Text style={styles.modalBtnText}>{t('player.listenNow')}</Text>
          </TouchableOpacity>
        </View>
      </SheetModal>

      {/* Ask */}
      <SheetModal visible={sheet === 'ask'} onClose={() => setSheet(null)}>
        <Text style={[type.title2, styles.sheetTitle]}>{t('player.askTitle')}</Text>
        <ScrollView ref={askScroll} style={styles.sheetScroll} keyboardShouldPersistTaps="handled">
          {askHistory.length === 0 && <Text style={styles.askEmpty}>{t('player.askEmpty')}</Text>}
          {askHistory.map((m, i) => (
            <View key={i} style={m.role === 'user' ? styles.bubbleUser : styles.answerBox}>
              {m.role === 'assistant' && <Icon name="sparkle" size={16} color={colors.primary} />}
              <Text style={m.role === 'user' ? styles.bubbleUserText : styles.answerText}>{m.content}</Text>
              {m.role === 'assistant' && (
                <TouchableOpacity onPress={() => readAloud(m.content)} accessibilityLabel={t('player.readAloud')}>
                  <Icon name="speaker" size={16} color={colors.muted} />
                </TouchableOpacity>
              )}
            </View>
          ))}
          {askLoading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.loadingText}>{t('player.thinking')}</Text>
            </View>
          )}
          {askErr ? <Text style={[type.bodySm, styles.errorText]}>{aiErrorText(t, askErr)}</Text> : null}
        </ScrollView>
        <View style={styles.askInputRow}>
          <TextInput
            style={styles.askInput}
            placeholder={t('player.askPlaceholder')}
            placeholderTextColor={colors.faint}
            value={askInput}
            onChangeText={setAskInput}
            multiline
            maxLength={600}
          />
          <TouchableOpacity
            style={[styles.askBtn, (!askInput.trim() || askLoading) && { opacity: 0.5 }]}
            onPress={sendAsk}
            disabled={!askInput.trim() || askLoading}
            accessibilityLabel={t('player.send')}
          >
            <Icon name="send" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.sheetDoneBtn}
          onPress={() => {
            setSheet(null);
            play();
          }}
        >
          <Text style={styles.sheetDoneText}>{t('player.resume')}</Text>
        </TouchableOpacity>
      </SheetModal>

      {/* Speed */}
      <SheetModal visible={sheet === 'speed'} onClose={() => setSheet(null)}>
        <View style={styles.sheetBody}>
          <SpeedControl speed={speed} onChange={setSpeed} />
        </View>
        <TouchableOpacity style={styles.sheetDoneBtn} onPress={() => setSheet(null)}>
          <Text style={styles.sheetDoneText}>{t('common.done')}</Text>
        </TouchableOpacity>
      </SheetModal>

      {/* Sleep */}
      <SheetModal visible={sheet === 'sleep'} onClose={() => setSheet(null)}>
        <View style={styles.sheetBody}>
          <SleepTimer
            value={sleepMode}
            onChange={(v) => {
              setSleepMode(v);
              setSleepRemaining(v > 0 ? v * 60 : 0);
            }}
          />
        </View>
        <TouchableOpacity style={styles.sheetDoneBtn} onPress={() => setSheet(null)}>
          <Text style={styles.sheetDoneText}>{t('common.done')}</Text>
        </TouchableOpacity>
      </SheetModal>

      {/* Note */}
      <SheetModal visible={sheet === 'note'} onClose={() => setSheet(null)}>
        <NoteInput quote={lines[lineIndex]?.text} onSave={saveNote} onCancel={() => setSheet(null)} />
      </SheetModal>

      {/* More */}
      <SheetModal visible={sheet === 'more'} onClose={() => setSheet(null)}>
        <MenuRow icon="share" label={t('player.share')} onPress={share} />
        <MenuRow
          icon="doc"
          label={t('player.allNotes')}
          onPress={() => {
            setSheet(null);
            stop();
            nav.push({ name: 'notes', courseId });
          }}
        />
        <MenuRow icon="refresh" label={t('player.regenerate')} onPress={regenerateSection} />
        <MenuRow
          icon="flag"
          label={t('report.title')}
          onPress={() => {
            setSheet(null);
            setTimeout(() => setSheet('report'), 400);
          }}
          danger
        />
      </SheetModal>

      {/* Report */}
      <SheetModal visible={sheet === 'report'} onClose={() => setSheet(null)}>
        <Text style={[type.title2, styles.sheetTitle]}>{t('report.title')}</Text>
        <Text style={styles.reportHint}>{t('report.hint')}</Text>
        {(['inaccurate', 'offensive', 'dangerous', 'other'] as ReportReason[]).map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.reportRow, reportReason === r && styles.reportRowActive]}
            onPress={() => setReportReason(r)}
            accessibilityRole="radio"
            accessibilityState={{ selected: reportReason === r }}
          >
            <Text style={[styles.reportRowText, reportReason === r && { color: colors.primary }]}>
              {t(`report.${r}` as TKey)}
            </Text>
            {reportReason === r && <Icon name="check" size={16} color={colors.primary} />}
          </TouchableOpacity>
        ))}
        <TextInput
          style={styles.reportInput}
          placeholder={t('report.commentPlaceholder')}
          placeholderTextColor={colors.faint}
          value={reportComment}
          onChangeText={setReportComment}
          multiline
          maxLength={500}
        />
        <TouchableOpacity style={styles.sheetDoneBtn} onPress={sendReport} disabled={reportSending}>
          <Text style={styles.sheetDoneText}>{reportSending ? t('report.sending') : t('report.submit')}</Text>
        </TouchableOpacity>
      </SheetModal>

      {/* Completion + quiz */}
      {showCompletion && (
        <View style={[styles.completionOverlay, { paddingTop: insets.top }]}>
          <ScrollView
            contentContainerStyle={[styles.completionContent, { paddingBottom: insets.bottom + space.xxxl }]}
            showsVerticalScrollIndicator={false}
            onScrollBeginDrag={() => setCountdown(null)}
          >
            <View style={styles.completionCheckCircle}>
              <Icon name="check" size={36} color="#FFFFFF" />
            </View>
            <Text style={[type.title2, styles.completionTitle]}>
              {isLastSection ? t('player.courseDone') : t('player.sectionDone')}
            </Text>
            <Text style={[type.body, styles.completionSubtitle]}>{section.title}</Text>

            <View style={styles.completionStats}>
              <Stat value={fmtMinutes(t, total / 60)} label={t('player.statListened')} />
              <Stat value={String(sectionNotes.length)} label={t('player.statNotes')} />
              <Stat
                value={String(app.bookmarks.filter((b) => b.courseId === courseId && b.sectionIndex === sectionIndex).length)}
                label={t('player.statBookmarks')}
              />
            </View>

            <Text style={[type.headline, styles.completionQuizTitle]}>{t('player.quickCheck')}</Text>
            {quiz === null && !quizErr && (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.loadingText}>{t('player.quizLoading')}</Text>
              </View>
            )}
            {quizErr ? <Text style={styles.completionQuizHint}>{aiErrorText(t, quizErr)}</Text> : null}
            {quiz?.map((q, qi) => {
              const selected = answers[qi];
              const answered = selected !== undefined;
              return (
                <View key={qi} style={styles.quizCard}>
                  <Text style={[type.labelLg, styles.quizQuestion]}>{`${qi + 1}. ${q.question}`}</Text>
                  <View style={styles.quizOptions}>
                    {q.options.map((opt, oi) => {
                      const isCorrect = oi === q.correctIndex;
                      const showCorrect = answered && isCorrect;
                      const showWrong = answered && selected === oi && !isCorrect;
                      return (
                        <TouchableOpacity
                          key={oi}
                          disabled={answered}
                          style={[styles.quizOption, showCorrect && styles.quizOptionCorrect, showWrong && styles.quizOptionWrong]}
                          onPress={() => {
                            setCountdown(null);
                            haptic();
                            setAnswers((prev) => ({ ...prev, [qi]: oi }));
                          }}
                        >
                          <Text
                            style={[
                              styles.quizOptionText,
                              showCorrect && styles.quizOptionTextCorrect,
                              showWrong && styles.quizOptionTextWrong,
                            ]}
                          >
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {answered && q.explanation ? <Text style={styles.quizExplain}>{q.explanation}</Text> : null}
                </View>
              );
            })}
            {answeredAll && quiz && (
              <Text style={styles.scoreText}>{t('player.score', { n: score, total: quiz.length })}</Text>
            )}

            <TouchableOpacity style={styles.completionContinueBtn} onPress={goNextSection}>
              <Text style={styles.completionContinueText}>
                {isLastSection
                  ? t('player.finish')
                  : countdown !== null
                    ? t('player.nextIn', { n: countdown })
                    : t('player.nextSectionBtn')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.completionSecondaryBtn}
              onPress={() => {
                setCountdown(null);
                setShowCompletion(false);
              }}
            >
              <Text style={styles.completionSecondaryText}>{t('player.stayHere')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function SmallBtn({
  icon,
  label,
  onPress,
  active,
  disabled,
  a11y,
}: {
  icon?: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  a11y?: string;
}) {
  return (
    <TouchableOpacity
      style={[styles.secondaryBtn, active && styles.ccBtnActive, disabled && { opacity: 0.4 }]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      accessibilityState={{ selected: !!active }}
    >
      {icon ? <Icon name={icon} size={15} color={active ? colors.primary : colors.ink} /> : null}
      <Text style={[styles.secondaryText, active && styles.ccBtnActiveText]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function MenuRow({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} accessibilityRole="button">
      <Icon name={icon} size={20} color={danger ? '#D64545' : colors.ink} />
      <Text style={[styles.menuText, danger && { color: '#D64545' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.completionStat}>
      <Text style={[type.labelLg, styles.completionStatValue]}>{value}</Text>
      <Text style={styles.completionStatLabel}>{label}</Text>
    </View>
  );
}

const extraStyles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  flex1: { flex: 1 },
  hostWrap: { alignItems: 'center', gap: 4, padding: 4, borderRadius: 40 },
  hostSpeaking: { backgroundColor: colors.hostASoft },
  hostName: { ...type.micro, color: colors.muted },
  timelineHit: { paddingVertical: 10, marginBottom: 2 },
  dialogueItemCurrent: { backgroundColor: colors.surface, ...shadow.card },
  dialogueItemBranch: { borderLeftWidth: 3, borderLeftColor: colors.purple },
  branchHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: space.sm, marginTop: space.xs },
  branchHeaderText: { ...type.micro, color: colors.purple },
  aiFootnote: { ...type.micro, color: colors.faint, textAlign: 'center', marginTop: space.lg },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(26,26,26,0.9)',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radii.pill,
    zIndex: 500,
  },
  toastText: { ...type.label, color: '#FFFFFF' },
  sheetScroll: { maxHeight: 340, marginBottom: space.md },
  quote: {
    ...type.bodySm,
    color: colors.muted,
    fontStyle: 'italic',
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
    paddingLeft: space.md,
    marginBottom: space.md,
  },
  errorText: { color: '#C0392B', marginVertical: space.md },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  deepMeta: { ...type.micro, color: colors.muted, marginTop: space.sm },
  askEmpty: { ...type.bodySm, color: colors.muted, marginBottom: space.md },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginBottom: space.sm,
    maxWidth: '85%',
  },
  bubbleUserText: { ...type.body, color: '#FFFFFF' },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md + 2 },
  menuText: { ...type.bodyLg, color: colors.ink },
  reportHint: { ...type.bodySm, color: colors.muted, marginBottom: space.md },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radii.md,
    backgroundColor: colors.bg,
    marginBottom: space.sm,
  },
  reportRowActive: { backgroundColor: colors.hostASoft },
  reportRowText: { ...type.body, color: colors.ink },
  reportInput: {
    ...type.body,
    color: colors.ink,
    minHeight: 64,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    padding: space.md,
    marginTop: space.sm,
    textAlignVertical: 'top',
  },
  miniBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginHorizontal: space.edge,
    marginBottom: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    overflow: 'hidden',
    ...shadow.card,
  },
  miniPlay: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniText: { ...type.bodySm, color: colors.ink, flex: 1 },
  miniTime: { ...type.micro, color: colors.muted },
  miniProgress: { position: 'absolute', left: 0, bottom: 0, height: 2, backgroundColor: colors.primary },
  quizExplain: { ...type.bodySm, color: colors.inkSoft, marginTop: space.sm },
  scoreText: { ...type.headline, color: colors.primary, marginTop: space.lg },
});

const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.edge,
    paddingTop: space.lg,
    paddingBottom: space.sm,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  headerTitle: {
    ...type.label,
    color: colors.ink,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: space.md,
  },
  content: {
    paddingHorizontal: space.edge,
    paddingTop: space.md,
  },
  courseTitle: {
    color: colors.ink,
  },
  sectionInfo: {
    color: colors.muted,
    marginTop: space.sm,
  },
  playerCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: space.xl,
    marginTop: space.xl,
    ...shadow.card,
  },
  hostArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
    marginBottom: space.xl,
  },
  hostLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.line,
    marginHorizontal: space.lg,
  },
  waveformArea: {
    alignItems: 'center',
    marginBottom: space.xl,
  },
  timelineTrack: {
    position: 'relative',
    height: 6,
    backgroundColor: colors.line,
    borderRadius: 3,
    marginBottom: space.sm,
  },
  timelineProgress: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  complexMarker: {
    position: 'absolute',
    top: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.orange,
    borderWidth: 3,
    borderColor: colors.surface,
    marginLeft: -7,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: space.xl,
  },
  time: {
    color: colors.muted,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xxl,
    marginBottom: space.xl,
  },
  controlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  playBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    ...shadow.glow,
  },
  secondaryControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space.md,
    marginBottom: space.xl,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.bg,
  },
  secondaryText: {
    ...type.label,
    color: colors.ink,
    fontWeight: '600',
  },
  sleepRemainingText: {
    ...type.micro,
    color: colors.purple,
    fontWeight: '700',
  },
  sectionNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.md,
  },
  sectionNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    paddingVertical: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.bg,
  },
  sectionNavBtnDisabled: {
    opacity: 0.4,
  },
  sectionNavText: {
    ...type.label,
    color: colors.ink,
    fontWeight: '600',
  },
  sectionNavTextDisabled: {
    color: colors.faint,
  },
  dialogueHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.xxl,
    marginBottom: space.lg,
  },
  dialogueTitle: {
    color: colors.ink,
  },
  noteAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryGlow,
  },
  noteAddText: {
    ...type.label,
    color: colors.primary,
    fontWeight: '600',
  },
  dialogueItem: {
    marginBottom: space.xl,
  },
  dialogueRow: {
    flexDirection: 'row',
    gap: space.lg,
  },
  speakerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogueContent: {
    flex: 1,
  },
  dialogueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginBottom: space.sm,
  },
  speakerName: {
    ...type.label,
    fontWeight: '600',
  },
  lineTime: {
    ...type.micro,
    color: colors.faint,
  },
  dialogueText: {
    color: colors.ink,
    flexWrap: 'wrap',
  },
  dialogueTextFuture: {
    color: colors.faint,
  },
  sourceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    marginTop: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    backgroundColor: colors.purpleSoft,
    borderRadius: radii.sm,
    alignSelf: 'flex-start',
  },
  sourceText: {
    ...type.micro,
    color: colors.purple,
  },
  complexBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    marginTop: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    backgroundColor: colors.orangeSoft,
    borderRadius: radii.sm,
    alignSelf: 'flex-start',
  },
  complexText: {
    ...type.micro,
    color: colors.orange,
  },
  interactionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    flexDirection: 'row',
    gap: space.sm,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.edge,
    zIndex: 300,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: space.xl,
    width: '100%',
    maxWidth: 360,
    ...shadow.float,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.lg,
    gap: space.md,
  },
  modalTitle: {
    color: colors.ink,
    flex: 1,
    flexWrap: 'wrap',
  },
  modalText: {
    color: colors.inkSoft,
    lineHeight: 26,
  },
  deepTitle: {
    color: colors.ink,
    marginBottom: space.sm,
  },
  deepTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    marginTop: space.md,
  },
  deepTimeText: {
    color: colors.muted,
  },
  modalBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  modalBtnText: {
    ...type.label,
    color: colors.surface,
    fontWeight: '600',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: space.md,
    marginTop: space.xl,
  },
  modalBtnOutline: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radii.pill,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  modalBtnOutlineText: {
    ...type.label,
    color: colors.ink,
    fontWeight: '600',
  },
  sheetTitle: {
    color: colors.ink,
    marginBottom: space.lg,
  },
  sheetBody: {
    marginTop: space.sm,
  },
  askInputRow: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-end',
  },
  askInput: {
    flex: 1,
    ...type.body,
    color: colors.ink,
    minHeight: 80,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    textAlignVertical: 'top',
  },
  askBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
  },
  askBtnText: {
    ...type.label,
    color: colors.surface,
    fontWeight: '600',
  },
  answerBox: {
    marginTop: space.xl,
    padding: space.lg,
    backgroundColor: colors.primaryGlow,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
  },
  answerText: {
    ...type.body,
    color: colors.ink,
    flex: 1,
    lineHeight: 22,
  },
  loadingText: {
    color: colors.muted,
    fontStyle: 'italic',
  },
  sheetDoneBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: space.md,
    alignItems: 'center',
    marginTop: space.xxl,
  },
  sheetDoneText: {
    ...type.label,
    color: colors.surface,
    fontWeight: '600',
  },
  noteSaved: {
    alignItems: 'center',
    paddingVertical: space.xxl,
    gap: space.lg,
  },
  noteSavedIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.glow,
  },
  noteSavedText: {
    color: colors.ink,
  },

  // Feature A: Draggable timeline thumb
  timelineThumb: {
    position: 'absolute',
    top: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    marginLeft: -8,
    ...shadow.card,
  },

  // Feature D: Header actions row (share + map)
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },

  // Feature C: Subtitle bar
  subtitleBar: {
    backgroundColor: 'rgba(26,26,26,0.85)',
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radii.md,
    alignSelf: 'center',
    maxWidth: '90%',
    marginBottom: space.lg,
  },
  subtitleText: {
    ...type.bodySm,
    color: colors.surface,
    textAlign: 'center',
  },

  // Feature C: CC toggle button
  ccBtn: {
    paddingHorizontal: space.md,
  },
  ccBtnActive: {
    backgroundColor: colors.primary,
  },
  ccBtnActiveText: {
    color: colors.surface,
  },

  // Feature B: Transcript search
  dialogueHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  searchToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  searchToggleBtnActive: {
    backgroundColor: colors.primaryGlow,
  },
  transcriptSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginBottom: space.lg,
  },
  transcriptSearchInput: {
    flex: 1,
    ...type.body,
    color: colors.ink,
    paddingVertical: space.xs,
  },
  transcriptSearchClear: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transcriptEmpty: {
    paddingVertical: space.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transcriptEmptyText: {
    ...type.body,
    color: colors.muted,
    textAlign: 'center',
  },
  dialogueItemMatch: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryGlow,
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  },

  // Feature E: Completion overlay
  completionOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    zIndex: 400,
  },
  completionContent: {
    padding: space.edge,
    paddingBottom: space.xxxl,
    alignItems: 'center',
  },
  completionCheckCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.xxl,
    marginBottom: space.lg,
    ...shadow.glow,
  },
  completionTitle: {
    color: colors.ink,
    textAlign: 'center',
  },
  completionSubtitle: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: space.xs,
  },
  completionStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space.lg,
    marginTop: space.xl,
    marginBottom: space.xl,
    flexWrap: 'wrap',
  },
  completionStat: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    minWidth: 90,
    ...shadow.card,
  },
  completionStatValue: {
    color: colors.ink,
    fontWeight: '700',
  },
  completionStatLabel: {
    ...type.micro,
    color: colors.muted,
    marginTop: space.xs,
    textTransform: 'uppercase',
  },
  completionQuizTitle: {
    color: colors.ink,
    marginTop: space.xl,
    marginBottom: space.xs,
    textAlign: 'center',
  },
  completionQuizHint: {
    ...type.bodySm,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: space.lg,
  },
  quizCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    width: '100%',
    marginBottom: space.md,
    ...shadow.card,
  },
  quizQuestion: {
    color: colors.ink,
    marginBottom: space.md,
    fontWeight: '600',
  },
  quizOptions: {
    gap: space.sm,
  },
  quizOption: {
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    backgroundColor: colors.bg,
  },
  quizOptionText: {
    ...type.body,
    color: colors.ink,
    textAlign: 'center',
  },
  quizOptionCorrect: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryGlow,
  },
  quizOptionTextCorrect: {
    color: colors.primary,
    fontWeight: '600',
  },
  quizOptionWrong: {
    borderColor: colors.pink,
    backgroundColor: colors.pinkSoft,
  },
  quizOptionTextWrong: {
    color: colors.pink,
    fontWeight: '600',
  },
  completionContinueBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: space.md,
    paddingHorizontal: space.xxl,
    alignItems: 'center',
    marginTop: space.xl,
    width: '100%',
    ...shadow.glow,
  },
  completionContinueText: {
    ...type.labelLg,
    color: colors.surface,
    fontWeight: '600',
  },
  completionSecondaryBtn: {
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
    marginTop: space.sm,
  },
  completionSecondaryText: {
    ...type.label,
    color: colors.muted,
    fontWeight: '600',
  },
});

const styles = { ...baseStyles, ...extraStyles };
