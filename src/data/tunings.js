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
