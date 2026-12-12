/* SEE BGM ― ムソルグスキー「展覧会の絵」より プロムナード（1874／パブリックドメイン）
   音符データは Mutopia Project の浄書版（出典 Dover Publications、Public Domain）MIDI から起こした。
   編曲ルール（2026-12-05 ユーザー指示）：単音禁止・和声は最低でも三度・基本4〜5声。
   全ての発音時点で「同時に鳴る音が4以上」かつ「三度の音程対が存在」を数値検証済み（802イベント）。
   層: 0=主旋律 1=内声 2=低音。FM音源の多重合成で鳴らす。 */
"use strict";
const PROM_BARS = [[[0.0,43,1.0,2],[0.0,55,1.0,1],[0.0,58,1.0,1],[0.0,62,1.0,1],[0.0,67,1.0,0],[1.0,45,1.0,2],[1.0,53,1.0,1],[1.0,57,1.0,1],[1.0,60,1.0,1],[1.0,65,1.0,0],[2.0,43,1.0,2],[2.0,55,1.0,1],[2.0,58,1.0,1],[2.0,62,1.0,1],[2.0,70,1.0,0],[3.0,41,1.0,2],[3.0,53,1.0,1],[3.0,60,1.0,1],[3.0,69,1.0,1],[3.0,72,0.5,0],[3.5,77,0.5,0],[4.0,38,1.0,2],[4.0,50,1.0,1],[4.0,65,1.0,1],[4.0,69,1.0,1],[4.0,74,1.0,0]],[[0.0,41,1.0,2],[0.0,53,1.0,1],[0.0,60,1.0,1],[0.0,69,1.0,1],[0.0,72,0.5,0],[0.5,77,0.5,0],[1.0,46,1.0,2],[1.0,58,1.0,1],[1.0,65,1.0,1],[1.0,70,1.0,1],[1.0,74,1.0,0],[2.0,43,1.0,2],[2.0,55,1.0,1],[2.0,62,1.0,1],[2.0,67,1.0,1],[2.0,70,1.0,0],[3.0,36,1.0,2],[3.0,48,1.0,1],[3.0,64,1.0,1],[3.0,67,1.0,1],[3.0,72,1.0,0],[4.0,40,1.0,2],[4.0,52,1.0,1],[4.0,55,1.0,1],[4.0,60,1.0,1],[4.0,67,1.0,0],[5.0,41,1.0,2],[5.0,53,1.0,1],[5.0,57,1.0,1],[5.0,60,1.0,1],[5.0,65,1.0,0]],[[0.0,43,1.0,2],[0.0,55,1.0,1],[0.0,58,1.0,1],[0.0,62,1.0,1],[0.0,67,1.0,0],[1.0,45,1.0,2],[1.0,53,1.0,1],[1.0,57,1.0,1],[1.0,60,1.0,1],[1.0,65,1.0,0],[2.0,43,1.0,2],[2.0,55,1.0,1],[2.0,58,1.0,1],[2.0,62,1.0,1],[2.0,70,1.0,0],[3.0,41,1.0,2],[3.0,53,1.0,1],[3.0,60,1.0,1],[3.0,69,1.0,1],[3.0,72,0.5,0],[3.5,77,0.5,0],[4.0,38,1.0,2],[4.0,50,1.0,1],[4.0,65,1.0,1],[4.0,69,1.0,1],[4.0,74,1.0,0]],[[0.0,41,1.0,2],[0.0,53,1.0,1],[0.0,60,1.0,1],[0.0,69,1.0,1],[0.0,72,0.5,0],[0.5,77,0.5,0],[1.0,46,1.0,2],[1.0,58,1.0,1],[1.0,65,1.0,1],[1.0,70,1.0,1],[1.0,74,1.0,0],[2.0,43,1.0,2],[2.0,55,1.0,1],[2.0,62,1.0,1],[2.0,67,1.0,1],[2.0,70,1.0,0],[3.0,36,1.0,2],[3.0,48,1.0,1],[3.0,64,1.0,1],[3.0,67,1.0,1],[3.0,72,1.0,0],[4.0,40,1.0,2],[4.0,52,1.0,1],[4.0,55,1.0,1],[4.0,60,1.0,1],[4.0,67,1.0,0],[5.0,41,1.0,2],[5.0,53,1.0,1],[5.0,57,1.0,1],[5.0,60,1.0,1],[5.0,65,1.0,0]],[[0.0,55,1.0,1],[0.0,60,1.0,1],[0.0,62,1.0,1],[0.0,65,1.0,0],[1.0,60,1.0,1],[1.0,62,1.0,1],[1.0,65,1.0,1],[1.0,67,1.0,0],[2.0,55,1.0,1],[2.0,60,1.0,1],[2.0,62,1.0,0],[2.0,65,1.0,1],[3.0,55,1.0,1],[3.0,60,1.0,1],[3.0,62,1.0,1],[3.0,65,0.5,0],[3.5,60,1.0,1],[3.5,62,1.0,1],[3.5,65,1.0,1],[3.5,67,0.5,0],[4.0,55,1.0,1],[4.0,60,1.0,0],[4.0,62,1.0,1],[4.0,65,1.0,1]],[[0.0,60,1.0,1],[0.0,62,1.0,1],[0.0,65,1.0,1],[0.0,67,0.5,0],[0.5,60,1.0,1],[0.5,62,1.0,1],[0.5,65,1.0,1],[0.5,69,0.5,0],[1.0,55,1.0,1],[1.0,60,1.0,1],[1.0,62,1.0,1],[1.0,65,1.0,0],[2.0,41,1.0,2],[2.0,53,1.0,1],[2.0,57,1.0,1],[2.0,65,1.0,1],[2.0,77,1.0,0],[3.0,46,1.0,2],[3.0,58,1.0,1],[3.0,65,1.0,1],[3.0,74,1.0,0],[4.0,43,1.0,2],[4.0,55,1.0,1],[4.0,58,1.0,1],[4.0,65,1.0,1],[4.0,72,0.5,0],[4.5,70,0.5,0],[5.0,41,1.0,2],[5.0,53,1.0,1],[5.0,57,1.0,1],[5.0,60,1.0,1],[5.0,65,1.0,0]],[[0.0,55,1.0,1],[0.0,62,1.0,1],[0.0,63,1.0,1],[0.0,65,1.0,0],[1.0,62,1.0,1],[1.0,63,1.0,1],[1.0,65,1.0,1],[1.0,67,1.0,0],[2.0,55,1.0,1],[2.0,62,1.0,0],[2.0,63,1.0,1],[2.0,65,1.0,1],[3.0,55,1.0,1],[3.0,62,1.0,1],[3.0,63,1.0,1],[3.0,65,0.5,0],[3.5,62,1.0,1],[3.5,63,1.0,1],[3.5,65,1.0,1],[3.5,67,0.5,0],[4.0,55,1.0,1],[4.0,62,1.0,1],[4.0,63,1.0,0],[4.0,65,1.0,1]],[[0.0,60,1.0,1],[0.0,61,1.0,1],[0.0,63,1.0,1],[0.0,70,0.5,0],[0.5,61,1.0,1],[0.5,63,1.0,1],[0.5,65,1.0,1],[0.5,72,0.5,0],[1.0,60,1.0,1],[1.0,61,1.0,1],[1.0,63,1.0,1],[1.0,68,1.0,0],[2.0,44,1.0,2],[2.0,56,1.0,1],[2.0,60,1.0,1],[2.0,68,1.0,1],[2.0,80,1.0,0],[3.0,49,1.0,2],[3.0,61,1.0,1],[3.0,68,1.0,1],[3.0,77,1.0,0],[4.0,46,1.0,2],[4.0,58,1.0,1],[4.0,62,1.0,1],[4.0,68,1.0,1],[4.0,75,0.5,0],[4.5,73,0.5,0],[5.0,44,1.0,2],[5.0,56,1.0,1],[5.0,60,1.0,1],[5.0,68,1.0,0]],[[0.0,30,2.0,2],[0.0,42,2.0,1],[0.0,56,1.0,1],[0.0,63,3.0,1],[0.0,68,1.0,0],[1.0,58,1.0,1],[1.0,70,1.0,0],[2.0,29,1.0,2],[2.0,41,1.0,1],[2.0,56,1.0,1],[2.0,68,1.0,0],[3.0,30,1.0,2],[3.0,42,1.0,1],[3.0,58,0.5,1],[3.0,63,3.0,1],[3.0,70,0.5,0],[3.5,60,0.5,1],[3.5,72,0.5,0],[4.0,30,1.0,2],[4.0,42,1.0,1],[4.0,75,0.5,0],[4.5,58,0.5,1],[4.5,70,0.5,0],[5.0,42,1.0,2],[5.0,54,1.0,1],[5.0,56,1.0,1],[5.0,68,1.0,0]],[[0.0,41,0.5,2],[0.0,53,0.5,1],[0.0,61,0.5,1],[0.0,65,0.5,1],[0.0,68,0.5,1],[0.0,73,0.5,0],[0.5,39,0.5,2],[0.5,51,0.5,1],[0.5,63,0.5,1],[0.5,68,0.5,1],[0.5,72,0.5,1],[0.5,75,0.5,0],[1.0,37,1.0,2],[1.0,49,1.0,1],[1.0,65,0.5,1],[1.0,68,0.5,1],[1.0,73,0.5,1],[1.0,77,0.5,0],[1.5,65,1.0,1],[1.5,68,0.5,1],[1.5,80,0.5,0],[2.0,39,0.5,2],[2.0,51,0.5,1],[2.0,66,0.5,1],[2.0,70,0.5,1],[2.0,75,0.5,1],[2.0,78,0.5,0],[2.5,41,0.5,2],[2.5,53,0.5,1],[2.5,65,0.5,1],[2.5,68,0.5,1],[2.5,73,0.5,1],[2.5,77,0.5,0],[3.0,44,1.0,2],[3.0,56,1.0,1],[3.0,63,0.5,1],[3.0,68,0.5,1],[3.0,72,0.5,1],[3.0,75,0.5,0],[3.5,60,1.0,1],[3.5,66,0.5,1],[3.5,78,0.5,0],[4.0,46,1.0,2],[4.0,58,1.0,1],[4.0,65,0.5,1],[4.0,70,0.5,1],[4.0,73,0.5,1],[4.0,77,0.5,0],[4.5,61,0.5,1],[4.5,73,0.5,0],[5.0,44,1.0,2],[5.0,56,1.0,1],[5.0,63,1.0,1],[5.0,68,1.0,1],[5.0,72,1.0,1],[5.0,75,1.0,0]],[[0.0,30,2.0,2],[0.0,42,2.0,1],[0.0,56,1.0,1],[0.0,63,3.0,1],[0.0,68,1.0,0],[1.0,58,1.0,1],[1.0,70,1.0,0],[2.0,29,1.0,2],[2.0,41,1.0,1],[2.0,56,1.0,1],[2.0,68,1.0,0],[3.0,30,1.0,2],[3.0,42,1.0,1],[3.0,58,0.5,1],[3.0,63,1.5,1],[3.0,70,0.5,0],[3.5,60,0.5,1],[3.5,72,0.5,0],[4.0,42,0.5,2],[4.0,54,0.5,1],[4.0,75,0.5,0],[4.5,58,0.5,1],[4.5,60,1.0,1],[4.5,63,1.0,1],[4.5,70,0.5,0]],[[0.0,34,2.0,2],[0.0,46,2.0,1],[0.0,60,1.0,1],[0.0,67,3.0,1],[0.0,72,1.0,0],[1.0,62,1.0,1],[1.0,74,1.0,0],[2.0,33,1.0,2],[2.0,45,1.0,1],[2.0,60,1.0,1],[2.0,72,1.0,0],[3.0,34,1.0,2],[3.0,46,1.0,1],[3.0,62,0.5,1],[3.0,67,3.0,1],[3.0,74,0.5,0],[3.5,65,0.5,1],[3.5,77,0.5,0],[4.0,34,1.0,2],[4.0,46,1.0,1],[4.0,79,0.5,0],[4.5,62,0.5,1],[4.5,74,0.5,0],[5.0,46,1.0,2],[5.0,58,1.0,1],[5.0,60,1.0,1],[5.0,72,1.0,0]],[[0.0,45,0.5,2],[0.0,57,0.5,1],[0.0,65,0.5,1],[0.0,69,0.5,1],[0.0,72,0.5,1],[0.0,77,0.5,0],[0.5,43,0.5,2],[0.5,55,0.5,1],[0.5,67,0.5,1],[0.5,72,0.5,1],[0.5,76,0.5,1],[0.5,79,0.5,0],[1.0,41,1.0,2],[1.0,53,1.0,1],[1.0,69,0.5,1],[1.0,72,0.5,1],[1.0,77,0.5,1],[1.0,81,0.5,0],[1.5,57,1.0,1],[1.5,72,0.5,1],[1.5,84,0.5,0],[2.0,43,0.5,2],[2.0,55,0.5,1],[2.0,70,0.5,1],[2.0,74,0.5,1],[2.0,79,0.5,1],[2.0,82,0.5,0],[2.5,45,0.5,2],[2.5,57,0.5,1],[2.5,69,0.5,1],[2.5,72,0.5,1],[2.5,77,0.5,1],[2.5,81,0.5,0],[3.0,48,1.0,2],[3.0,60,1.0,1],[3.0,67,0.5,1],[3.0,72,0.5,1],[3.0,76,0.5,1],[3.0,79,0.5,0],[3.5,63,1.0,1],[3.5,70,0.5,1],[3.5,82,0.5,0],[4.0,50,1.0,2],[4.0,62,1.0,1],[4.0,69,0.5,1],[4.0,74,0.5,1],[4.0,77,0.5,1],[4.0,81,0.5,0],[4.5,65,0.5,1],[4.5,77,0.5,0],[5.0,48,1.0,2],[5.0,60,1.0,1],[5.0,67,1.0,1],[5.0,72,1.0,1],[5.0,76,1.0,1],[5.0,79,1.0,0]],[[0.0,45,1.0,2],[0.0,57,1.0,1],[0.0,69,1.0,1],[0.0,72,1.0,1],[0.0,81,0.5,0],[0.5,76,0.5,0],[1.0,46,1.0,2],[1.0,58,1.0,1],[1.0,65,1.0,1],[1.0,74,1.0,1],[1.0,77,1.0,0],[2.0,41,1.0,2],[2.0,53,1.0,1],[2.0,69,1.0,1],[2.0,72,1.0,1],[2.0,81,1.0,0],[3.0,43,1.0,2],[3.0,55,1.0,1],[3.0,64,1.0,1],[3.0,70,1.0,1],[3.0,74,1.0,0],[4.0,41,1.0,2],[4.0,53,1.0,1],[4.0,69,1.0,1],[4.0,72,1.0,1],[4.0,81,1.0,0],[5.0,43,1.0,2],[5.0,55,1.0,1],[5.0,64,1.0,1],[5.0,70,1.0,1],[5.0,74,1.0,0]],[[0.0,38,1.0,2],[0.0,50,1.0,1],[0.0,65,1.0,1],[0.0,69,1.0,1],[0.0,77,0.5,0],[0.5,72,0.5,0],[1.0,43,1.0,2],[1.0,55,1.0,1],[1.0,65,1.0,1],[1.0,70,1.0,1],[1.0,74,1.0,0],[2.0,38,1.0,2],[2.0,50,1.0,1],[2.0,65,1.0,1],[2.0,69,1.0,1],[2.0,77,1.0,0],[3.0,43,1.0,2],[3.0,55,1.0,1],[3.0,65,1.0,1],[3.0,70,1.0,1],[3.0,74,1.0,0],[4.0,38,1.0,2],[4.0,50,1.0,1],[4.0,65,1.0,1],[4.0,69,1.0,1],[4.0,77,0.5,0],[4.5,72,0.5,0],[5.0,43,1.0,2],[5.0,55,1.0,1],[5.0,65,1.0,1],[5.0,70,1.0,1],[5.0,74,1.0,0]],[[0.0,36,1.0,2],[0.0,48,1.0,1],[0.0,63,0.5,1],[0.0,67,1.0,1],[0.0,72,1.0,0],[0.5,64,0.5,0],[1.0,41,1.0,2],[1.0,53,1.0,1],[1.0,60,1.0,1],[1.0,65,1.0,1],[1.0,69,1.0,0],[2.0,43,1.0,2],[2.0,55,1.0,1],[2.0,62,1.0,1],[2.0,65,1.0,1],[2.0,70,1.0,0],[3.0,36,1.0,2],[3.0,48,1.0,1],[3.0,63,0.5,1],[3.0,67,1.0,1],[3.0,72,1.0,0],[3.5,64,0.5,0],[4.0,41,1.0,2],[4.0,53,1.0,1],[4.0,60,1.0,1],[4.0,65,1.0,1],[4.0,69,1.0,0],[5.0,43,1.0,2],[5.0,55,1.0,1],[5.0,62,1.0,1],[5.0,65,1.0,1],[5.0,70,0.5,0],[5.5,74,0.5,0]],[[0.0,36,1.0,2],[0.0,48,1.0,1],[0.0,64,1.0,1],[0.0,67,1.0,1],[0.0,72,1.0,0],[1.0,41,1.0,2],[1.0,60,1.0,1],[1.0,62,1.0,1],[1.0,65,1.0,1],[1.0,69,1.0,0],[2.0,36,1.0,2],[2.0,48,1.0,1],[2.0,64,1.0,1],[2.0,67,1.0,1],[2.0,72,1.0,0],[3.0,29,1.0,2],[3.0,41,1.0,1],[3.0,57,1.0,1],[3.0,65,1.0,1],[3.0,77,1.0,0],[4.0,31,1.0,2],[4.0,43,1.0,1],[4.0,63,0.5,1],[4.0,67,0.5,1],[4.0,70,0.5,1],[4.0,75,0.5,0],[4.5,58,1.0,1],[4.5,62,0.5,1],[4.5,74,0.5,0],[5.0,33,0.5,2],[5.0,45,0.5,1],[5.0,60,0.5,1],[5.0,65,0.5,1],[5.0,69,0.5,1],[5.0,72,0.5,0],[5.5,34,0.5,2],[5.5,46,0.5,1],[5.5,62,0.5,1],[5.5,65,0.5,1],[5.5,70,0.5,0]],[[0.0,33,1.0,2],[0.0,45,1.0,1],[0.0,60,1.0,1],[0.0,65,1.0,1],[0.0,72,1.0,0],[1.0,34,1.0,2],[1.0,46,1.0,1],[1.0,62,1.0,1],[1.0,65,1.0,1],[1.0,74,1.0,0],[2.0,33,1.0,2],[2.0,45,1.0,1],[2.0,65,1.0,1],[2.0,69,1.0,1],[2.0,72,1.0,1],[2.0,77,1.0,0],[3.0,31,1.0,2],[3.0,43,1.0,1],[3.0,67,0.5,1],[3.0,70,0.5,1],[3.0,75,0.5,1],[3.0,79,0.5,0],[3.5,70,0.5,1],[3.5,82,0.5,0],[4.0,29,1.0,2],[4.0,41,1.0,1],[4.0,57,1.0,1],[4.0,65,1.0,1],[4.0,77,1.0,0],[5.0,31,1.0,2],[5.0,43,1.0,1],[5.0,58,1.0,1],[5.0,67,1.0,1],[5.0,79,1.0,0]],[[0.0,29,1.0,2],[0.0,41,1.0,1],[0.0,57,1.0,1],[0.0,65,1.0,1],[0.0,77,1.0,0],[1.0,31,1.0,2],[1.0,43,1.0,1],[1.0,63,0.5,1],[1.0,67,0.5,1],[1.0,70,0.5,1],[1.0,75,0.5,0],[1.5,58,1.0,1],[1.5,62,0.5,1],[1.5,74,0.5,0],[2.0,33,0.5,2],[2.0,45,0.5,1],[2.0,60,0.5,1],[2.0,65,0.5,1],[2.0,69,0.5,1],[2.0,72,0.5,0],[2.5,34,0.5,2],[2.5,46,0.5,1],[2.5,62,0.5,1],[2.5,65,0.5,1],[2.5,70,0.5,0],[3.0,33,1.0,2],[3.0,45,1.0,1],[3.0,60,1.0,1],[3.0,65,1.0,1],[3.0,72,1.0,0],[4.0,34,1.0,2],[4.0,46,1.0,1],[4.0,62,1.0,1],[4.0,65,1.0,1],[4.0,74,1.0,0],[5.0,33,1.0,2],[5.0,45,1.0,1],[5.0,65,1.0,1],[5.0,69,1.0,1],[5.0,72,1.0,1],[5.0,77,1.0,0]],[[0.0,31,1.0,2],[0.0,43,1.0,1],[0.0,67,0.5,1],[0.0,70,0.5,1],[0.0,75,0.5,1],[0.0,79,0.5,0],[0.5,70,0.5,1],[0.5,82,0.5,0],[1.0,29,1.0,2],[1.0,41,1.0,1],[1.0,57,1.0,1],[1.0,65,1.0,1],[1.0,77,1.0,0],[2.0,31,1.0,2],[2.0,43,1.0,1],[2.0,58,1.0,1],[2.0,67,1.0,1],[2.0,79,1.0,0],[3.0,29,1.0,2],[3.0,41,1.0,1],[3.0,57,1.0,1],[3.0,65,1.0,1],[3.0,77,1.0,0],[4.0,55,1.0,2],[4.0,63,1.0,1],[4.0,65,1.0,1],[4.0,67,1.0,0],[5.0,53,1.0,2],[5.0,55,1.0,1],[5.0,63,1.0,1],[5.0,65,1.0,0]],[[0.0,36,1.0,2],[0.0,48,1.0,1],[0.0,67,0.5,1],[0.0,70,0.5,1],[0.0,76,0.5,1],[0.0,79,0.5,0],[0.5,63,1.0,1],[0.5,70,0.5,1],[0.5,82,0.5,0],[1.0,29,1.0,2],[1.0,41,1.0,1],[1.0,57,1.0,1],[1.0,65,1.0,1],[1.0,77,1.0,0],[2.0,31,1.0,2],[2.0,43,1.0,1],[2.0,58,1.0,1],[2.0,67,1.0,1],[2.0,79,1.0,0],[3.0,29,1.0,2],[3.0,41,1.0,1],[3.0,57,1.0,1],[3.0,65,1.0,1],[3.0,77,1.0,0],[4.0,39,1.0,2],[4.0,51,1.0,1],[4.0,58,1.0,1],[4.0,63,1.0,1],[4.0,67,1.0,0],[5.0,41,1.0,2],[5.0,53,1.0,1],[5.0,57,1.0,1],[5.0,60,1.0,1],[5.0,65,1.0,0]],[[0.0,38,1.0,2],[0.0,50,1.0,1],[0.0,58,1.0,1],[0.0,65,1.0,1],[0.0,70,1.0,0],[1.0,36,1.0,2],[1.0,48,1.0,1],[1.0,60,0.5,1],[1.0,65,0.5,1],[1.0,69,0.5,1],[1.0,72,0.5,0],[1.5,63,1.0,1],[1.5,65,0.5,1],[1.5,77,0.5,0],[2.0,34,1.0,2],[2.0,46,1.0,1],[2.0,62,1.0,1],[2.0,65,1.0,1],[2.0,70,1.0,1],[2.0,74,1.0,0],[3.0,33,1.0,2],[3.0,45,1.0,1],[3.0,60,0.5,1],[3.0,65,0.5,1],[3.0,69,0.5,1],[3.0,72,0.5,0],[3.5,65,0.5,1],[3.5,77,0.5,0],[4.0,31,1.0,2],[4.0,43,1.0,1],[4.0,62,1.0,1],[4.0,65,1.0,1],[4.0,70,1.0,1],[4.0,74,1.0,0],[5.0,43,1.0,2],[5.0,55,1.0,1],[5.0,58,1.0,1],[5.0,62,1.0,1],[5.0,65,1.0,1],[5.0,70,1.0,0]],[[0.0,36,1.0,2],[0.0,48,1.0,1],[0.0,60,1.0,1],[0.0,63,1.0,1],[0.0,67,1.0,1],[0.0,72,1.0,0],[1.0,40,1.0,2],[1.0,52,1.0,1],[1.0,55,1.0,1],[1.0,60,1.0,1],[1.0,64,1.0,1],[1.0,67,1.0,0],[2.0,41,1.0,2],[2.0,53,1.0,1],[2.0,57,1.0,1],[2.0,60,1.0,1],[2.0,65,1.0,0],[3.0,34,1.0,2],[3.0,46,1.0,1],[3.0,55,1.0,1],[3.0,62,1.0,1],[3.0,67,1.0,0],[4.0,33,1.0,2],[4.0,45,1.0,1],[4.0,57,1.0,1],[4.0,60,1.0,1],[4.0,65,1.0,0],[5.0,31,1.0,2],[5.0,43,1.0,1],[5.0,58,1.0,1],[5.0,62,1.0,1],[5.0,70,1.0,0]],[[0.0,29,1.0,2],[0.0,41,1.0,1],[0.0,60,0.5,1],[0.0,65,0.5,1],[0.0,69,0.5,1],[0.0,72,0.5,0],[0.5,57,1.0,1],[0.5,65,0.5,1],[0.5,77,0.5,0],[1.0,34,1.0,2],[1.0,46,1.0,1],[1.0,62,1.0,1],[1.0,65,1.0,1],[1.0,70,1.0,1],[1.0,74,1.0,0],[2.0,43,1.0,2],[2.0,55,1.0,1],[2.0,58,1.0,1],[2.0,62,1.0,1],[2.0,67,1.0,1],[2.0,70,1.0,0],[3.0,36,1.0,2],[3.0,48,1.0,1],[3.0,63,1.0,1],[3.0,67,1.0,1],[3.0,72,1.0,1],[3.0,75,1.0,0],[4.0,41,1.0,2],[4.0,53,1.0,1],[4.0,60,1.0,1],[4.0,65,1.0,1],[4.0,69,1.0,1],[4.0,72,1.0,0],[5.0,46,1.0,2],[5.0,58,1.0,1],[5.0,62,1.0,1],[5.0,65,1.0,1],[5.0,70,1.0,0]]];
const PROM_BAR_BEATS = [5,6,5,6,5,6,5,6,6,6,5,6,6,6,6,6,6,6,6,6,6,6,6,6];
const TRACKS = {
  promenade: { bars: PROM_BARS, barBeats: PROM_BAR_BEATS, beatSec: 0.69 },
  march: null, /* ラデツキー行進曲：音符データのパブリックドメイン出典を確認でき次第、ここに入れる */
};
const MARCH_COUNTRIES = {}; /* 式典・軍隊の国 → 'march'（データ投入時に有効化） */
function mf(n) { return 440 * Math.pow(2, (n - 69) / 12); }
function fmPiano(ctx, dests, t, freq, { dur = 2, gain = .08 } = {}) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + .006);
  g.gain.exponentialRampToValueAtTime(Math.max(gain * .26, .0005), t + Math.min(1, dur * .55));
  g.gain.exponentialRampToValueAtTime(.0004, t + dur + 1.2);
  for (const d of dests) g.connect(d);
  const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = freq;
  const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = freq;
  const mg = ctx.createGain();
  mg.gain.setValueAtTime(freq * 2.6, t);
  mg.gain.exponentialRampToValueAtTime(freq * .35, t + .5);
  mod.connect(mg); mg.connect(car.frequency);
  car.connect(g); car.start(t); mod.start(t);
  car.stop(t + dur + 1.4); mod.stop(t + dur + 1.4);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0, t);
  g2.gain.linearRampToValueAtTime(gain * .32, t + .004);
  g2.gain.exponentialRampToValueAtTime(.0004, t + .45);
  for (const d of dests) g2.connect(d);
  const c2 = ctx.createOscillator(); c2.type = 'sine'; c2.frequency.value = freq * 2;
  const m2 = ctx.createOscillator(); m2.type = 'sine'; m2.frequency.value = freq * 2;
  const mg2 = ctx.createGain();
  mg2.gain.setValueAtTime(freq * 3.5, t);
  mg2.gain.exponentialRampToValueAtTime(freq * .4, t + .18);
  m2.connect(mg2); mg2.connect(c2.frequency);
  c2.connect(g2); c2.start(t); m2.start(t); c2.stop(t + .6); m2.stop(t + .6);
}
function fmSoft(ctx, dests, t, freq, { dur = 2, gain = .05 } = {}) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + .05);
  g.gain.exponentialRampToValueAtTime(Math.max(gain * .4, .0005), t + Math.min(1.2, dur * .6));
  g.gain.exponentialRampToValueAtTime(.0004, t + dur + .8);
  for (const d of dests) g.connect(d);
  const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = freq;
  const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = freq * 2;
  const mg = ctx.createGain();
  mg.gain.setValueAtTime(freq * .9, t);
  mg.gain.exponentialRampToValueAtTime(freq * .2, t + .6);
  mod.connect(mg); mg.connect(car.frequency);
  car.connect(g); car.start(t); mod.start(t);
  car.stop(t + dur + 1); mod.stop(t + dur + 1);
}
/* 編曲テンプレート適用（2026-12-13 採用、試聴版で承認済み）：
   旋律のオクターブシャドウ／フレーズ強弱／属和音での内声の緊張と解決／
   低音のピチカート＋4分パルス／山への駆け上がり／残響2.4秒／旋律ディレイ。
   音符データ（PROM_BARS）は無変更。数値は試聴版のレンダリングと同一。 */
const PROM_ARR = {
  tension: [2, 4, 6, 10, 19, 24],   /* 属和音（F）が低音に来る小節（1始まり） */
  release: [1, 3, 5, 7, 11, 20],    /* その直後の小節（1はループ頭） */
  runups: [[9, 10], [12, 13], [24, 1]], /* [直前の小節, 到達点の小節] */
  scale: [10, 0, 2, 3, 5, 7, 9],    /* 変ロ長調のピッチクラス */
};
function phraseCurve(barStart, barBeats, beat) {
  const NB = barBeats.length;
  let s = 0, e = barStart[NB - 1] + barBeats[NB - 1];
  for (let p = 0; p < NB; p += 4) { const pe = barStart[Math.min(p + 3, NB - 1)] + barBeats[Math.min(p + 3, NB - 1)]; if (beat >= barStart[p] && beat < pe) { s = barStart[p]; e = pe; break; } }
  const x = (beat - s) / (e - s);
  return x < .72 ? .82 + (1.15 - .82) * (x / .72) : 1.15 + (.90 - 1.15) * ((x - .72) / .28);
}
const BGM = {
  ctx: null, bus: null, verbSend: null, delaySend: null, timer: null,
  enabled: localStorage.getItem('see-bgm') !== 'off',
  started: false, playing: false, trackName: 'promenade', events: [], totalBeats: 0,
  nextIdx: 0, nextTime: 0, notesPlayed: 0, curCountry: null,
  buildEvents(name) {
    const tr = TRACKS[name]; this.events = []; let pos = 0;
    const barStart = [];
    tr.bars.forEach((bar, bi) => {
      barStart.push(pos);
      for (const [bib, n, len, layer] of bar) this.events.push([pos + bib, n, len, layer, 1]);
      pos += tr.barBeats[bi];
    });
    this.totalBeats = pos; this.beatSec = tr.beatSec;
    if (name === 'promenade') this.arrangePromenade(tr, barStart);
    this.events.sort((a, b) => a[0] - b[0]);
  },
  arrangePromenade(tr, barStart) {
    const A = PROM_ARR, out = [];
    const firstBass = bi => {
      const ev = this.events.filter(e => e[3] === 2 && e[0] >= barStart[bi] && e[0] < barStart[bi] + tr.barBeats[bi]);
      if (!ev.length) return null;
      const fb = Math.min(...ev.map(e => e[0]));
      return Math.min(...ev.filter(e => Math.abs(e[0] - fb) < .001).map(e => e[1]));
    };
    for (const e of this.events) {
      const bi = barStart.findIndex((s, i) => e[0] >= s && e[0] < s + tr.barBeats[i]);
      const b1 = bi + 1, c = phraseCurve(barStart, tr.barBeats, e[0]);
      const [beat, n, len, layer] = e;
      if (layer === 0) {
        const v = 1 + (c - 1) * .5;
        out.push([beat, n, len, 0, v]);
        if (b1 >= 3) out.push([beat, n + 12, len, 3, v]); /* シャドウ声部 */
      } else if (layer === 1) {
        const f = A.tension.includes(b1) ? 1.22 : A.release.includes(b1) ? .85 : 1;
        out.push([beat, n, len, 1, c * f]);
      } else if (b1 <= 2) {
        out.push([beat, n, len, 2, .8]); /* 導入は薄く：旧パターン・低音量 */
      } else {
        out.push([beat, n, len, 4, c]);
        for (let k = 1; k < len - .3; k++) out.push([beat + k, n, .49, 4, c * .75]); /* 4分パルス */
      }
    }
    for (const [from1, to1] of A.runups) {
      const target = firstBass(to1 - 1);
      if (target == null) continue;
      const notes = []; let m = target;
      while (notes.length < 4 && m > target - 24) { if (A.scale.includes(m % 12)) notes.push(m); m--; }
      notes.reverse();
      const start = barStart[from1 - 1] + tr.barBeats[from1 - 1] - 2;
      notes.forEach((nn, i) => out.push([start + i * .5, nn, .49, 5, .55])); /* 山への駆け上がり */
    }
    this.events = out;
  },
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.bus = this.ctx.createGain(); this.bus.gain.value = .55;
    const comp = this.ctx.createDynamicsCompressor();
    this.bus.connect(comp); comp.connect(this.ctx.destination);
    const irLen = Math.floor(this.ctx.sampleRate * 2.4);
    const ir = this.ctx.createBuffer(2, irLen, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const chd = ir.getChannelData(ch); for (let i = 0; i < irLen; i++) chd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6); }
    const verb = this.ctx.createConvolver(); verb.buffer = ir;
    const vg = this.ctx.createGain(); vg.gain.value = .34;
    this.verbSend = this.ctx.createGain(); this.verbSend.gain.value = 1;
    this.verbSend.connect(verb); verb.connect(vg); vg.connect(this.ctx.destination);
    this.delaySend = this.ctx.createGain();
    const dl = this.ctx.createDelay(2); dl.delayTime.value = .75 * TRACKS[this.trackName].beatSec;
    const dfb = this.ctx.createGain(); dfb.gain.value = .28;
    const dwet = this.ctx.createGain(); dwet.gain.value = .13;
    this.delaySend.connect(dl); dl.connect(dfb); dfb.connect(dl); dl.connect(dwet); dwet.connect(this.bus);
    this.buildEvents(this.trackName);
  },
  start() {
    if (!this.enabled) return;
    this.started = true;
    this.init(); if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (window.sfxInit && this.ctx) sfxInit(this.ctx, this.bus, 'assets/sfx/');
    if (this.playing) return;
    this.playing = true;
    this.nextIdx = 0; this.nextTime = this.ctx.currentTime + .08;
    this.timer = setInterval(() => this.pump(), 42);
  },
  stop() {
    this.playing = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.ctx) this.ctx.suspend();
  },
  pump() {
    if (!this.playing) return;
    const ahead = this.ctx.currentTime + .18;
    while (this.nextTime < ahead) {
      const t0 = this.nextTime;
      // schedule all events at this beat position
      let j = this.nextIdx;
      const groupBeat = this.events[j][0];
      while (j < this.events.length && Math.abs(this.events[j][0] - groupBeat) < .001) {
        const [, n, len, layer, vel] = this.events[j];
        const f = mf(n), dur = len * this.beatSec;
        if (layer === 2) { fmPiano(this.ctx, [this.bus, this.verbSend], t0, f, { dur, gain: .105 * vel }); fmSoft(this.ctx, [this.bus], t0, f, { dur: dur + .4, gain: .04 * vel }); }
        else if (layer === 4 || layer === 5) { fmPiano(this.ctx, [this.bus, this.verbSend], t0, f, { dur: Math.min(dur, .34), gain: .105 * vel }); fmSoft(this.ctx, [this.bus], t0, f, { dur: .34, gain: .022 * vel }); }
        else if (layer === 1) fmSoft(this.ctx, [this.bus, this.verbSend], t0, f, { dur, gain: .052 * vel });
        else if (layer === 3) fmPiano(this.ctx, [this.bus, this.verbSend, this.delaySend], t0, f, { dur, gain: .048 * vel });
        else fmPiano(this.ctx, [this.bus, this.verbSend, this.delaySend], t0, f, { dur, gain: .082 * vel });
        this.notesPlayed++; j++;
      }
      // advance to next event beat
      const nextBeat = j < this.events.length ? this.events[j][0] : this.totalBeats;
      this.nextTime = t0 + (nextBeat - groupBeat) * this.beatSec;
      this.nextIdx = j >= this.events.length ? 0 : j;
      if (j >= this.events.length) { /* loop */ }
    }
  },
  setTrack(name) {
    if (name === this.trackName || !TRACKS[name]) return;
    this.trackName = name; this.buildEvents(name);
    this.nextIdx = 0; if (this.ctx) this.nextTime = this.ctx.currentTime + .05;
  },
  pollCountry() {
    const st = window.__st, W = window.SEE_WORLD;
    if (!st || !W || !W.countries) return;
    const c = W.countries.find(c => st.x >= c.x0 && st.x < c.x1);
    if (!c || c.id === this.curCountry) return;
    this.curCountry = c.id;
    this.setTrack(MARCH_COUNTRIES[c.id] && TRACKS.march ? 'march' : 'promenade');
  },
};
window.__bgm = BGM;
/* タイトル画面の開始仕様（全タイトル統一、ユーザー決定 2026-12-05）：
   BGMオンのとき、タイトルでの1回目のタップは場所を問わず音楽を鳴らすだけで、
   開始系ボタン（#start／#restart）の動作は飲み込む。2回目のタップから通常動作。
   BGMオフのときはゲートなし（ボタンは1回目から通常動作）。
   音声の生成は click／touchend ハンドラ内でのみ行い、同じ呼び出しで resume する。
   pointerdown／keydown は生成済みコンテキストの resume 再試行のみ。 */
function titleVisible() { const t = document.getElementById('title'); return !!(t && t.classList.contains('on')); }
let pendingSwallow = 0;
function gateFire() { BGM.start(); }
function onTouchEndCapture(e) {
  if (BGM.ctx && BGM.playing && BGM.ctx.state !== 'running') { BGM.ctx.resume(); return; }
  if (!BGM.enabled || BGM.started || !titleVisible()) return;
  gateFire();
  pendingSwallow = Date.now();
  e.preventDefault();
}
function onClickCapture(e) {
  if (pendingSwallow && Date.now() - pendingSwallow < 1500) {
    pendingSwallow = 0;
    if (titleVisible()) { e.stopPropagation(); e.preventDefault(); }
    return;
  }
  pendingSwallow = 0;
  if (BGM.ctx && BGM.playing && BGM.ctx.state !== 'running') BGM.ctx.resume();
  if (!BGM.enabled || BGM.started || !titleVisible()) return;
  gateFire();
  e.stopPropagation(); e.preventDefault();
}
function onResumeOnly() { if (BGM.ctx && BGM.playing && BGM.ctx.state !== 'running') BGM.ctx.resume(); }
window.addEventListener('touchend', onTouchEndCapture, { capture: true });
window.addEventListener('click', onClickCapture, { capture: true });
window.addEventListener('pointerdown', onResumeOnly, { capture: true });
window.addEventListener('keydown', onResumeOnly, { capture: true });
setInterval(() => BGM.pollCountry(), 700);
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('bgmt');
  if (!btn) return;
  const paint = () => { btn.textContent = BGM.enabled ? '音楽：オン' : '音楽：オフ'; };
  paint();
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    BGM.enabled = !BGM.enabled;
    localStorage.setItem('see-bgm', BGM.enabled ? 'on' : 'off');
    paint();
    if (BGM.enabled) BGM.start(); else BGM.stop();
  });
});

/* ===== 効果音（NONO GAMES 標準 nono-sfx の展開、2026-12-07）=====
   再生部品は sfx.js（共通）。音は BGM のバスに流れるため、音楽オフで効果音も止まる（THE WOLF と同じ）。
   足音は国の遠景（far）で地面を切り替える。雪山の遠景は山道として石、塩湖の shio と石垣の maltia、
   山岳の mine／bhutan／pakista／pamira／ladakia は上書きで石にする。 */
if (typeof SFX_FILES !== 'undefined') {
  Object.assign(SFX_FILES, {
    step_grass: ['footstep_grass_000.mp3', 'footstep_grass_002.mp3', 'footstep_grass_004.mp3'],
    step_stone: ['footstep_concrete_000.mp3', 'footstep_concrete_002.mp3', 'footstep_concrete_004.mp3'],
    step_snow: ['footstep_snow_000.mp3', 'footstep_snow_002.mp3', 'footstep_snow_004.mp3'],
    step_wood: ['footstep_wood_000.mp3', 'footstep_wood_002.mp3', 'footstep_wood_004.mp3'],
    step_sand: ['footstep_carpet_000.mp3', 'footstep_carpet_002.mp3', 'footstep_carpet_004.mp3'],
    talk: ['tick_002.mp3'], click: ['click_001.mp3'],
    mapOpen: ['bookFlip1.mp3'], mapClose: ['bookFlip3.mp3'],
    journalOpen: ['bookOpen.mp3'], journalClose: ['bookClose.mp3'],
    letter: ['bookFlip2.mp3'], doorOpen: ['doorOpen_1.mp3'], doorClose: ['doorClose_1.mp3'],
  });
}
const SFX_FAR_SURFACE = { snow: 'snow', drift_ice_morning: 'snow', tundra_noon: 'snow', aurora_night: 'snow',
  desert: 'sand', beach_noon: 'sand', oasis_night: 'sand', kasbah_noon: 'sand', salt_lake_noon: 'sand',
  city_lights_night: 'stone', mesa_noon: 'stone', red_rocks_noon: 'stone',
  harbor_morning: 'wood', river_bridge_night: 'wood' };
const SFX_SURFACE_OVERRIDE = { mine: 'stone', bhutan: 'stone', pakista: 'stone', pamira: 'stone', ladakia: 'stone', shio: 'stone', maltia: 'stone' };
function sfxSurface() {
  const st = window.__st, W = window.SEE_WORLD;
  if (!st || !W) return 'grass';
  const c = W.countries.find(k => st.x >= k.x0 && st.x < k.x1);
  if (!c) return 'grass';
  return SFX_SURFACE_OVERRIDE[c.id] || SFX_FAR_SURFACE[c.far] || 'grass';
}
let sfxLastX = null, sfxStride = 0;
setInterval(() => {
  if (typeof sfx !== 'function' || !BGM.ctx) return;
  const st = window.__st; if (!st) return;
  const g = document.querySelector('#game');
  if (!g || !g.classList.contains('on') || st.talking) { sfxLastX = st.x; sfxStride = 0; return; }
  if (sfxLastX === null) { sfxLastX = st.x; return; }
  sfxStride += Math.abs(st.x - sfxLastX); sfxLastX = st.x;
  if (sfxStride >= 46) { sfxStride = 0; sfx('step_' + sfxSurface(), { vol: 0.5 }); }
}, 60);
function sfxWatchOn(id, name, vol) {
  const el = document.getElementById(id); if (!el) return;
  let was = el.classList.contains('on');
  new MutationObserver(() => {
    const on = el.classList.contains('on');
    if (on && !was && typeof sfx === 'function') sfx(name, { vol });
    was = on;
  }).observe(el, { attributes: true, attributeFilter: ['class'] });
}
sfxWatchOn('talk', 'talk', 0.5);
sfxWatchOn('insight', 'shimmer', 0.8);
const SFX_BUTTON_SOUNDS = { bm: ['mapOpen', 0.7], mclose: ['mapClose', 0.7], bj: ['journalOpen', 0.7],
  jclose: ['journalClose', 0.7], he: ['letter', 0.8], hj: ['journalOpen', 0.7] };
/* 捕捉フェーズで受ける：ゲーム側のボタン処理が stopPropagation しても操作音が漏れないように */
document.addEventListener('click', e => {
  if (typeof sfx !== 'function' || !e.target.closest) return;
  if (e.target.closest('#talk')) { sfx('talk', { vol: 0.35 }); return; }
  const b = e.target.closest('button');
  if (!b || b.id === 'bgmt' || b.id === 'bt') return;
  if (b.id === 'eout') { sfx('doorOpen', { vol: 0.8 }); setTimeout(() => { if (typeof sfx === 'function') sfx('doorClose', { vol: 0.8 }); }, 750); return; }
  const sp = SFX_BUTTON_SOUNDS[b.id];
  if (sp) { sfx(sp[0], { vol: sp[1] }); return; }
  sfx('click', { vol: 0.55 });
}, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && window.__st && window.__st.talking && typeof sfx === 'function') sfx('talk', { vol: 0.35 });
});
