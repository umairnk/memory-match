// Memory Match - a card matching game for kids, for 1 to 4 players.
// No ads, no tracking, no network use. Names and statistics are kept only on this device.
// Statistics are kept for chosen names only (not for the default Player1, Player2 ...).
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  Platform,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EMOJIS = ['🐶', '🐱', '🦁', '🐸', '🐵', '🦄', '🐙', '🐢', '🦋', '🐧', '🍓', '🍕'];

const LEVELS = {
  easy: { label: 'Easy', pairs: 6, columns: 3, color: '#4CAF50', stars: '⭐' },
  hard: { label: 'Hard', pairs: 10, columns: 4, color: '#FF7043', stars: '⭐⭐' },
};

const CARD_BACK_COLORS = ['#FF6B6B', '#4ECDC4', '#FFD93D', '#6C5CE7', '#FF9FF3', '#54A0FF'];
const PLAYER_COLORS = ['#FF6B6B', '#54A0FF', '#4CAF50', '#A55EEA'];
const MAX_PLAYERS = 4;
const MAX_REMEMBERED = 12;
const STORAGE_KEY = 'memory-match.v1';

const defaultName = (i) => `Player${i + 1}`;
const isDefaultName = (name) => /^Player\d+$/i.test(name.trim());
const cleanName = (name, i) => name.trim().slice(0, 16) || defaultName(i);

// ---------- Saving on this device only ----------

async function loadSaved() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : {};
    return { names: Array.isArray(data.names) ? data.names : [], stats: data.stats || {} };
  } catch (e) {
    return { names: [], stats: {} };
  }
}

async function storeSaved(data) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    // Saving is a nice extra; the game still works without it.
  }
}

function emptyStats() {
  return { games: 0, wins: 0, pairs: 0, best: {} };
}

// ---------- Game helpers ----------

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

// ---------- Pieces ----------

function Button({ label, small, color = '#54A0FF', onPress, disabled, style }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        small ? styles.smallPill : styles.bigButton,
        { backgroundColor: disabled ? '#C9C9D6' : color, opacity: pressed ? 0.8 : 1 },
        style,
      ]}>
      <Text style={small ? styles.smallPillText : styles.bigButtonText}>{label}</Text>
    </Pressable>
  );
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

  return (
    <Pressable onPress={onPress} style={{ width: size, height: size * 1.15 }}>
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
            matched && { borderColor: matched, backgroundColor: '#FFFFFF' },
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

// ---------- Screens ----------

function StartScreen({ names, setNames, remembered, onPick, onStats }) {
  const [focused, setFocused] = useState(null);
  const finalNames = names.map(cleanName);
  const lower = finalNames.map((n) => n.toLowerCase());
  const duplicate = lower.find((n, i) => lower.indexOf(n) !== i);
  const chips = remembered.filter((n) => !lower.includes(n.toLowerCase()));

  function setCount(count) {
    const next = Array.from({ length: count }, (_, i) => names[i] ?? defaultName(i));
    setNames(next);
    setFocused(null);
  }

  function rename(i, text) {
    setNames(names.map((n, j) => (j === i ? text : n)));
  }

  function quickPick(name) {
    // Fill the box being typed in, else the first box that still has a default name, else the last box.
    let slot = focused;
    if (slot == null || slot >= names.length) {
      slot = names.findIndex((n) => isDefaultName(n) || !n.trim());
      if (slot === -1) slot = names.length - 1;
    }
    rename(slot, name);
  }

  return (
    <ScrollView contentContainerStyle={styles.startScroll} keyboardShouldPersistTaps="handled">
      <Text style={styles.bigEmoji}>🧠</Text>
      <Text style={styles.title}>Memory Match</Text>

      <Text style={styles.sectionTitle}>Who's playing?</Text>
      <View style={styles.countRow}>
        {[1, 2, 3, 4].map((n) => (
          <Pressable
            key={n}
            onPress={() => setCount(n)}
            style={[styles.countButton, names.length === n && styles.countButtonOn]}>
            <Text style={[styles.countText, names.length === n && styles.countTextOn]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.hint}>{names.length === 1 ? '1 player' : `${names.length} players take turns`}</Text>

      {names.map((name, i) => (
        <View key={i} style={[styles.nameRow, { borderColor: PLAYER_COLORS[i] }]}>
          <View style={[styles.nameDot, { backgroundColor: PLAYER_COLORS[i] }]}>
            <Text style={styles.nameDotText}>{i + 1}</Text>
          </View>
          <TextInput
            value={name}
            onChangeText={(t) => rename(i, t)}
            onFocus={() => setFocused(i)}
            placeholder={defaultName(i)}
            placeholderTextColor="#AAA"
            maxLength={16}
            autoCorrect={false}
            selectTextOnFocus
            returnKeyType="done"
            style={styles.nameInput}
          />
        </View>
      ))}

      {chips.length > 0 && (
        <>
          <Text style={styles.hint}>Tap a name to use it again:</Text>
          <View style={styles.chipRow}>
            {chips.map((n) => (
              <Pressable key={n} onPress={() => quickPick(n)} style={styles.chip}>
                <Text style={styles.chipText}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {duplicate && <Text style={styles.warning}>Two players have the same name. Please change one.</Text>}

      {Object.entries(LEVELS).map(([key, level]) => (
        <Pressable
          key={key}
          disabled={!!duplicate}
          onPress={() => onPick(key, finalNames)}
          style={({ pressed }) => [
            styles.bigButton,
            { backgroundColor: duplicate ? '#C9C9D6' : level.color, opacity: pressed ? 0.8 : 1 },
          ]}>
          <Text style={styles.bigButtonText}>
            {level.stars} {level.label}
          </Text>
          <Text style={styles.bigButtonSmall}>{level.pairs} pairs</Text>
        </Pressable>
      ))}

      <Button label="📊 Statistics" color="#6C5CE7" onPress={onStats} style={{ marginTop: 24 }} />
    </ScrollView>
  );
}

function StatsScreen({ saved, onForget, onBack }) {
  const [confirm, setConfirm] = useState(null);
  const rows = Object.entries(saved.stats).sort((a, b) => b[1].wins - a[1].wins || b[1].pairs - a[1].pairs);

  return (
    <ScrollView contentContainerStyle={styles.startScroll}>
      <Text style={styles.bigEmoji}>📊</Text>
      <Text style={styles.title}>Statistics</Text>
      <Text style={styles.hint}>Saved only on this device.</Text>

      {rows.length === 0 && <Text style={styles.subtitle}>No games finished yet. Go play!</Text>}

      {rows.map(([name, s]) => (
        <View key={name} style={styles.statCard}>
          <Text style={styles.statName}>{name}</Text>
          <View style={styles.statGrid}>
            <Stat label="Games" value={s.games} />
            <Stat label="Wins 🏆" value={s.wins} />
            <Stat label="Pairs" value={s.pairs} />
          </View>
          <View style={styles.statGrid}>
            <Stat label="Best solo Easy" value={s.best?.easy != null ? `${s.best.easy} moves` : '–'} />
            <Stat label="Best solo Hard" value={s.best?.hard != null ? `${s.best.hard} moves` : '–'} />
          </View>
          {confirm === name ? (
            <View style={styles.confirmRow}>
              <Text style={styles.hint}>Forget {name}?</Text>
              <Button small label="Yes, forget" color="#FF6B6B" onPress={() => onForget(name)} />
              <Button small label="Keep" color="#999" onPress={() => setConfirm(null)} />
            </View>
          ) : (
            <Pressable onPress={() => setConfirm(name)}>
              <Text style={styles.forget}>Forget this name</Text>
            </Pressable>
          )}
        </View>
      ))}

      <Button label="⬅ Back" color="#54A0FF" onPress={onBack} style={{ marginTop: 16 }} />
    </ScrollView>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ---------- App ----------

export default function App() {
  const [screen, setScreen] = useState('start'); // start | game | stats
  const [saved, setSaved] = useState({ names: [], stats: {} });
  const [names, setNames] = useState([defaultName(0), defaultName(1)]);

  const [levelKey, setLevelKey] = useState('easy');
  const [players, setPlayers] = useState([]); // names in this game
  const [scores, setScores] = useState([]); // pairs per player
  const [turn, setTurn] = useState(0);
  const [deck, setDeck] = useState([]);
  const [open, setOpen] = useState([]);
  const [matched, setMatched] = useState({}); // emoji -> player index
  const [moves, setMoves] = useState(0);
  const [busy, setBusy] = useState(false);
  const [gameId, setGameId] = useState(0);
  const recorded = useRef(false);

  useEffect(() => {
    loadSaved().then(setSaved);
  }, []);

  const level = LEVELS[levelKey];
  const matchedCount = Object.keys(matched).length;
  const won = screen === 'game' && deck.length > 0 && matchedCount === level.pairs;
  const top = scores.length ? Math.max(...scores) : 0;
  const winners = players.filter((_, i) => scores[i] === top);

  function saveData(next) {
    setSaved(next);
    storeSaved(next);
  }

  function start(key, gameNames) {
    const list = gameNames || players;
    setLevelKey(key);
    setPlayers(list);
    setScores(list.map(() => 0));
    setTurn(0);
    setDeck(makeDeck(LEVELS[key].pairs));
    setOpen([]);
    setMatched({});
    setMoves(0);
    setBusy(false);
    setGameId((g) => g + 1);
    recorded.current = false;
    setScreen('game');

    // Remember chosen names for quick select next time (newest first).
    const chosen = list.filter((n) => !isDefaultName(n));
    if (chosen.length) {
      const lowerChosen = chosen.map((n) => n.toLowerCase());
      const rememberedNames = [...chosen, ...saved.names.filter((n) => !lowerChosen.includes(n.toLowerCase()))].slice(
        0,
        MAX_REMEMBERED
      );
      saveData({ ...saved, names: rememberedNames });
    }
  }

  // Record statistics once when a game is finished.
  useEffect(() => {
    if (!won || recorded.current) return;
    recorded.current = true;
    const stats = { ...saved.stats };
    players.forEach((name, i) => {
      if (isDefaultName(name)) return; // Only real names get statistics.
      const s = { ...emptyStats(), ...stats[name], best: { ...(stats[name]?.best || {}) } };
      s.games += 1;
      s.pairs += scores[i];
      if (players.length > 1 && scores[i] === top) s.wins += 1;
      if (players.length === 1 && (s.best[levelKey] == null || moves < s.best[levelKey])) s.best[levelKey] = moves;
      stats[name] = s;
    });
    saveData({ ...saved, stats });
  }, [won]);

  function forget(name) {
    const stats = { ...saved.stats };
    delete stats[name];
    saveData({ names: saved.names.filter((n) => n !== name), stats });
  }

  function tap(card) {
    if (busy || open.includes(card.id) || matched[card.emoji] != null) return;
    const next = [...open, card.id];
    setOpen(next);
    if (next.length < 2) return;

    setMoves((m) => m + 1);
    const [a, b] = next.map((id) => deck.find((c) => c.id === id));
    if (a.emoji === b.emoji) {
      // A match: the same player goes again.
      setMatched((m) => ({ ...m, [a.emoji]: turn }));
      setScores((s) => s.map((v, i) => (i === turn ? v + 1 : v)));
      setOpen([]);
    } else {
      setBusy(true);
      setTimeout(() => {
        setOpen([]);
        setTurn((t) => (t + 1) % players.length);
        setBusy(false);
      }, 1000);
    }
  }

  if (screen === 'start' || screen === 'stats') {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar barStyle="dark-content" />
        {screen === 'start' ? (
          <StartScreen
            names={names}
            setNames={setNames}
            remembered={saved.names}
            onPick={(key, list) => {
              setNames(list);
              start(key, list);
            }}
            onStats={() => setScreen('stats')}
          />
        ) : (
          <StatsScreen saved={saved} onForget={forget} onBack={() => setScreen('start')} />
        )}
      </SafeAreaView>
    );
  }

  const { width, height } = Dimensions.get('window');
  const gap = 10;
  const rows = (level.pairs * 2) / level.columns;
  const byWidth = (Math.min(width, 520) - 32 - gap * (level.columns - 1)) / level.columns;
  const byHeight = (height - 230 - gap * (rows - 1)) / rows / 1.15;
  const cardSize = Math.max(56, Math.min(110, byWidth, byHeight));
  const solo = players.length === 1;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.topBar}>
        <Pressable onPress={() => setScreen('start')} style={styles.roundButton}>
          <Text style={styles.roundButtonText}>🏠</Text>
        </Pressable>
        <View style={styles.counter}>
          <Text style={styles.counterLabel}>Moves</Text>
          <Text style={styles.counterValue}>{moves}</Text>
        </View>
        <View style={styles.counter}>
          <Text style={styles.counterLabel}>Pairs</Text>
          <Text style={styles.counterValue}>
            {matchedCount}/{level.pairs}
          </Text>
        </View>
        <Pressable onPress={() => start(levelKey)} style={styles.roundButton}>
          <Text style={styles.roundButtonText}>🔄</Text>
        </Pressable>
      </View>

      {!solo && (
        <View style={styles.playerBar}>
          {players.map((name, i) => {
            const active = i === turn && !won;
            return (
              <View
                key={name}
                style={[
                  styles.playerChip,
                  { borderColor: PLAYER_COLORS[i] },
                  active && { backgroundColor: PLAYER_COLORS[i], transform: [{ scale: 1.08 }] },
                ]}>
                <Text numberOfLines={1} style={[styles.playerName, active && { color: 'white' }]}>
                  {name}
                </Text>
                <Text style={[styles.playerScore, active && { color: 'white' }]}>{scores[i]}</Text>
              </View>
            );
          })}
        </View>
      )}
      {!solo && !won && (
        <Text style={[styles.turnText, { color: PLAYER_COLORS[turn] }]}>{players[turn]}'s turn!</Text>
      )}

      <View style={[styles.grid, { width: cardSize * level.columns + gap * (level.columns - 1), gap }]}>
        {deck.map((card) => (
          <Card
            key={`${gameId}-${card.id}`}
            card={card}
            size={cardSize}
            faceUp={open.includes(card.id) || matched[card.emoji] != null}
            matched={matched[card.emoji] != null ? (solo ? '#4CAF50' : PLAYER_COLORS[matched[card.emoji]]) : null}
            onPress={() => tap(card)}
          />
        ))}
      </View>

      {won && (
        <View style={styles.winOverlay}>
          <Confetti />
          <ScrollView contentContainerStyle={styles.winBox}>
            <Text style={styles.bigEmoji}>🏆</Text>
            {solo ? (
              <>
                <Text style={styles.title}>You did it, {players[0]}!</Text>
                <Text style={styles.subtitle}>
                  All pairs found in {moves} moves{' '}
                  {moves <= level.pairs + 3 ? '🌟 Amazing memory!' : '👏 Great job!'}
                </Text>
                {saved.stats[players[0]]?.best?.[levelKey] === moves && (
                  <Text style={styles.record}>New best score! 🎯</Text>
                )}
              </>
            ) : (
              <>
                <Text style={styles.title}>
                  {winners.length === 1 ? `${winners[0]} wins!` : "It's a tie!"}
                </Text>
                {winners.length > 1 && <Text style={styles.subtitle}>{winners.join(' & ')} are winners!</Text>}
                <View style={{ marginTop: 8 }}>
                  {players
                    .map((name, i) => ({ name, i, score: scores[i] }))
                    .sort((a, b) => b.score - a.score)
                    .map(({ name, i, score }) => (
                      <Text key={name} style={[styles.scoreLine, { color: PLAYER_COLORS[i] }]}>
                        {score === top ? '🥇 ' : '⭐ '}
                        {name}: {score} {score === 1 ? 'pair' : 'pairs'}
                      </Text>
                    ))}
                </View>
              </>
            )}
            <Button label="Play again" color={level.color} onPress={() => start(levelKey)} />
            <Button label="Change players" color="#54A0FF" onPress={() => setScreen('start')} />
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}

const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.15,
  shadowRadius: 5,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF7E6', alignItems: 'center' },
  startScroll: { alignItems: 'center', padding: 20, paddingBottom: 48 },
  bigEmoji: { fontSize: 64 },
  title: { fontSize: 36, fontWeight: '900', color: '#3D3D6B', marginTop: 4, textAlign: 'center' },
  subtitle: { fontSize: 20, color: '#5A5A85', marginVertical: 10, textAlign: 'center' },
  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#3D3D6B', marginTop: 18 },
  hint: { fontSize: 16, color: '#77779A', marginVertical: 8, textAlign: 'center' },
  warning: { fontSize: 16, color: '#D63031', fontWeight: '700', marginTop: 8, textAlign: 'center' },
  record: { fontSize: 22, color: '#FF7043', fontWeight: '900', marginBottom: 6 },
  countRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
  countButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  countButtonOn: { backgroundColor: '#6C5CE7' },
  countText: { fontSize: 26, fontWeight: '900', color: '#3D3D6B' },
  countTextOn: { color: 'white' },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 300,
    backgroundColor: 'white',
    borderWidth: 3,
    borderRadius: 18,
    paddingHorizontal: 10,
    marginTop: 10,
  },
  nameDot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  nameDotText: { color: 'white', fontWeight: '900', fontSize: 18 },
  nameInput: { flex: 1, minWidth: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null), fontSize: 22, fontWeight: '700', color: '#3D3D6B', paddingVertical: 12, paddingHorizontal: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, maxWidth: 340 },
  chip: { backgroundColor: '#FFE8A3', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  chipText: { fontSize: 18, fontWeight: '700', color: '#3D3D6B' },
  bigButton: { width: 260, paddingVertical: 16, borderRadius: 30, alignItems: 'center', marginTop: 14, ...shadow },
  bigButtonText: { color: 'white', fontSize: 26, fontWeight: '900' },
  bigButtonSmall: { color: 'white', fontSize: 16, marginTop: 2 },
  smallPill: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginLeft: 8 },
  smallPillText: { color: 'white', fontSize: 16, fontWeight: '800' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  roundButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  roundButtonText: { fontSize: 26 },
  counter: { alignItems: 'center', backgroundColor: 'white', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 4 },
  counterLabel: { fontSize: 14, color: '#888', fontWeight: '700' },
  counterValue: { fontSize: 24, fontWeight: '900', color: '#3D3D6B' },
  playerBar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  playerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 3,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    maxWidth: 170,
  },
  playerName: { fontSize: 16, fontWeight: '800', color: '#3D3D6B', flexShrink: 1 },
  playerScore: { fontSize: 18, fontWeight: '900', color: '#3D3D6B', marginLeft: 8 },
  turnText: { fontSize: 22, fontWeight: '900', marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 10 },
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
  winOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,247,230,0.94)' },
  winBox: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scoreLine: { fontSize: 22, fontWeight: '900', textAlign: 'center', marginVertical: 2 },
  statCard: { width: 330, backgroundColor: 'white', borderRadius: 20, padding: 14, marginTop: 12, ...shadow },
  statName: { fontSize: 24, fontWeight: '900', color: '#3D3D6B', marginBottom: 6 },
  statGrid: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 4 },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 22, fontWeight: '900', color: '#6C5CE7' },
  statLabel: { fontSize: 13, color: '#888', fontWeight: '700' },
  confirmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  forget: { color: '#999', fontSize: 14, textAlign: 'center', marginTop: 10, textDecorationLine: 'underline' },
});
