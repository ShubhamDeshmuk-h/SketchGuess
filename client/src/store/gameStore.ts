import { create } from "zustand";

export interface Player {
  id: string;
  name: string;
  score: number;
  isDrawer: boolean;
  hasGuessedCorrectly: boolean;
  isConnected: boolean;
}

export interface ChatMessage {
  playerId: string;
  playerName: string;
  text: string;
  timestamp: number;
  type: "chat" | "guess" | "system";
  isClose?: boolean;
}

export type GamePhase =
  | "idle"
  | "waiting"
  | "starting"
  | "word_select"
  | "drawing"
  | "round_end"
  | "game_over";

export interface DrawEvent {
  type: "start" | "move" | "end" | "fill" | "clear";
  x?: number;
  y?: number;
  color?: string;
  size?: number;
  fillColor?: string;
}

interface GameState {
  // Connection
  connected: boolean;
  playerId: string | null;
  playerName: string;
  roomId: string | null;
  isHost: boolean;

  // Room
  players: Player[];
  phase: GamePhase;
  roundNumber: number;
  totalRounds: number;
  timeLeft: number;

  // Drawing
  isDrawer: boolean;
  currentWord: string | null; // only for drawer
  wordHint: string | null;
  wordChoices: string[];
  drawHistory: DrawEvent[];

  // Chat
  messages: ChatMessage[];

  // Actions
  setConnected: (v: boolean) => void;
  setPlayerId: (id: string) => void;
  setPlayerName: (name: string) => void;
  setRoomId: (id: string | null) => void;
  setIsHost: (v: boolean) => void;
  setPlayers: (players: Player[]) => void;
  setPhase: (phase: GamePhase) => void;
  setRoundInfo: (round: number, total: number) => void;
  setTimeLeft: (t: number) => void;
  setIsDrawer: (v: boolean) => void;
  setCurrentWord: (word: string | null) => void;
  setWordHint: (hint: string | null) => void;
  setWordChoices: (choices: string[]) => void;
  setDrawHistory: (history: DrawEvent[]) => void;
  addMessage: (msg: ChatMessage) => void;
  addSystemMessage: (text: string) => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
  resetGame: () => void;
}

const initialState = {
  connected: false,
  playerId: null,
  playerName: "",
  roomId: null,
  isHost: false,
  players: [],
  phase: "idle" as GamePhase,
  roundNumber: 0,
  totalRounds: 3,
  timeLeft: 0,
  isDrawer: false,
  currentWord: null,
  wordHint: null,
  wordChoices: [],
  drawHistory: [],
  messages: [],
};

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState,

  setConnected: (v) => set({ connected: v }),
  setPlayerId: (id) => set({ playerId: id }),
  setPlayerName: (name) => set({ playerName: name }),
  setRoomId: (id) => set({ roomId: id }),
  setIsHost: (v) => set({ isHost: v }),
  setPlayers: (players) => set({ players }),
  setPhase: (phase) => set({ phase }),
  setRoundInfo: (roundNumber, totalRounds) => set({ roundNumber, totalRounds }),
  setTimeLeft: (timeLeft) => set({ timeLeft }),
  setIsDrawer: (v) => set({ isDrawer: v }),
  setCurrentWord: (word) => set({ currentWord: word }),
  setWordHint: (hint) => set({ wordHint: hint }),
  setWordChoices: (choices) => set({ wordChoices: choices }),
  setDrawHistory: (history) => set({ drawHistory: history }),

  addMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages.slice(-200), msg],
    })),

  addSystemMessage: (text) =>
    set((state) => ({
      messages: [
        ...state.messages.slice(-200),
        {
          playerId: "system",
          playerName: "System",
          text,
          timestamp: Date.now(),
          type: "system",
        },
      ],
    })),

  updatePlayer: (playerId, updates) =>
    set((state) => ({
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, ...updates } : p
      ),
    })),

  resetGame: () =>
    set({
      phase: "waiting",
      roundNumber: 0,
      timeLeft: 0,
      isDrawer: false,
      currentWord: null,
      wordHint: null,
      wordChoices: [],
      drawHistory: [],
      messages: [],
    }),
}));
