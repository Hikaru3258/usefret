# Usefret 開発仕様書（Claude Code 実装用）

**プロジェクト名：Usefret（ユースフレット）** — useful × fret ＝「役に立つ、指板の相棒」
ギタリスト向けの、指板を可視化して音を鳴らせる作曲・耳コピ支援Webアプリ。

---

## 0. このドキュメントについて（最初に読むこと）

- **対象読者**：このリポジトリで実装を進めるコーディングエージェント（Claude Code / Fable）。
- **役割**：本ドキュメントはプロジェクトの唯一の正となる仕様書。**セッションをまたいでも、このファイルだけ読めば作業を再開できる**ように書かれている。
- **配置**：リポジトリのルートに `SPEC.md`（または本ファイル名）として置く。
- **進め方の原則**：
  1. 実装は **Phase 1 → 2 → 3 → 4 の順**に進める。各Phaseの「受け入れ基準」（§8）を満たしてから次へ。
  2. 仕様に迷ったら、**付録A（検証済みロジック）を正とする**。付録のデータ・計算式はすでに検算済みなので、勝手に変えない。
  3. 各Phase・各機能の完了時に、**コミットメッセージへ `[Phase N]` を含める**。再開時は `git log` とソースを読んで進捗を把握する。
  4. 外部の音楽理論ライブラリ（tonal.js）は**必須ではない**。Phase 1〜3 は付録Aの自作データテーブルだけで完結する。導入は§9の条件を満たすときのみ。

---

## 1. プロダクト概要

単なるコード早見表ではなく、**「1枚の指板」を土台にして、その上にコード / スケール / 度数 / チューニングをレイヤーとして重ねて表示・再生する**ツール。全機能を1つのフレットボードに集約し、UIの一貫性を保つ。

用途は2本柱：
- **耳コピ支援**：聞き取った音・押さえ方が何なのかを知りたい／音で確かめたい
- **作曲支援**：キーやスケールから使える音を知りたい／コード進行を組み立てたい

### コアの体験（絶対に外さないこと）
1. **見える** — 選んだコード／スケールの構成音が指板上に正しく光る
2. **鳴る** — タップした音・選んだコード／スケールが実際に音として鳴る
3. **切り替わる** — 表記（英語 / ドレミ / 度数）とチューニングを切り替えても、表示が破綻せず追従する

---

## 2. 技術スタック（確定）

| 役割 | 使うもの | 指定 |
|---|---|---|
| フレームワーク | **React** | 18以上（最新安定版でよい） |
| ビルド/開発 | **Vite** | 最新安定版 |
| 言語 | **JavaScript（JSX）** | TypeScript化は任意。まずJSで開始 |
| 指板描画 | **SVG** | React要素として描画（外部描画ライブラリ不要） |
| 音の再生 | **Tone.js** | 最新安定版。**基本API（`PolySynth` / `triggerAttackRelease` / `Tone.start()` / `Tone.Frequency`）のみ使用**しバージョン差異を避ける |
| 音楽理論の計算 | **付録Aの自作テーブル** | 必須。tonal.js は任意（§9） |
| 状態管理 | **React Context** | まずContext。肥大化したらZustand等を検討（§9） |
| 端末内保存 | **localStorage / IndexedDB** | Phase 4で使用 |
| 公開 | **Vercel** または Netlify | §10 |

> 注：Tone.js はメジャーバージョンでAPIが変わることがある。導入後に `import * as Tone from "tone"` で読み込み、上記の基本APIだけで組むこと。凝った音源機能は使わない。

---

## 3. プロジェクト構造

以下を推奨構成とする（厳密一致でなくてよいが、この責務分割を守る）。

```
usefret/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── samples/              # ギター音源ファイル置き場（Phase 2で使用）
└── src/
    ├── main.jsx              # エントリポイント
    ├── App.jsx               # ルート。Provider配置と全体レイアウト
    ├── styles/
    │   └── theme.css         # デザイントークン＋グローバルスタイル（付録B）
    ├── data/
    │   ├── notes.js          # 音名（英語/ドレミ）・度数ラベル（付録A）
    │   ├── chords.js         # コード定義テーブル（付録A）
    │   ├── scales.js         # スケール定義テーブル（付録A）
    │   └── tunings.js        # チューニング定義（付録A）
    ├── lib/
    │   ├── fretboard.js      # 指板の位置計算（弦×フレット→音）（付録A）
    │   ├── theory.js         # 構成音セット・度数・ラベル変換（付録A）
    │   └── audio.js          # Tone.js ラッパー（初期化・単音・和音・スケール再生）
    ├── state/
    │   └── AppContext.jsx    # アプリ状態（Context + Provider + useApp フック）
    └── components/
        ├── Fretboard.jsx     # 指板（SVG）。静的レイヤー＋音の円レイヤー
        ├── ControlPanel.jsx  # 上部コントロールのまとめ
        ├── RootSelector.jsx  # ルート音の選択（12音）
        ├── ModeTabs.jsx      # コード / スケール 切替
        ├── TypeSelect.jsx    # コード種類 / スケール種類 の選択
        ├── NotationTabs.jsx  # 表記切替（英語 / ドレミ / 度数）
        ├── PlayButton.jsx    # 選択中を再生
        ├── InfoBar.jsx       # 選択中の情報（ルート＋種類名＋構成音）
        ├── TuningSelector.jsx    # チューニング選択（Phase 2）
        ├── SoundToggle.jsx       # 音色切替 シンセ/ギター（Phase 2）
        ├── Metronome.jsx         # メトロノーム（Phase 2）
        ├── CircleOfFifths.jsx    # 五度圏（Phase 2）
        ├── DiatonicPanel.jsx     # ダイアトニック表示（Phase 2）
        └── ProgressionBar.jsx    # コード進行の入力・再生（Phase 3）
```

---

## 4. アーキテクチャ / 設計方針

### 4.1 中心は「指板」
`Fretboard.jsx` が主役。アプリ状態（下記）を読み取り、構成音を描画する。他のコンポーネントは、アプリ状態を変更するだけ。**表示ロジックは指板に集約し、コントロール側は状態を変えるだけ**にする。

### 4.2 アプリ状態のデータモデル
`state/AppContext.jsx` で以下を保持し、`useApp()` フックで各コンポーネントに配る。

```js
{
  root: 0,            // ルートのピッチクラス 0..11 （0=C）
  mode: "chord",      // "chord" | "scale" | "custom"
  chordType: "M",     // data/chords.js のキー
  scaleType: "major", // data/scales.js のキー
  customIv: [0,4,7],  // カスタムコードのインターバル（0=ルートは常に含む）
  notation: "en",     // "en"(英語) | "do"(ドレミ) | "deg"(度数)
  tuning: "standard", // data/tunings.js のキー（Phase 2〜。カスタムは配列も許容）
  soundType: "synth", // "synth" | "guitar"（Phase 2〜）
  fretStart: 0,       // 表示開始フレット（スマホ用。Phase 2〜）
  fretEnd: 22,        // 表示終端フレット
  progression: [],    // コード進行 [{root, type}] （Phase 3〜）
}
```

- Phase 1で使うのは `root / mode / chordType / scaleType / notation` の5つ。残りは初期値のまま用意しておく。
- 状態更新は Context の setter（またはreducer）経由。コンポーネントから直接いじらない。

### 4.3 計算とデータの分離
- **データ定義**（音名・コード・スケール・チューニング）は `src/data/` に置き、ロジックから切り離す。
- **計算**（指板の位置、構成音セット、度数、ラベル変換）は `src/lib/` に純粋関数として置く。UIから独立させ、テストしやすくする。
- **音**は `src/lib/audio.js` に閉じ込め、UIは「この音を鳴らして」と呼ぶだけにする。

---

## 5. 音楽理論データ定義（実装で使用・検証済み）

**すべて付録Aに完全なコードを記載。実装時はそれをそのまま各ファイルへ配置すること。** ここでは要点のみ。

- 音は12個のピッチクラス（0=C 〜 11=B）で扱う。
- コード／スケールは「ルートからの半音インターバルの配列」で定義（例：メジャー=[0,4,7]、メジャースケール=[0,2,4,5,7,9,11]）。
- 指板の各ポジションの音 = `弦の開放弦MIDI + フレット番号`。ピッチクラス = `その値 % 12`。
- あるポジションが構成音かどうか = `(弦のピッチクラス + フレット) % 12` が「構成音セット」に含まれるか。
- 度数ラベル = `(そのピッチクラス - root + 12) % 12` を度数配列で引く（rootは常に "1"）。

> これらは試作で検算済み（例：Cメジャーは6弦上で 0・3・8・12フレット、5弦3フレット=C3=MIDI48、1弦0フレット=E4=MIDI64）。付録Aの期待値と一致することを必ず確認する。

---

## 6. 機能仕様（Phase別）

**優先度**：◎=Phase1(MVP) / ○=Phase2〜3 / △=Phase4以降

### Phase 1（MVP）— ◎

**F1. 指板表示（`Fretboard.jsx`）**
- SVGで描画。**デフォルト22フレット**（`fretEnd=22`。24まで拡張できる作りにする）。標準チューニング。
- 静的レイヤー：指板（木の質感）・フレット（真鍮）・ナット・ポジションマーク（3,5,7,9,12,15,17,19,21フレット。12はダブル）・6本の弦（低音弦ほど太く）・フレット番号・左端に開放弦名。
- 動的レイヤー：構成音のポジションにだけ円を描く。**ルートは強調色（グロー）**、他の構成音は控えめな色。円の中に現在の表記でラベルを出す。
- **円をタップするとその音が鳴る**（F5）。タップ時に軽い視覚フィードバック（リング拡散など）。
- スマホ幅では横スクロール（指板コンテナを `overflow-x: auto`、SVGに `min-width`）。

**F2. ルート選択（`RootSelector.jsx`）** — 12音のボタン。選択中を強調。押すと `root` を更新。

**F3. 表示モード切替（`ModeTabs.jsx`）** — 「コード / スケール」タブ。`mode` を更新。`TypeSelect` の中身と再生ボタンの文言を連動させる。

**F4. 種類選択（`TypeSelect.jsx`）** — `mode` に応じて、コード種類（chords.js）またはスケール種類（scales.js）のドロップダウン。選択で `chordType` / `scaleType` を更新。

**F5. 音の再生（`lib/audio.js` + `PlayButton.jsx`）**
- Tone.js。**初回のユーザー操作時に `await Tone.start()`** を実行（ブラウザのオーディオ制限対応）。
- シンセ音：`PolySynth(Tone.Synth)`、`oscillator: triangle`、プラッキーなエンベロープ（attack速め・decay短め）、軽いreverb。参照設定は付録A。
- API：`playNote(midi)` / `playChord(intervals, root)` / `playScale(intervals, root)`。
- `PlayButton`：コードモードなら和音を同時に、スケールモードなら1音ずつ順番に鳴らす。

**F6. 表記切替（`NotationTabs.jsx`）** — 「英語 / ドレミ / 度数」タブ。`notation` を更新。指板の円ラベルと InfoBar の表記が即座に切り替わる。度数はルートに連動する。

**F7. 情報表示（`InfoBar.jsx`）** — 「コード記号＋日本語名（キー）」と構成音一覧を、現在の表記で表示。ルートは強調。コードモードとカスタムモードで表記を統一（例: コードモードでセブンスを選ぶと「C7 セブンス（7）」。以前は「C セブンス」だった）。記号は `lib/chordName.js` の `nameIntervals` サフィックスを使い、ドレミ表記では音名がカナになる。

**F7+. カスタムコード（`ChordBuilder.jsx`・実装済みの追加機能）** — モードタブに「カスタム」を追加。ルートからの12音（半音）を「音名＋度数」の2段ラベルのボタンで並べ、タップで構成音をトグル選択できる（ルート=度数1は固定で外せない）。選択インターバルは `customIv` に保持し、ルート変更で移調（形が追従）する。指板・再生（和音）も `customIv` に連動。コード/スケールモードからカスタムへ切り替えると、`ModeTabs` が現在表示中の構成音（`activeIntervals`）を `customIv` に取り込むため、選択中のコードがそのまま引き継がれて編集を開始できる。

**F7++. コード命名エンジン（`lib/chordName.js`・実装済みの追加機能）** — 任意のインターバル集合をコード名の規則で命名するルールベースのエンジン。Phase 4 の F21（リバースコード判定）の中核を先行実装したもの。
- **解釈規則**：3度（M/m/sus4/sus2/no3）→ 5度（P5/♭5/♯5、dim・aug判定）→ 7度（♭7/M7/dim7のbb7）→ テンションの階段（7度があれば 2→9, 4th→11, 6th→13 と数字が伸びる）→ 6th/69/add9/add11 → オルタード（♭9, ♯9, ♯11, ♭13）→ 省略（no3/no5）。
- **分数コード**：構成音のそれぞれをルート候補として解釈し、名前の複雑さをスコア化して最良を選ぶ。最初に選んだ音（ベース）以外がルートに選ばれた場合は `C/E` 形式のオンコード表記。同スコアならベースをルートとする解釈を優先。
- API：`nameIntervals(iv)` / `analyzeChord(bassPc, iv)` / `chordSymbol(bassPc, iv, notation)`（純粋関数。テストは `tests/chordName.test.js`）。
- InfoBar はカスタムモードでこのエンジンのシンボル（例 `Em9`, `C7(♭9)`, `G/B`）を表示。既知テーブル一致時は日本語名も併記。
- あわせて `chords.js` にテンション系12種を追加（dim7, mM7, 7sus4, 69, M9, m9, 11, m11, 13, m13, 7b9, 7#9）。

**F7+++. ベース音セレクタ（`BassSelector.jsx`・実装済みの追加機能）** — オンコードを直感的に入力するためのUI。コード／カスタムモードで表示（スケールでは非表示）。ルートからの度数順に12音を「音名＋度数」ボタンで並べ、タップでベース音を指定（デフォルト＝ルート。再タップ／ルート選択で解除）。状態は `bass`（ピッチクラス、null=ルートと同じ）。
- 表示：InfoBar タイトルが `C/D` 形式になり、ベース音は**構成音かどうかに関わらず**指板とチップに専用スタイル（暗色＋真鍮縁）で表示（転回形の選択時もベースが視覚的に区別できる）。ベース音は指板タップ編集の削除対象外（再生のみ）。
- 再生：`playChord(root, iv, bassPc)` がベースをコードの1オクターブ下（MIDI 36〜47）に重ねる。
- 命名：ベース指定時はユーザーが選んだルートでコード部を命名し `/ベース` を付ける（例 C+D → `C/D`。自動再解釈で `D9sus4` 等に化けない）。ベース未指定のカスタムモードでは従来どおり命名エンジンが最良解釈（自動スラッシュ検出）を行う。

**F7++++. 転回形・別名パネル（`InversionsPanel.jsx`・実装済みの追加機能）** — InfoBar の下に、選択中のコードと同じ構成音の展開を表示するパネル（コード／カスタムモードのみ。スケール・構成音2音未満では非表示）。
- **転回形**：構成音を順にベースへ回した `C6 → C6/E → C6/G → C6/A` を「基本形／第N転回」ラベル付きチップで表示。タップで `bass` に適用（現在のベースをハイライト）。
- **同じ構成音の別名**：各構成音をルートに読み替えて `chords.js` の定義に一致するものを表示（例 C6 ↔ Am7。日本語名併記）。タップで読み替えを適用（コードモードなら root+chordType、カスタムなら root+customIv を移し替え。表示上の音は変わらない）。

**F7#. キー選択と度数表示（`KeySelector.jsx`・実装済みの追加機能）** — グローバル状態 `keyRoot`（メジャーキーのルートpc、null=未設定）。コントロールの「キー」セレクトで設定すると:
- ルート選択ボタンが2段表示になり、下段に**キーから見た度数**（ローマ数字 I〜VII、非ダイアトニックは♭付き）が出る。
- InfoBar に機能表記バッジ（例 キーC で Dm7 → `Cキー: ii7`。マイナーは小文字、dim は °）。導出は `lib/diatonic.js` の `romanForChord()`。
- ダイアトニックパネルのキーは keyRoot と共有（未設定時は現在のルートを仮キーとして表示）。

**F7+++++. 指板タップで構成音を編集（実装済みの追加機能）** — コード／カスタムモードで、指板の空白ポジションをタップするとその音が構成音に追加され、点灯中の音をタップすると構成音から外れる（コード表示中の編集は現在のインターバルを `customIv` に引き継いで自動的にカスタムモードへ移行）。
- ルートとベース音は削除不可で、タップすると従来どおり再生のみ。追加時は音が鳴り、削除時は無音（パルスのみ）。
- 空白ポジションはホバーで薄いゴースト円＋音名が見える。スケールモードでは編集無効（点灯音のタップ再生のみ）。

### Phase 2 — ○（コアの拡張）

**F8. チューニング切替（`TuningSelector.jsx` + tunings.js）** — 標準／半音下げ／全音下げ／ドロップD／DADGAD、および各弦カスタム。変更すると `tuning` が変わり、指板の全ポジション・音・度数が追従する。指板は開放弦MIDIの配列を差し替えるだけで再計算されるように作る。

**F9. 音色切替（`SoundToggle.jsx`）** — シンセ ⇄ ギター音源。ギター音源は `public/samples/` に音ファイルを置き、Tone.js の Sampler 系で再生。**シンセを先に完成させ、後からギター音源を追加**。切替は `soundType` で。

**F10. 表示範囲の可変（スマホ対応）** — `fretStart / fretEnd` で表示範囲をずらせるUI。狭い画面でも見やすくする。

**F11. ダイアトニック（`DiatonicPanel.jsx`）** — キー選択でダイアトニックコード7つを自動生成し、度数（I, ii, iii, IV, V, vi, vii°）を表示。タップでそのコードを指板に反映。

**F12. 五度圏（`CircleOfFifths.jsx`）** — 五度圏を円形に表示。キー選択・関係調の把握に使う。将来的にコード進行入力の起点にもする。

**F13. メトロノーム（`Metronome.jsx`）** — テンポ・拍子設定。Tone.js の Transport / Loop で実装。

**F14. コードのボイシング表示** — 同一コードの複数の押さえ方（ロー/ハイ、CAGED）とコードダイアグラム。

### Phase 3 — ○（進行・再生系）

**F15. コード進行入力（`ProgressionBar.jsx`）** — **入力方法は複数対応**。実装順は「①ボタンで選ぶ → ②テキスト入力（例：`C G Am F`）→ ③五度圏から選ぶ」。
**F16. 進行に沿った指板連動** — 再生位置に合わせて指板の構成音がタイムリーに切り替わる。
**F17. メトロノーム連動の自動再生** — 進行をテンポに乗せて鳴らしながら指板も切り替える（簡易バッキングトラック）。
**F18. 移調（トランスポーズ）** — 進行全体のキーをワンタッチで変更。

### Phase 4 — △（耳コピ支援・発展）

**F19. 保存** — 作ったコード・進行を **localStorage / IndexedDB に端末内保存**。マイライブラリ。
**F20. アカウント制同期**（将来） — 端末をまたいだ同期。導入時にバックエンドを別途設計。
**F21. リバースコード判定** — 指板で押さえた音からコード名を判定（テンション・分数コード込み）。
**F22. 進行→スケール提案** — 進行に合うスケール・アドリブ用の音を提案。
**F23. チューナー** — マイク入力のピッチ検出（Web Audio の AnalyserNode）。設定中のチューニングに目標音を連動。
**F24. 共有** — コード・進行をURL化して共有。
**F25. 多弦・左利き対応** — 7弦/ベース、指板の左右反転。

---

## 7. UI/UX ガイドライン

- **トーン**：ダーク基調。指板は「本物の指板」の質感（ローズウッドの木目＋真鍮フレット＋パールのポジションマーク）でリッチに見せ、周囲のUIは落ち着いた焦茶〜黒でまとめる。**主役は指板**。アクセントはゴールド/アンバー系。ルートは暖かいゴールドのグロー。
- **カラートークン / グローバルCSS**：付録Bに `theme.css` の内容を用意。これを起点に使う。
- **フォント**：本文はシステムサンセリフ、音名・度数・数値は monospace（メカニカルな精密感）。Webフォントは必須にしない。
- **レイアウト**：上にコントロール、中央に指板カード、下に InfoBar。コントロールは `flex-wrap` で折り返す。
- **レスポンシブ（重要）**：PC・スマホ両対応。指板は横長なので **スマホでは横スクロール**。ボタン類は縦に積まれても崩れないように。タップ領域は指で押しやすいサイズを確保。
- **モーション**：控えめに。音を鳴らしたときのパルス、コード/スケール切替時のフェード程度。
- **絵文字は使わない**（幾何学記号 ▶ 等はOK）。

---

## 8. 実装ロードマップと受け入れ基準

各Phaseは、下記の「完了条件」をすべて満たしたら完了とみなし、`[Phase N]` を付けてコミットする。

### Phase 1 完了条件 ✅（2026-07-21 完了）
- [x] Vite+Reactが起動し、指板が表示される（22フレット・標準チューニング）
- [x] ルート×（コード/スケール）×種類を選ぶと、構成音が**付録Aの検証値と一致する位置**に光る
- [x] ルートが視覚的に強調される
- [x] 表記（英語/ドレミ/度数）が切り替わり、度数はルートに連動する
- [x] 指板の音をタップすると**正しい高さ**の音が鳴る（例：5弦3フレット=C3）
- [x] 再生ボタンでコード（同時）／スケール（順次）が鳴る
- [x] スマホ幅で横スクロールして指板全体が見られる

### Phase 2 完了条件 ✅（2026-07-22 完了）
- [x] チューニング切替で指板・音・度数が正しく追従（半音下げ・ドロップD・DADGAD・カスタム）
- [x] シンセ⇄ギター音源を切り替えて再生できる（実音源が無い間は撥弦風シンセにフォールバック）
- [x] 表示開始フレットをずらせる（スマホで実用的）
- [x] ダイアトニックコードが度数付きで自動表示され、タップで指板に反映（パネル独自のキー選択・三和音/セブンス切替）
- [x] 五度圏が表示・機能する（外周メジャー/内周平行短調、タップでルート変更）
- [x] メトロノームがテンポ通りに鳴る（40〜240BPM・2/3/4/6拍子・1拍目アクセント）

### Phase 3 完了条件 ✅（2026-07-22 完了）
- [x] コード進行をボタン（現在のコードを追加）／テキスト（`C G Am F` 等をパース）で入力できる
- [x] 進行の再生に合わせて指板の構成音が切り替わる（onStep でアプリ状態を更新し追従）
- [x] メトロノーム連動でバッキングとして鳴る（クリック ON/OFF・1コードの拍数・ループ）
- [x] 進行の移調ができる（±半音で進行全体をトランスポーズ）

### Phase 4 完了条件 ✅（2026-07-22 完了）
- [x] コード・進行を端末内に保存・呼び出しできる（F19: localStorage `usefret.library.v1`、マイライブラリパネル）
- [x] 指板で押さえた音からコード名を判定できる（F21: カスタムモードの指板タップ→命名エンジンが再判定。テンション/分数込み）
- [x] F22 進行→スケール提案（`lib/suggest.js`。カバー数でランク、タップでスケール適用）
- [x] F23 チューナー（`lib/pitch.js` 自己相関＋getUserMedia。合成波でユニットテスト済み。実マイク検証は環境制約で未実施）
- [x] F24 URL共有（`lib/share.js`。状態をbase64ハッシュ化、起動時に復元。クリップボードコピー）
- [x] F25 多弦・左利き（7弦/ベース4弦チューニング追加、指板を動的弦数化＋左右反転）
- [ ] F20 アカウント制同期（将来・バックエンド必要のため未着手）

---

## 8.5 進捗ログ（実装済みの記録）

- **2026-07-21〜22: Phase 1 完了**。F1〜F7 実装、付録A-8の検証値で回帰テスト（`npm test` / node --test）。加えてユーザー要望により F7+（カスタムコード）、F7++（コード命名エンジン＋コードテーブル26種へ拡充）、F7+++（ベース音セレクタ）、F7++++（転回形・別名パネル）、F7+++++（指板タップ編集）を実装。テスト23件・ビルドともパス。
- **F9 の方針決定（2026-07-22）**: ギター音源はユーザーのDAWプラグインから書き出した音声ファイルを使う。`public/samples/guitar/` に `E2.mp3 A2.mp3 D3.mp3 G3.mp3 B3.mp3 E4.mp3`（開放弦6音。多いほど良い）を置けば Tone.Sampler が読み込む。ファイルが無い間は撥弦風シンセにフォールバック。外部からの音源ダウンロードはしない。
- **既知の検討事項**: 点灯音のタップが「削除」になったため、ルート以外の単音試聴の代替手段（長押し等）は将来検討。F14（ボイシング/CAGED）は §8 Phase 2 完了条件に含まれないため Phase 2 では後回し。
- **2026-07-22: Phase 2（F8〜F13）完了**。チューニングは `tuning` 状態がキー文字列またはMIDI配列（カスタム）を取り、`lib/fretboard.js` の `resolveOpenMidis()` で解決。表示範囲は `fretStart/fretEnd`（開始>0でナット・開放非表示、ウィンドウ正規化は `makePosAt`）。音色は `lib/audio.js` の `setSoundType()`＋Sampler（`public/samples/guitar/README.md` 参照）。ダイアトニックは `lib/diatonic.js`（純粋関数）。メトロノームは audio.js の Transport/Loop ラッパー。
- **2026-07-22: 追加でキー選択（F7#）＋カスタム切替時の構成音引き継ぎ＋InfoBar表記統一（コード/カスタムとも「C7 セブンス（7）」形式）を実装**。ダイアトニックのキーは `keyRoot` と共有に変更。
- **2026-07-22: 総点検チェックポイント** — テスト32件全パス、本番ビルド成功、git作業ツリークリーン、ブラウザ実機でレンダリング正常（実コンソールエラーなし）。Phase 3 に進む準備完了。
- **2026-07-22: Phase 4（F19, F21〜F25）完了**。保存 `lib/storage.js`（localStorage）＋`LibraryPanel.jsx`。リバース判定 F21 は既存のカスタムモード＋命名エンジンで達成。スケール提案 `lib/suggest.js`＋`ScaleSuggestPanel.jsx`。チューナー `lib/pitch.js`（自己相関、合成波テスト済み）＋`Tuner.jsx`（getUserMedia、実マイク検証は環境制約で未）。URL共有 `lib/share.js`（base64ハッシュ、`AppContext` 起動時に復元）。多弦・左利き＝`data/tunings.js` に7弦/ベース追加、`Fretboard.jsx` を動的弦数化＋`mx()` 左右反転、`handed` 状態＋`HandedToggle.jsx`。テスト49件・ビルドパス、実機で左利き反転・7弦・スケール提案・保存/共有ラウンドトリップ・F21再判定・チューナーUIを確認。F20（同期）はバックエンド必要のため未着手。
- **2026-07-22: Phase 3（F15〜F18）完了**。進行入力は `lib/parseChord.js`（テキスト→`{root,chordType,bass}`。空白/カンマ/縦棒区切り、分数コード対応、未知トークンは警告）＋「現在のコードを追加」ボタン。状態は `progression: [{root,chordType,bass,iv}]`。再生は `lib/audio.js` の `startProgression()`（Tone.Loop、1コード=n拍、Tone.Draw で `onStep` を描画同期→アプリ状態を更新して指板・InfoBar・ダイアトニック・五度圏が追従）。クリック（メトロノーム音）ON/OFF・ループ・移調（±半音で進行全体）対応。`ProgressionBar.jsx`。テスト40件・ビルドパス、モバイル横はみ出しなし、実機で入力/再生連動/移調を確認。テキスト入力→五度圏選択の起点化（仕様の入力方法③）は未実装（任意拡張）。

## 9. 開発ルール / 注意点

- **状態管理**：まず React Context（`state/AppContext.jsx`）で統一。props のバケツリレーを避ける。Context の再レンダリングが重くなる、または状態が複雑化したら Zustand の導入を検討（そのとき本仕様書に追記する）。
- **音楽理論ライブラリ（tonal.js）**：Phase 1〜3 は付録Aの自作テーブルで完結させ、依存を増やさない。**対応するコード/スケールを大幅に増やす、テンション/分数コードを網羅的に扱う等の段階で初めて** tonal.js 導入を検討する。導入する場合も、付録Aの位置計算（指板レイアウト）はそのまま使う。
- **コンポーネント分割**：§3の責務に沿う。1ファイル1責務。指板の描画ロジックを他コンポーネントに散らさない。
- **純粋関数**：`lib/` の関数は副作用なし・入出力が明確。UIやTone.jsに依存させない（テスト容易性のため）。
- **Tone.js**：`Tone.start()` は必ずユーザー操作イベント内で。基本APIのみ使用。音源の重い機能に依存しない。
- **ブラウザ保存**：localStorage/IndexedDB は本アプリ（通常のWebアプリ）では問題なく使える。保存はPhase 4まで実装しない。
- **検証**：ロジック変更時は付録Aの期待値で必ず回帰確認する。指板の音がズレる不具合は最優先で潰す（このアプリの信頼性の核）。
- **コミット**：機能/Phase単位で小さくコミットし、メッセージに `[Phase N] 内容` を含める。再開時の目印にする。
- **進捗把握**：新セッションでは本仕様書 → `git log` → ソースの順で現状を把握してから作業を続ける。

---

## 10. セットアップ・公開手順

### セットアップ（初回）
```bash
npm create vite@latest usefret -- --template react
cd usefret
npm install
npm install tone
npm run dev        # 開発サーバー起動（ブラウザでプレビュー）
```
（tonal.js は §9 の条件を満たしたときのみ `npm install tonal`）

### 公開（デプロイ）
```bash
npm run build      # dist/ に本番ビルドを生成
```
- **Netlify**：`dist/` フォルダを Netlify Drop にドラッグ&ドロップ → 即URL発行。
- **Vercel**：GitHubにpush → Vercelでリポジトリを連携すると、以降pushごとに自動デプロイ。
- ※このデプロイ作業のみ、アカウント作成・連携などで人間（オーナー）の手が必要。

---

## 付録A：検証済みロジック（そのまま使用）

### A-1. `src/data/notes.js`
```js
export const NOTES_EN = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
export const NOTES_DO = ["ド","ド#","レ","レ#","ミ","ファ","ファ#","ソ","ソ#","ラ","ラ#","シ"];
// ルートからの度数ラベル（index = ルートからの半音数）
export const DEGREES  = ["1","♭2","2","♭3","3","4","♭5","5","♭6","6","♭7","7"];
```

### A-2. `src/data/chords.js`
```js
// iv = ルートからの半音インターバル
export const CHORDS = {
  M:    { name: "メジャー",             iv: [0,4,7] },
  m:    { name: "マイナー",             iv: [0,3,7] },
  "7":  { name: "セブンス",             iv: [0,4,7,10] },
  M7:   { name: "メジャーセブンス",     iv: [0,4,7,11] },
  m7:   { name: "マイナーセブンス",     iv: [0,3,7,10] },
  m7b5: { name: "ハーフディミニッシュ", iv: [0,3,6,10] },
  dim:  { name: "ディミニッシュ",       iv: [0,3,6] },
  aug:  { name: "オーギュメント",       iv: [0,4,8] },
  sus4: { name: "サスフォー",           iv: [0,5,7] },
  sus2: { name: "サスツー",             iv: [0,2,7] },
  add9: { name: "アドナインス",         iv: [0,2,4,7] },
  "6":  { name: "シックス",             iv: [0,4,7,9] },
  m6:   { name: "マイナーシックス",     iv: [0,3,7,9] },
  "9":  { name: "ナインス",             iv: [0,2,4,7,10] },
};
```

### A-3. `src/data/scales.js`
```js
export const SCALES = {
  major:      { name: "メジャー（アイオニアン）",       iv: [0,2,4,5,7,9,11] },
  minor:      { name: "ナチュラルマイナー（エオリアン）", iv: [0,2,3,5,7,8,10] },
  majPenta:   { name: "メジャーペンタトニック",         iv: [0,2,4,7,9] },
  minPenta:   { name: "マイナーペンタトニック",         iv: [0,3,5,7,10] },
  blues:      { name: "ブルース",                       iv: [0,3,5,6,7,10] },
  dorian:     { name: "ドリアン",                       iv: [0,2,3,5,7,9,10] },
  phrygian:   { name: "フリジアン",                     iv: [0,1,3,5,7,8,10] },
  lydian:     { name: "リディアン",                     iv: [0,2,4,6,7,9,11] },
  mixolydian: { name: "ミクソリディアン",               iv: [0,2,4,5,7,9,10] },
  locrian:    { name: "ロクリアン",                     iv: [0,1,3,5,6,8,10] },
  harmMinor:  { name: "ハーモニックマイナー",           iv: [0,2,3,5,7,8,11] },
  melMinor:   { name: "メロディックマイナー",           iv: [0,2,3,5,7,9,11] },
};
```

### A-4. `src/data/tunings.js`
```js
// 各弦の開放弦MIDIノート。配列は「上から1弦(高音)→6弦(低音)」の順。
// 標準チューニング: 1弦E4=64, 2弦B3=59, 3弦G3=55, 4弦D3=50, 5弦A2=45, 6弦E2=40
export const TUNINGS = {
  standard:  { name: "標準 (EADGBE)",   open: [64,59,55,50,45,40] },
  halfDown:  { name: "半音下げ",         open: [63,58,54,49,44,39] },
  wholeDown: { name: "全音下げ",         open: [62,57,53,48,43,38] },
  dropD:     { name: "ドロップD",         open: [64,59,55,50,45,38] },
  dadgad:    { name: "DADGAD",          open: [62,57,55,50,45,38] },
};
// カスタムチューニングは open:[...] を直接差し替える。
```

### A-5. `src/lib/fretboard.js`
```js
// 表示するフレット数（0=開放弦を含む）。デフォルト22、最大24まで。
export const DEFAULT_FRETS = 22;

// 指定した弦・フレットの音のMIDIノート番号
export function midiAt(openMidiOfString, fret) {
  return openMidiOfString + fret;
}

// MIDI → ピッチクラス(0..11)
export function pitchClass(midi) {
  return ((midi % 12) + 12) % 12;
}
```

### A-6. `src/lib/theory.js`
```js
import { NOTES_EN, NOTES_DO, DEGREES } from "../data/notes.js";

// ルート(0..11)とインターバル配列から、構成音ピッチクラスのSetを作る
export function pcSet(root, intervals) {
  return new Set(intervals.map(i => (root + i) % 12));
}

// あるピッチクラスの表示ラベルを、表記モードに応じて返す
export function labelFor(pc, root, notation) {
  if (notation === "en") return NOTES_EN[pc];
  if (notation === "do") return NOTES_DO[pc];
  return DEGREES[(pc - root + 12) % 12]; // "deg"
}

// 構成音を「ルートからの並び順」でラベル化（InfoBar用）
export function chordToneLabels(root, intervals, notation) {
  return intervals.map(i => labelFor((root + i) % 12, root, notation));
}
```

### A-7. `src/lib/audio.js`（Tone.js ラッパー・参照実装）
```js
import * as Tone from "tone";

let synth = null;
let ready = false;

export async function ensureAudio() {
  if (ready) return;
  await Tone.start(); // 必ずユーザー操作イベント内で呼ばれること
  const reverb = new Tone.Reverb({ decay: 1.6, wet: 0.18 }).toDestination();
  synth = new Tone.PolySynth(Tone.Synth).connect(reverb);
  synth.set({
    oscillator: { type: "triangle" },
    envelope: { attack: 0.004, decay: 0.35, sustain: 0.18, release: 0.9 },
  });
  ready = true;
}

const noteName = (midi) => Tone.Frequency(midi, "midi").toNote();

export async function playNote(midi) {
  await ensureAudio();
  synth.triggerAttackRelease(noteName(midi), "8n");
}

// コード（同時に鳴らす）。ルートは C3(MIDI48) を基準にする。
export async function playChord(root, intervals) {
  await ensureAudio();
  const base = 48 + root;
  synth.triggerAttackRelease(intervals.map(i => noteName(base + i)), "2n");
}

// スケール（1音ずつ順番に。最後にオクターブ上のルートまで）
export async function playScale(root, intervals) {
  await ensureAudio();
  const base = 48 + root;
  const seq = [...intervals, 12];
  const now = Tone.now();
  seq.forEach((i, idx) => synth.triggerAttackRelease(noteName(base + i), "8n", now + idx * 0.26));
}
```

### A-8. 検証済みの期待値（回帰確認に使う）
標準チューニングで確認済み：
- 開放弦のピッチクラス：1弦→E, 2弦→B, 3弦→G, 4弦→D, 5弦→A, 6弦→E
- **Cメジャー[0,4,7]** の構成音：C, E, G
- **6弦（低E）上のCメジャーの位置**：0フレット(E) / 3フレット(G) / 8フレット(C) / 12フレット(E)
- **クリック音のMIDI**：5弦3フレット = 48（C3）／ 1弦0フレット = 64（E4）
- **Gメジャースケール（root=7, [0,2,4,5,7,9,11]）** の度数：G(1) A(2) B(3) C(4) D(5) E(6) F#(7)

> 実装後、これらが一致することを必ず確認する（指板の音ズレはこのアプリの致命傷）。

---

## 付録B：`src/styles/theme.css`（デザイントークン起点）

```css
:root {
  --bg-1: #15100b;
  --bg-2: #1e1710;
  --panel: #241b13;
  --panel-edge: #3a2c1d;
  --wood-hi: #4d3320;
  --wood-mid: #3a2617;
  --wood-lo: #291a10;
  --brass-1: #7d6231;
  --brass-2: #d3ac57;
  --brass-3: #f2d689;
  --pearl: #f2ede0;
  --cream: #ecdfc2;
  --root: #ffb340;      /* ルート音（グロー） */
  --root-deep: #ff8a2e;
  --text: #ddccb0;
  --text-dim: #8c7a60;
  --line: #3d3025;
  --font-display: system-ui, -apple-system, "Segoe UI",
                  "Hiragino Kaku Gothic ProN", "Yu Gothic", Meiryo, sans-serif;
  --font-mono: ui-monospace, "SF Mono", "Roboto Mono", Menlo, monospace;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  background:
    radial-gradient(1200px 500px at 50% -8%, #2a1f14 0%, transparent 60%),
    linear-gradient(180deg, var(--bg-2), var(--bg-1));
  background-attachment: fixed;
  color: var(--text);
  font-family: var(--font-display);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}
```

SVG指板の質感（真鍮フレットのグラデーション、パールのポジションマーク、木目、ルートのグローフィルター）は、この配色を使って `Fretboard.jsx` 内の `<defs>`（linearGradient / radialGradient / feGaussianBlur）で表現する。試作で確認済みの表現方針：
- 木：縦方向の茶グラデーション（`--wood-hi → --wood-mid → --wood-lo`）
- フレット：縦方向の真鍮グラデーション（暗ゴールド→明ゴールド→暗ゴールド）
- ナット：骨色（`--pearl` 系グラデーション）で太め
- ポジションマーク：パールの放射グラデーション
- 構成音の円：`--cream`／ルートの円：`--root` 系＋ぼかしフィルターでグロー

---

## まとめ（Claude Code への最終指示）
1. §10 でプロジェクトを作成し、§3 の構成を用意する。
2. 付録A・付録Bの定義を対応ファイルへ配置する。
3. **Phase 1** の F1〜F7 を実装し、§8のPhase 1完了条件（＝付録A-8の検証値一致）を満たす。
4. コミットに `[Phase 1]` を付ける。
5. 以降 Phase 2 → 3 → 4 を同様に進める。迷ったら付録Aを正とする。
