# Usefret 開発者ガイド

ギタリスト向けの指板可視化・作曲/耳コピ支援Webアプリ **Usefret** の開発者向けドキュメント。実装状況・アーキテクチャ・各モジュールの役割・今後の進め方をまとめる。唯一の正となる仕様は `usefret-spec.md`（本ガイドはその実装側の解説）。

最終更新: 2026-07-22 / Phase 1〜4 実装完了時点。

---

## 1. 概要と技術スタック

「1枚の指板」を土台に、コード・スケール・度数・チューニングをレイヤーとして重ねて表示・再生するツール。表示ロジックは指板（`Fretboard.jsx`）に集約し、他コンポーネントはアプリ状態を変えるだけ、という設計。

| 役割 | 使用技術 |
|---|---|
| フレームワーク | React 18 |
| ビルド/開発 | Vite 5 |
| 言語 | JavaScript（JSX） |
| 指板描画 | SVG（React要素として描画。外部描画ライブラリなし） |
| 音の再生 | Tone.js 15（PolySynth / Sampler / Transport / Loop） |
| 音楽理論 | 自作データテーブル＋純粋関数（tonal.js 不使用） |
| 状態管理 | React Context |
| 端末内保存 | localStorage |
| テスト | Node 標準 `node --test` |

---

## 2. セットアップ

```bash
npm install
npm run dev        # 開発サーバー（http://localhost:5173）
npm run build      # 本番ビルド（dist/）
npm run preview    # ビルド結果のプレビュー
npm test           # 回帰テスト（node --test, 49件）
```

Vite の起動は `.claude/launch.json` にも定義済み（プレビュー用）。

---

## 3. ディレクトリ構成

```text
usefret/
├── index.html
├── package.json / vite.config.js
├── usefret-spec.md          # 仕様書（唯一の正）
├── docs/                    # 本ガイド・ユーザーガイド
├── public/samples/guitar/   # ギター音源置き場（README同梱）
├── tests/                   # node --test 回帰テスト
└── src/
    ├── main.jsx / App.jsx
    ├── styles/theme.css      # デザイントークン＋全スタイル
    ├── state/AppContext.jsx  # アプリ状態（Context + useApp）
    ├── data/                 # 音名・コード・スケール・チューニング定義
    ├── lib/                  # 純粋ロジック＋音声ラッパー
    └── components/           # UIコンポーネント
```

原則: **データ定義**は `data/`、**計算（純粋関数）**は `lib/`、**音**は `lib/audio.js` に閉じ込め、UIは状態を変えるだけ。`lib/` の理論系関数は副作用なしでテスト容易。

---

## 4. 状態モデル（`state/AppContext.jsx`）

`useApp()` で全コンポーネントに配布。更新は `update(patch)`（浅いマージ、イミュータブル）。

| フィールド | 型 | 意味 |
|---|---|---|
| `root` | 0..11 | ルートのピッチクラス（0=C） |
| `mode` | `"chord"｜"scale"｜"custom"` | 表示モード |
| `chordType` | key | `data/chords.js` のキー |
| `scaleType` | key | `data/scales.js` のキー |
| `customIv` | number[] | カスタムコードのインターバル（0を含む） |
| `bass` | 0..11 ｜ null | オンコードのベース音（null=ルートと同じ） |
| `keyRoot` | 0..11 ｜ null | 選択中のキー（メジャーキーのルート） |
| `notation` | `"en"｜"do"｜"deg"` | 表記（英語/ドレミ/度数） |
| `tuning` | key ｜ number[] | チューニング（キー、またはカスタム時はMIDI配列） |
| `soundType` | `"synth"｜"guitar"` | 音色 |
| `fretStart` / `fretEnd` | number | 表示フレット範囲 |
| `progression` | array | コード進行 `[{root, chordType, bass, iv}]` |
| `handed` | `"right"｜"left"` | 利き手（指板の左右反転） |

起動時、URLハッシュに共有状態があれば `seededInitialState()` が初期状態にマージする（F24）。

---

## 5. データ定義（`src/data/`）

- **notes.js** … `NOTES_EN` / `NOTES_DO` / `DEGREES`（度数ラベル）。
- **chords.js** … `CHORDS`（26種。M〜7#9まで。テンション含む）＋定義順を保つ `CHORD_KEYS`。
- **scales.js** … `SCALES`（12種。メジャー/マイナー/ペンタ/ブルース/各モード/ハーモニック・メロディックマイナー）。
- **tunings.js** … `TUNINGS`（標準/半音下げ/全音下げ/ドロップD/DADGAD/7弦/ベース4弦）。`open` は「上=高音弦→下=低音弦」のMIDI配列。

すべてルートからの半音インターバル配列（例 メジャー=`[0,4,7]`）で定義。

---

## 6. ロジック層（`src/lib/`）

| モジュール | 役割 | 主なAPI |
|---|---|---|
| `fretboard.js` | 指板の位置計算 | `midiAt` / `pitchClass` / `resolveOpenMidis` / `midiName` |
| `theory.js` | 構成音・ラベル変換 | `pcSet` / `labelFor` / `chordToneLabels` |
| `selection.js` | モード別の解決 | `activeIntervals` / `matchChordKey` |
| `chordName.js` | **コード命名エンジン** | `nameIntervals` / `analyzeChord` / `chordSymbol` |
| `diatonic.js` | ダイアトニック・度数 | `diatonicChords` / `romanForChord` / `ROMAN_DEGREES` |
| `parseChord.js` | 進行テキスト解析 | `parseChordToken` / `parseProgression` |
| `suggest.js` | スケール提案 | `suggestScales` / `progressionPitchClasses` |
| `pitch.js` | ピッチ検出（チューナー） | `autoCorrelate` / `freqToNote` |
| `share.js` | URL共有 | `serializeState` / `deserializeState` / `encodeHash` / `decodeHash` / `shareUrl` |
| `storage.js` | 端末内保存 | `loadLibrary` / `addLibraryItem` / `removeLibraryItem` / `newId` |
| `audio.js` | Tone.js ラッパー | `playNote` / `playChord` / `playScale` / `setSoundType` / メトロノーム / 進行再生 |

### コード命名エンジン（`chordName.js`）の要点

単なるテーブル照合ではなく、**命名規則をプログラム化**している。任意の構成音の組み合わせに名前を付けられる。

- 解釈順: 3度 → 5度 → 7度 → テンションの階段（9/11/13）→ 6th/69/add → オルタード（♭9/♯9/♯11/♭13）→ 省略（no3/no5）。
- 各解釈に「複雑さスコア」を付け、最も単純な解釈を選ぶ。
- **分数コード**は構成音それぞれをルート候補にして解釈し、最良を選択。ベース（最初に選んだ音）以外がルートに選ばれたら `C/E` 形式で表記。
- 出力例: `Em9`, `C7(♭9)`, `G/B`, `Am7(♭13)`。

### 音声ラッパー（`audio.js`）

- `ensureAudio()` … 初回のユーザー操作内で `Tone.start()`。基本APIのみ使用。
- シンセ: `PolySynth(Tone.Synth)` + 軽いreverb。
- ギター: `Tone.Sampler`。`public/samples/guitar/{E2,A2,D3,G3,B3,E4}.mp3` を読み込む。**無ければ撥弦風シンセにフォールバック**（DAWで書き出した音源を置けば生音になる）。
- メトロノーム / 進行再生は `Tone.Transport` + `Tone.Loop`。進行再生は `Tone.Draw` で `onStep` を描画時刻に同期し、アプリ状態を更新して指板を追従させる。

---

## 7. コンポーネント（`src/components/`）

| コンポーネント | 役割 |
|---|---|
| `Fretboard.jsx` | 指板SVG（主役）。静的レイヤー＋構成音の円。動的弦数・左右反転（`mx()`）・タップ編集・パルス。 |
| `ControlPanel.jsx` | 上部コントロールの束ね。 |
| `RootSelector.jsx` | ルート12音。キー設定時は度数ローマ数字を併記。 |
| `KeySelector.jsx` | キー選択（`keyRoot`）。 |
| `ModeTabs.jsx` | コード/スケール/カスタム切替。カスタムへ切替時に構成音を引き継ぐ。 |
| `TypeSelect.jsx` | コード種類/スケール種類のドロップダウン。 |
| `ChordBuilder.jsx` | カスタムコードの構成音ピッカー（音名＋度数）。 |
| `BassSelector.jsx` | オンコードのベース音選択。 |
| `NotationTabs.jsx` | 英語/ドレミ/度数。 |
| `TuningSelector.jsx` | チューニング（プリセット＋各弦カスタム）。 |
| `SoundToggle.jsx` | 音色シンセ/ギター。 |
| `HandedToggle.jsx` | 利き手（左右反転）。 |
| `PlayButton.jsx` | 選択中を再生。 |
| `InfoBar.jsx` | コード記号＋日本語名＋構成音＋キー度数バッジ。 |
| `InversionsPanel.jsx` | 転回形・同構成音の別名コード。 |
| `ProgressionBar.jsx` | コード進行の入力・再生・移調。 |
| `DiatonicPanel.jsx` | ダイアトニックコード（キー共有）。 |
| `CircleOfFifths.jsx` | 五度圏。 |
| `ScaleSuggestPanel.jsx` | 進行→スケール提案。 |
| `Metronome.jsx` | メトロノーム。 |
| `Tuner.jsx` | チューナー（マイク入力）。 |
| `LibraryPanel.jsx` | マイライブラリ（保存）＋URL共有。 |

---

## 8. 実装済み機能（仕様の対応表）

すべて完了。`git log` の `[Phase N]` で追跡可能。

- **Phase 1（F1〜F7）** 指板表示 / ルート選択 / モード切替 / 種類選択 / 音再生 / 表記切替 / 情報表示。
- **Phase 2（F8〜F13）** チューニング切替（各弦カスタム含む） / 音色切替 / 表示範囲 / ダイアトニック / 五度圏 / メトロノーム。
- **Phase 3（F15〜F18）** 進行入力（テキスト＋追加） / 指板連動 / メトロノーム連動自動再生 / 移調。
- **Phase 4（F19, F21〜F25）** 保存 / リバースコード判定 / スケール提案 / チューナー / URL共有 / 多弦・左利き。

**仕様外の追加機能**（ユーザー要望）: カスタムコードモード、コード命名エンジン、ベース音セレクタ、転回形・別名パネル、指板タップ編集、キー選択＋度数表示、コード/カスタムの表記統一。

---

## 9. テスト（`tests/`, `node --test`）

49件。理論系の純粋関数を中心に回帰確認。ファイル別:

- **theory.test.js** … 付録A-8の検証値（開放弦のピッチクラス、Cメジャーの位置、MIDI値、Gメジャースケールの度数など）。
- **selection.test.js** … モード別インターバル解決、既知コード照合。
- **chordName.test.js** … 命名エンジン（基本〜13th、dim/aug/mM7/sus、オルタード、分数、ルート優先）。
- **phase2.test.js** … チューニング解決、`midiName`、ダイアトニック、`romanForChord`。
- **progression.test.js** … 進行パーサー（別名/分数/区切り/未知トークン）。
- **phase4.test.js** … 共有シリアライズのラウンドトリップ、スケール提案、ピッチ検出（合成波）。

理論を変更したら必ず回帰確認する（指板の音ズレはこのアプリの致命傷）。

---

## 10. 既知の制約・未実装

- **F20 アカウント制同期** … 将来。バックエンド設計が別途必要で未着手。
- **F14 コードのボイシング表示（CAGED/ダイアグラム）** … Phase 2完了条件外として保留。
- **進行入力③（五度圏を起点に進行を組む）** … F15の任意拡張。未実装。
- **チューナーの実マイク検証** … `autoCorrelate` は合成波でユニットテスト済みだが、実マイク入力での動作は開発環境の制約で未検証。実機での確認が必要。
- **クリップボード共有** … `navigator.clipboard.writeText` はセキュアコンテキストで動作。失敗時はURLハッシュ更新にフォールバック。

---

## 11. これからの進め方（推奨ロードマップ）

1. **仕上げ（推奨）** … アクセシビリティ点検（キーボード操作・コントラスト）、パフォーマンス（バンドルは gzip 約124KB、遅延ロードの余地）、実機のクロスブラウザ確認。
2. **F14 ボイシング表示** … CAGEDフォーム/コードダイアグラム。既存の指板ロジックを流用可能。
3. **進行入力③** … 五度圏クリックから進行に追加。`CircleOfFifths` と `ProgressionBar` を接続。
4. **チューナーの実機検証と精度改善** … 低音弦の安定化（ローパス/複数フレーム平均）。
5. **F20 同期** … 導入時はバックエンドを別設計（認証・保存API）。

---

## 12. デプロイ（§10）

```bash
npm run build   # dist/ を生成
```

- **Netlify** … `dist/` を Netlify Drop にドラッグ&ドロップ → 即URL発行。
- **Vercel** … GitHub push → リポジトリ連携で自動デプロイ。

このデプロイ作業のみ、アカウント作成・連携で人間（オーナー）の手が必要。

---

## 13. 規約

- **状態更新** … Context の `update` 経由のみ。直接いじらない。イミュータブル（新オブジェクトを返す）。
- **1ファイル1責務** … 指板描画ロジックを他コンポーネントに散らさない。`lib/` は副作用なし。
- **コミット** … 日本語・`[Phase N] 内容` プレフィックス。機能単位で小さく。
- **再開時** … `usefret-spec.md` → `git log` → ソースの順で現状把握。
