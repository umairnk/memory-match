// Emoji Memory Match - a simple card matching game for kids.
// Plain React Native, no extra packages, no ads, no tracking, no network use.
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const EMOJIS = ['🐶', '🐱', '🦁', '🐸', '🐵', '🦄', '🐙', '🐢', '🦋', '🐧', '🍓', '🍕'];

const LEVELS = {
  easy: { label: 'Easy', pairs: 6, columns: 3, color: '#4CAF50', stars: '⭐' },
  hard: { label: 'Hard', pairs: 10, columns: 4, color: '#FF7043', stars: '⭐⭐' },
};

const CARD_BACK_COLORS = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6C5CE7', '#FF9FF3', '#54A0FF'];

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeDeck(pairs) {
  const picked = shuffle(EMOJIS).slice(0, pairs);
  return shuffle([...picked, ...picked]).map((emoji, index) => ({
    id: index,
    emoji,
    back: CARD_BACK_COLORS[index % CARD_BACK_COLORS.length],
  }));
}

function Card({ card, size, faceUp, matched, onPress }) {
  const flip = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(flip, {
      toValue: faceUp ? 1 : 0,
      duration: 250,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [faceUp]);

  useEffect(() => {
    if (matched) {
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.15, duration: 150, useNativeDriver: true }),
        Animated.spring(pop, { toValue: 1, friction: 3, useNativeDriver: true }),
      ]).start();
    }
  }, [matched]);

  const frontRotate = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const backRotate = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const box = { width: size, height: size * 1.15 };

  return (
    <Pressable onPress={onPress} style={[styles.cardWrap, box]}>
      <Animated.View style={{ flex: 1, transform: [{ scale: pop }] }}>
        <Animated.View
          style={[
            styles.card,
            styles.cardBack,
            { backgroundColor: card.back, transform: [{ perspective: 800 }, { rotateY: backRotate }] },
          ]}>
          <Text style={[styles.backMark, { fontSize: size * 0.4 }]}>?</Text>
        </Animated.View>
        <Animated.View
          style={[
            styles.card,
            styles.cardFront,
            matched && styles.cardMatched,
            { transform: [{ perspective: 800 }, { rotateY: frontRotate }] },
          ]}>
          <Text style={{ fontSize: size * 0.55 }}>{card.emoji}</Text>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function Confetti() {
  const { width, height } = Dimensions.get('window');
  const pieces = useRef(
    Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * width,
      delay: Math.random() * 1200,
      emoji: ['🎉', '⭐', '🎈', '✨', '🌈', '💖'][i % 6],
      anim: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    pieces.forEach((p) => {
      Animated.loop(
        Animated.timing(p.anim, {
          toValue: 1,
          duration: 2600,
          delay: p.delay,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    });
  }, []);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.Text
          key={i}
          style={{
            position: 'absolute',
            left: p.x,
            top: -40,
            fontSize: 30,
            transform: [
              { translateY: p.anim.interpolate({ inputRange: [0, 1], outputRange: [0, height + 80] }) },
              { rotate: p.anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
            ],
          }}>
          {p.emoji}
        </Animated.Text>
      ))}
    </View>
  );
}

function StartScreen({ onPick }) {
  return (
    <View style={styles.center}>
      <Text style={styles.bigEmoji}>🧠</Text>
      <Text style={styles.title}>Memory Match</Text>
      <Text style={styles.subtitle}>Find the matching pairs!</Text>
      {Object.entries(LEVELS).map(([key, level]) => (
        <Pressable
          key={key}
          onPress={() => onPick(key)}
          style={({ pressed }) => [styles.bigButton, { backgroundColor: level.color, opacity: pressed ? 0.8 : 1 }]}>
          <Text style={styles.bigButtonText}>
            {level.stars} {level.label}
          </Text>
          <Text style={styles.bigButtonSmall}>{level.pairs} pairs</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function App() {
  const [levelKey, setLevelKey] = useState(null);
  const [deck, setDeck] = useState([]);
  const [open, setOpen] = useState([]); // ids of face-up, unmatched cards (max 2)
  const [matched, setMatched] = useState([]); // emojis that are matched
  const [moves, setMoves] = useState(0);
  const [busy, setBusy] = useState(false);
  const [gameId, setGameId] = useState(0);

  const level = levelKey ? LEVELS[levelKey] : null;
  const won = level && matched.length === level.pairs;

  function start(key) {
    setLevelKey(key);
    setDeck(makeDeck(LEVELS[key].pairs));
    setOpen([]);
    setMatched([]);
    setMoves(0);
    setBusy(false);
    setGameId((g) => g + 1);
  }

  function tap(card) {
    if (busy || open.includes(card.id) || matched.includes(card.emoji)) return;
    const next = [...open, card.id];
    setOpen(next);
    if (next.length < 2) return;

    setMoves((m) => m + 1);
    const [a, b] = next.map((id) => deck.find((c) => c.id === id));
    if (a.emoji === b.emoji) {
      setMatched((m) => [...m, a.emoji]);
      setOpen([]);
    } else {
      setBusy(true);
      setTimeout(() => {
        setOpen([]);
        setBusy(false);
      }, 900);
    }
  }

  if (!level) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar barStyle="dark-content" />
        <StartScreen onPick={start} />
      </SafeAreaView>
    );
  }

  const { width } = Dimensions.get('window');
  const gap = 10;
  const cardSize = Math.min(110, (Math.min(width, 520) - 32 - gap * (level.columns - 1)) / level.columns);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.topBar}>
        <Pressable onPress={() => setLevelKey(null)} style={styles.smallButton}>
          <Text style={styles.smallButtonText}>🏠</Text>
        </Pressable>
        <View style={styles.counter}>
          <Text style={styles.counterLabel}>Moves</Text>
          <Text style={styles.counterValue}>{moves}</Text>
        </View>
        <View style={styles.counter}>
          <Text style={styles.counterLabel}>Pairs</Text>
          <Text style={styles.counterValue}>
            {matched.length}/{level.pairs}
          </Text>
        </View>
        <Pressable onPress={() => start(levelKey)} style={styles.smallButton}>
          <Text style={styles.smallButtonText}>🔄</Text>
        </Pressable>
      </View>

      <View style={[styles.grid, { width: cardSize * level.columns + gap * (level.columns - 1), gap }]}>
        {deck.map((card) => (
          <Card
            key={`${gameId}-${card.id}`}
            card={card}
            size={cardSize}
            faceUp={open.includes(card.id) || matched.includes(card.emoji)}
            matched={matched.includes(card.emoji)}
            onPress={() => tap(card)}
          />
        ))}
      </View>

      {won && (
        <View style={styles.winOverlay}>
          <Confetti />
          <View style={styles.winBox}>
            <Text style={styles.bigEmoji}>🏆</Text>
            <Text style={styles.title}>You did it!</Text>
            <Text style={styles.subtitle}>
              All pairs found in {moves} moves {moves <= level.pairs + 3 ? '🌟 Amazing memory!' : '👏 Great job!'}
            </Text>
            <Pressable onPress={() => start(levelKey)} style={[styles.bigButton, { backgroundColor: level.color }]}>
              <Text style={styles.bigButtonText}>Play again</Text>
            </Pressable>
            <Pressable onPress={() => setLevelKey(null)} style={[styles.bigButton, { backgroundColor: '#54A0FF' }]}>
              <Text style={styles.bigButtonText}>Change level</Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF7E6', alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  bigEmoji: { fontSize: 80 },
  title: { fontSize: 40, fontWeight: '900', color: '#3D3D6B', marginTop: 8 },
  subtitle: { fontSize: 20, color: '#5A5A85', marginVertical: 12, textAlign: 'center' },
  bigButton: {
    width: 260,
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  bigButtonText: { color: 'white', fontSize: 28, fontWeight: '900' },
  bigButtonSmall: { color: 'white', fontSize: 16, marginTop: 2 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  smallButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  smallButtonText: { fontSize: 28 },
  counter: { alignItems: 'center', backgroundColor: 'white', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  counterLabel: { fontSize: 14, color: '#888', fontWeight: '700' },
  counterValue: { fontSize: 26, fontWeight: '900', color: '#3D3D6B' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 },
  cardWrap: {},
  card: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
  },
  cardBack: { borderWidth: 4, borderColor: 'white' },
  backMark: { color: 'white', fontWeight: '900' },
  cardFront: { backgroundColor: 'white', borderWidth: 4, borderColor: '#FFD93D' },
  cardMatched: { borderColor: '#4CAF50', backgroundColor: '#E8F5E9' },
  winOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,247,230,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  winBox: { alignItems: 'center', padding: 24 },
});
