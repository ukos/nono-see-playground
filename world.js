// SEE ― 世界のデータ（国と地域）
// 1つの国＝「遠景＋建物＋住人＋エピソード＋天候」の型。国を増やすときは COUNTRIES に1件足すだけ。
//
// 国の項目
//   id, name, sub   : 識別子、国名（実在の国をもじった名前）、その土地の呼び名
//   screens         : 広さ（1画面＝960px、4〜8）
//   far             : 遠景 assets/far/<far>.webp
//   mid             : 'trees'（森のシルエット）か省略
//   hill, ground    : 中景の丘の色、地面の色 [草, 土, 道]
//   time            : 時間帯 'morning' / 'noon' / 'dusk'（省略時）/ 'night'。画面の明るさが変わる
//   tint            : 画面全体にかける色
//   bscale          : 建物の倍率（素材の解像度差を吸収）
//   props           : 木や岩などの小物 [画像名, x, 高さpx, 条件(f, back)?]（assets/props/）。建物より奥に描く。条件つきは真のときだけ描く
//   buildings       : [画像名, 国の左端からのx, 倍率(省略可)]
//   npcs            : { id, name, actor, x, face(1=右向き,-1=左向き), h(背の高さ), follow(f)(真のあいだ nono のうしろを歩く) }
//                     1枚絵の住人は sprite（assets/actors/<sprite>.webp。f を受け取る関数でも可）、name も関数にできる。
//                     全身ドット絵の住人は sheet（シート定義。画像は assets/actors/<actor>_sheet.webp）と pose(f)、
//                     when(f)（いるときだけ）、leaveWhen(f)（その後は歩き去る）を持てる
//   places          : 見る・聞くだけの場所 { id, name, x, verb('見る'/'聞く'), when(f) }。会話は talk[id]
//   animals         : 動物 [種類, x, {mode('walk'/'stay'/'fly'), range, face, when(f), back('only'/'not'), h, shy, follow(f, back), moveTo:[条件, x]}]
//                     種類と大きさ・ふるまいは game.js の ANIM。絵は assets/animals/<種類>_<コマ>.webp
//   map             : 世界地図に印をつける位置 [緯度, 経度]（もじった実在の国のあたり）
//   sea             : true なら船旅の国（地図の道のりを点線の航路で描く）
//   farBack/timeBack/weatherBack : 帰り道だけの遠景・時間帯・天候（嵐の夜の船が、帰りは朝の凪になる等）
//   when(f, back)   : 住人・場所の when には帰り道かどうかも渡る
//   ride            : 乗り物を使う国だけ。'ship'（海を越える船旅）／'self'（自分で漕ぐなど、自分の力で渡る）。陸で人に運ばれる乗り物は使わない
//   shape           : 話の骨組みのラベル（直前の2か国と同じだと check.js が注意を出す）
//   weather         : 起こりやすい天候と重み { clear, drizzle, squall, typhoon, wind, fog, densefog, snow }
//   talk            : 住人ごとの会話。S を受け取り行の配列を返す
//                     行＝[話し手, 表情, 文]。話し手は 'npc'（話している相手）/ 'me'（nono）/ 'insight'（気づき）
//   S の中身        : S.f（旅全体のフラグ）, S.back（この国より先まで行って戻ってきたか）,
//                     S.ev(k)（噂の証拠を得る）, S.has(k), S.met(npcId)
(function () {
  const C = [];
  // 全身ドット絵のシート（1コマの幅・高さ、立ちコマの背丈、コマ番号、nono に対する背の高さ）
  const AGENT = { idle: 0, walk1: 1, walk2: 2, sneak: 3, crouch: 4, push: 5, wave: 6, carry: 7 };
  const SECOND = { fw: 160, fh: 359, figure: 312, frames: AGENT, h: 1.12 };
  const SECOND_YOUNG = { fw: 262, fh: 478, figure: 456, frames: AGENT, h: 0.8 };
  // ユイとレイは国ごとに衣装が変わる。正体がわかるまでは衣装で呼ぶ
  const YUI = alt => f => f.yuiKnown ? 'ユイ' : alt;
  const REI = alt => f => f.reiKnown ? 'レイ' : alt;
  const FIRST = { fw: 289, fh: 597, figure: 583, frames: { idle: 0, walk1: 1, walk2: 2, sneak: 3, crouch: 4, wave: 5, carry: 6 }, h: 1.18 };

  // ---------------------------------------------------------------- 1 噂の確かめ（証言を集めて、自分の目で見る）
  C.push({
    id: 'hanano', pace: 'dense', shape: 'うわさを確かめに行く', name: 'オランジェ', sub: '花野の村', screens: 7, far: 'flower', mid: 'trees',
    map: [46, 2], // 世界地図の位置（緯度, 経度）
    hill: '#1e2a2a', ground: ['#5d8a55', '#3e5a3c', '#6b5a45'], tint: 'rgba(80,40,90,.10)', bscale: 1.6,
    props: [['tree_green', 450, 260], ['bush_berry', 1050, 90], ['tree_autumn', 1980, 250], ['stump', 2950, 70], ['rock_moss', 3700, 110], ['tree_green', 4300, 280], ['pine', 4700, 300]],
    buildings: [['house_small', 560], ['bakery', 1100], ['house_large', 1640], ['elder_house', 2260], ['lumber_hut', 3080]],
    npcs: [
      { id: 'villager', name: 'ゴンジ（村人）', actor: 'prospector', x: 940, face: -1 },
      { id: 'elder', name: '長老', actor: 'scholar', x: 2420, face: -1 },
      { id: 'lumber', name: 'ダイ（木こり）', actor: 'bearhunter', x: 3360, face: -1 },
      { id: 'porter', name: 'ミツ（運び屋）', actor: 'courier', x: 4020, face: 1, when: f => !f.boardsSent }
    ],
    rabbit: 2000,
    gap: { x: 5180, kind: 'rope' }, // 谷と吊り橋
    weather: { clear: 6, drizzle: 2, wind: 1, fog: 1 },
    animals: [['rooster', 1500], ['hen', 1640], ['hen', 1760], ['cat_orange', 3000], ['dog_brown', 5200]],
    talk: {
      villager(S) {
        const f = S.f;
        if (f._end && f.hn_gonji) return [['npc', 'joy', '世界の果ての話、つづきは、あしたも聞かせとくれ。……村じゅうに、話してまわるからさ。'], ['npc', 'joy', '……もちろん、「らしい」をつけてな。']];
        if (f._end) { f.hn_gonji = true;
          const L = [];
          if (f.sbs_done) L.push(['npc', 'surprise', 'おお、旅の人！ ……ひと月ほど前、西へ歩いてく娘さんが、村に寄ってな。'], ['npc', 'normal', '「世界の果てまで歩いていった旅人がいる。花野の村から来た人だ」って、言っとった。'], ['npc', 'joy', 'わしは言ってやったよ。「半分だけ信じとくよ」ってな。……のこりの半分は、いま、目の前にいる。']);
          else L.push(['npc', 'surprise', 'おお、旅の人！ 世界の果てまで行ってきたって、うわさで聞いたぞ。'], ['npc', 'joy', '……半分だけ信じとくよ。のこりの半分は、いま、目の前にいるからな。']);
          if (f.clf_done) L.push(['me', '', '（かばんから、カラファテのジャムの小さなビンを出して、ゴンジにわたす）'], ['npc', 'surprise', 'すっぱい！ ……でも、もうひと口。なんだか、遠くへ行きたくなる味だな。']);
          L.push(['npc', 'normal', 'で、ほんとうは、どうだったんだい。……ゆっくり、聞かせとくれ。']);
          return L; }
        if (!f.heard) { f.heard = true; S.ev('heard');
          return [['npc', 'normal', 'やあ、旅の人。東へ行くのかい？'], ['npc', 'surprise', '隣村のもんが言ってたんだが、東の吊り橋が落ちたらしいよ。'], ['npc', 'normal', 'まあ、聞いた話だけどね。気をつけて。'], ['me', '', '（旅日誌に書いておこう）']]; }
        if (f.seen && !f.toldVillager) { f.toldVillager = true; f.bridgeFixed = true;
          return [['npc', 'surprise', 'おや、戻ってきたのかい。橋はどうだった？'], ['me', '', '落ちてたのは、手すりの縄だけでした。'], ['npc', 'joy', 'なんだ、そうだったのか！ 隣村のやつ、話を大きくしたな。'], ['npc', 'normal', 'いや……「らしい」を取って話したのは、わしかもしれん。'], ['npc', 'joy', 'よし、縄を持って直しに行ってくるよ。'], ['insight', '', '聞いた話は、自分の足で確かめるまで、半分だけ信じておく。']]; }
        if (S.back) return [['npc', 'joy', 'お、また会ったね。こんどは何を聞いてきた？ ……いや、半分だけ聞いとくよ。']];
        return f.bridgeFixed ? [['npc', 'joy', '手すりは直しておいたよ。気をつけて渡りな。']] : [['npc', 'normal', '東の橋の話、本当かどうか。見てきた人がいればなあ。']];
      },
      elder(S) {
        const f = S.f;
        if (f._end) return [['npc', 'joy', 'おかえり。……花の色が、出ていったときと、ちがうじゃろう。季節が、ひとめぐりしたんじゃ。'], ['npc', 'normal', '橋は、あれから三回、縄をかえた。……おまえさんの来た道は、ずっと、つながっとったよ。']];
        if (S.back && f.toldVillager) return [['npc', 'joy', '新しい縄、見たかね。若い衆が、もう張り直した。……ゴンジのやつが、いちばん張り切っとったわい。']];
        if (f.seen && !f.elderSeen) { f.elderSeen = true;
          return [['npc', 'normal', '橋を見てきたか。……ゴンジに話したかね？'], ['npc', 'joy', 'あれは昔から、話を一つ大きくする男でな。悪気はないんじゃ。']]; }
        if (f.toldVillager) return [['npc', 'joy', 'ゴンジに話してくれたか。……縄なら、あしたにでも村の者で直そう。']];
        if (f.elderSeen) return [['npc', 'joy', '縄の一本なら、村の者で直せる。橋ごと落ちとったら、そうはいかん。']];
        return [['npc', 'normal', '東の橋かね。わしは六十年渡っとるが、落ちたことは一度もない。'], ['npc', 'joy', '……落ちとったら、渡れとらんからのう。']];
      },
      lumber(S) {
        if (S.f._end) return [['npc', 'fun', 'よう、帰ったか！ 世界の果てで、でかい音はしたか？ ……氷が落ちる音？ そりゃ、聞いてみたかったな。'], ['npc', 'fun', 'おれか？ おれは、ずっと、ここで寝てたよ！']];
        if (S.back) return [['npc', 'fun', '音の正体、聞いたよ。手すりの柱が、縄ごと谷に落ちた音だとさ。'], ['npc', 'fun', '橋が落ちる音にしちゃ、小さいと思ったんだ。……寝てたけどな！']];
        if (!S.has('sound')) { S.ev('sound');
          return [['npc', 'normal', 'よう。この先は谷だぞ。'], ['npc', 'surprise', 'そういや昨夜、東の谷のほうでドーンとでかい音がしたんだ。'], ['npc', 'fun', '木が倒れたのか、何かが落ちたのか……おれは寝ちまったがな！'], ['me', '', S.f.heard ? '（橋の話と、合っている……？）' : '（何の音だろう）']]; }
        return [['npc', 'fun', '音の正体がわかったら教えてくれよ。']];
      },
      porter(S) {
        if (!S.has('crossed')) { S.ev('crossed');
          return [['npc', 'normal', 'ふう。今朝、荷を置いて、その先の吊り橋の具合を見てきたところさ。'], ['npc', 'normal', '揺れはひどかったし、片側がなんだか頼りなかった。でも、渡れたよ。'], ['npc', 'normal', 'これから荷を担いで渡る。東の果ての、水の上の町までね。'], ['me', '', S.f.heard ? '（落ちた橋は、渡れないはず……）' : '（橋があるんだ）']]; }
        return [['npc', 'normal', '荷は板だよ。重いのなんの。']];
      },
      bridge(S) {
        const f = S.f;
        if (f.bridgeFixed) {
          if (S.back) return [['me', '', '（新しい縄に、手で握ったあとがついている。……もう、何人も渡ったらしい）']];
          if (f.sawFixed) return [['me', '', '新しい縄の手すり。ゴンジさんたちが直してくれた。']];
          f.sawFixed = true;
          return [['me', '', 'あ……手すりが、新しい縄になっている。'], ['me', '', '行きと帰りで、同じ橋なのに、ちがって見える。']];
        }
        if (f.seen) return [['me', '', '手すりの縄が切れている。床板は、しっかりしている。']];
        S.ev('seen'); f.seen = true;
        return [['me', '', '……橋だ。ちゃんと架かっている。'], ['me', '', '落ちていたのは、片側の手すりの縄だけだ。'], ['me', '', f.heard ? '（「橋が落ちた」は、少しちがったみたいだ。村に戻って話してみよう）' : '（縄が切れている。誰かに知らせたほうがいいかな）']];
      }
    }
  });

  // ---------------------------------------------------------------- 2 下手な手伝い（旅人の曲がった一列が、だれかの帰る口実になる）
  C.push({
    id: 'take', pace: 'dense', shape: '旅人の失敗が役に立つ', name: 'ジャポネ', sub: '棚田の里', time: 'morning', screens: 5, far: 'rice_terraces_morning',
    map: [36, 138], // 世界地図の位置（緯度, 経度）
    hill: '#1f2a22', ground: ['#5f8a4a', '#3a5034', '#7a6a50'], tint: 'rgba(40,60,40,.04)', bscale: 1.05,
    props: [['lantern_pole', 200, 250], ['stone_lantern', 1300, 170], ['pine', 2150, 300], ['stone_lantern', 3150, 170], ['jp_castle', 4300, 430]],
    buildings: [['machiya', 450], ['teahouse', 1150], ['nagaya', 3000], ['samurai_mansion', 3700, 0.95]],
    npcs: [
      { id: 'hana', name: 'ハナ（苗運び）', actor: 'okappa', x: 650, face: -1 },
      { id: 'tome', name: 'トメばあ（田の持ち主）', actor: 'fisher_granny', x: 1700, face: -1 },
      // ケンタは峠の手前に座っている。話を聞いたあと、西へ歩いて帰っていく
      { id: 'kenta', name: '峠の若い衆', actor: 'apprentice', x: 4350, face: -1,
        leaveWhen: f => f.kentaHeard && f.planted, leaveDir: -1 },
      { id: 'kenta2', name: 'ケンタ', actor: 'apprentice', x: 2550, face: -1, when: f => f.kentaGone }
    ],
    places: [{ id: 'rice', name: '水を張った田', x: 2300, verb: '植える' }],
    weather: { clear: 3, drizzle: 5, fog: 1, wind: 1 },
    animals: [['dog_shiba', 1400], ['crow', 3200], ['cat_calico', 3900]],
    talk: {
      hana(S) {
        const f = S.f;
        if (S.back && f.kentaGone) return [['npc', 'normal', 'けんちゃん、帰ってきたの！ 朝から、ばあちゃんと口をきかずに田に入ってる。'], ['npc', 'normal', '……でも、お昼のおにぎりは、二つ食べてた。']];
        if (S.back && f.planted) return [['npc', 'normal', '雨の前に、なんとか植え終わったよ。一列だけ、旅の人の列。']];
        if (S.back) return [['npc', 'normal', '雨の前に、なんとか植え終わったよ。一列だけ、ばあちゃんが二度植えた。']];
        if (f.kentaGone) return [['npc', 'normal', 'けんちゃんだ！ 峠から走ってきた。……ばあちゃん、見ないふりしてる。']];
        if (f.planted) return [['npc', 'normal', 'ありがとう！ ……ちょっと曲がってるけど、ばあちゃんには内緒ね。']];
        if (f.hanaAsk) return [['npc', 'normal', '田んぼは、お茶屋さんの先。ばあちゃんは「いらん」って言うけど、いるの。']];
        f.hanaAsk = true;
        return [['npc', 'normal', '旅の人、足を泥に入れても平気？'], ['me', '', '……泥？'], ['npc', 'normal', 'きょうは田植え。雨が来る前に、横一列で植えきらないといけないの。'], ['npc', 'normal', 'いつもは五人。けんちゃんが町へ出ていって、一人足りない。'], ['npc', 'normal', '一人欠けると、そこだけ苗の列が抜けちゃうんだ。']];
      },
      tome(S) {
        const f = S.f;
        if (S.back && f.kentaGone) return [['npc', 'normal', '曲がった苗を見て、あの子、黙って田に入ってきおった。'], ['npc', 'normal', 'わしが頼んでも、来んかったくせにな。'], ['npc', 'normal', '……一本だけ、あんたの苗を残させた。抜くのは、もったいない。'], ['insight', '', 'わたしの曲がった一列が、ケンタの帰る口実になった。']];
        if (S.back && f.planted) return [['npc', 'normal', '植わったよ。……あの列だけ、風が吹くと、ほかと違うふうに揺れる。']];
        if (S.back) return [['npc', 'normal', '植わったよ。一列は、わしが二度植えた。……腰が、まだ文句を言うとる。']];
        if (f.kentaGone) return [['npc', 'normal', '……あの子が、田に入っとる。わしは、見とらん。見とらんぞ。']];
        if (f.planted) return [['npc', 'normal', '……曲がっとる。三十年見てきて、いちばん曲がっとる。'], ['npc', 'normal', 'まあ、いい。苗は、曲がったところからでも育つ。']];
        if (f.tomeTold) return [['npc', 'normal', '雨雲が、山の肩まで来とる。']];
        f.tomeTold = true;
        return [['npc', 'normal', '人手なら足りとる。ハナが何と言ったか知らんが。'], ['npc', 'normal', '孫は町へ出た。田んぼは古くさいんだと。……帰って来んでええ。'], ['npc', 'normal', '一列ぐらい、わしが二度植えれば済む。腰が、もう少しもてばの話だが。']];
      },
      rice(S) {
        const f = S.f;
        if (S.back && f.kentaGone) return [['me', '', '（苗の列が、まっすぐに植え直されている）'], ['me', '', '（その中に一本だけ、少し斜めの苗が残っている）']];
        if (S.back && f.planted) return [['me', '', '（一列だけ、苗がよろよろと斜めに並んでいる。わたしの列だ）']];
        if (S.back) return [['me', '', '（苗がそろって並んでいる。一列だけ、苗の間が少し広い）']];
        if (f.planted) return [['me', '', '（足を抜くと、泥がずぶりと鳴った）']];
        if (!f.hanaAsk) return [['me', '', '（水を張った田に、空が映っている。苗の束が、畦に置いてある）']];
        f.planted = true;
        return [['me', '', '（裸足で田に入る。泥が、思ったより冷たい）'], ['me', '', '（畦からハナが叫ぶ。「苗を三本、指で押しこんで、うしろへ下がって！」）'], ['me', '', '（下がるたびに、列が少しずつ右へずれていく）'], ['me', '', '（「あはは、旅の人の列、峠のほうへ歩いていっちゃう！」）']];
      },
      kenta(S) {
        const f = S.f;
        if (f.kentaHeard) return [['npc', 'normal', '……行くよ。行けばいいんだろ。']];
        if (!f.planted) return [['npc', 'normal', '旅の人、下の村から来たのか。……田植え、もう済んだか？'], ['npc', 'normal', 'いや、聞いてみただけだ。おれには、もう関係ない。']];
        f.kentaHeard = true;
        return [['npc', 'normal', '旅の人、下の村から来たのか。……田植え、もう済んだか？'], ['me', '', '一列だけ、植えました。トメさんの田んぼで。'], ['npc', 'normal', 'あんたが？ ばあちゃんの田に？ ……曲がってただろ。'], ['me', '', '……列が、峠のほうへ歩いていきました。'], ['npc', 'normal', 'ばあちゃんは、曲がった列がいちばん嫌いなんだ。あれを毎朝見るのかよ。'], ['npc', 'normal', '……荷物、置いていく。ちょっと、直してくるだけだ。']];
      },
      kenta2(S) {
        if (S.back) return [['npc', 'normal', '怒鳴られると思ったら、茶が出てきた。……あの人、ずるいよ。'], ['npc', 'normal', 'あんたの苗、一本だけ残した。ばあちゃんがそうしろって。']];
        return [['npc', 'normal', 'まだ話しかけるな。……この列を直すのが先だ。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 3 二重の秘密（うそをついている人と、気づかないふりの人）
  C.push({
    id: 'koutou', pace: 'dense', shape: '二重の秘密', name: 'キャセイ', sub: '紅灯の都', time: 'night', screens: 6, far: 'mystic_night',
    map: [30, 110], // 世界地図の位置（緯度, 経度）
    hill: '#2a1e26', ground: ['#6a7a4a', '#4a3e34', '#8a7258'], tint: 'rgba(40,20,80,.10)', bscale: 1.3,
    props: [['tree_old_roots', 700, 260], ['pine', 2900, 280], ['stone_lantern', 4000, 150], ['river_steps', 2100, 170]],
    buildings: [['cn_paifang', 300], ['cn_house', 1000], ['cn_teahouse', 1650], ['cn_nagaya', 2450, 1.1], ['cn_mansion', 3550, 1.15], ['cn_tower', 4650, 1.2]],
    npcs: [
      { id: 'okami', name: '茶館の女将', actor: 'kimono_woman', x: 1100, face: -1 },
      { id: 'yui_koutou', name: YUI('赤い服の娘'), sprite: 'yui_red', x: 2600, face: -1 },
      { id: 'teishu', name: '魚屋の亭主', actor: 'grocer', x: 3700, face: -1 }
    ],
    places: [{ id: 'steps', name: '川べりの石段', x: 2100, verb: '見る' }],
    weather: { clear: 5, drizzle: 2, fog: 2, squall: 1 },
    animals: [['cat_black', 1800], ['dog_pug', 4500, { range: 180 }]],
    talk: {
      steps(S) {
        const f = S.f;
        if (S.back && f.koutouDone) return [['me', '', '（石段に、女将さんと亭主が並んで座っている。二人とも、川ばかり見ている）'], ['me', '', '（あいだに、魚が一匹のった皿が置いてある）']];
        if (f.okamiTold) return [['me', '', '（川へ下りる石段。三年前、ここに財布が落ちていたのだろうか）'], ['me', '', '（紅い灯りが、水の上でゆれている。拾った人は、どんな顔をしたんだろう）']];
        return [['me', '', '（川へ下りる石段。紅い灯りが、水の上でゆれている）']];
      },
      okami(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あの人、今夜は魚を一匹多く持って帰ってきたの。'], ['npc', 'normal', '「おまえの好きなやつだ」って。……なにかあったのかしら。']];
        if (f.okamiTold) return [['npc', 'normal', 'お茶、冷めないうちにどうぞ。……さっきの話は、内緒よ。']];
        f.okamiTold = true;
        return [['npc', 'normal', 'いらっしゃい。旅の人なら、話してもいいかしら。'], ['npc', 'normal', 'うちの人に、三年うそをついているの。'], ['npc', 'normal', '川で拾った財布を、夢だと言ったの。あの人、お酒で身を持ちくずしかけてたから。'], ['npc', 'normal', 'それから三年、あの人は一滴も飲まずに働いた。……いつ本当のことを言えばいいのかしら。']];
      },
      yui_koutou(S) {
        const f = S.f;
        if (f.yuiKnown) return [['npc', '', 'ここの揚げ菓子、あの使者にも食べさせてあげたいわ。']];
        if (f.yuiCat) return [['npc', '', '猫に負けたなんて、だれにも言わないでね。剣士の名がすたる。']];
        f.yuiCat = true;
        return [['npc', '', '……旅の人？ わたしは、ただの旅の剣士。'], ['npc', '', '揚げ菓子を三つ買ったの。三つとも、あの黒猫に取られた。'], ['npc', '', '東の白壁の港に、苦手な国の使者が来るの。会いたくなくて、ゆっくり歩いてるところ。']];
      },
      teishu(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '今夜は、女房の好きな魚を一匹よけいに取っといた。'], ['npc', 'normal', '……知らんふりってのも、たまには礼を言いたくなるもんだ。']];
        if (f.koutouDone) return [['npc', 'normal', '女房には内緒だぞ。あいつのうそは、あいつのもんだ。']];
        if (f.okamiTold) { f.koutouDone = true;
          return [['npc', 'normal', 'おう、旅の人。女将の茶館から来たのかい。'], ['npc', 'normal', '……財布の話、聞いたんだろう。顔に書いてある。'], ['npc', 'normal', '知ってるよ。三年前から。あいつは、うそが下手でね。'], ['npc', 'normal', 'でも、あいつが守ってくれたうそだ。だから、知らないふりを守ってる。'], ['insight', '', '財布のうそは、三年かけて、二人ぶんの約束になっていた。']]; }
        return [['npc', 'normal', 'おう、旅の人。魚はいらんか。今夜のは、いい目をしてる。'], ['npc', 'normal', '酒？ やめたよ。三年前にな。……いい夢を見たんだ。']];
      }
    }
  });

  // ---------------------------------------------------------------- 4 歩くことが話になる（旅人が知らずに羊を連れて帰る）
  C.push({
    id: 'kaze', pace: 'dense', shape: '歩くこと自体が解決', name: 'モンゴーラ', sub: '風の草原', screens: 6, far: 'highland',
    map: [47, 104], // 世界地図の位置（緯度, 経度）
    hill: '#243024', ground: ['#7aa05a', '#4a6a3a', '#8a7a5a'], tint: 'rgba(60,80,40,.06)', bscale: 1.0,
    props: [['rock', 600, 90], ['bush', 2000, 80], ['tower_ivy', 3100, 340], ['rock2', 5200, 100]],
    buildings: [['yurt_smoke', 700], ['sheep_pen', 1300, 1.1], ['yurt', 2400], ['stable', 3500, 1.15], ['yurt', 4700, 0.9]],
    npcs: [
      { id: 'mei', name: 'アイラ（羊飼い）', actor: 'braidgirl', x: 1900, face: -1 },
      { id: 'hayate', name: 'バトゥ（馬飼い）', actor: 'hunter', x: 4200, face: -1 }
    ],
    places: [{ id: 'tower', name: '見張り台', x: 3100, verb: '登る' }, { id: 'bell', name: '草むらの鈴の音', x: 5300, verb: '聞く' }],
    weather: { clear: 3, wind: 5, typhoon: 1, drizzle: 1 },
    animals: [['sheep', 1700, { range: 220 }], ['sheep', 1820, { range: 220 }], ['sheep', 2150, { range: 160 }],
      // はぐれた子羊：行きは近づくと逃げ、帰りは nono のうしろをついてくる
      ['sheep', 5300, { h: 36, shy: true, follow: (f, back) => back && f.bellHeard && !f.lambHome, moveTo: [f => f.lambHome, 1350] }],
      ['horse_bay', 4330, { mode: 'stay', face: -1 }], ['hawk', 3000, { mode: 'fly' }]],
    talk: {
      tower(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（見張り台から見下ろすと、柵の中の羊が、ちょうど数えられるくらいにかたまっている）']];
        if (f.bellHeard) return [['me', '', '（西の空が、もう灰色だ。風が、台の柱をきしませる）']];
        return [['me', '', '（はしごを登ると、草原が見わたせる。風で、草が波のようにうねっている）'], ['me', '', '（東の岩のあたりに、白い点が一つ。……動いた）'], ['me', '', '（西の地平に、黒い雲の帯が見える。嵐は、夜より早いかもしれない）']];
      },
      mei(S) {
        const f = S.f;
        if (S.back && f.bellHeard && !f.lambHome) { f.lambHome = true;
          return [['npc', 'normal', 'あっ……帰ってきた！ あの子が、あなたのうしろから。'], ['npc', 'normal', 'あの子、知らない人の歩くほうへ、ついてくる癖があるの。'], ['npc', 'normal', 'だから、聞いたの。帰りもここを通るかって。……言ったら、追いかけちゃうでしょう。'], ['insight', '', 'ただ歩いていただけで、だれかの帰り道になっていた。']]; }
        if (f.lambHome) return [['npc', 'normal', '今夜は、柵の中で数えたら、ちゃんと全部いる。']];
        if (f.meiTold) return [['npc', 'normal', '日が暮れる前に、帰ってくればいいんだけど。']];
        f.meiTold = true;
        return [['npc', 'normal', '旅の人、東へ行くの？ ……帰りも、ここを通る？'], ['me', '', '……たぶん。'], ['npc', 'normal', 'そう。……ううん、なんでもない。'], ['npc', 'normal', '子羊が一頭、群れからはぐれたの。春に生まれた、首に鈴の子。'], ['npc', 'normal', '夜になると、この風は嵐になる。あの子は小さいから、一晩もたない。'], ['npc', 'normal', '追いかけると逃げるの。……わたしが行くと、よけいに逃げる。']];
      },
      hayate(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '羊は戻ったか。……馬で追わなくて、正解だったな。']];
        if (f.bellHeard) return [['npc', 'normal', '鈴を聞いたか。なら、生きてる。追うな。羊は、追うと逃げる。']];
        return [['npc', 'normal', '羊？ 馬で探してやりたいが、この風じゃ馬が嫌がる。'], ['npc', 'normal', 'こいつが言うには、「風の日に走るのは、ばかと羊だけだ」とさ。'], ['npc', 'normal', '東の岩のほうで、鈴の音がしたって話は聞いた。']];
      },
      bell(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（もう鈴の音はしない）']];
        if (f.bellHeard) return [['me', '', '（ちりん……。近づくと、音が遠ざかる）']];
        f.bellHeard = true;
        return [['me', '', '（ちりん、と鈴の音。草むらの向こうに、白いものが動いた）'], ['me', '', '（近づくと、逃げてしまう。……追わないほうがいいのかな）']];
      }
    }
  });

  // ---------------------------------------------------------------- 5 話が市場を一周する（旅人の話が、知らない話になって戻ってくる）
  C.push({
    id: 'iro', pace: 'dense', shape: '話が育って戻る', name: 'インダスタン', sub: '色の都', screens: 6, far: 'twilight',
    map: [25, 78], // 世界地図の位置（緯度, 経度）
    hill: '#2e2018', ground: ['#8a8a4a', '#6a4a30', '#a08060'], tint: 'rgba(140,80,30,.08)', bscale: 1.0,
    props: [['palm', 300, 300], ['palm', 2250, 320], ['bush_berry', 4200, 90]],
    buildings: [['in_market', 500], ['in_haveli', 1150], ['in_blue', 1900], ['pk_lahore', 2650], ['pk_mosque', 3400], ['pk_mountain', 4550]],
    npcs: [
      { id: 'kogane', name: 'ビクラム（買い物客）', actor: 'turban', x: 700, face: -1 },
      { id: 'tanurio', name: 'ラジュ（香辛料売り）', actor: 'mustache', x: 1700, face: -1 },
      { id: 'hari', name: 'ハリじいさん（ラジュの父）', actor: 'in_elder', x: 1200, face: 1 },
      { id: 'rei_iro', name: REI('白いシャツの娘'), sprite: 'rei_shirt', x: 3600, face: -1 }
    ],
    weather: { clear: 5, squall: 2, wind: 1 },
    animals: [['cow', 2700, { mode: 'stay' }], ['crow', 4300], ['donkey', 5000, { mode: 'stay', face: -1 }]],
    talk: {
      kogane(S) {
        const f = S.f;
        if (S.back && f.spice) {
          const tale = f.storyBridge
            ? [['npc', 'normal', '西の国じゃ、橋が落ちても、旅人は縄一本で谷を渡るんだと！'], ['npc', 'normal', '赤いマントで、風にあおられながらな。']]
            : [['npc', 'normal', '北の草原じゃ、旅人が羊を百頭、鈴の音だけで連れ帰ったんだと！'], ['npc', 'normal', '一頭も追わずに、口笛ひとつでな。']];
          return [['npc', 'normal', 'おい、聞いたか。いま市場じゅう、この話でもちきりだ。'], ...tale, ['me', '', '（……それ、わたしの話だ。ずいぶん、育っている）'], ['insight', '', 'わたしの話は、市場を一周して、知らない話になって戻ってきた。']];
        }
        if (f.koganeTold) return [['npc', 'normal', 'ラジュに話を売るなら、短くて、遠い話がいい。']];
        f.koganeTold = true;
        return [['npc', 'normal', 'あの香辛料屋、きょうは店を閉めかけてる。品切れじゃない、話切れだ。'], ['npc', 'normal', 'あそこは、金じゃなく遠くの話で払える店でな。'], ['npc', 'normal', 'このスコールつづきで、旅人が来ない。話が、ひとつも入ってこないのさ。']];
      },
      tanurio(S) {
        const f = S.f;
        if (S.back && f.spice) return [['npc', 'normal', 'あんたの話、親父がもう三十回は話してる。毎回、少しずつ長くなる。']];
        if (S.back) return [['npc', 'normal', '旅の人、帰りかい。……話、ひとつ残ってないかい。親父がまた同じ話をしてる。']];
        if (f.spice) return [['npc', 'normal', '親父のところへ、ちょっと寄ってみな。もう、あんたの話をしてるはずだ。']];
        f.spice = true;
        f.storyBridge = !!f.seen;
        const story = f.seen
          ? [['me', '', '西の村で、「橋が落ちた」と聞いて、見に行ったんです。'], ['me', '', '落ちていたのは、手すりの縄一本でした。']]
          : [['me', '', '草原で、鈴をつけた子羊がはぐれていました。'], ['me', '', '追うと逃げるので、追わずに歩きました。']];
        return [['npc', 'normal', '旅の人！ 金はいらない。遠くの話を、ひとつだけ売ってくれ。'], ['npc', 'normal', '西の家の前に、親父が座ってる。昔は隊商で、国じゅうを歩いた人だ。'], ['npc', 'normal', '足が弱ってからは、毎晩、遠くの話を聞いて眠る。……ここ十日、同じ昔話ばかりでね。'], ['npc', 'normal', 'ゆうべは「もう遠くに何もないのか」と言って、夕飯に手をつけなかった。'], ...story, ['npc', 'normal', 'それだ。小さくて、ほんとうの話。親父の好物だよ。'], ['npc', 'normal', 'お代の香辛料、一袋。……いや、二袋だ。']];
      },
      hari(S) {
        const f = S.f;
        if (S.back && !f.spice) return [['npc', 'normal', '旅の人か。……昔、わしが隊商で砂漠を越えた話を、してやろうか。'], ['npc', 'normal', '……もう、十一日目だがな。']];
        if (S.back) return [['npc', 'normal', '若いの、また来たか。きょうも話してやろう。'], ['npc', 'normal', '……どの話だったかな。そうそう、縄一本の橋だ。いや、鈴の羊だったか。']];
        if (f.spice) {
          return f.storyBridge
            ? [['npc', 'normal', 'おお、聞いたぞ。西の村の橋の話。'], ['npc', 'normal', '昔、わしも、落ちた橋の縄一本で谷を渡ったことがある。……ような気がしてきた。'], ['me', '', '（さっき話したばかりなのに、もう、ハリじいさんの話になっている）']]
            : [['npc', 'normal', 'おお、聞いたぞ。鈴の子羊の話。'], ['npc', 'normal', '昔、わしも、羊を追わずに連れ帰ったことがある。……ような気がしてきた。'], ['me', '', '（さっき話したばかりなのに、もう、ハリじいさんの話になっている）']];
        }
        return [['npc', 'normal', '……旅の人か。東の店の息子に、何か売ってやってくれ。'], ['npc', 'normal', 'この十日、わしは同じ話ばかりしとる。息子は笑って聞くが、わしは飽きた。']];
      },
      rei_iro(S) {
        const f = S.f;
        if (S.back && f.spice) return [['npc', '', '市場で、ずいぶん勇ましい旅人の話を聞いた。'], ['npc', '', '……あなた、そんなに勇ましかった？ 話は、量るたびに重くなるのね。']];
        if (f.reiKnown) return [['npc', '', 'ここの市場では、情報も量り売り。……あの男の行き先も、ここで買えた。']];
        return [['npc', '', 'この市場では、情報も香辛料と同じ。量って売る。'], ['npc', '', '話は、軽いほど遠くまで運ばれるの。……覚えておいて。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 6 水の行方を調べる（足あとで真相を見る）
  C.push({
    id: 'suna', pace: 'dense', shape: '手がかりで謎を解く', name: 'サハリア', sub: '砂の国', time: 'night', screens: 5, far: 'oasis_night', fore: false,
    map: [24, 10], // 世界地図の位置（緯度, 経度）
    hill: '#3a2a20', ground: ['#c8a46a', '#a07a4a', '#b89064'], tint: 'rgba(30,30,90,.06)', bscale: 1.0,
    props: [['cactus', 300, 140], ['palm', 900, 300], ['pyramid', 1780, 300], ['desert_temple', 4200, 320], ['stone_well', 4000, 100]],
    buildings: [['adobe', 500], ['mideast_white', 1300], ['adobe', 2700, 0.9], ['mideast_white', 3600, 0.95]],
    npcs: [
      { id: 'first', name: 'ファースト（WATCH）', actor: 'first', x: 800, face: 1, sheet: FIRST, pose: f => f.firstMet ? 'idle' : 'crouch' },
      { id: 'iwao', name: 'ハミド（水売り）', actor: 'veiled', x: 1900, face: -1 },
      { id: 'wizard', name: '旅の魔法使い', actor: 'sage', x: 2900, face: -1 }
    ],
    places: [{ id: 'well', name: '古い井戸', x: 4000, verb: '見る' }],
    weather: { clear: 6, wind: 3, fog: 1 },
    animals: [['camel', 3400, { face: -1 }], ['camel', 3650]],
    talk: {
      first(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '水脈の減り方を計算し直した。子ども十人が、一日一杯ずつ。'], ['npc', 'normal', 'それなら、涸れない。……計算が合うと、なぜかほっとする。']];
        if (f.sunaDone) return [['npc', 'normal', '子どもたちが、一杯ずつ？ ……泥棒ではなく、水やりか。報告書の書き方に困るな。']];
        if (f.firstMet) return [['npc', 'normal', '夜ごとに、桶一杯ぶんずつ減る。泥棒にしては、少なすぎる。']];
        f.firstMet = true;
        return [['npc', 'normal', '……動くな。いや、冗談だ。WATCH のエージェント、ファースト。'], ['npc', 'normal', 'この下の古い水脈を測っている。毎晩、だれかが少しずつ汲んでいる。'], ['npc', 'normal', 'このまま減り続けたら、来年の夏、この村の井戸は涸れる。'], ['npc', 'normal', '後輩のセカンドが、東の坂の港にいる。会ったら伝えてくれ。'], ['npc', 'normal', '「小さな任務ほど、きちんと終わらせろ」とな。']];
      },
      iwao(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……水はいらんか。旅の人には、一杯おまけだ。']];
        if (f.wellSeen && !f.sunaDone) { f.sunaDone = true;
          return [['npc', 'normal', '……井戸を見たのか。'], ['npc', 'normal', 'あの井戸は、おれの商売の井戸だ。夜だけ、子どもらに開けてる。'], ['npc', 'normal', '水は、子どもから取るもんじゃない。……言いふらすなよ。'], ['insight', '', 'いちばん高く水を売っている人が、夜には、ただで配っていた。']]; }
        if (f.sunaDone) return [['npc', 'normal', '言いふらすなよ。商売の顔が立たん。']];
        return [['npc', 'normal', '水はいらんか。一杯、銅貨一枚。'], ['npc', 'normal', '高い？ ここでは水より高いものはない。井戸の場所は教えん。'], ['me', '', '（大きな桶を、足もとに置いている）']];
      },
      wizard(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ゆうべは、子どもの足音で目がさめた。……桶の音が、なかなかいい拍子でな。']];
        if (f.sunaDone) return [['npc', 'normal', '水泥棒の正体？ ……知らんほうが、わしは寝つきがいい。']];
        if (f.wizardTold) return [['npc', 'normal', '東の古井戸を見てくるといい。砂は、うそをつかん。']];
        f.wizardTold = true;
        return [['npc', 'normal', '水泥棒の話かね。わしは魔法で水を出せる……と言いたいが、出せん。'], ['npc', 'normal', '出せるのは勘だけじゃ。東の古井戸のまわり、砂の色が毎朝ちがう。']];
      },
      well(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（夜のうちに増えた小さな足あと。桶の跡は、もう、まっすぐ井戸から畑へ続いている）']];
        if (f.wellSeen) return [['me', '', '（小さな足あとと、桶を引きずった跡）']];
        f.wellSeen = true;
        return [['me', '', '（井戸のまわりに、小さな足あとがたくさん）'], ['me', '', '（それと、大人の足あとが一つ。重い桶を引きずった跡が、西へ続いている）']];
      }
    }
  });

  // ---------------------------------------------------------------- 7 橋渡し（同じ灯りを数える二人）
  C.push({
    id: 'shirakabe', shape: '同じ習慣で他人がつながる', name: 'グレシア', sub: '白壁の港', time: 'night', screens: 6, far: 'river_bridge_night',
    map: [38, 23], // 世界地図の位置（緯度, 経度）
    hill: '#22303a', ground: ['#8aa06a', '#7a6a5a', '#c8b8a0'], tint: 'rgba(255,250,230,.0)', bscale: 1.1,
    props: [['tree_olive', 2600, 300], ['lighthouse', 5250, 420], ['boat_wreck', 5500, 200]],
    buildings: [['gr_chapel', 350], ['es_white', 900], ['it_townhouse', 1550], ['med_white', 2100, 0.9], ['es_gate', 2900], ['it_tuscan', 3500], ['gr_temple', 4400]],
    npcs: [
      { id: 'yui', name: YUI('剣を帯びた娘'), sprite: f => f.yuiKnown ? 'yui_queen' : 'yui_uniform', x: 1300, face: -1 },
      { id: 'mermaid', name: '人魚', actor: 'mermaid2', x: 3000, face: -1, special: 'legend' },
      { id: 'envoy', name: '海の向こうの使者', actor: 'knight', x: 4700, face: -1, when: f => !f.envoyMoved },
      { id: 'envoy2', name: '海の向こうの使者', actor: 'knight', x: 1650, face: -1, when: f => f.envoyMoved }
    ],
    places: [{ id: 'walk_shirakabe', name: '白壁の石段', x: 2300, verb: '登る' }],
    weather: { clear: 6, wind: 2, typhoon: 1, squall: 1 },
    animals: [['cat_white', 2200], ['cat_calico', 3700]],
    talk: {
      walk_shirakabe(S) {
        if (S.back) return [['me', '', '（石段を下りる。上から見ると、港がひとつながりに見える）']];
        return [['me', '', '（白い石段を、何段も登る。……揚げ菓子を持って、使者も、この段を何度も往復したのだろう）']];
      },
      yui(S) {
        const f = S.f;
        if (S.back && f.yuiKnown) return [['npc', 'fun', '……七つ目で、あちらが先に寝てしまったの。'], ['npc', 'fun', '揚げ菓子の話をしてたら、眠れない理由を忘れちゃった。']];
        if (f.envoyMoved && !f.yuiKnown) { f.yuiKnown = true;
          return [['npc', 'surprise', '……あの使者が、桟橋に来てる。わたしと同じ灯台を見てる。'], ['npc', 'normal', '旅の人、何か言ったでしょう。……いいわ。今夜は、七つまで隣で数えてみる。'], ['npc', 'normal', 'わたしはユイ。隣国の王女……だってことは、旅のあいだは内緒にしてね。']]; }
        if (f.yuiKnown) return [['npc', 'normal', '三つ目。……隣で、あちらも数えてる。声には出さないけど。']];
        if (f.yuiTold) return [['npc', 'sorrow', '海の向こうの使者は、灯台のそばにいるそうよ。……行かないけど。']];
        f.yuiTold = true;
        return [['npc', 'normal', '……旅の人？ わたしは、ただの剣士。'], ['npc', 'normal', 'この港に、海の向こうの国の使者が来たの。わたしの国と、長く争ってきた国。'], ['npc', 'sorrow', '名前を聞いただけで、剣に手がいく。おかしいわよね。'], ['npc', 'normal', '眠れない夜は、灯台の光を数えるの。七つ数えると、眠れる。']];
      },
      mermaid(S) {
        if (S.back && S.f.envoyMoved) return [['npc', 'normal', 'ゆうべは、二人とも七つ数える前に眠ってしまったの。話しこみすぎて。']];
        if (S.f.envoyMoved) return [['npc', 'normal', '今夜は、あの二人、同じ桟橋で灯台を見てるわ。少し離れて、だけど。']];
        return [['npc', 'normal', '剣の娘さんと、灯台の使者さん。'], ['npc', 'normal', '毎晩、同じ時間に、同じ光を見てるのよ。海から見ると、よくわかる。']];
      },
      envoy(S) {
        const f = S.f;
        if (!f.yuiTold) return [['npc', 'normal', '……旅の者か。すまないが、いまは一人にしてくれ。灯りを数えている。']];
        f.envoyMoved = true;
        return [['npc', 'normal', '旅の者か。……眠れなくてな。灯台の光を数えている。'], ['me', '', '七つ、ですか？'], ['npc', 'normal', '……なぜ分かる。'], ['me', '', '剣を持った娘さんも、七つ数えると眠れるって。'], ['npc', 'normal', '剣の娘……隣国の王女殿下か。あの方も、眠れないのか。'], ['npc', 'normal', '……今夜は、あちらの桟橋で数えてみよう。'], ['insight', '', '名前を知る前に、同じ灯りを数えている人だと知った。']];
      },
      envoy2(S) {
        if (S.back) return [['npc', 'normal', '話してみたら、王女殿下は揚げ菓子の話しかなさらない。'], ['npc', 'normal', '……わが国にも、うまい揚げ菓子がある。困ったことだ。']];
        if (S.f.envoyMoved) return [['npc', 'normal', '……王女殿下が、揚げ菓子を受け取ってくださった。四つ目で、やっとだ。']];
        return [['npc', 'normal', '……四つ目だ。王女殿下は、まだ口をきいてくださらない。']];
      }
    }
  });

  // ---------------------------------------------------------------- 船旅 灯台の数え方（グレシアで覚えた「七つ」が、夜の海の道しるべになる）
  C.push({
    id: 'kamome', ride: 'ship', shape: '前の国の知識を使う', name: 'カモメ号', sub: '船の上・霧の島へ', time: 'night', screens: 5, far: 'sea_night', fore: false,
    ship: true, sea: true,
    map: [40, -13], // 地図の位置（グレシアから霧の島への航路のなかほど）
    hill: '#1a2440', ground: ['#8a6a48', '#5a4330', '#9a7a58'], tint: 'rgba(40,60,120,.06)', bscale: 1.0,
    props: [['ship_barrels', 500, 110], ['ship_rope', 1250, 50], ['ship_lifebuoy', 1500, 70], ['ship_cabin', 1650, 190], ['ship_mast', 2450, 420], ['ship_crates', 3300, 100],
      ['ship_anchor', 3550, 80], ['ship_mast', 4050, 440], ['ship_bell', 4300, 120], ['ship_lantern', 4620, 150]],
    buildings: [],
    npcs: [
      { id: 'holm', name: 'ホルム船長', actor: 'old_fisher', x: 800, face: -1 },
      { id: 'ben', name: 'コックのベン', actor: 'sailor', x: 2050, face: -1 },
      { id: 'yui_ship', name: YUI('マントの娘'), sprite: 'yui_cape', x: 2900, face: -1 },
      { id: 'mina', name: '見張りのミナ', actor: 'sailorgirl', x: 3800, face: -1 }
    ],
    places: [{ id: 'bow', name: 'へさき', x: 4500, verb: '見る' }],
    weather: { clear: 6, wind: 3, fog: 1 },
    animals: [['cat_black', 1100, { range: 300 }]],
    talk: {
      holm(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ミナは今夜も夜番だ。コーヒーなしで起きていられる、と言いはっとる。'], ['npc', 'normal', '……起きていられるかどうかは、明日の朝わかる。']];
        if (f.bellRung) return [['npc', 'normal', '鐘が一度。……いい鐘だった。'], ['npc', 'normal', '目はつぶっとったが、眠ってはおらん。七つ、わしも舵の横で数えとった。'], ['npc', 'normal', 'あの子が北で鳴らしかけたら、止めるつもりだった。……止めずにすんだ。'], ['npc', 'normal', '北の灯りへ向かっていたら、いまごろ岩場だ。舵は、東へ切った。'], ['insight', '', '眠るために七つ数える灯りが、ここでは夜の海の道しるべになった。']];
        if (f.holmTold) return [['npc', 'normal', '鐘は一度だけ。鳴らしすぎると、船じゅうが起きて文句を言う。']];
        f.holmTold = true;
        return [['npc', 'normal', '旅の人、夜の海でいちばん怖いものは何だと思う？'], ['me', '', '……暗さ、ですか。'], ['npc', 'normal', '眠気だ。見張りが眠れば、船は岩にぶつかる。'], ['npc', 'normal', '今夜は、ミナの初めての夜番だ。霧の島の灯台が見えたら、鐘を一度だけ鳴らす。'], ['npc', 'normal', 'わしは舵の横で、少し目をつぶる。……あの子を信じることにした。']];
      },
      ben(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ミナのコーヒー、砂糖を三つから二つに減らした。大人になったもんだ。']];
        if (f.coffee) return [['npc', 'normal', '冷めないうちに、へさきのほうへ。']];
        f.coffee = true;
        return [['npc', 'normal', '船長から聞いたかい、見張りの子のこと。'], ['npc', 'normal', 'これを持っていってくれ。苦いコーヒーに、砂糖三つ。あの子は苦いのが飲めん。'], ['me', '', '（湯気の立つカップを受け取った。船が揺れるたび、こぼれそうになる）']];
      },
      yui_ship(S) {
        const f = S.f;
        if (S.back) return [['npc', '', '夜会は終わったわ。剣より、ダンスのほうがずっと疲れた。'], ['npc', '', '……帰りの船は、もう揺れても平気。たぶん。']];
        if (f.minaAsk && !f.yuiCount) { f.yuiCount = true;
          return [['me', '', '霧の島の灯台は、何回光るか知っていますか？'], ['npc', '', '知ってる。七つ光って、少し休むの。'], ['npc', '', '白壁の港の灯台と、同じ数え方。……眠れない夜に、数えたばかりだから。']]; }
        if (f.yuiCount) return [['npc', '', '七つよ。七つで、ちゃんと眠れる灯台。']];
        return f.yuiKnown
          ? [['npc', '', 'nono！ 霧の島の夜会へ行くの。……船って、もっと揺れないものだと思ってた。'], ['npc', '', '使者どのは別の船。同じ灯台を目指してるけど。']]
          : [['npc', '', '……話しかけないで。いま、揺れと戦ってるの。剣では勝てない相手と。']];
      },
      mina(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'きのうの夜番、船長にほめられた！ ……昼間は、ちょっと眠いけど。']];
        if (f.bellRung) return [['npc', 'normal', '鐘、一回だけ鳴らせた。……手が、まだ震えてる。']];
        if (f.lightSeen && f.yuiCount) { f.bellRung = true;
          return [['me', '', '霧の島の灯台は、七つだそうです。'], ['npc', 'normal', '北は岩場の三つ。東は霧の島の七つ。……二つとも分かった。東だ！'], ['me', '', '（カーン、と鐘が一度だけ、夜の海に響いた）'], ['npc', 'normal', '……鳴らせた。一回だけ。ちゃんと、一回だけ。']]; }
        if (f.lightSeen && !f.minaNorth) { f.minaNorth = true;
          return [['me', '', '北の灯りは三つ、東の灯りは七つ光って休みます。'], ['npc', 'normal', '三つ……北が三つ！ それは覚えてる。三つは「岩場に近づくな」の灯台だ。'], ['npc', 'normal', '北じゃない。でも、東が霧の島かどうかは……まちがえて鳴らしたら、と思うと。']]; }
        if (f.lightSeen && !f.yuiCount) return [['npc', 'normal', '北は岩場。東は……だれか、霧の島の灯台を知ってる人がいたら。']];
        if (f.minaAsk) {
          const out = [['npc', 'normal', '……寝てない。寝てないです。']];
          if (f.coffee && !f.coffeeGiven) { f.coffeeGiven = true; out.push(['npc', 'normal', 'コーヒー！ 砂糖、三つ入ってる？ ……ベンさん、覚えてた。']); }
          return out;
        }
        f.minaAsk = true; if (f.coffee) f.coffeeGiven = true;
        return [['npc', 'normal', '見張りのミナです。……起きてます！ 起きてます。'], ...(f.coffee ? [['npc', 'normal', 'それ、コーヒー？ 砂糖三つ？ ……ありがとう、ベンさん。']] : []), ['npc', 'normal', '灯台は、光る回数で見分けるの。霧の島の灯台は……ええと、何回だっけ。'], ['npc', 'normal', '船長に聞きなおすの、恥ずかしくて。初めての夜番なのに。']];
      },
      bow(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（へさきの向こうに、来た道の海が、暗く続いている）']];
        if (f.bellRung) return [['me', '', '（船は東の灯りへ向かっている。七つ光って、少し休む）']];
        if (!f.minaAsk) return [['me', '', '（暗い海の向こうに、小さな灯りがまたたいている）']];
        f.lightSeen = true;
        return [['me', '', '（遠くに、灯りが二つ見える。北の灯りと、東の灯り）'], ['me', '', '（北の灯りは三つ光って休む。東の灯りは……一、二、三……七つ光って、休む）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 8 霧（追っている者が、追われていた）
  C.push({
    id: 'kiri', pace: 'dense', shape: '追う者が追われていた', name: 'ブリテニア', sub: '霧の島', time: 'morning', screens: 7, far: 'cliffs_morning', mid: 'trees',
    map: [54, -2], // 世界地図の位置（緯度, 経度）
    hill: '#1c2430', ground: ['#4a6a4a', '#34443a', '#6a6a60'], tint: 'rgba(60,70,100,.08)', bscale: 1.0,
    props: [['tower_ivy', 3100, 380], ['rune_stone', 4100, 110], ['tree_dead', 4600, 260], ['stone_chapel', 6100, 360]],
    buildings: [['uk_tudor', 400], ['uk_terrace', 900], ['uk_terrace', 1180], ['city_building', 1700, 0.95], ['white_mansion', 2500, 0.95], ['castle_gate', 3500], ['treehouse', 5000, 0.9]],
    npcs: [
      { id: 'yui_kiri', name: YUI('黒いスーツの娘'), sprite: 'yui_suit', x: 1300, face: -1 },
      { id: 'rei', name: REI('赤いマフラーの女'), sprite: 'rei_trench', x: 2300, face: -1 },
      { id: 'elf', name: '霧の森の薬草とり', actor: 'herbgranny', x: 3800, face: -1 },
      { id: 'young', name: '黒い服の少年', actor: 'second_young', x: 4900, face: 1, sheet: SECOND_YOUNG, pose: f => f.reiKnown ? 'wave' : 'sneak', when: f => f.stepsHeard }
    ],
    places: [{ id: 'steps', name: '霧の中の足音', x: 5500, verb: '聞く', when: f => f.reiAsked && !f.stepsHeard }],
    weather: { fog: 4, densefog: 3, drizzle: 2, clear: 1 },
    animals: [['dog_bulldog', 1800], ['sheep', 3200], ['sheep', 3380]],
    talk: {
      yui_kiri(S) {
        const f = S.f;
        if (S.back) return [['npc', '', '夜会は、踊りの相手に三回足を踏まれて終わったわ。……剣のほうが楽って、言ったでしょう。']];
        if (f.reiKnown) return [['npc', '', 'レイとは、古い知り合いなの。……つけられてたって？ あの人が？']];
        return [['npc', '', '霧の島の夜会に呼ばれて来たの。踊るより、剣のほうが楽。'], ['npc', '', 'あそこの赤いマフラーの人、さっきから、ずっと後ろを気にしてる。']];
      },
      rei(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あの子、弟子にしてくれと言ってきた。……断った。三日後に、もう一度来いと言った。']];
        if (f.boyFound && !f.reiKnown) { f.reiKnown = true;
          return [['npc', 'normal', '戻ったか。黒い外套の男は？'], ['me', '', 'いませんでした。足音を追ったら、黒い服の男の子が。'], ['me', '', 'あなたを、朝からつけていたそうです。'], ['npc', 'normal', '……つけられていたのは、わたしのほうか。'], ['npc', 'normal', 'これで、気配に惑わされずに追える。……助かった。'], ['npc', 'normal', 'わたしはレイ。あなたは？'], ['me', '', 'nono です。旅をしています。']]; }
        if (f.reiKnown) return [['npc', 'normal', '気配が一つ減ると、霧の向こうがよく聞こえる。男は、東だ。……また、どこかの国で、nono。']];
        if (f.reiAsked) return [['npc', 'normal', '森のほうで、何か聞こえたら教えて。見えたものより、聞こえたもの。']];
        f.reiAsked = true;
        return [['npc', 'normal', '……ある男を追っている。黒い外套の、背の高い男。灯台守の家から、海図を盗んだ。'], ['npc', 'normal', '昼の船で島を出られたら、もう追えない。霧が晴れるまでが勝負。'], ['npc', 'normal', '霧で見えないのに、ずっと誰かの気配がする。'], ['npc', 'normal', '森のほうで、何か聞こえたら教えて。見えたものより、聞こえたもの。']];
      },
      elf(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '霧が晴れたら、あの黒い服の坊や、森で尾行の練習をしてたわ。わたしを相手に。'], ['npc', 'normal', '……足音で、すぐ分かったけどね。']];
        if (f.boyFound) return [['npc', 'normal', '見つかった？ ……ほらね。目より、耳のほうが正直だったでしょう。']];
        if (f.stepsHeard) return [['npc', 'normal', '足音は聞けた？ 霧の日は、耳のほうが正直なの。']];
        return [['npc', 'normal', '霧の日はね、みんな何かを見た気になるの。影も、木も、人に見える。'], ['npc', 'normal', '見えたものより、聞こえた足音を信じるといいわ。']];
      },
      steps(S) {
        S.f.stepsHeard = true;
        return [['me', '', '（足音……。大人の重い足音じゃない。軽い、子どもの足音だ）'], ['me', '', '（すぐうしろで、止まった）']];
      },
      young(S) {
        const f = S.f; f.youngMet = true;
        if (S.back) return [['npc', 'normal', '兄ちゃんに手紙を書いた。「尾行、ばれた」って。'], ['npc', 'normal', '兄ちゃんも昔、ばれたことがあるんだって。']];
        if (f.reiKnown) return [['npc', 'normal', 'お姉さんに会いに行ってくる！ 弟子にしてもらうんだ！']];
        if (f.boyFound) return [['npc', 'normal', 'お姉さんには、ないしょにしてて。……やっぱり、言ってもいいよ。']];
        f.boyFound = true;
        return [['npc', 'normal', 'ば、ばれた！ 尾行の練習中だったのに。'], ['npc', 'normal', '赤いマフラーのお姉さんを、朝からつけてたんだ。本物のエージェントだから。'], ['npc', 'normal', 'ぼくの兄ちゃんも、エージェントなんだ。WATCH っていうところの。'], ['me', '', '（あの人が感じていた気配は、この子だったんだ）'], ['insight', '', '霧の中の気配は、悪い男のものではなく、憧れの足音だった。']];
      }
    }
  });

  // ---------------------------------------------------------------- 9 火を分ける（頼まれて、最後の窓に灯りを届ける）
  C.push({
    id: 'yuki', pace: 'dense', shape: '依頼の相手が依頼者本人', name: 'ノルヴィーク', sub: '雪の村', time: 'night', screens: 5, far: 'aurora_night', fore: false,
    map: [62, 10], // 世界地図の位置（緯度, 経度）
    hill: '#3a4458', ground: ['#e8eef4', '#c4ccd8', '#a8b0bc'], tint: 'rgba(120,140,190,.08)', bscale: 1.0,
    props: [['pine_snow', 300, 300], ['tree_snow', 2900, 300], ['pine_snow', 4400, 320]],
    buildings: [['nordic_red', 500], ['nordic_red', 1500, 0.85], ['lumber_hut', 2400, 1.4], ['nordic_red', 3400, 1.05]],
    npcs: [
      { id: 'yoru', name: 'ソルヴェイ', actor: 'snowkid', x: 900, face: -1 },
      { id: 'roujin', name: '火守りのオーラヴ', actor: 'lanternsage', x: 2000, face: -1 }
    ],
    places: [{ id: 'window', name: 'いちばん東の家の窓', x: 3700, verb: '見る' }],
    weather: { snow: 6, clear: 2, densefog: 1, wind: 1 },
    animals: [['dog_husky', 1400], ['dog_samoyed', 2700]],
    talk: {
      yoru(S) {
        const f = S.f;
        if (f.lampDone && !f.solRevealed) { f.solRevealed = true;
          return [['npc', 'normal', '灯った？ いちばん東の家。'], ['me', '', '灯りました。でも、だれもいませんでした。'], ['npc', 'normal', '……うん。知ってる。'], ['npc', 'normal', 'あれ、うちなの。暗い家に一人でいるのが嫌で、ずっと外にいた。'], ['npc', 'normal', 'じいさんに火を頼むのは、なんだか負けた気がしてさ。……帰るね。']]; }
        if (S.back && !f.lampDone) return [['npc', 'normal', 'いちばん東の家、まだ暗いまま。……いいの、慣れてるから。']];
        if (S.back) return [['npc', 'normal', 'ゆうべは、ちゃんと家で寝た。窓が明るいと、外より家のほうがいいね。'], ['npc', 'normal', '……母さんには、言わないで。外で待ってたこと。']];
        if (f.solRevealed) return [['npc', 'normal', '窓が明るいと、家が家っぽく見える。']];
        return [['me', '', '（こんな夜ふけの雪の中に、女の子がひとりで立っている。家に入る様子はない）'], ['npc', 'normal', 'この村でいちばん遅くまで灯ってる窓、どこか知ってる？'], ['npc', 'normal', '火守りのじいさんの家。……じいさんは、窓が全部灯るまで寝ないの。'], ['npc', 'normal', 'いちばん東の家の子は、母さんが山向こうに働きに出てて、いま一人。あそこだけ、暗い。']];
      },
      roujin(S) {
        const f = S.f;
        if (S.back && f.solRevealed) return [['npc', 'normal', '今朝、ソルヴェイが礼を言いに来た。窓の子は、あの子だったのさ。'], ['npc', 'normal', 'わしは、知っとった。あの子が頼みに来るのを、待っとったんじゃが。'], ['npc', 'normal', '……わしのろうそくが、少し伸びた気がする。気のせいじゃろうがな。']];
        if (S.back && !f.lampDone) return [['npc', 'normal', '火を持たずに行ったか。……まあ、いい。今夜も、わしが窓を見ておる。']];
        if (S.back) return [['npc', 'normal', '今朝、いちばん東の家の子が、礼を言いに来た。'], ['npc', 'normal', '……わしのろうそくが、少し伸びた気がする。気のせいじゃろうがな。']];
        if (f.lampDone) return [['npc', 'normal', '灯ったか。ありがとうよ。今夜は、早く眠れそうじゃ。']];
        if (f.lampGiven) return [['npc', 'normal', '火は、いちばん東の家まで。風に気をつけてな。']];
        f.lampGiven = true;
        return [['npc', 'normal', '寒かろう。火にあたっていけ。……犬どもをどけてな。火の番が下手で、すぐ火の前で寝る。'], ['npc', 'normal', '若いころ、ろうそくが並ぶ洞窟の夢を見た。一本一本が、人の命だという。'], ['npc', 'normal', 'わしのは、ずいぶん短かった。……それから五十年、毎晩こうして火を配っとる。'], ['npc', 'normal', '旅の人、ついでに頼まれてくれんか。この火を、いちばん東の家まで。'], ['me', '', '（ランタンを受け取った。小さいけれど、あたたかい）']];
      },
      window(S) {
        const f = S.f;
        if (!f.lampGiven) return [['me', '', '（窓が暗い。この家だけ、灯りがない）']];
        if (S.back) return [['me', '', '（ランプの灯りが、窓ごとに増えている。雪道が、灯りでつながって見える）']];
        if (f.lampDone) return [['me', '', '（窓の灯りが、雪に映っている）']];
        f.lampDone = true;
        return [['me', '', '（戸をたたいても、返事がない。窓は、少しだけ開いている）'], ['me', '', '（窓辺のろうそくに、ランタンの火を移した）'], ['me', '', '（ランタンの火は、そのまま、手の中で燃えている）'], ['insight', '', '火を分けても、手元の火は減らなかった。']];
      }
    }
  });

  // ---------------------------------------------------------------- 10 落とし物の持ち主探し（色の町で、色を手がかりに）
  C.push({
    id: 'saka', pace: 'dense', shape: '落とし物の持ち主探し', name: 'チリーノ', sub: '坂の港', screens: 7, far: 'volcano',
    map: [-33, -71], // 世界地図の位置（緯度, 経度）
    hill: '#2a2030', ground: ['#7a9a5a', '#5a4a3a', '#9a8a70'], tint: 'rgba(120,60,80,.06)', bscale: 1.05,
    props: [['palm', 2650, 300], ['step_pyramid', 5800, 360], ['cactus', 6300, 140]],
    buildings: [['mx_house', 400], ['mx_church', 1000], ['br_townhouse', 1550], ['br_hillside', 2150], ['cl_hill_house', 2950], ['ar_boca', 3450], ['cl_stilt', 4150], ['ar_estancia', 5300]],
    npcs: [
      { id: 'second', name: 'セカンド（WATCH）', actor: 'second', x: 1300, face: 1, sheet: SECOND,
        pose: f => f.secondDone ? 'wave' : f.secondAsked ? 'sneak' : 'crouch', leaveWhen: f => f.secondDone },
      { id: 'mizuchi', name: 'ミラ（絵描き）', actor: 'scarfwoman', x: 2600, face: -1 },
      { id: 'shiro', name: 'ティト（港の子）', actor: 'flower_boy', x: 4000, face: -1 }
    ],
    places: [{ id: 'emptyhouse', name: '青い窓の空き家', x: 3300, verb: '見る', when: f => f.secondAsked }],
    weather: { clear: 5, squall: 2, wind: 2, drizzle: 1 },
    animals: [['dog_spot', 1900], ['llama', 5600, { mode: 'stay' }],
      // 猫のチロ：鈴が戻ってから、帰り道にティトのそばにいる
      ['cat_orange', 4150, { back: 'only', when: f => f.shiroBell, range: 160 }]],
    talk: {
      emptyhouse(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（空き家の窓辺で、茶トラが昼寝している。首の鈴が、ときどき鳴る）']];
        f.emptySeen = true;
        return [['me', '', '（窓枠は、鈴と同じ青。でも、戸には板が打ちつけてある）'], ['me', '', '（窓辺に、茶色い猫の毛が少し。……ここで昼寝する猫がいるらしい）']];
      },
      second(S) {
        const f = S.f;
        if (f.shiroBell && !f.secondDone) { f.secondDone = true;
          return [['me', '', '鈴の持ち主は、港の子のティトでした。猫の首輪の鈴だそうです。'], ['npc', 'normal', '……猫か。どうりで、子どもの手のにおいがしないと思った。'], ['npc', 'normal', '任務完了だ。ティトには、おれから返しに行く。'],
            ...(f.firstMet
              ? [['me', '', 'サハリアで、ファーストさんから伝言です。「小さな任務ほど、きちんと終わらせろ」'], ['npc', 'normal', '……先輩らしい。いま、ちょうど守ったところだと伝えてくれ。']]
              : []),
            ['npc', 'normal', 'じゃあな、旅の人。']]; }
        if (f.secondAsked) return [['npc', 'normal', '青い鈴の持ち主、まだ分からない。この町は、色が多すぎる。']];
        f.secondAsked = true;
        return [['npc', 'normal', '……しっ。WATCH のエージェント、セカンドだ。任務中でね。'], ['npc', 'normal', '坂の途中で、小さな青い鈴を拾った。持ち主を探している。'], ['npc', 'normal', '大げさだって？ 落とした本人には、大げさじゃないかもしれない。']];
      },
      mizuchi(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '黒い服の男が、猫に鈴をつけてやってたよ。……絵になる光景だった。']];
        if (f.secondAsked) return [['npc', 'normal', '青い鈴？ この町で青を使ってる家は、二軒だけだ。'], ['npc', 'normal', '一軒は空き家。もう一軒は、東のティトの家。窓枠が、鈴と同じ青だ。'], ['npc', 'normal', 'そういえば、けさ港で、首輪だけの茶トラが船をじっと見てた。……絵にしようとしたら、逃げた。']];
        return [['npc', 'normal', 'この町の家は、みんな色がちがうだろう？'], ['npc', 'normal', '船を塗った余りのペンキで塗るんだ。だから、どの色も少しずつしかない。']];
      },
      shiro(S) {
        const f = S.f;
        if (S.back && f.shiroBell) return [['npc', 'normal', 'チロの鈴、黒い服のお兄さんが返しに来てくれたよ！'], ['npc', 'normal', 'ゆうべね、チロが港の船に乗りかけたの。でも、鈴の音で、ぼく、すぐ分かった。'], ['npc', 'normal', '名前を呼んだら、ちりんって鳴って、戻ってきたよ。'], ['insight', '', '持ち主に戻った鈴が、ゆうべ、猫を一匹呼び戻した。']];
        if (S.back) return [['npc', 'normal', 'チロ、まだ帰ってこない。港の船、きのう二つ出たんだ。']];
        if (f.shiroBell) return [['npc', 'normal', 'チロ、鈴がないと、すぐどこかに行っちゃうの。']];
        if (f.secondAsked) { f.shiroBell = true;
          return [['npc', 'normal', 'ぼくの家は、青と黄色と、ちょっとだけ赤！'], ['me', '', '黒い服の人が、青い鈴の持ち主を探してたよ。'], ['npc', 'normal', 'それ、チロの！ 猫のチロの首輪につけてたの！'], ['npc', 'normal', '今夜、大きな船が出るの。鈴がないと、チロが乗っても、ぼく気づけない。'], ['npc', 'normal', '鈴があれば、どこにいても見つけられるんだ。'], ...(f.emptySeen ? [['npc', 'normal', '……チロのお昼寝の場所？ 青い窓の空き家！ どうして知ってるの？']] : [])]; }
        return [['npc', 'normal', '猫のチロを探してるの。見なかった？'], ['npc', 'normal', 'チロはね、港の船に乗りたがるの。前に一度、隣の港まで行って、三日帰ってこなかった。'], ['npc', 'normal', '……今夜、大きな船が出るんだ。']];
      }
    }
  });

  // ---------------------------------------------------------------- 11 届いた荷（オランジェから同じ道を来たもの）
  C.push({
    id: 'mizu', pace: 'dense', shape: '遠い国からの荷が届く', name: 'シャムラ', sub: '水上の町', time: 'noon', screens: 7, far: 'mangrove_noon',
    map: [14, 100], // 世界地図の位置（緯度, 経度）
    hill: '#1e2a26', ground: ['#5a7a4a', '#4a3e30', '#7a6a54'], tint: 'rgba(40,90,80,.03)', bscale: 1.05,
    props: [['reeds', 3300, 120], ['palm', 4100, 320], ['jungle_temple_tree', 6000, 400]],
    buildings: [['sea_barrack', 400], ['sea_twostory', 950], ['sea_stall', 1550], ['sea_shop', 2150], ['sea_tall', 2750], ['sea_stilt', 3500], ['stilt_house', 4400], ['sea_barrack', 5300, 0.9]],
    npcs: [
      { id: 'mitsu2', name: 'ミツ（運び屋）', actor: 'courier', x: 600, face: 1 },
      { id: 'gou', name: 'ソム（屋台）', actor: 'grocer', x: 1500, face: -1 },
      { id: 'yui_mizu', name: YUI('水着の娘'), sprite: 'yui_swim', x: 2400, face: -1 },
      { id: 'second2', name: 'セカンド（WATCH）', actor: 'second', x: 3600, face: 1, sheet: SECOND, pose: () => 'carry', when: f => f.secondDone },
      { id: 'rei_mizu', name: REI('忍び装束の人'), sprite: 'rei_ninja', x: 5300, face: -1 }
    ],
    places: [{ id: 'pot', name: 'ソムの鍋', x: 1720, verb: '見る', when: f => f.boardsSent }],
    weather: { squall: 4, drizzle: 2, clear: 3, typhoon: 1 },
    animals: [['duck', 1000], ['chicks', 1100], ['cat_siamese', 3000], ['hen', 4500]],
    talk: {
      gou(S) {
        const f = S.f;
        if (S.back) return f.boardsSent
          ? [['npc', 'normal', '見てくれ、床が膝の高さまで上がった。ミツの板だ。'], ['npc', 'normal', 'ゆうべのスコールで、下の道は川になった。……一日遅かったら、かまどが沈んでた。'], ...(f.potWatched ? [['npc', 'normal', 'あんたが見ててくれた鍋のスープ、まだ使ってる。焦げのぶん、うまい。']] : [])]
          : [['npc', 'normal', '板、まだ来ないな。今年の雨は、待ってくれるといいが。']];
        if (f.potWatched) return [['npc', 'normal', '鍋、見ててくれたのか！ ……ちょっと焦げたな。いい、いい。焦げも味だ。']];
        if (f.boardsSent) return [['npc', 'normal', '板が来た！ 床を上げたら、一杯おごるよ。']];
        if (f.mitsuArrived) { f.boardsSent = true;
          return [['npc', 'normal', '食っていきな。……と言いたいが、見てくれ、床がもう水に浸かりそうだ。'], ['npc', 'normal', 'この町は毎年、雨の前に床を上げる。今年は、板が届かなくてな。'], ['me', '', '町の入口で、板を担いだ運び屋さんが休んでいました。'], ['npc', 'normal', 'ミツか！ ……迎えに行ってくる。鍋を見ててくれ！'], ['insight', '', 'オランジェから同じ道を来た板が、ここで床になる。']]; }
        return [['npc', 'normal', '食っていきな。……と言いたいが、見てくれ、床がもう水に浸かりそうだ。'], ['npc', 'normal', 'この町は毎年、雨の前に床を上げる。今年は、板が届かなくてな。'], ['npc', 'normal', '西から、運び屋が来るはずなんだが。']];
      },
      pot(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（かまどは、上げた床の上。足もとの下を、水が流れていく）']];
        if (f.potWatched) return [['me', '', '（鍋は、とろ火でことことと鳴っている）']];
        f.potWatched = true;
        return [['me', '', '（大きな鍋が、ぐらぐら煮えている。屋台の床のすぐ下まで、水が来ている）'], ['me', '', '（ざあっとスコールが来た。鍋がふきこぼれそうになって、あわてて火を弱める）'], ['me', '', '（……少し、焦げたにおいがする）']];
      },
      yui_mizu(S) {
        const f = S.f;
        if (S.back) return [['npc', '', 'ソムさんの床、上がったのね。泳いでたら、床の下をくぐれたわ。'], ['npc', '', '……屋台の下を泳いだ王女は、たぶん、わたしが初めて。']];
        return f.yuiKnown
          ? [['npc', '', 'スコールのあとは、泳ぐのがいちばん！'], ['npc', '', '……王女らしくない？ いいのよ、旅のあいだは。']]
          : [['npc', '', 'スコールのあとは、泳ぐのがいちばん！ 剣は、宿に置いてきた。']];
      },
      second2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '本は配り終えた。袋が軽いと、歩き方を忘れそうになる。']];
        return [['npc', 'normal', 'また会ったな、旅の人。次の任務さ。袋の中身は、この町の子に配る本だ。'],
          ...(f.youngMet ? [['npc', 'normal', '霧の島で、黒い服の子どもに会わなかったか。……弟だ。'], ['npc', 'normal', '尾行がばれた、と手紙が来た。おれも昔、同じことをした。']] : [['npc', 'normal', 'WATCH の任務には、こういうのもある。']])];
      },
      mitsu2(S) {
        const f = S.f;
        if (S.back) return f.boardsSent ? [['npc', 'normal', 'さて、帰りは手ぶらだ。軽い軽い。また西で会おう。']] : [['npc', 'normal', 'もう一息なんだけどね。足が棒だよ。']];
        if (f.boardsSent) return [['npc', 'normal', 'ソムが迎えに来たよ。あとは、あいつが担ぐってさ。']];
        if (f.mitsuArrived) return [['npc', 'normal', 'もう一息なんだけどね。足が棒だよ。']];
        f.mitsuArrived = true;
        const hello0 = [['me', '', '（町の入口で、背丈より高い板の山が、ぐらぐら揺れている。下から声がした）']];
        const hello = S.met('porter')
          ? [['npc', 'normal', 'おや、オランジェで会った旅の人じゃないか！ 追い抜かれちまったね。']]
          : [['npc', 'normal', 'はじめまして。運び屋のミツ。西のオランジェから、板を担いできた。']];
        const rumor = f.seen
          ? [['npc', 'normal', 'そういえば、あの橋のうわさ。結局どうだった？'], ['me', '', '落ちてたのは、手すりの縄だけでした。'], ['npc', 'normal', 'やっぱりね。うわさは、運ぶ荷より速くて、重くなる。']]
          : [];
        return [...hello0, ...hello, ['npc', 'normal', 'この板を、ソムって屋台に届けるんだ。雨の前に床を上げないと、屋台が沈む。'], ['npc', 'normal', '……と分かってるんだけどね。足が、もう一歩も出ない。少し休ませて。'], ...rumor];
      },
      rei_mizu(S) {
        const f = S.f;
        if (S.back && f.reiKnown) return [['npc', '', '男は、港の役人に引き渡した。海図は、霧の島の灯台守に返す。'], ['npc', '', '……あなたは、また西へ戻るのね。わたしも、次は西。']];
        if (!f.reiKnown) return [['npc', '', '……仕事中。話しかけないで。']];
        return [['npc', '', '黒い外套の男は、この町で見つけた。足音で分かった。'], ['npc', '', '霧の島で、あの子の足音と聞き分けられたおかげ。……ありがとう、nono。']];
      }
    }
  });

  // ---------------------------------------------------------------- 12 大事件（堤防のしみ。戦わずに、知らせて間に合わせる）
  C.push({
    id: 'kazaguruma', shape: '知らせて間に合わせる', name: 'ネーデラ', sub: '風車の低地', time: 'morning', screens: 6, far: 'windmills_morning',
    map: [52, 5], // 世界地図の位置（緯度, 経度）
    hill: '#2a3a34', ground: ['#6a9a5a', '#3e5a3c', '#7a6a54'], tint: 'rgba(120,140,170,.05)', bscale: 1.0,
    props: [['reeds', 500, 120], ['tree_green', 1700, 250], ['bush', 3000, 80], ['reeds2', 4900, 120]],
    buildings: [['thatched_farm', 900, 0.9], ['uk_terrace', 2700], ['nordic_red', 3300, 0.9], ['house_small', 5000, 1.5]],
    npcs: [
      { id: 'pim', name: 'ピム（少年）', actor: 'graykid', x: 700, face: 1 },
      { id: 'miller', name: '粉屋のゴロ', actor: 'oldsmith', x: 2300, face: -1 },
      { id: 'keeper', name: '堤防番のアンナ', actor: 'kasuri', x: 4500, face: -1 }
    ],
    places: [{ id: 'walk_kazaguruma', name: '堤防の上の道', x: 3400, verb: '歩く' }, { id: 'leak', name: '堤防の手形', x: 450, verb: '見る', when: f => f.dikeFixed }],
    weather: { wind: 1 }, // 風車が排水に回るので、この国はいつも強風
    animals: [['duck', 1300], ['cow', 3300, { mode: 'stay' }], ['cow', 3550, { mode: 'stay', face: -1 }], ['sheep', 5200]],
    talk: {
      walk_kazaguruma(S) {
        if (S.back) return [['me', '', '（帰りの堤防の上。風車の羽根が、行きより、ゆっくり回っている）']];
        return [['me', '', '（堤防の上を歩く。右は海、左は畑。……歩いてみると、海のほうが畑より高いのが、足でわかる）']];
      },
      leak(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（粘土の手形のとなりに、大人の大きな手形が、ひとつ増えている）']];
        return [['me', '', '（しみのあとに、小さな手形のついた粘土が詰めてある）'], ['me', '', '（堤防の向こうは海だ。こっちのほうが、低い）']];
      },
      pim(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'しみのところ、粘土に、ぼくの手形を残したんだ。乾いたら、ずっと残るって！']];
        if (f.dikeFixed) return [['npc', 'normal', 'みんな来てくれた！ 指がまだ、じんじんする。']];
        if (f.pimAsked) return [['npc', 'normal', 'はやく……！ 指が、もう冷たくて。']];
        f.pimAsked = true;
        return [['npc', 'normal', '旅の人！ 堤防から、水がしみ出してる！'], ['me', '', '（少年の小さな指の下から、水が細く噴き出している）'], ['npc', 'normal', '指でふさいでるけど、離したら、穴が広がっちゃう。'], ['npc', 'normal', '東の水門に、堤防番のアンナさんがいる。知らせて！ ぼく、ここを離れられない。']];
      },
      miller(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '今日の粉は、ちょっとだけ塩の味がする気がする。……気のせいだな。']];
        if (f.dikeFixed) return [['npc', 'normal', '風に礼を言っとけ。今日の風がなけりゃ、水は抜けなかった。']];
        if (f.pimAsked && !f.millRun) { f.millRun = true;
          return [['npc', 'normal', '堤防がしみてる？ ……この風なら、風車で水をかき出せる。'], ['npc', 'normal', '粉ひきは後回しだ。羽根を排水に切りかえる。おまえは、アンナのところへ走れ！']]; }
        if (f.millRun) return [['npc', 'normal', '羽根は回ってる。走れ、旅の人！']];
        return [['npc', 'normal', 'いい風だ。こういう日は、粉がよく挽ける。'], ['npc', 'normal', '……顔がこわい？ よく言われる。粉は白いぞ。']];
      },
      keeper(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あの子、将来いい堤防番になる。指一本で、村を守ったんだから。']];
        if (f.dikeFixed) return [['npc', 'normal', '粘土は詰めた。今夜は、わたしが見張る。']];
        if (f.pimAsked) { f.dikeFixed = true;
          return [['npc', 'normal', 'しみてる？ どこ！ ……西の端か。'], ['npc', 'normal', 'ゴロの風車が回ってる。水位が少し下がってるのは、そのせいか。'], ['npc', 'normal', '鐘を鳴らす！ 粘土と人を集めて、すぐ行く。知らせてくれて助かった。'], ['insight', '', '気づいた子、知らせた旅人、風車を回した粉屋。一人では、間に合わなかった。']]; }
        return [['npc', 'normal', '風の強い日は、堤防の機嫌が悪い。見回りが増える。'], ['npc', 'normal', 'この国の半分は、海より低いんだ。知ってたかい？']];
      }
    }
  });

  // ---------------------------------------------------------------- 13 祈りがぶつかる（雨を待つ人が、降るなと願う人に雨を知らせる）
  C.push({
    id: 'shio', pace: 'dense', shape: '対立する二人を旅人がつなぐ', name: 'ボリビアナ', sub: '塩の湖', time: 'noon', screens: 6, far: 'salt_lake_noon', fore: false,
    map: [-20, -67], // 世界地図の位置（緯度, 経度）
    hill: '#b8b0a8', ground: ['#e8e4dc', '#d4cec4', '#c8beb0'], tint: 'rgba(200,220,255,.04)', bscale: 1.0,
    props: [['cactus', 600, 150], ['rock', 2200, 80], ['rock2', 4600, 100], ['salt_pile', 3950, 90, (f, back) => !back && !f.saltSaved]],
    buildings: [['adobe', 300, 0.8], ['adobe', 4500, 0.7]],
    npcs: [
      { id: 'kappa', name: '写真屋のカルロ', actor: 'tabletscout', x: 1300, face: -1 },
      { id: 'tapa', name: '塩掘りのタパ', actor: 'miner', x: 3500, face: -1 }
    ],
    places: [
      { id: 'salt', name: '足もとの塩', x: 2500, verb: '見る' },
      { id: 'bricks', name: '積んだ塩のかたまり', x: 3950, verb: '運ぶ', when: f => f.tapaRush }
    ],
    weather: { clear: 6, drizzle: 3, wind: 1 },
    animals: [['llama', 2000, { mode: 'stay' }], ['donkey', 3720, { mode: 'stay', face: -1 }], ['llama', 4900]],
    talk: {
      kappa(S) {
        const f = S.f;
        if (S.back && f.saltSaved) return [['npc', 'normal', '見てくれ、ゆうべ、降ったんだ！ 足もとまで、空が来てる！'], ['npc', 'normal', 'タパが、写されに来た。「借りは返す」だとさ。'], ['npc', 'normal', '雨を知らせたのは、おれなのにな。……まあ、いい写真が撮れた。'], ['insight', '', '降れと祈る人が、降るなと祈る人に、最初に雨を知らせた。']];
        if (S.back) return [['npc', 'normal', '降ったよ。……空は、足もとまで来た。'], ['npc', 'normal', 'タパの塩は、半分溶けたそうだ。おれの祈りが、届きすぎた。']];
        if (f.kappaTold) return [['npc', 'normal', '……雲のこと、タパに言ったかい？ 言わなくても、べつに、いいんだけどさ。']];
        f.kappaTold = true;
        return [['me', '', '（写真屋が、三脚の横で、西の山を見つめている）'], ['npc', 'normal', '……雲だ。二十日ぶりの雲だ。今夜、降るぞ。'], ['npc', 'normal', '雨のあと、この湖は空を映す鏡になる。それを撮りに、ひと月ここにいる。'], ['npc', 'normal', '……東に、塩掘りのタパがいる。あいつ、切り出した塩を外に積んでる。濡れたら溶ける。'], ['npc', 'normal', '毎朝「降るな」と空に頼んでるやつだ。おれとは、口もきかない。'], ['npc', 'normal', '……旅の人。会ったら、「西に雲が出た」とだけ、言っといてくれ。おれからとは言うなよ。']];
      },
      tapa(S) {
        const f = S.f;
        if (S.back && f.saltSaved) return [['npc', 'normal', '降っちまった。三日は掘れない。……でも、塩は屋根の下だ。'], ['npc', 'normal', '雲のこと、あの写真屋が言ったんだろ。旅の人の顔に、そう書いてあった。'], ['npc', 'normal', '借りができた。掘れない日は、空の上を歩いて、写されてやるさ。']];
        if (S.back) return [['npc', 'normal', '降っちまった。外に積んでた塩が、半分、湖に返った。'], ['npc', 'normal', '……空の勝手だ。だれのせいでもない。']];
        if (f.saltSaved) return [['npc', 'normal', '助かった。今夜、降るなら降れ。……いや、降るなとは、もう言わんでおく。']];
        if (f.tapaRush) return [['npc', 'normal', '塩のかたまりを、屋根の下へ！ 一つでも多く！']];
        if (f.kappaTold) { f.tapaRush = true;
          return [['npc', 'normal', '雨よ、降るな。……旅の人、なんだい。'], ['me', '', '西に、雲が出ていました。'], ['npc', 'normal', '……雲？ 二十日ぶりにか。'], ['npc', 'normal', 'まずい、積んだ塩が外だ。旅の人、手を貸してくれ。東の小屋の屋根の下まで！']]; }
        if (f.tapaTold) return [['npc', 'normal', '雨よ、降るな。……あの写真屋は、反対のことを祈ってるがね。']];
        f.tapaTold = true;
        return [['npc', 'normal', '雨が降ったら、塩が水に沈んで、三日は掘れない。'], ['npc', 'normal', 'あの写真屋は、毎朝「降れ」って空に頼んでる。おれは「降るな」って頼んでる。']];
      },
      bricks(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（屋根の下の塩に、子どもの指で描いた星が、ひとつ）']];
        if (f.saltSaved) return [['me', '', '（塩のかたまりが、屋根の下に積み直されている）']];
        f.saltSaved = true;
        return [['me', '', '（塩のかたまりは、見た目よりずっと重い）'], ['me', '', '（タパと二人で、十いくつ運ぶ。腕が、ぱんぱんになる）'], ['me', '', '（運び終えたころ、西の空が、灰色になっていた）']];
      },
      salt(S) {
        if (S.back) return [['me', '', '（足もとの水に、空と雲が映っている。自分が、空に立っている）']];
        return [['me', '', '（白い地面に、六角形の模様が並ぶ。歩くと、塩がさくさく鳴る）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 14 言葉のない返事（黙った案内人の合図を読む）
  C.push({
    id: 'mine', shape: '言葉のない合図を読む', name: 'ネパラ', sub: '雪の峰', time: 'noon', screens: 6, far: 'snow_peaks_noon',
    map: [28, 84], // 世界地図の位置（緯度, 経度）
    hill: '#3a4656', ground: ['#8a9a7a', '#5a5a4a', '#8a8070'], tint: 'rgba(160,190,230,.05)', bscale: 1.0,
    props: [['pine_snow', 500, 280], ['rune_stone', 2900, 120], ['rock_moss', 4000, 110], ['pine_snow', 5200, 300], ['prayer_flags', 3500, 230]],
    buildings: [['pk_mountain', 700, 0.95], ['pk_mountain', 3300, 0.8]],
    npcs: [
      { id: 'lhakpa', name: '茶屋のラクパ', actor: 'lanterngirl', x: 1200, face: -1 },
      { id: 'guide', name: '黙った案内人', actor: 'backpacker', x: 2500, face: -1 },
      { id: 'dorje', name: 'ラクパの兄', actor: 'ranchhand', x: 4300, face: -1 }
    ],
    places: [{ id: 'flags', name: '峠の祈りの旗', x: 3500, verb: '見る' }],
    weather: { clear: 4, wind: 2, fog: 2, snow: 2 },
    animals: [['dog_mastiff', 1450, { mode: 'stay' }], ['yak', 3300, { mode: 'stay' }], ['yak', 3600], ['crow', 5000]],
    talk: {
      flags(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（祈りの旗が、ゆるい風に、ゆっくり波打っている）']];
        return [['me', '', '（色とりどりの旗が、峠へ向かって、ちぎれそうなほど鳴っている）'], ['me', '', '（さっきまで、反対向きになびいていた気がする）']];
      },
      lhakpa(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ゆうべ、峠は吹雪だったの。兄さん、ここで甘いお茶を三杯も飲んでた。'], ['npc', 'normal', 'あなたが、石のことを教えてくれたんでしょう。']];
        if (f.dorjeWaits) return [['npc', 'normal', '兄さん、待つって？ ……よかった。お茶、もう一杯どうぞ。']];
        if (f.lhakpaTold) return [['npc', 'normal', '案内人さんは、何も言わないの。でも、何も見ていないわけじゃない。']];
        f.lhakpaTold = true;
        return [['npc', 'normal', '旅の人、ちょうどよかった。兄さんを止めて。……ううん、やっぱり止めないで。'], ['npc', 'normal', '兄さん、今日のうちに峠を越えるって。向こうで、薬の荷を待ってる人がいるの。'], ['npc', 'normal', '峠の雲が、朝から気に入らない。でも、わたしが言うと、兄さんは意地になる。'], ['npc', 'normal', 'あの案内人さんに聞いてって言ったのに、あの人、口をきかないから。']];
      },
      guide(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（案内人は、峠のほうを見て、石を一つだけ積んだ）'], ['me', '', '（今日は行ける、ということらしい）']];
        if (f.stonesSeen) return [['me', '', '（案内人は、三つの石に、そっと手を置いたまま動かない）']];
        f.stonesSeen = true;
        return [['me', '', '（案内人は何も言わず、峠の上を指さした。白い峰に、雲がかかりはじめている）'], ['me', '', '（それから、足もとに石を一つ、二つ、三つと積んだ）'], ['me', '', '（……どういう意味だろう）']];
      },
      dorje(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '峠の向こうの人に、一日遅れたって謝ったら、笑われたよ。'], ['npc', 'normal', '「吹雪の日に着いたら、謝るのはこっちのほうだった」ってさ。']];
        if (f.dorjeWaits) return [['npc', 'normal', '雲が晴れたら行く。荷は逃げない。']];
        if (f.stonesSeen) { f.dorjeWaits = true;
          return [['npc', 'normal', '案内人は、黙ってたろう？ 黙ってるのは、行けってことさ。'], ['me', '', '峠の雲を指さして、石を三つ積んでいました。'], ['npc', 'normal', '……三つ？'], ['npc', 'normal', 'この村じゃ、石三つは「待て」だ。子どものころ、親父に教わった。'], ['npc', 'normal', '……忘れてたよ。急いでると、知ってることまで見えなくなる。今日は、待つ。'], ['insight', '', '言葉がなくても、指さす先を見れば、わかることがある。']]; }
        return [['npc', 'normal', '今日のうちに峠を越える。向こうで、荷を待ってる人がいるんだ。'], ['npc', 'normal', '案内人？ 黙ってたなら、行けってことさ。']];
      }
    }
  });

  // ---------------------------------------------------------------- 15 人ちがい（名人だと思われた旅人）
  C.push({
    id: 'budou', pace: 'dense', shape: '人ちがい', name: 'イタリカ', sub: 'ぶどうの丘', time: 'morning', screens: 6, far: 'vineyard_morning',
    map: [43, 12], // 世界地図の位置（緯度, 経度）
    hill: '#3a4a30', ground: ['#7a9a4a', '#5a5a3a', '#9a8460'], tint: 'rgba(255,220,180,.04)', bscale: 1.0,
    props: [['tree_olive', 400, 280], ['bush_berry', 1700, 90], ['tree_olive', 3600, 300], ['stump', 4800, 70], ['grape_vat', 2900, 110]],
    buildings: [['it_tuscan', 600], ['it_townhouse', 1300, 0.9], ['it_tuscan', 4100, 0.85]],
    npcs: [
      { id: 'host', name: '祭りの世話役', actor: 'festival', x: 1000, face: -1 },
      { id: 'lucia', name: 'ルチア', actor: 'farmgirl', x: 2300, face: -1 },
      { id: 'master', name: '道ばたの老人', actor: 'lanternhood', x: 5100, face: -1 }
    ],
    places: [{ id: 'vat', name: 'ぶどうの桶', x: 2900, verb: '踏む' }],
    weather: { clear: 6, drizzle: 2, wind: 1 },
    animals: [['donkey', 1700, { mode: 'stay' }], ['cat_calico', 3600], ['hen', 4300], ['rooster', 4420]],
    talk: {
      host(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '聞いたよ、人ちがいだったって！ はっはっは！'], ['npc', 'normal', 'でもな、去年の名人より、あんたのほうが楽しそうに踏んでたぞ。来年も来い。']];
        if (f.stomped) return [['npc', 'normal', 'いやあ、見たことのない踏み方だった！ 名人の技は、奥が深い。']];
        if (f.hostMet) return [['npc', 'normal', '桶はルチアの家の前だ。名人の足、楽しみにしてるよ！']];
        f.hostMet = true;
        return [['npc', 'normal', '来たか、名人！ マントの旅人が来ると、手紙にあった！'], ['me', '', 'え、ちがいます。ぼくは、ただの……'], ['npc', 'normal', '謙遜するな！ 名人が最初の一歩を踏まないと、祭りが始まらんのだ。'], ['npc', 'normal', '昼の暑さが来たら、桶のぶどうが傷む。さあ、桶はルチアの家の前だ！']];
      },
      lucia(S) {
        const f = S.f;
        if (S.back && f.stomped) return [['npc', 'normal', '本物の名人に教わったわ。……でも、あなたの踏み方のほうが、みんな笑ってた。'], ['npc', 'normal', 'はい、あなたが踏んだ桶の、しぼりたて。種、ちょっとつぶれてるけど。'], ['me', '', '（少し渋くて、とても甘い）'], ['insight', '', 'にせの名人が踏んだぶどうも、ちゃんと同じ紫色になった。']];
        if (S.back) return [['npc', 'normal', '名人、寝坊してたんですって。桶のぶどう、少し傷んじゃった。……来年は、早起きしてもらう。']];
        if (f.stomped) return [['npc', 'normal', '名人の踏み方って、ずいぶん……自由なのね。来年、まねしてみる。']];
        if (f.luciaMet) return [['npc', 'normal', 'さあ、桶へ。名人の足、見せて。']];
        f.luciaMet = true;
        return [['npc', 'normal', 'あなたが名人？ 想像より、ずっと若いのね。'], ['npc', 'normal', 'あの桶のぶどう、わたしが初めて自分で育てたの。父さんの畑を、今年から任されて。'], ['npc', 'normal', '最初の桶がだめになったら、畑はまた父さんに返す約束。……だから、名人に踏んでほしかった。'], ['npc', 'normal', '踏み方を教えて。皮だけつぶして、種はつぶさないのがこつなんでしょう？'], ['me', '', '（……知らない。でも、ここで知らないとは、言いにくい）']];
      },
      vat(S) {
        const f = S.f;
        if (!f.hostMet) return [['me', '', '（大きな木の桶に、ぶどうが山盛りになっている）']];
        if (S.back && f.stomped) return [['me', '', '（桶から東へ、紫の足あとが点々と続いている。……わたしの足あとだ）'], ['me', '', '（行きに残した足あとを、いま逆向きにたどっている）']];
        if (f.stomped) return [['me', '', '（足の裏が、まだ少し紫色だ）']];
        f.stomped = true;
        return [['me', '', '（はだしで桶に入って、とにかく足ぶみしてみた）'], ['me', '', '（ぶどうが足の指のあいだで、ぷちぷちつぶれる。……くすぐったい）'], ['me', '', '（笑ったら、まわりの人たちも笑いだした。みんな桶に入ってきた）']];
      },
      master(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'しまった、寝過ごした！ わしがぶどう踏みの名人じゃ。'], ['npc', 'normal', 'マントの旅人？ ……手紙のマントは、わしのこの青いマントのことじゃが。'], ['npc', 'normal', '……まあよい。祭りは、だれが踏んでも祭りじゃ。']];
        return [['me', '', '（青いマントの老人が、道ばたで気持ちよさそうに眠っている）']];
      }
    }
  });

  // ---------------------------------------------------------------- 16 立ち位置（返ってこないあいさつの正体）
  C.push({
    id: 'asahi', shape: '見る向きのすれ違い', name: 'ケニアラ', sub: '朝日の草原', time: 'morning', screens: 6, far: 'savanna_morning',
    map: [0, 37], // 世界地図の位置（緯度, 経度）
    hill: '#4a3a24', ground: ['#a09a5a', '#6a5a3a', '#a88a60'], tint: 'rgba(255,200,140,.05)', bscale: 1.0,
    props: [['bush', 700, 80], ['tree_dead', 2100, 240], ['rock', 3300, 90], ['bush', 4700, 80]],
    buildings: [['thatched_farm', 300, 0.8], ['adobe', 4900, 0.8]],
    npcs: [
      { id: 'west', name: '西の村のムワンギ', actor: 'drummer', x: 1000, face: 1 },
      { id: 'east', name: '東の村のオティエノ', actor: 'tribewarrior', x: 4400, face: -1 }
    ],
    places: [{ id: 'sun', name: '東の空', x: 2700, verb: '見る' }],
    weather: { clear: 7, wind: 2, drizzle: 1 },
    animals: [['cow', 1500, { mode: 'stay' }], ['cow', 1750], ['dog_brown', 3500], ['cow', 4700, { mode: 'stay', face: -1 }], ['hawk', 2700, { mode: 'fly' }]],
    talk: {
      west(S) {
        const f = S.f;
        if (S.back) return f.eastKnows
          ? [['npc', 'normal', '夕方、オティエノのやつが手を振ってた！ ちゃんと見えたぞ！ 跳んでた！'], ['npc', 'normal', '十年、すれちがってたんだな。朝日のせいで。……牛の市は、やる。もちろんやる！']]
          : [['npc', 'normal', '今朝も、返事はなかった。']];
        if (f.eastKnows) return [['npc', 'normal', 'オティエノは、夕方に振ってたって？ ……なら、あしたは夕方にも振ってみる。']];
        if (f.westTold) return [['npc', 'normal', '毎朝、日の出に向かって手を振る。返事はない。']];
        f.westTold = true;
        return [['npc', 'normal', 'おう、旅の人！ 東へ行くなら、オティエノに言ってやれ！'], ['npc', 'normal', 'おれは十年、毎朝、日の出に手を振ってる。あいつは一度も返さない！ 一度もだ！'], ['npc', 'normal', '雨季の牛の市は、二つの村でやる決まりだった。返事のないやつとは、今年からやらん。'], ['npc', 'normal', '……昔は、牛の背中で並んで昼寝した仲なんだがな。']];
      },
      sun(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（帰り道は、朝日が背中。東の丘の上に、小さく手を振る人影が見える）']];
        if (f.sunSeen) return [['me', '', '（東は、朝日でまぶしい。西を振り返ると、草原がよく見える）']];
        f.sunSeen = true;
        return [['me', '', '（東を見ると、朝日がまぶしくて、何も見えない）'], ['me', '', '（ふり返って西を見ると、ムワンギさんの小さな姿が、日に照らされてよく見える）'], ['me', '', '（……東から西は見える。でも、西から東は、見えないんだ）']];
      },
      east(S) {
        const f = S.f;
        if (S.back) return f.eastKnows ? [['npc', 'normal', '夕方に振った。向こうも、跳んでた。'], ['npc', 'normal', '……あいつ、牛の市の話を、大声で三回した。']] : [['npc', 'normal', 'ムワンギは、今朝も手を振ってた。']];
        if (f.eastKnows) return [['npc', 'normal', '今日の夕方、振ってみる。日が西に沈むころなら、こっちが照らされる。']];
        if (f.sunSeen) { f.eastKnows = true;
          return [['me', '', 'ムワンギさんが、毎朝あいさつしても返事がないって。'], ['npc', 'normal', '……振ってる。跳んで振ってる。'], ['me', '', '西からだと、朝日がまぶしくて、こっちが見えないんです。'], ['npc', 'normal', '……朝日の中にいたのは、おれのほうだったのか。'], ['npc', 'normal', 'あいつがなんで怒ってるのか、ずっとわからなかった。'], ['insight', '', 'あいさつが返ってこないのは、まぶしくて見えないだけのこともある。']]; }
        return [['npc', 'normal', '……ムワンギに会ったか。'], ['npc', 'normal', '毎朝、手を振ってくる。おれも振る。跳んで振る。'], ['npc', 'normal', 'なのに、牛の市はやめだと、人づてに言ってきた。……わけがわからん。']];
      }
    }
  });

// ---------------------------------------------------------------- 18 匂いの道案内（地図のない旧市街で、迷子を家へ送る）
  C.push({
    id: 'medina', pace: 'dense', shape: '道案内', name: 'マロッカ', sub: '迷路の旧市街', time: 'noon', screens: 5, far: 'kasbah_noon',
    map: [32, -6],
    hill: '#5a3424', ground: ['#c08a5a', '#8a5a3a', '#d0a070'], tint: 'rgba(200,110,60,.05)', bscale: 1.0,
    props: [['palm', 300, 300], ['stool', 1250, 40], ['clay_oven', 1820, 120], ['flatbread_table', 1990, 60], ['copper_cart', 3000, 120], ['mint_table', 3620, 70], ['textile_stall', 4450, 170]],
    buildings: [['mideast_white', 600], ['adobe', 1500, 0.9], ['es_gate', 2300], ['mideast_white', 3100, 0.9], ['adobe', 4000]],
    npcs: [
      { id: 'nadi', name: '迷子の女の子', actor: 'toddler', x: 700, face: 1, h: 0.62, when: f => !f.nadiHome, follow: f => f.nadiTaken && !f.nadiHome },
      { id: 'mustafa', name: 'ミントティー売りのムスタファ', actor: 'teaseller', x: 1250, face: -1 },
      { id: 'idris', name: '辻のイドリスじいさん', actor: 'na_elder', x: 2550, face: -1 },
      { id: 'fatima', name: 'ファティマ（ナディの母）', actor: 'hijab', x: 4300, face: -1, when: f => f.turned },
      { id: 'nadi2', name: 'ナディ', actor: 'toddler', x: 4020, face: 1, h: 0.62, when: f => f.nadiHome }
    ],
    places: [
      { id: 'bread', name: 'パンを焼く匂い', x: 1900, verb: 'かぐ' },
      { id: 'copper', name: '銅をたたく音', x: 3000, verb: '聞く' },
      { id: 'mint', name: 'ミントの匂いの角', x: 3700, verb: '曲がる' }
    ],
    weather: { clear: 7, wind: 2, drizzle: 1 },
    animals: [['cat_calico', 1000], ['cat_white', 2200], ['cat_black', 3400], ['donkey', 4700, { mode: 'stay', face: -1 }]],
    talk: {
      nadi(S) {
        const f = S.f;
        if (f.nadiTaken) return [['npc', 'normal', '……ママ、ミントのにおい。']];
        if (!f.mustafaTold) return [['me', '', '（小さな女の子が、壁にくっついて、じっと立っている。手に、銅貨を一枚にぎりしめている）'], ['npc', 'normal', '……ママ。'], ['me', '', '（それきり、何も言わない）']];
        f.nadiTaken = true;
        return [['me', '', 'ナディ？ ママのところへ、いっしょに行こう。'], ['npc', 'normal', '……うん。'], ['me', '', '（小さな手が、マントのすそをつかんだ）']];
      },
      mustafa(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '帰りかい。ファティマが、あんたの分のお茶代を置いていったよ。'], ['npc', 'normal', '一杯どうぞ。……この町じゃ、道案内のお礼はお茶なんだ。']];
        if (f.mustafaTold) return [['npc', 'normal', 'パンの匂いを右、銅の音をまっすぐ、ミントの匂いで左。忘れるなよ。']];
        f.mustafaTold = true;
        return [['npc', 'normal', '旅の人、うしろの小さいのは、あんたの連れかい？'], ['me', '', 'いいえ。ずっと、ひとりで立っていて。'], ['npc', 'normal', 'ナディだ。織物屋のファティマの子だよ。……市場で手を離しちまったんだな。'], ['npc', 'normal', 'この旧市街に、地図はない。道は、匂いと音で教える。'], ['npc', 'normal', 'パンの匂いを右、銅の音をまっすぐ、ミントの匂いで左。そこが織物屋だ。'], ['npc', 'normal', '昼すぎには、ロバの荷車が通りを埋める。小さい子には危ない。'], ['npc', 'normal', 'おれは店を離れられん。昼の礼拝の前に、送ってやってくれ。']];
      },
      idris(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あの子、今朝はひとりでパンを買いに来たそうだ。匂いをたどってな。']];
        if (f.nadiTaken) return [['npc', 'normal', 'ほう、小さな連れだ。……銅の音は、この先だ。耳をすませ。'], ['npc', 'normal', '目で探すと、この町は迷う。迷った者は、たいてい目に頼りすぎておる。']];
        return [['npc', 'normal', '旅の者か。この辻で五十年、迷った者を見てきた。'], ['npc', 'normal', 'みな、地図をにらんで迷う。わしの孫は、目をつぶって家に帰る。']];
      },
      bread(S) {
        if (S.back) return [['me', '', '（焼きたての匂い。……小さな足あとが、店の前まで続いている）']];
        return S.f.nadiTaken ? [['me', '', '（パンの焼ける匂い。ここを、右）'], ['me', '', '（ナディが、くん、と鼻を鳴らした）']] : [['me', '', '（パンの焼ける、香ばしい匂いがする）']];
      },
      copper(S) {
        if (S.back) return [['me', '', '（カン、カン、と銅をたたく音が、今日も通りに響いている）']];
        return S.f.nadiTaken ? [['me', '', '（カン、カン、と銅の音。ここは、まっすぐ）']] : [['me', '', '（どこかで、カン、カンと金属をたたく音がする）']];
      },
      mint(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（ミントの角に、小さなチョークの矢印。……ナディが描いたのかもしれない）']];
        if (f.turned) return [['me', '', '（ミントの匂いの角。左に、織物屋の布がゆれている）']];
        if (!f.nadiTaken) return [['me', '', '（すうっとする匂い。左に細い路地がある）']];
        f.turned = true;
        return [['me', '', '（ミントの匂い。ここを、左へ）'], ['me', '', '（細い路地の先で、色とりどりの布がゆれている。だれかが、名前を呼んでいる）']];
      },
      fatima(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ナディったら、今朝はひとりでパン屋まで行ったの。匂いをたどって。'], ['npc', 'normal', '……あなたのまねをしたのね。帰り道のまねを。']];
        if (f.nadiHome) return [['npc', 'normal', 'お茶屋のムスタファに、お代をあずけておくわ。帰りに飲んでいって。']];
        if (!f.nadiTaken) return [['npc', 'normal', 'ナディ、ナディ！ ……旅の人、小さな女の子を見なかった？ 赤い服の。']];
        f.nadiHome = true;
        return [['npc', 'normal', 'ナディ！'], ['me', '', '（ナディが、マントのすそを離して、走っていった）'], ['npc', 'normal', 'ありがとう……！ 昼寝させてたはずなのに、いつのまに。'], ['npc', 'normal', '……その銅貨、わたしの財布の。ナディ、あなた、ひとりで何をしに行ったの？'], ['me', '', '（ナディが、小さな声で言った。「パン……ママに」）'], ['npc', 'normal', '……迷子じゃなくて、おつかいだったのね。どうやって、ここが分かったの？'], ['me', '', 'パンの匂いを右、銅の音をまっすぐ、ミントの匂いで左。'], ['npc', 'normal', '……この町の人みたいな道の言い方ね。'], ['insight', '', '地図のない町では、匂いと音が、帰り道になっていた。']];
      },
      nadi2(S) {
        if (S.back) return [['npc', 'normal', 'パン、ひとりで、かった！ ……みぎ、まっすぐ、ひだり。']];
        if (S.f.nadiHome) return [['npc', 'normal', 'ママ、いた！ ……ミントの、かど。']];
        return [['npc', 'normal', '……ミント。ママ。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 19 絵の中の旅人（人を描けない画家の絵に、旅人が歩いて入る）
  C.push({
    id: 'blanco', pace: 'dense', shape: '旅人が作品の中に入る', name: 'イスパーニャ', sub: '白い坂の町', time: 'noon', screens: 5, far: 'sunflower_noon',
    map: [37, -4],
    hill: '#4a5a30', ground: ['#c8b890', '#9a8460', '#dccaa0'], tint: 'rgba(255,230,180,.04)', bscale: 1.0,
    props: [['tree_olive', 350, 280], ['wall_flowers', 1150, 110], ['easel', 1830, 130], ['tree_olive', 3200, 300], ['wall_painting', 4120, 120, (f, back) => back && f.walked], ['stump', 4500, 70]],
    buildings: [['es_white', 600], ['med_white', 1500, 0.95], ['es_gate', 2300], ['es_white', 3000, 0.9], ['bakery', 3900, 0.95]],
    npcs: [
      { id: 'dolores', name: 'ドロレスばあさん', actor: 'es_granny', x: 900, face: -1 },
      { id: 'pablo', name: '画家のパブロ', actor: 'painter', x: 1700, face: 1 },
      { id: 'rosa', name: 'パン屋のロサ', actor: 'baker_girl', x: 3950, face: -1 }
    ],
    places: [
      { id: 'street', name: '白い坂道', x: 2600, verb: '歩く', when: f => f.pabloAsk && !f.walked },
      { id: 'painting', name: 'パン屋の壁の絵', x: 4150, verb: '見る', when: f => f.walked }
    ],
    weather: { clear: 8, wind: 1, drizzle: 1 },
    animals: [['dog_borzoi', 2100, { range: 200 }], ['cat_orange', 3500], ['donkey', 4600, { mode: 'stay', face: -1 }]],
    talk: {
      dolores(S) {
        const f = S.f;
        if (S.back && f.walked) return [['npc', 'normal', '見たかい、パン屋の壁。あの子が、とうとう人を描いた。'], ['npc', 'normal', '十年前に、恋人がこの坂を下りていったきり、あの子の絵から人が消えてね。'], ['npc', 'normal', '……下りていく背中じゃなく、上ってくる人を描いた。それで、いいのさ。']];
        if (S.back) return [['npc', 'normal', 'あの子の絵は、きょうも白い壁ばかりさ。']];
        if (f.doloresTold) return [['npc', 'normal', '昼寝の前に、あの子の絵を見てやっとくれ。']];
        f.doloresTold = true;
        return [['npc', 'normal', 'おや、赤いマントだね。……坂の下の画家に見つからないうちに、引き返したほうがいいよ。'], ['npc', 'normal', 'あの子は二十日、同じ通りを描いとる。人だけは、ぜったいに描かない。'], ['npc', 'normal', 'あしたが祭りのポスターのしめきりでね。描けなきゃ、去年の絵の使い回しさ。'], ['npc', 'normal', '……それが、あの子はいちばん嫌いなんだよ。']];
      },
      pablo(S) {
        const f = S.f;
        if (S.back) return f.walked
          ? [['npc', 'normal', '絵、見てくれたかい。題は「通りすぎる人」。'], ['npc', 'normal', '人を描くのは、こわかった。止まっていてくれる人を描くと、いなくなるから。'], ['npc', 'normal', '……あんたは止まらなかった。だから、描けた。']]
          : [['npc', 'normal', '……白い壁は、何も言わずにいてくれる。']];
        if (f.walked) return [['npc', 'normal', 'それだ……それだよ！ 見ないで、見ないで。帰りに、パン屋の壁で。']];
        if (f.pabloAsk) return [['npc', 'normal', '坂を、ふつうに歩いて。こっちを見ないで。止まらないで。']];
        f.pabloAsk = true;
        return [['npc', 'normal', '……あっ、そこ！ 赤いマントの人、そのまま、そのまま！'], ['npc', 'normal', 'いや、止まらないで。歩いて。坂を、ふつうに上って。'], ['npc', 'normal', '二十日、この通りを描いてる。白い壁も、影も、花も、ちゃんと描けた。'], ['npc', 'normal', 'でも、絵が止まって見えるんだ。……歩いてる人が、足りなかったのかもしれない。']];
      },
      street(S) {
        S.f.walked = true;
        return [['me', '', '（白い坂を、ゆっくり上る。うしろで、筆の走る音がする）'], ['me', '', '（ふり返りたいのを、がまんした）'], ['me', '', '（坂の上で、「ありがとう！」と声が飛んできた）']];
      },
      rosa(S) {
        const f = S.f;
        if (S.back && f.walked) return [['npc', 'normal', 'パブロの絵、うちの壁に飾らせてもらったの。祭りのポスターの元の絵。'], ['npc', 'normal', '赤いマントの人、あなたでしょう？ お客さんがみんな、だれって聞くのよ。']];
        return [['npc', 'normal', '焼きたてよ。……昼寝の時間の前に、パンを買いに来る人で混むの。'], ['npc', 'normal', 'パブロ？ あの人、パンを買うときも、壁ばかり見てる。']];
      },
      painting(S) {
        if (!S.back) return [['me', '', '（まだ、壁には何もかかっていない）']];
        return [['me', '', '（白い坂の町の絵。真ん中に、赤いマントの小さな人が、坂を上っている）'], ['me', '', '（顔は描かれていない。でも、歩いているのが分かる）'], ['insight', '', 'わたしは、だれかの絵の中で、いまも坂を上りつづけている。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 20 遠い道の模様（花嫁の服に、旅人の道のりを縫いこむ）
  C.push({
    id: 'vyshyva', shape: '旅の道のりを贈る', name: 'ウクリーナ', sub: '麦の村', time: 'morning', screens: 5, far: 'wheat_noon',
    map: [49, 32],
    hill: '#5a5a2a', ground: ['#a8a050', '#6a6030', '#b8a868'], tint: 'rgba(255,230,140,.04)', bscale: 1.0,
    props: [['sunflowers', 300, 130], ['bride_dress', 1280, 150], ['well', 2750, 150], ['korovai_table', 3470, 80], ['haystack', 4150, 130], ['tree_green', 4600, 320]],
    buildings: [['thatched_farm', 700], ['house_small', 1600, 0.95], ['elder_house', 2500], ['bakery', 3600, 0.9]],
    npcs: [
      { id: 'oksana', name: 'オクサナばあちゃん', actor: 'ru_granny', x: 1000, face: -1 },
      { id: 'sofia', name: '花嫁のソフィア', actor: 'ukr_girl', x: 2200, face: -1 },
      { id: 'olena', name: 'ソフィアの母オレナ', actor: 'mother', x: 3300, face: -1 }
    ],
    places: [{ id: 'shirt', name: '刺しゅうの花嫁衣装', x: 1300, verb: '見る' }],
    weather: { clear: 6, wind: 2, drizzle: 2 },
    animals: [['rooster', 600], ['hen', 720], ['dog_akita', 1900], ['cow', 4000, { mode: 'stay' }], ['crow', 4400]],
    talk: {
      oksana(S) {
        const f = S.f;
        if (S.back && f.stitched) return [['npc', 'normal', 'ソフィアは、あしたの朝、町へ発つ。あの服を着てね。'], ['npc', 'normal', '……泣かなかったよ。泣くのは、帰ってきた日にとっておく。']];
        if (S.back) return [['npc', 'normal', '最後の模様は、けっきょく、わしの目では縫えなんだ。……空けたまま、渡したよ。']];
        if (f.stitched) return [['npc', 'normal', 'ありがとう。これで、あの子は迷わない。']];
        if (f.oksanaAsk) {
          f.stitched = true;
          return [['me', '', '（ばあちゃんの針に、赤い糸を通した）'], ['npc', 'normal', 'さあ、話しておくれ。あんたが歩いてきた道を。国の名前を、順番に。'], ['me', '', '花野の村、棚田の里、紅灯の都、風の草原……'], ['me', '', '（ひと針、ひと針、えりもとに細い赤い道が伸びていく）'], ['npc', 'normal', '……ここまで。ありがとう。'], ['npc', 'normal', '残りは、わしが夜のうちに縫う。目が見えんでも、縫える模様だからね。']];
        }
        f.oksanaAsk = true;
        return [['npc', 'normal', '旅の人、手を見せておくれ。……ふむ、針に糸を通せる手だ。'], ['npc', 'normal', '孫のソフィアが、あした嫁ぐ。町の、遠いところへ。'], ['npc', 'normal', '花嫁の服の刺しゅうは、ほとんどできた。残りは、えりもとの「遠い道」の模様だけ。'], ['npc', 'normal', '遠くを歩いた人の話を聞きながら縫う決まりでね。……それに、わしの目じゃ、もう糸が通らん。']];
      },
      shirt(S) {
        const f = S.f;
        if (S.back && f.stitched) return [['me', '', '（えりもとに、赤い糸と黒い糸の細い道が、二本ならんで続いている）']];
        if (f.stitched) return [['me', '', '（えりもとに、赤い糸の細い道が続いている。そのとなりは、まだ空いている）']];
        return [['me', '', '（白い麻の服に、赤と黒の刺しゅう。麦の穂、鳥、木。えりもとだけ、空いている）']];
      },
      sofia(S) {
        const f = S.f;
        if (S.back && f.stitched) return [['npc', 'normal', '見て、えりもとの道。赤が行きで、黒が帰り。'], ['npc', 'normal', 'ばあちゃん、帰り道の分まで縫ってたの。……帰ってこいってことよね。'], ['insight', '', 'わたしの歩いた道が、行きと帰りの二本の糸になって、だれかの旅じたくになった。']];
        if (S.back) return [['npc', 'normal', 'あした、町へ行く。……えりもとは、空いたまま。']];
        if (f.stitched) return [['npc', 'normal', 'えりもとの模様、ばあちゃんが「見るのは朝まで待て」って。']];
        return [['npc', 'normal', 'わたしが嫁ぐ町、ここから汽車で二日なの。'], ['npc', 'normal', 'うれしいの。うれしいんだけど……麦の匂いのしない町で、迷ったらどうしよう。']];
      },
      olena(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'パンを焼いたの。花嫁のパン。……焼いてるあいだだけ、泣いてもいいことにした。']];
        return [['npc', 'normal', 'あしたの婚礼のパンを、これから焼くの。編みこみの、大きな輪のパン。'], ['npc', 'normal', '母が刺しゅう、わたしがパン。……あの子が持っていけるものは、それくらいだから。']];
      }
    }
  });

// ---------------------------------------------------------------- 21 嵐を見届ける（四十年この海を避けてきた元船長と、甲板に立つ）
  C.push({
    id: 'pelican', ride: 'ship', shape: '隣に立つ', name: 'ペリカン号', sub: '船の上・黒い海', time: 'night', screens: 5, far: 'storm_sea', fore: false,
    farBack: 'sea_morning', timeBack: 'morning', weatherBack: { clear: 6, wind: 2 },
    ship: true, sea: true, map: [43, 33],
    hill: '#1a2030', ground: ['#7a5e44', '#4e3a2a', '#8a6e50'], tint: 'rgba(30,40,70,.10)', bscale: 1.0,
    props: [['ship_crates', 450, 100], ['ship_mast', 1500, 430], ['ship_rope', 2100, 50], ['ship_wheel', 2950, 130], ['ship_mast', 3900, 440], ['ship_lantern', 4400, 150]],
    buildings: [],
    npcs: [
      { id: 'kolya', name: '甲板員のコーリャ', actor: 'sailor_boy', x: 700, face: -1 },
      { id: 'irina', name: 'イリーナ船長', actor: 'navylantern', x: 1800, face: -1 },
      { id: 'sergei', name: '白ひげの乗客', actor: 'hermit', x: 3600, face: -1,
        leaveWhen: f => f.sergeiDown, leaveDir: -1 },
      { id: 'sergei2', name: 'セルゲイ', actor: 'hermit', x: 3000, face: -1, when: (f, back) => back && f.sergeiGone }
    ],
    places: [{ id: 'rail', name: '船べり', x: 2550, verb: 'つかまる' }],
    weather: { squall: 5, typhoon: 3, wind: 2 },
    animals: [],
    talk: {
      kolya(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'セルゲイじいさんに、ロープの結び方を教わってる。四十年前のやり方。'], ['npc', 'normal', '……今のより、ずっとほどけない。くやしいけど。']];
        if (f.sergeiGone) return [['npc', 'normal', 'じいさん、自分から下りてきた！ 船長が何を言っても、だめだったのに。']];
        if (f.kolyaTold) return [['npc', 'normal', 'へさきまで行くなら、手すりづたいに！']];
        f.kolyaTold = true;
        return [['me', '', '（ロープを抱えた少年が、甲板をすべりながら走ってくる）'], ['npc', 'normal', '旅の人、船室へ！ ……あ、だめだ。あのじいさんが、まだへさきにいる。'], ['npc', 'normal', '客は全員、船室へって決まりなんだ。ひとりでも甲板に残ったら、だれも下りられない。'], ['npc', 'normal', '船べりから手を離さないで。波は、来るとき音がしないんだ。']];
      },
      irina(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'セルゲイさんが、けさ、はじめて「いい船だ」と言ったの。'], ['npc', 'normal', '……四十年分の、ひとことね。']];
        if (f.sergeiGone) return [['npc', 'normal', '下りてくれた……ありがとう。'], ['npc', 'normal', '……あの人が沈めた船の名前、知ってる？ ペリカン号。'], ['npc', 'normal', 'この船は、二代目。わたしが名前をもらったの。あの人には、言えずにいたけど。'], ['insight', '', '四十年避けてきた海を、あの人は同じ名前の船の上で見届けた。']];
        if (f.irinaTold) return [['npc', 'normal', 'わたしの言うことは聞いてくれない。……わたしが、若いから。']];
        f.irinaTold = true;
        return [['npc', 'normal', '嵐は一晩で抜ける。船は大丈夫。……甲板の人が、大丈夫じゃない。'], ['npc', 'normal', 'へさきの白ひげの人、セルゲイさん。四十年前、この海で船を沈めた船長よ。'], ['npc', 'normal', '下りてと三度頼んだ。三度とも、首を横にふられた。']];
      },
      rail(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（船べりに、塩が白く乾いている。ゆうべの波のあとだ）'], ['me', '', '（朝の海は、ゆうべと同じ海だとは思えないほど、静かだ）']];
        if (f.railHeld) return [['me', '', '（手すりが、雨と波でぬるりとすべる）']];
        f.railHeld = true;
        return [['me', '', '（船べりにつかまったとたん、甲板が大きく傾いた）'], ['me', '', '（ざあっと、横から波が来る。足もとを、海水が走りぬけていく）'], ['me', '', '（……音が、しなかった。コーリャの言ったとおりだ）']];
      },
      sergei(S) {
        const f = S.f;
        if (f.sergeiDown) return [['npc', 'normal', '……行こう。']];
        if (f.railHeld && f.sergeiTold) { f.sergeiDown = true;
          return [['me', '', '（へさきの手すりに、セルゲイさんとならんでつかまった）'], ['me', '', '（稲光のたびに、波の壁が白く浮かぶ。どちらも、何も言わない）'], ['npc', 'normal', '……あの夜も、こういう波だった。わしは、ひとりで舵を握っておった。'], ['npc', 'normal', '見届けるとは、ひとりで立っていることだと思っておった。'], ['npc', 'normal', '……下りよう。となりに人がいても、海はちゃんと見えた。']]; }
        if (f.sergeiTold) return [['npc', 'normal', '下りろと言うなら、言わんでいい。……となりに立つのは、かまわん。']];
        f.sergeiTold = true;
        return [['npc', 'normal', '……船室へ行け、と言いに来たのか。'], ['npc', 'normal', '四十年前、この海で船を沈めた。乗組員は全員助かった。船だけが、沈んだ。'], ['npc', 'normal', 'それから一度も、この海を渡らなかった。今夜は、目をそらさずに見届けると決めた。']];
      },
      sergei2(S) {
        return [['npc', 'normal', '帰りの船も、これにした。……二代目の舵は、軽いな。'], ['npc', 'normal', '船長に頼まれて、少しだけ握らせてもらった。手が、まだ覚えておった。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 22 名前の多い猫（町じゅうに名前のある猫を、引っこす子が連れていきたい）
  C.push({
    id: 'bosporia', shape: '名前の多いもの', name: 'ボスポリア', sub: '海峡の町', time: 'morning', screens: 5, far: 'harbor_morning', map: [41, 29],
    hill: '#3a3040', ground: ['#9a8a74', '#6a5a4a', '#aa9a80'], tint: 'rgba(255,200,190,.04)', bscale: 1.0,
    props: [['ship_barrels', 1250, 100], ['bollard', 3150, 60], ['pier', 3600, 110], ['ship_boat', 4300, 90], ['cat_bowls', 2350, 70]],
    buildings: [['med_white', 450, 0.95], ['it_townhouse', 1100, 0.9], ['pk_mosque', 2000, 0.9], ['sea_shop', 2700, 0.95]],
    npcs: [
      { id: 'elif', name: '籠を持った女の子', actor: 'girl', x: 650, face: 1, when: (f, back) => !back },
      { id: 'hasan', name: '古本屋のハサン', actor: 'bookmerchant', x: 1600, face: -1 },
      { id: 'mehmet', name: '桟橋番のメフメト', actor: 'stationmaster', x: 3350, face: -1 }
    ],
    places: [{ id: 'dishes', name: '戸口の餌皿', x: 2350, verb: '見る' }],
    weather: { clear: 6, fog: 2, drizzle: 2 },
    animals: [['cat_persian', 760, { mode: 'stay', back: 'not', face: -1 }], ['cat_persian', 3550, { mode: 'stay', back: 'only', face: -1 }]],
    talk: {
      elif(S) {
        const f = S.f;
        const names = (f.namePasha ? 1 : 0) + (f.nameFerry ? 1 : 0) + (f.dishesSeen ? 1 : 0);
        if (f.catChoose) return [['npc', 'normal', 'あしたの朝、桟橋で。……この子に決めてもらう。']];
        if (f.elifTold && names >= 2) { f.catChoose = true;
          return [['me', '', '本屋さんは「パシャ」、桟橋の人は「フェリー」と呼んでいました。'], ...(f.dishesSeen ? [['me', '', '戸口ごとに、名前の書いた餌皿がありました。'], ['npc', 'normal', '……全部、この子のお皿？']] : []), ['npc', 'normal', 'わたしだけの、ボンジュクじゃなかったんだ。'], ['npc', 'normal', '……籠には入れない。あした、桟橋まで一緒に歩いて、この子に決めてもらう。']]; }
        if (f.elifTold) return [['npc', 'normal', '入って、ボンジュク。……入ってくれない。']];
        f.elifTold = true;
        return [['me', '', '（女の子が、空っぽの籠のふたを開けて、猫に見せている。猫は、そっぽを向いている）'], ['npc', 'normal', '入って、ボンジュク。あした、船で向こう岸へ引っこすんだから。'], ['npc', 'normal', '……旅の人、猫を籠に入れるこつ、知らない？'], ['npc', 'normal', '本屋のおじさんは「連れていくな」って言うの。……わたしの猫なのに。']];
      },
      hasan(S) {
        const f = S.f;
        if (S.back && f.catChoose) return [['npc', 'normal', 'けさから、餌皿が一枚増えた。「エリフ」と書いてある。'], ['npc', 'normal', '猫の名前か、あの子の名前か、わからんがね。……両方だろうさ。'], ['insight', '', '名前がいくつもある猫は、どこへも行かずに、町じゅうの猫のままでいた。']];
        if (S.back) return [['npc', 'normal', 'あの子は、籠を抱えて船に乗ったそうだ。……籠は、ずいぶん軽そうだったとさ。']];
        if (f.namePasha) return [['npc', 'normal', 'パシャは、売り物の詩集の上でしか寝ない。猫にも、好みがある。']];
        f.namePasha = true;
        return [['npc', 'normal', 'ボンジュク？ ……ああ、パシャのことか。'], ['npc', 'normal', 'あいつは、毎日昼すぎにわしの店へ来て、いちばん高い本の上で寝る。だから、パシャ。'], ['npc', 'normal', 'エリフの猫？ あの子だけの猫じゃない。……だが、それを言うのは、わしの役じゃないな。']];
      },
      dishes(S) {
        const f = S.f;
        if (S.back && f.catChoose) return [['me', '', '（戸口の餌皿が、一枚増えている。新しい皿に、「エリフ」と書いてある）']];
        if (S.back) return [['me', '', '（戸口の餌皿は、どれもからっぽのまま。きょうは、だれも食べに来ていない）']];
        f.dishesSeen = true;
        return [['me', '', '（坂の戸口ごとに、小さな餌皿が置いてある）'], ['me', '', '（皿の名前は、パシャ、フェリー、ボンジュク、ゼイティン……）'], ['me', '', '（どの皿のふちにも、同じ白くて長い毛がついている）']];
      },
      mehmet(S) {
        const f = S.f;
        if (S.back && f.catChoose) return [['npc', 'normal', 'あの子は、けさの船で向こう岸へ行った。'], ['npc', 'normal', '猫は渡り板の手前まで歩いてきて、すわりこんだ。あの子は、笑って手をふったよ。'], ['npc', 'normal', '「週末に会いに来る」だとさ。……ほら、まだあそこで、船のほうを見てる。']];
        if (S.back) return [['npc', 'normal', '船が出たあと、フェリーが桟橋で鳴いておった。……乗りそびれた、という顔じゃなかったがね。']];
        if (f.nameFerry) return [['npc', 'normal', '船が来る前に、フェリーはかならずここに座る。時計より正確だ。']];
        f.nameFerry = true;
        return [['npc', 'normal', '白い長毛の猫？ フェリーのことだな。'], ['npc', 'normal', '毎朝、一番の船を、この桟橋で出むかえる。三年、一日も休まずにだ。'], ['npc', 'normal', '……だが、一度も船に乗ったことはない。この桟橋が、あいつの持ち場なんだろう。']];
      }
    }
  });

// ---------------------------------------------------------------- 23 背の高さの印（取り壊される隊商宿の壁に、二十年前の息子の印を探す）
  C.push({
    id: 'samarka', shape: '失われる前に探す', name: 'サマルカ', sub: '隊商宿の町', time: 'night', screens: 5, far: 'steppe_night', timeBack: 'morning', map: [39.6, 67],
    hill: '#2a2438', ground: ['#a08a64', '#6a5640', '#b09a74'], tint: 'rgba(60,50,110,.08)', bscale: 1.0,
    props: [['palm', 350, 280], ['ship_barrels', 1250, 90], ['stool', 1900, 40], ['rock', 4500, 80]],
    buildings: [['caravan_gate', 450], ['adobe', 1500, 0.95], ['mideast_white', 2250, 0.9], ['caravan_wall', 3050], ['adobe', 4250, 0.85]],
    npcs: [
      { id: 'yusuf', name: '鍵番のユスフ', actor: 'keykeeper', x: 600, face: 1 },
      { id: 'rahman', name: '楽師のラフマン', actor: 'minstrel', x: 1900, face: -1 },
      { id: 'aziz', name: 'アジズじいさん', actor: 'ca_elder', x: 2700, face: -1, when: (f, back) => !back },
      { id: 'aziz2', name: 'アジズじいさん', actor: 'ca_elder', x: 1400, face: 1, when: (f, back) => back && f.azizKnows }
    ],
    places: [{ id: 'wall', name: '隊商宿の長い壁', x: 3500, verb: '探す' }],
    weather: { clear: 7, wind: 3 },
    animals: [['camel', 1000, { face: -1 }], ['dog_brown', 3000]],
    talk: {
      yusuf(S) {
        const f = S.f;
        if (S.back && f.azizKnows) return [['npc', 'normal', '壁は、けさ取り壊した。……あの印のところだけ、石を切り出しておいた。'], ['npc', 'normal', 'じいさんの家の戸口に、はめてある。見ていくといい。']];
        if (S.back) return [['npc', 'normal', '壁は、けさ取り壊した。百年分の印も、いっしょにな。']];
        if (f.yusufTold) return [['npc', 'normal', '鍵を回すのは、夜明けの鐘のあとだ。それまでは、門は開けておく。']];
        f.yusufTold = true;
        return [['me', '', '（大きな鍵束を下げた男が、門の前で、ため息をついている）'], ['npc', 'normal', '旅の人、この宿に泊まる最後の客になるかもしれんよ。'], ['npc', 'normal', '百年続いた隊商宿だが、夜明けに鍵を返して、壁ごと取り壊す。新しい道を通すんだと。'], ['npc', 'normal', '……奥のアジズじいさんは、まだ壁の前から動かない。']];
      },
      rahman(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '壁がなくなっても、歌は残る。きのうの夜、一つ増えた。「背くらべの歌」だ。']];
        if (f.rahmanHint) return [['npc', 'normal', '旅立つ日の背の高さに刻む。帰ってきたら、となりに今の背を刻む。それが、ならわしさ。']];
        f.rahmanHint = true;
        return [['npc', 'normal', 'この宿の壁の印を歌にして、四十年になる。'], ['npc', 'normal', '旅に出る者は、壁に自分の印を刻んでいく。目の高さじゃない、その日の背の高さにな。'], ['npc', 'normal', '帰ってきたら、となりに今の背を刻む。……帰ってこなかった印のほうが、ずっと多いがね。']];
      },
      aziz(S) {
        const f = S.f;
        if (f.azizKnows) return [['npc', 'normal', 'となりに、わしの印を刻んでおく。夜明けまでに。']];
        if (f.markFound) { f.azizKnows = true;
          return [['me', '', 'ありました。ざくろと星。膝の高さに。'], ['npc', 'normal', '……膝？'], ['npc', 'normal', '……そうだ。あの子は、十二だった。わしは、あの子の背の高さを、忘れておった。'], ['npc', 'normal', '毎晩、自分の目の高さばかり探しておった。二十年たった、今のあの子の背をな。']]; }
        if (f.azizTold) return [['npc', 'normal', 'ざくろの実に、星が一つ。……わしの目では、もう見つからん。']];
        f.azizTold = true;
        return [['npc', 'normal', '息子が二十年前、ここから隊商について西へ出た。'], ['npc', 'normal', 'この壁に、印を刻んでいったはずだ。ざくろの実に、星が一つ。'], ['npc', 'normal', '夜明けには、壁ごとなくなる。毎晩探したが、わしの目では見つからん。']];
      },
      wall(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（壁のあった場所は、平らにならされている。新しい道の杭が、点々と打たれている）']];
        if (f.azizKnows) return [['me', '', '（ざくろと星の印のとなりに、新しい印が刻まれている。ずっと高いところに）']];
        if (f.markFound) return [['me', '', '（膝の高さの、ざくろと星。……アジズじいさんに知らせよう）']];
        if (!f.azizTold) return [['me', '', '（壁いっぱいに、ラクダ、太陽、名前、手の形……数えきれない印が刻まれている）']];
        if (!f.rahmanHint) return [['me', '', '（目の高さの印を、端から順に見ていく。ざくろは、見つからない）'], ['me', '', '（上のほうは、暗くてよく見えない）']];
        f.markFound = true;
        return [['me', '', '（その日の背の高さ……しゃがんで、低いところを探していく）'], ['me', '', '（膝の高さに、小さなざくろの実。そのとなりに、星が一つ）'], ['me', '', '（……思っていたより、ずっと低い）']];
      },
      aziz2(S) {
        return [['npc', 'normal', '息子の印の石を、戸口にはめた。毎朝くぐるたびに、十二のあの子と背くらべをしとる。'], ['npc', 'normal', '……わしのほうが、ずっと高い。まだ、負けておらん。'], ['insight', '', '壁の印は、旅立った日の背の高さのまま、二十年待っていた。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 24 はじめての手紙（夜学で字を習うハルモニが、孫の手紙を自分で読みたい）
  C.push({
    id: 'golmok', pace: 'dense', shape: '止まった人を待つ姿で動かす', name: 'コリアナ', sub: '秋の路地', time: 'morning', screens: 5, far: 'autumn_morning', map: [37.5, 127],
    hill: '#3a2a24', ground: ['#a07a50', '#6a4a34', '#b08a60'], tint: 'rgba(255,170,110,.05)', bscale: 1.0,
    props: [['tree_autumn', 400, 300], ['stool2', 1250, 40], ['tree_autumn', 2900, 320], ['bucket2', 3900, 50]],
    buildings: [['kr_gate', 450], ['kr_hanok', 950], ['kr_jars', 1900], ['kr_hanok', 2450, 0.9], ['kr_school', 3450]],
    npcs: [
      { id: 'postman', name: '郵便屋のジフン', actor: 'postman', x: 650, face: 1 },
      { id: 'halmoni', name: 'スンジャばあちゃん', actor: 'fisher_granny', x: 1300, face: -1 },
      { id: 'mina2', name: 'となりのミンジ', actor: 'hanbok', x: 2300, face: -1 },
      { id: 'teacher', name: '夜学の先生', actor: 'teacher', x: 3350, face: -1 }
    ],
    places: [{ id: 'board', name: '夜学の黒板', x: 3620, verb: '見る' }],
    weather: { clear: 6, wind: 2, drizzle: 2 },
    animals: [['dog_shiba', 1700], ['crow', 2900], ['cat_calico', 4300]],
    talk: {
      postman(S) {
        const f = S.f;
        if (S.back && f.teacherTold) return [['npc', 'normal', '返事、あずかりました！ ……封筒の宛名、ばあちゃんの字です。'], ['npc', 'normal', '一字ずつ、まっすぐ。郵便屋を十年やって、いちばん読みやすい宛名です。']];
        if (S.back) return [['npc', 'normal', '手紙は、ミンジさんが読んであげたそうです。……ばあちゃん、ちょっと悔しそうだったな。']];
        if (f.postTold) return [['npc', 'normal', '返事は、あしたの朝の便で。それを逃すと、次は十日後です。']];
        f.postTold = true;
        return [['me', '', '（郵便屋が、封筒を一通持ったまま、ばあちゃんの家の前で困っている）'], ['npc', 'normal', '海の向こうのお孫さんからの手紙です。でも、受け取ってもらえなくて。'], ['npc', 'normal', '「読んでやろうか」と言ったら、怒られました。……返事は、あしたの朝の便までなんですが。']];
      },
      halmoni(S) {
        const f = S.f;
        if (S.back && f.teacherTold) return [['npc', 'normal', 'ゆうべ、読んだよ。ひと晩かかった。'], ['npc', 'normal', '孫が「ハルモニ、元気？」と書いとった。……七十年生きて、はじめて自分で読んだ言葉だ。'], ['npc', 'normal', '返事も書いた。「げんき」の一言だけだがね。'], ['insight', '', 'ひと晩かけて読んだ手紙に、ひと晩かけて書いた一言の返事が出ていった。']];
        if (S.back) return [['npc', 'normal', 'ミンジに読んでもらったよ。……いい手紙だった。いい手紙だったがね。']];
        if (f.halmoniTold) return [['npc', 'normal', '読んでもらうのは、かんたんだ。でも、それじゃあ、わしの手紙にならん。']];
        f.halmoniTold = true;
        return [['npc', 'normal', '旅の人、あんた、この字が読めるかい。……読めない？ そりゃよかった。'], ['npc', 'normal', '孫の手紙はね、わしが最初に読むと決めとる。'], ['npc', 'normal', 'この春から、夜学で字を習っとる。七十にもなってね。まだ、自分の名前しか書けんが。']];
      },
      mina2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ゆうべ、ばあちゃんの家の灯りが、朝まで消えなかったの。……字を、一つずつ読んでたのね。']];
        return [['npc', 'normal', 'スンジャばあちゃんの手紙？ わたしが読んであげるって言ったんだけど。'], ['npc', 'normal', '……ばあちゃん、手紙を胸に当てて、首をふるの。'], ['npc', 'normal', '夜学の先生なら、何か手を考えてくれるかも。路地のいちばん奥よ。']];
      },
      board(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（黒板に、ふるえた大きな字で「ハルモニ、げんき」と書いてある。消されずに残っている）']];
        return [['me', '', '（黒板に、たどたどしい字が並んでいる。いちばん下に、「スンジャ」と大きく書いてある）'], ['me', '', '（ほかの字より、ずっと濃い。何度もなぞったあとがある）']];
      },
      teacher(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ゆうべの授業は、生徒が一人だけでした。教科書は、海の向こうからの手紙です。']];
        if (f.teacherTold) return [['npc', 'normal', '今夜は、手紙の字だけを教えます。教科書は、使いません。']];
        if (!f.halmoniTold) return [['npc', 'normal', 'ここは夜学です。昼は、ただの物置ですがね。']];
        f.teacherTold = true;
        return [['me', '', 'スンジャさんが、お孫さんの手紙を、自分で読みたいそうです。あしたの朝までに。'], ['npc', 'normal', '……あしたの朝まで。一晩で、手紙一通ぶんの字。'], ['npc', 'normal', '無理です、と言うのが先生の仕事かもしれません。でも、あの人は名前を三百回書いた人だ。'], ['npc', 'normal', '今夜は、特別授業にしましょう。手紙に出てくる字だけ、教えます。']];
      }
    }
  });

// ---------------------------------------------------------------- 25 托鉢の戸口（言葉を交わせない僧と、閉じたままの戸）
  C.push({
    id: 'laoria', pace: 'dense', shape: '止まった人を待つ姿で動かす', name: 'ラオリア', sub: '朝の托鉢の村', time: 'morning', screens: 5, far: 'karst_morning', map: [19.9, 102.1],
    hill: '#2a3a2e', ground: ['#7a8a50', '#4a4a30', '#8a7a58'], tint: 'rgba(255,210,150,.05)', bscale: 1.0,
    props: [['palm', 350, 300], ['temple_gold', 900, 260], ['reeds', 3700, 120], ['palm', 4500, 320], ['rice_basket', 1880, 60, (f, back) => back && f.noiCame], ['burnt_pot', 3780, 70, (f, back) => !back]],
    buildings: [['sea_stilt', 1500, 0.9], ['stilt_house', 2300, 0.9], ['sea_stall', 3000, 0.95]],
    npcs: [
      { id: 'novice', name: '若いお坊さん', actor: 'almsmonk', x: 1650, face: 1 },
      { id: 'pha', name: '果物売りのパー', actor: 'fruitseller', x: 2650, face: -1 },
      { id: 'noi', name: 'ノイ', actor: 'aodai', x: 3900, face: -1, when: (f, back) => !back && !f.noiCame },
      { id: 'noi2', name: 'ノイ', actor: 'aodai', x: 2150, face: -1, when: (f, back) => back && f.noiCame }
    ],
    places: [
      { id: 'door', name: '閉じた戸口', x: 1850, verb: '見る' },
      { id: 'river', name: '川の洗い場', x: 3750, verb: '見る' }
    ],
    weather: { clear: 5, fog: 3, drizzle: 2 },
    animals: [['rooster', 600], ['hen', 720], ['dog_spot', 2900], ['duck', 3500]],
    talk: {
      novice(S) {
        const f = S.f;
        if (S.back && f.noiCame) return [['me', '', '（お坊さんは、口をきかない。ただ、鉢のふたを少しだけ開けて見せてくれた）'], ['me', '', '（白いもち米の上に、黒く焦げたかたまりが一つ、いちばん大事そうに置いてある）']];
        if (S.back) return [['me', '', '（お坊さんは、きょうも閉じた戸の前で、少しだけ立ち止まってから、歩いていった）']];
        if (f.noiCame) return [['me', '', '（お坊さんは、鉢を胸に抱いて、深く頭を下げた。そして、列のほうへ小走りで戻っていった）']];
        if (f.noviceSeen) return [['me', '', '（お坊さんは、戸の前から動かない。目だけで、こちらを見ている）']];
        f.noviceSeen = true;
        return [['me', '', '（托鉢の列が通りすぎたあと、若いお坊さんがひとりだけ、閉じた戸の前に立っている）'], ['me', '', '（からの鉢を胸に抱いたまま、何も言わない）'], ['me', '', '（……言わないのではなく、言えないのかもしれない）']];
      },
      door(S) {
        const f = S.f;
        if (S.back && f.noiCame) return [['me', '', '（戸口に、もち米のかごが出してある。ふたの上に、小さな花が一輪）']];
        if (S.back) return [['me', '', '（戸は、きょうも閉じたまま）']];
        return [['me', '', '（戸は閉じている。戸口に、からのかごが伏せてある）'], ['me', '', '（かごの竹は黒ずんでいる。何十年も、毎朝ここに置かれてきたのだろう）']];
      },
      pha(S) {
        const f = S.f;
        if (S.back && f.noiCame) return [['npc', 'normal', 'ノイの焦げごはん、あの若いお坊さんの大好物になったんだって。'], ['npc', 'normal', '……ほかのお坊さんたちに、「あれはないのか」って聞かれて、困ってるそうよ。']];
        if (S.back) return [['npc', 'normal', 'ノイの戸、きょうも閉まってた。……お母さんの代から、四十年、一日も休まなかったのに。']];
        if (f.noiCame) return [['npc', 'normal', 'ノイの戸が開いた！ ……かごを抱えて走っていったよ。あの子、裸足だった。']];
        if (f.phaTold) return [['npc', 'normal', 'お坊さんの代わりに、わたしが呼びに行けたらいいんだけどね。店を空けられなくて。']];
        f.phaTold = true;
        return [['npc', 'normal', 'あの若いお坊さん？ ノイの戸の前だね。'], ['npc', 'normal', 'お坊さんはね、自分から頼んだり、たずねたりしちゃいけないの。黙って立って、待つだけ。'], ['npc', 'normal', 'ノイのお母さんが、春に亡くなってね。ノイが、ひとりでもち米を炊くのは、きょうが初めてのはずなんだけど。'], ['npc', 'normal', '……川の洗い場のほうへ行くのを見たよ。']];
      },
      river(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（洗い場に、ぴかぴかに磨かれた蒸し器が干してある）']];
        if (f.noiCame) return [['me', '', '（洗い場には、だれもいない。川の水が、朝日にひかっている）']];
        return [['me', '', '（川べりで、女の人が、黒く焦げた蒸し器を、力いっぱいこすっている）']];
      },
      noi(S) {
        const f = S.f;
        if (f.noiCame) return [['npc', 'normal', '……行ってくる。']];
        if (!f.phaTold) return [['npc', 'normal', '……ごめんなさい、いま、手が離せないの。']];
        if (f.noiTold && f.noviceSeen) { f.noiCame = true;
          return [['me', '', 'お坊さんが、まだ戸の前で待っています。からの鉢を抱いて。'], ['npc', 'normal', '……まだ？ 列は、とっくに行ったのに。'], ['npc', 'normal', 'あの子、お母さんがいちばんかわいがってた見習いさんなの。'], ['npc', 'normal', '……焦げたのでも、いいのかな。'], ['me', '', '（ノイは、焦げたところを、いちばん上にのせた。隠さずに）']]; }
        f.noiTold = true;
        return [['npc', 'normal', '見ないで。……焦がしたの。母さんのやり方のとおりに炊いたのに、ぜんぶ。'], ['npc', 'normal', '母さんは四十年、一度も焦がさなかった。わたしは、一日目で焦がした。'], ['npc', 'normal', 'こんなもの、お坊さんの鉢に入れられない。今朝は、戸を開けないことにしたの。']];
      },
      noi2(S) {
        return [['npc', 'normal', 'けさは、焦がさずに炊けたの。……少しだけ、わざと底を焦がしたけど。'], ['npc', 'normal', 'あの子が、鉢をのぞいて、ほんの少し笑ったのよ。お坊さんなのに。'], ['insight', '', '口をきけない人の待つ姿が、閉じた戸を、もう一度開けさせた。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 26 声のないセレナーデ（金婚式の夜、声をなくした夫が窓の下で歌う）
  C.push({
    id: 'mehikana', shape: '止まった人を待つ姿で動かす', name: 'メヒカーナ', sub: 'サボテンの町', time: 'dusk', screens: 5, far: 'mesa_noon', timeBack: 'morning', map: [20.7, -103.3],
    hill: '#5a3424', ground: ['#b08a5a', '#7a5a3a', '#c09a6a'], tint: 'rgba(255,140,80,.07)', bscale: 1.0,
    props: [['cactus', 300, 150], ['wall_flowers', 1500, 110], ['cactus', 2900, 170], ['stool2', 3700, 40]],
    buildings: [['mx_house', 600], ['mx_church', 1900], ['adobe', 3050, 0.9], ['mx_house', 4100, 0.95]],
    npcs: [
      { id: 'ramon', name: 'ラモンじいさん', actor: 'oldman', x: 750, face: 1 },
      { id: 'hector', name: '楽師のエクトル', actor: 'mariachi', x: 2300, face: -1 },
      { id: 'carmen', name: '窓辺のカルメン', actor: 'ranchwife', x: 4300, face: -1 }
    ],
    places: [{ id: 'balcony', name: 'カルメンの窓の下', x: 4150, verb: '見上げる' }],
    weather: { clear: 7, wind: 2, drizzle: 1 },
    animals: [['dog_spot', 1200], ['donkey', 3300, { mode: 'stay' }], ['rooster', 3800]],
    talk: {
      ramon(S) {
        const f = S.f;
        if (S.back && f.ramonSings) return [['me', '', '（ラモンじいさんは、まだ声が出ない。指で、口もとを指して、片目をつぶってみせた）'], ['me', '', '（……「ちゃんと、歌えた」と言っている）']];
        if (S.back) return [['me', '', '（ラモンじいさんは、しおれたバラを抱いて、ベンチに座っている）']];
        if (f.ramonSings) return [['me', '', '（ラモンじいさんは、バラの束を抱え直した。口だけで、何度も歌の出だしをなぞっている）']];
        if (f.lipsKnown && f.ramonTold) { f.ramonSings = true;
          return [['me', '', 'カルメンさんは、口もとを見て、話を聞いていました。後ろから呼んでも、ふり向かないって。'], ['me', '', '（ラモンじいさんの目が、大きくなった）'], ['me', '', '（それから、ゆっくりうなずいて、バラの束を抱え直した）']]; }
        if (f.ramonTold) return [['me', '', '（ラモンじいさんは、首をふって、口だけを動かす。声は、かすれた息にしかならない）']];
        f.ramonTold = true;
        return [['me', '', '（白ひげの老人が、バラの束を抱えて、ベンチで口だけを動かしている）'], ['me', '', '（声が出ていない。のどに、白い布が巻いてある）'], ['me', '', '（老人は、紙に書いて見せてくれた。「今夜、金婚式。五十年前と同じ歌を、窓の下で歌う約束」）'], ['me', '', '（「風邪で声が出ない。声のないセレナーデなど、笑いものだ。取りやめる」）']];
      },
      hector(S) {
        const f = S.f;
        if (S.back && f.ramonSings) return [['npc', 'normal', 'ゆうべは、楽団を三十年やって、いちばん静かなセレナーデだった。'], ['npc', 'normal', 'じいさんは口だけ、おれたちは小さく弾いた。……窓が、ちゃんと開いたよ。']];
        if (S.back) return [['npc', 'normal', 'ゆうべは、楽団だけで一曲弾いた。窓は、開かなかった。']];
        if (f.ramonSings) return [['npc', 'normal', 'じいさん、やるってか！ ……なら、今夜は小さく弾く。歌が、見えるようにな。']];
        return [['npc', 'normal', 'ラモンの金婚式のセレナーデ？ 楽団は弾けるさ。だが、歌うのは本人でなきゃ意味がない。'], ['npc', 'normal', 'それにしても、カルメンさんは変わってる。'], ['npc', 'normal', '後ろから呼んでも、ぜったいにふり向かない。おれが子どものころから、ずっとだ。……前に回ると、にこっとする。']];
      },
      balcony(S) {
        const f = S.f;
        if (S.back && f.ramonSings) return [['me', '', '（窓辺の植木鉢に、ゆうべのバラが一本、さしてある）']];
        return [['me', '', '（窓辺の女の人が、通りを歩く人たちを、じっと見ている。耳ではなく、目で）']];
      },
      carmen(S) {
        const f = S.f;
        if (S.back && f.ramonSings) return [['npc', 'normal', '聞こえたわよ。五十年前と、同じ歌。'], ['npc', 'normal', '……あの人、二番の歌詞をまちがえたの。五十年前も、同じところで。'], ['insight', '', '声が出なくても、口もとを見る人には、歌はちゃんと窓まで届いた。']];
        if (S.back) return [['npc', 'normal', 'ゆうべは、楽団だけ来てくれたの。……あの人、風邪ですって。']];
        f.lipsKnown = true;
        return [['me', '', '（女の人は、わたしの口もとをじっと見てから、答えた）'], ['npc', 'normal', '旅の人ね。ごめんなさい、わたし、耳がほとんど聞こえないの。口を見て、話を聞くのよ。'], ['npc', 'normal', '今夜は、主人が窓の下で歌ってくれるはずなの。'], ['npc', 'normal', '……五十年前も、声なんか、聞こえてなかったのよ。口の形で、ぜんぶ覚えてるの。']];
      }
    }
  });

// ---------------------------------------------------------------- 27 旗泥棒の騒ぎ（砂の城の大会の旗が消える。犯人は、昔の仕事を覚えていた犬）
  C.push({
    id: 'brazila', pace: 'dense', shape: '騒動の犯人に理由がある', name: 'ブラジーラ', sub: '砂の城の浜', time: 'noon', screens: 5, far: 'beach_noon', map: [-13, -38.5],
    hill: '#3a5a4a', ground: ['#e0cc98', '#c0a878', '#ead8a8'], tint: 'rgba(255,230,160,.04)', bscale: 1.0,
    props: [['palm', 300, 320], ['ship_boat', 1400, 80], ['palm', 2400, 300], ['boat_wreck', 3300, 120], ['ship_rope', 3950, 50], ['castle_noflag', 1550, 90, f => !f.flagsBack], ['castle_flag', 1550, 110, f => f.flagsBack], ['castle_noflag', 2150, 95], ['castle_flag', 2150, 115, f => f.flagsBack]],
    buildings: [['br_townhouse', 700, 0.9], ['sea_barrack', 4100, 0.9]],
    npcs: [
      { id: 'lia', name: '審判のリア', actor: 'flagkid', x: 650, face: 1 },
      { id: 'teo', name: 'テオ', actor: 'islandboy', x: 1700, face: -1 },
      { id: 'bia', name: 'ビア', actor: 'schoolgirl', x: 2000, face: -1 },
      { id: 'joao', name: '網元のジョアン', actor: 'old_fisher', x: 4300, face: -1 }
    ],
    places: [
      { id: 'prints', name: '砂の足あと', x: 2900, verb: '見る' },
      { id: 'hut', name: '網小屋の前', x: 3800, verb: '見る' }
    ],
    weather: { clear: 7, wind: 2, squall: 1 },
    animals: [['dog_dane', 3900, { mode: 'stay', back: 'not' }], ['dog_dane', 1100, { mode: 'stay', back: 'only' }], ['crow', 2600]],
    talk: {
      lia(S) {
        const f = S.f;
        if (S.back && f.flagsBack) return [['npc', 'normal', 'ボルトの旗わたし、大人気！ 来年から、毎年あの子の係ね。'], ['npc', 'normal', '来年の審判も、わたしだって。……ボルトとふたりで。'], ['npc', 'normal', '……一等の旗、ボルトがくわえたまま、なかなか放さなかったけど。']];
        if (S.back) return [['npc', 'normal', '大会、旗なしでやったの。だれが勝ったか、だれも覚えてない。']];
        if (f.flagsBack) return [['npc', 'normal', 'ボルトが、旗を一本ずつ、勝った城の前に置いていくの！ 審判より正確！']];
        if (f.liaTold) return [['npc', 'normal', 'お昼の笛までに旗がないと、大会はおしまい！']];
        f.liaTold = true;
        return [['npc', 'normal', '旗泥棒！ だれか、旗泥棒を見なかった？'], ['npc', 'normal', '砂の城の大会の旗が、また消えたの！ 立てると、すぐなくなる。これで十本目！'], ['npc', 'normal', 'テオとビアが、おたがいに「あいつが犯人だ」って言いあってる。去年までは、二人で一つの城を作ってたのに。'], ['npc', 'normal', '……それに、わたし、今年はじめて審判をまかされたの。旗をなくした審判なんて、来年はもう呼ばれない。'], ['npc', 'normal', 'お昼の笛までに、なんとかしなきゃ。']];
      },
      teo(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ビアの城、ゆうべの波で流されたって。……おれのも。いっしょに、また作る。']];
        if (f.flagsBack) return [['npc', 'normal', '犬かよ！ ……ビアに、あやまらなきゃ。いや、ビアもおれを疑ってたんだから、おあいこだ。']];
        return [['npc', 'normal', '犯人はビアだ。あいつの城、旗が消えるたびに、ちょっとだけ大きくなってる。'], ['npc', 'normal', '……証拠？ ないけど、顔がそう言ってる。'], ['npc', 'normal', 'もう、あいつとは口きかない。去年の城の半分は、おれが作ったのに。']];
      },
      bia(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'テオと、城を二つつなげて、橋をかけることにしたの。……流されないように、波の来ないところで。']];
        if (f.flagsBack) return [['npc', 'normal', 'テオじゃなかったの？ ……あいつの顔、犯人っぽいのに。']];
        return [['npc', 'normal', '犯人はテオよ。旗が消えるとき、いつもあいつ、こっちを見てないもの。'], ['npc', 'normal', '見てないってことは、何か隠してるってことでしょ。'], ['npc', 'normal', '去年、優勝の旗を立てたのは、わたし。なのにあいつ、みんなに「おれの城」って言いふらしたの。']];
      },
      prints(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（大きな足あとが、城から城へ、きちんと並んで続いている）']];
        f.printsSeen = true;
        return [['me', '', '（城のまわりに、子どもの足あとがたくさん。その中に、手のひらより大きな、犬の足あとがある）'], ['me', '', '（犬の足あとは、まっすぐ東の網小屋へ続いている。行きも帰りも、まっすぐ）']];
      },
      hut(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（網小屋の前には、網の浮きの旗だけが、きちんと干してある）']];
        if (!f.printsSeen) return [['me', '', '（網小屋の前に、大きな犬が寝そべっている）']];
        f.hutSeen = true;
        return [['me', '', '（網小屋の前に、色とりどりの小旗が、十本、きれいに並べてある）'], ['me', '', '（そのとなりで、大きな犬が、しっぽをふって、こちらを見ている。……ほめてほしそうに）']];
      },
      joao(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ボルトは、けさも旗を十本くわえて、浜へ走っていった。'], ['npc', 'normal', '……もう網は張っておらんのに、仕事があるってのは、いいもんだ。']];
        if (f.flagsBack) return [['npc', 'normal', 'ボルトに、まちがえた旗は持ってくるなと、言っておいた。……分かっとる顔はしておらんが。']];
        if (!f.hutSeen) return [['npc', 'normal', 'ボルトかい？ わしの犬だ。昔は、いい相棒だった。']];
        f.flagsBack = true;
        return [['npc', 'normal', '……その旗、あんたのかい？ いや、浜の子らのか。'], ['npc', 'normal', 'ボルトの仕事はな、昼になったら、海に立てた網の旗を集めてくることだった。'], ['npc', 'normal', 'わしが網元をやめて、もう二年。……旗を見ると、まだ昼の仕事だと思うんだな。'], ['npc', 'normal', 'よし、こうしよう。旗は、ボルトに運ばせる。勝った城の前に、一本ずつ置いてこいってな。'], ['insight', '', '浜でいちばんの旗泥棒は、二年前の仕事を、まだまじめに続けていた。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 29 けちな柵（いちご畑を囲う意地悪じいさん。柵の中は、地面の鳥の巣だらけだった）
  C.push({
    id: 'polonia', pace: 'dense', shape: '意地悪に見えた人の本当の理由', name: 'ポロニア', sub: '白樺の野', time: 'noon', screens: 5, far: 'birch_noon', map: [52.2, 21],
    hill: '#3a4a2a', ground: ['#6a8a44', '#44582e', '#8a8458'], tint: 'rgba(255,250,220,.03)', bscale: 1.0,
    props: [['bush_berry', 500, 90], ['bush', 1700, 90], ['haystack', 2200, 130], ['bush_berry', 3300, 100], ['well', 4300, 150], ['nofence', 2650, 110], ['berry_basket', 4050, 70, (f, back) => !back && f.nestKnown]],
    buildings: [['house_small', 700, 1.3], ['nordic_red', 3800, 0.9]],
    npcs: [
      { id: 'kuba', name: 'クバ', actor: 'greenboy', x: 900, face: 1 },
      { id: 'zosia', name: 'ゾーシャ（クバの姉）', actor: 'scout', x: 1500, face: -1 },
      { id: 'jan', name: 'ヤンじいさん', actor: 'mechanic', x: 3600, face: -1 }
    ],
    places: [
      { id: 'fence', name: '「入るな」の柵', x: 2650, verb: 'のぞく' },
      { id: 'basket', name: 'じいさんの家の前のかご', x: 4050, verb: '見る' }
    ],
    weather: { clear: 6, wind: 2, drizzle: 2 },
    animals: [['crow', 1900], ['dog_akita', 3300], ['hen', 4500]],
    talk: {
      kuba(S) {
        const f = S.f;
        if (S.back && f.nestKnown) return [['npc', 'normal', 'きょうから、ぼくも柵の番！ ヤンじいさんの助手なんだ。'], ['npc', 'normal', 'ひなが三羽、かえったよ。……大きい声を出すと、じいさんに怒られるけど。']];
        if (S.back) return [['npc', 'normal', 'ヤンじいさんのけち。……ばあちゃんのケーキ、いちごなしで焼いたよ。']];
        if (f.nestKnown) return [['npc', 'normal', '鳥の巣？ ……ほんと？ じいさん、そんなこと一言も言わなかった。'], ['npc', 'normal', '……みんなに、言ってくる。柵越えは、やめだって。走ったら、踏んじゃう。']];
        if (f.kubaTold) return [['npc', 'normal', 'お昼の鐘が合図。みんな、もう集まってるんだ。']];
        f.kubaTold = true;
        return [['me', '', '（からのかごを振り回しながら、男の子が地面をけっている）'], ['npc', 'normal', 'ヤンじいさんのけち！ いちご畑に柵をして、だれも入れないんだ。'], ['npc', 'normal', 'きょうは、ばあちゃんの誕生日なのに。いちごのケーキ、約束したのに。'], ['npc', 'normal', 'もういい。お昼に、村の子みんなで柵を越えて、全部とってやる。十人で走れば、じいさんだって止められない。']];
      },
      zosia(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'クバったら、毎朝じいさんのところへ行ってるの。……「けち」って言ってたくせに。']];
        if (f.zosiaTold) return [['npc', 'normal', 'お昼の柵越え、止めたほうがいいのかな。……弟、言い出したら聞かないの。']];
        f.zosiaTold = true;
        return [['npc', 'normal', '弟が、ヤンじいさんの柵をこっそり越えようとしたの。そしたら、ものすごい声でどなられて。'], ['npc', 'normal', '去年までは、あの野原、だれでも入れたのよ。この春から急に、柵。'], ['npc', 'normal', '……理由を聞いても、「入るな」としか言わないの。']];
      },
      fence(S) {
        const f = S.f;
        if (S.back && f.nestKnown) return [['me', '', '（柵の札が、書きかえられている。子どもの字で「しずかに　とりのす」）'], ['me', '', '（草の中から、小さなひなの声がする）']];
        if (S.back) return [['me', '', '（「入るな」の札。柵の向こうで、ひばりが一羽、高く上がっていく）']];
        f.nestSeen = true;
        return [['me', '', '（柵の向こうに、赤いいちごが点々と見える。……その先の草の中で、何かが動いた）'], ['me', '', '（茶色い鳥が、地面から飛び立った。地面に、小さな卵が四つ、草で囲んである）'], ['me', '', '（よく見ると、少し離れたところにも、また一つ。……草の中は、巣だらけだ）']];
      },
      jan(S) {
        const f = S.f;
        if (S.back && f.nestKnown) return [['npc', 'normal', 'あの坊主、毎朝来る。うるさくてかなわん。'], ['npc', 'normal', '……だが、卵を数えるのは、わしより早い。'], ['insight', '', 'けちに見えた柵は、足もとの小さな巣を、だれにも言わずに守っていた。']];
        if (S.back) return [['npc', 'normal', '……入るなと言うたら、入るな。']];
        if (f.nestKnown) return [['npc', 'normal', '畑の端のいちごなら、わしが摘んでおいた。家の前のかごだ。……坊主にやれ。']];
        if (!f.nestSeen) return [['npc', 'normal', '……なんだ。いちごなら、やらんぞ。'], ['npc', 'normal', '柵の中には、だれも入れん。旅の者もだ。']];
        f.nestKnown = true;
        return [['me', '', '柵の中、草のあいだに巣がありました。卵がたくさん。'], ['npc', 'normal', '……見たのか。踏まなかったろうな。'], ['npc', 'normal', 'ひばりだ。春に、急に野原じゅうに巣をかけおった。いちご摘みの子らが走り回れば、ひとつ残らず踏みつぶされる。'], ['npc', 'normal', '子どもに言えば、見に来たがる。見に来れば、踏む。だから、「入るな」としか言わなんだ。']];
      },
      basket(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（かごは、からっぽ。底に、いちごの赤いしみだけが残っている）']];
        if (f.nestKnown) return [['me', '', '（かごいっぱいの、赤いいちご。上に、紙きれが一枚。「坊主へ。巣を踏むな」）']];
        return [['me', '', '（家の前に、からのかごが一つ。いちごの葉っぱが、少しだけ入っている）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 28 まっすぐ漕ぐ（渡し舟が休みの湖を、旅人が自分で渡る）
  C.push({
    id: 'kanadia', ride: 'self', shape: '旅人が教わって自分で渡る', name: 'カナディア', sub: '湖の渡し', time: 'morning', screens: 5, far: 'lake_reeds_morning', map: [46.5, -80],
    hill: '#24382e', ground: ['#5a7a4a', '#3a4a34', '#7a7058'], tint: 'rgba(180,200,220,.05)', bscale: 1.0,
    props: [['pine', 300, 300], ['reeds', 1300, 120], ['pier', 1700, 110], ['canoe', 1950, 60, (f, back) => !f.crossed || back], ['signboard', 620, 120], ['reeds2', 3000, 120], ['pine', 4500, 320]],
    buildings: [['lumber_hut', 700, 1.3], ['lumber_hut', 3900, 1.2]],
    npcs: [
      { id: 'aiyana', name: '舟づくりのアヤナ', actor: 'forager', x: 1150, face: 1 },
      { id: 'gord', name: '向こう岸のゴード', actor: 'wrench', x: 3600, face: -1 }
    ],
    places: [
      { id: 'notice', name: '渡し場の札', x: 600, verb: '読む' },
      { id: 'canoe', name: '桟橋のカヌー', x: 1900, verb: '漕ぐ' },
      { id: 'pine1', name: '岸の一本杉', x: 4400, verb: '見る' }
    ],
    weather: { clear: 5, fog: 3, drizzle: 2 },
    animals: [['duck', 1400], ['duck', 2700], ['dog_husky', 3300], ['hawk', 2200, { mode: 'fly' }]],
    talk: {
      notice(S) {
        if (S.back) return [['me', '', '（「渡し舟　休み」の札の下に、新しい紙。「カヌー、貸します。漕ぎ方は、アヤナに」）']];
        return [['me', '', '（「渡し舟　休み。船頭、腰痛のため」）'], ['me', '', '（湖の向こうに、道の続きが見える。……ぐるりと回れば、三日はかかりそうだ）']];
      },
      aiyana(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '帰りは、だれにも教わらずに、まっすぐ来たね。'], ['npc', 'normal', '……札に、わたしの名前を書いておいた。漕ぎ方は、アヤナにって。教えるの、けっこう好きみたい。']];
        if (f.crossed) return [['npc', 'normal', '渡れたね。帰りも、同じように。']];
        if (f.spun) { f.tip = true;
          return [['npc', 'normal', 'ぐるぐる回ってたね。見てたよ。'], ['npc', 'normal', '初めての人は、みんなパドルを見るの。水をかく手もとばかり。'], ['npc', 'normal', '向こう岸の、一本杉を見て。目を離さずに漕げば、舟はそっちへ行く。']]; }
        if (f.aiyanaTold) return [['npc', 'normal', 'カヌーは桟橋。だいじょうぶ、ひっくり返っても、この湖は浅いから。……たぶん。']];
        f.aiyanaTold = true;
        return [['npc', 'normal', '向こうへ渡りたいの？ 渡し舟は、船頭さんの腰が治るまで休み。'], ['npc', 'normal', 'わたしの作ったカヌーなら、貸してあげる。漕ぐのは、あなた。'], ['npc', 'normal', '……教える？ うーん、まずは、自分でやってみて。']];
      },
      canoe(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（カヌーで、西の岸へ戻る。一本杉の代わりに、アヤナの小屋の煙を見て漕ぐ）'], ['me', '', '（舟は、まっすぐ進んだ）'], ['insight', '', '手もとを見るのをやめたら、舟はまっすぐ進んだ。']];
        if (!f.aiyanaTold) return [['me', '', '（細長い木のカヌーが、桟橋につないである。パドルが一本）']];
        if (f.crossed) return [['me', '', '（カヌーは、向こう岸の桟橋に、ちゃんとつないである）']];
        if (!f.tip) { f.spun = true;
          return [['me', '', '（カヌーに乗って、右、左と漕ぐ。……舟が、くるりと回った）'], ['me', '', '（もう一度。……また回った。三回まわって、桟橋に戻ってきてしまった）']]; }
        f.crossed = true;
        return [['me', '', '（向こう岸の一本杉を見る。手もとは見ない）'], ['me', '', '（ひとかき、ひとかき。……舟が、杉のほうへ、すうっと進んでいく）'], ['me', '', '（気づくと、向こう岸の桟橋に着いていた）']];
      },
      gord(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'また漕いでいくのかい。渡し舟より、そっちのほうが早いんじゃないか。']];
        if (f.crossed) return [['npc', 'normal', 'おや、カヌーで来たのかい。アヤナの舟だな。'], ['npc', 'normal', 'あの子、自分の舟に人を乗せるのは、これが初めてだよ。'], ['npc', 'normal', '「人に教えるのは苦手」って言ってたが。……ちゃんと渡ってきたじゃないか。']];
        return [['npc', 'normal', 'おや、歩いて回ってきたのかい？ 三日の道を？ ……顔が、ちっとも疲れておらんな。']];
      },
      pine1(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（一本杉の根もとに、カヌーの形の小さな彫り物が置いてある。だれかの目印らしい）']];
        return [['me', '', '（湖から見えた一本杉。近くで見ると、ずいぶん曲がっている）'], ['me', '', '（……遠くからだと、まっすぐに見えたのに）']];
      }
    }
  });

// ---------------------------------------------------------------- 30 茶の審判（向かいあう二軒の茶店に、どちらがうまいか決めてくれと頼まれる）
  C.push({
    id: 'formosa', shape: '旅人が審判を頼まれる', name: 'フォルモサ', sub: '茶店の坂道', time: 'dusk', screens: 5, far: 'bamboo', timeBack: 'morning', map: [24.8, 121.5],
    hill: '#24382a', ground: ['#7a7a4a', '#4a4a30', '#8a7a58'], tint: 'rgba(255,190,120,.05)', bscale: 1.0,
    props: [['stone_lantern', 300, 170], ['bush', 1400, 90], ['stone_lantern', 2700, 170], ['bush', 4200, 100], ['tea_table', 1700, 70], ['tea_tree', 4300, 210], ['lantern_pole', 1800, 230, (f, back) => back && f.judged]],
    buildings: [['cn_paifang', 500, 0.9], ['cn_teahouse', 1350, 0.85], ['cn_teahouse', 2250, 0.85], ['cn_house', 3700, 0.9]],
    npcs: [
      { id: 'lin', name: '林じいさん（老舗の茶店）', actor: 'cn_elder', x: 1250, face: 1 },
      { id: 'meilin', name: 'メイリン（向かいの茶店）', actor: 'qipao', x: 2100, face: -1 },
      { id: 'hao', name: '書生のハオ', actor: 'boyscholar', x: 3200, face: -1 }
    ],
    places: [
      { id: 'cups', name: '二つの茶碗', x: 1700, verb: '飲む', when: f => f.linAsk && f.meilinAsk },
      { id: 'bush', name: '坂の上の古い茶の木', x: 4300, verb: '見る' }
    ],
    weather: { clear: 5, drizzle: 3, fog: 2 },
    animals: [['cat_siamese', 1700], ['crow', 3500]],
    talk: {
      lin(S) {
        const f = S.f;
        if (S.back && f.judged) return [['npc', 'normal', '提灯は、坂の真ん中に一つだけ吊るした。二軒のあいだにな。'], ['npc', 'normal', '……あの子の店の湯は、わしの店の湯より、少しぬるい。それが、わしより上手なところだ。']];
        if (S.back) return [['npc', 'normal', '提灯は、どちらの店にも吊るさなんだ。……来年も、同じことをするだろうな。']];
        if (f.judged) return [['npc', 'normal', '……同じ味、か。'], ['npc', 'normal', '三年、口をきかなんだのに。木だけは、ふたりで分けておったわけだ。']];
        if (f.linAsk) return [['npc', 'normal', '飲みくらべてくれ。あんたは、この坂のだれとも親戚じゃない。']];
        f.linAsk = true;
        return [['npc', 'normal', '旅の人、ちょうどいい。この茶を飲んでくれ。うちは、この坂で百年の店だ。'], ['npc', 'normal', '今夜の灯籠祭りでな、坂でいちばんの茶店に、赤い提灯を一つだけ吊るす。'], ['npc', 'normal', '向かいの店と、どちらがうまいか。……あんたに決めてもらいたい。']];
      },
      meilin(S) {
        const f = S.f;
        if (S.back && f.judged) return [['npc', 'normal', '父さんの店で、朝のお茶をいれてきたの。三年ぶり。'], ['npc', 'normal', '……湯が熱すぎるって、また言われた。言われて、ちょっとうれしかった。']];
        if (S.back) return [['npc', 'normal', '提灯、どちらにも吊るされなかったの。……それで、よかったのかも。']];
        if (f.judged) return [['npc', 'normal', '同じ……？ ……そう。そうよね。']];
        if (f.meilinAsk) return [['npc', 'normal', 'あっちの店の茶より、うちのほうが、香りが立つはずよ。']];
        f.meilinAsk = true;
        return [['npc', 'normal', '旅の人、うちのお茶も飲んで。向かいの古い店より、ずっと香りがいいから。'], ['npc', 'normal', '……向かいは、父の店。三年前に、けんかして出てきたの。それきり、口をきいてない。'], ['npc', 'normal', '提灯をもらえたら、父も、わたしの茶を認めるでしょう。']];
      },
      hao(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'けさは、坂の上の茶の木の下に、林さんとメイリンさんが並んでいましたよ。'], ['npc', 'normal', '……摘む場所で、また言いあっていましたけどね。']];
        if (f.haoTold) return [['npc', 'normal', '坂の上の古い木を、見ていくといいですよ。']];
        f.haoTold = true;
        return [['npc', 'normal', '二軒の茶比べですか。毎年、だれも決められないんです。'], ['npc', 'normal', 'ぼくは、坂の上で詩を書いていますが……おもしろいことに気づきました。'], ['npc', 'normal', '坂の上の古い茶の木に、朝はメイリンさん、夕方は林さんが来るんです。おたがい、時間をずらして。']];
      },
      bush(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（古い茶の木の根もとに、湯のみが二つ並べて置いてある）']];
        f.bushSeen = true;
        return [['me', '', '（坂の上に、太い幹の茶の木が一本。百年は立っていそうだ）'], ['me', '', '（東側の枝には、朝露の残る若い芽。西側の枝は、ていねいに摘んだあと）'], ['me', '', '（一本の木の、右と左から、二人がそれぞれ摘んでいるらしい）']];
      },
      cups(S) {
        const f = S.f;
        if (S.back && f.judged) return [['me', '', '（坂の真ん中の台に、茶碗が二つ。だれかが、片方の湯を、もう片方に少しだけ足していった）']];
        if (f.judged) return [['me', '', '（茶碗は、二つとも、からになっている）']];
        if (!f.bushSeen) return [['me', '', '（二つの茶碗から、湯気が立っている。……どちらも、いい香りだ）'], ['me', '', '（飲みくらべてみる。……どちらも、おいしい。でも、ちがいが、よく分からない）'], ['me', '', '（もう少し、坂の上のほうも見てこようか）']];
        f.judged = true;
        return [['me', '', '（二つの茶碗を、もう一度、ゆっくり飲みくらべる）'], ['me', '', 'どちらも、同じ味がします。坂の上の、あの古い木の味です。'], ['me', '', '（林じいさんとメイリンが、同時に顔を上げた。……そして、同時に目をそらした）'], ['insight', '', '勝ち負けを決めに来た舌は、同じ一本の木の味しか見つけられなかった。']];
      }
    }
  });

// ---------------------------------------------------------------- 31 石を積む（嵐で崩れた霧の道しるべを、村じゅうで積み直す）
  C.push({
    id: 'islanda', pace: 'dense', shape: 'みんなで道しるべを作る', name: 'アイスラ', sub: '霧の高原', time: 'noon', screens: 5, far: 'highland', map: [64.6, -19],
    weatherBack: { fog: 6, densefog: 2 },
    hill: '#2e3a34', ground: ['#5a6a50', '#3a443a', '#6a6a58'], tint: 'rgba(210,220,230,.06)', bscale: 1.0,
    props: [['rock_moss', 400, 90], ['rune_stone', 1350, 120], ['rock', 2200, 70], ['rock2', 3000, 90], ['rock_moss', 3950, 100], ['stone_chapel', 4600, 230], ['cairn_broken', 2500, 70, f => !f.cairn1], ['cairn_built', 2500, 120, f => f.cairn1], ['cairn_broken', 3600, 70, f => !f.cairn2], ['cairn_built', 3600, 130, f => f.cairn2]],
    buildings: [['nordic_red', 700, 0.9]],
    npcs: [
      { id: 'valdis', name: '道守りのヴァルディス', actor: 'smith', x: 950, face: 1 },
      { id: 'sigga', name: 'シッガ', actor: 'parka', x: 1700, face: -1 },
      { id: 'bjorn', name: '郵便馬のビョルン', actor: 'cowboy', x: 4100, face: -1 }
    ],
    places: [
      { id: 'cairn1', name: '崩れた石の山', x: 2500, verb: '積む' },
      { id: 'cairn2', name: 'いちばん東の石の山', x: 3600, verb: '積む', when: f => f.cairn1 }
    ],
    weather: { clear: 4, wind: 3, fog: 3 },
    animals: [['sheep', 1200], ['sheep', 1350], ['horse_bay', 4300, { mode: 'stay', face: -1 }], ['crow', 3300]],
    talk: {
      valdis(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '霧の中を、迷わずに戻ってきたね。……あんたの積んだ山の前を通ったろう。']];
        if (f.cairn2) return [['npc', 'normal', '東の端まで積んでくれたのかい。……これで、道がつながった。']];
        if (f.valdisTold) return [['npc', 'normal', '石は、手で持てる大きさでいい。大きな石ほど、すぐ崩れる。']];
        f.valdisTold = true;
        return [['me', '', '（大きな女の人が、石を両腕に抱えて、道ばたに積んでいる）'], ['npc', 'normal', 'ゆうべの嵐で、道しるべの石の山が、ほとんど崩れた。'], ['npc', 'normal', '霧が出ると、この高原は道が消える。石の山だけが頼りなんだ。'], ['npc', 'normal', 'この道を通る人は、ひとり一つ、石を積んでいく決まりさ。旅の人も、たのむよ。']];
      },
      sigga(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ゆうべ、霧の中でビョルンさんの馬の鈴が聞こえたの。ちゃんと村まで来たよ！']];
        if (f.cairn1) return [['npc', 'normal', 'わたしの石、あなたの石の上に乗せた！ いちばん上は、小さいのがいいんだって。']];
        return [['npc', 'normal', 'わたしも一つ積んだよ。……ちょっと、斜めだけど。'], ['npc', 'normal', '今夜、郵便の馬が東から来るの。パパの手紙が乗ってるはず。'], ['npc', 'normal', '道しるべがないと、馬は霧の中で迷っちゃう。……いちばん東の山は、まだだれも積みに行ってないの。']];
      },
      cairn1(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（霧の中に、石の山がぼんやり浮かんでいる。……わたしの積んだ石だ）'], ['me', '', '（次の山が、霧の向こうにかすかに見える。そちらへ歩く）']];
        if (f.cairn1) return [['me', '', '（石の山が、腰の高さまで戻った）']];
        f.cairn1 = true;
        return [['me', '', '（手で持てるくらいの石を探して、崩れた山の上に一つずつ置く）'], ['me', '', '（三つ目で、ぐらりとした。四つ目は、平たい石にした）'], ['me', '', '（腰の高さまで戻った。……次の山は、もっと東だ）']];
      },
      cairn2(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（霧で、何も見えない。……石の山だけが、灰色の影になって立っている）'], ['me', '', '（その影から影へ、歩いていく）'], ['insight', '', '自分で積んだ石に、帰り道の霧の中で、道を教わった。']];
        if (f.cairn2) return [['me', '', '（いちばん東の石の山。てっぺんに、小さな白い石を乗せておいた）']];
        f.cairn2 = true;
        return [['me', '', '（いちばん東の石の山は、跡形もなく崩れている。……ひとりで、一から積む）'], ['me', '', '（指が冷たくなるころ、ようやく胸の高さになった）'], ['me', '', '（てっぺんに、白い小石を一つ。霧の中でも、見えるように）']];
      },
      bjorn(S) {
        const f = S.f;
        if (S.back && f.cairn2) return [['npc', 'normal', 'ゆうべは、ひどい霧だった。だが、いちばん東の山に白い石が見えてな。'], ['npc', 'normal', 'あれを目印に、馬が自分で道を思い出した。……あれを積んだのは、あんたか。']];
        if (S.back) return [['npc', 'normal', 'ゆうべは霧で、いちばん東で引き返した。手紙は、あしたになる。']];
        return [['npc', 'normal', '郵便馬のビョルンだ。今夜、西の村へ手紙を届ける。'], ['npc', 'normal', '……東の道しるべが崩れていたら、霧の夜は引き返すしかない。それが、この高原の決まりだ。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 32 葉っぱの願いごと（願いのない旅人が、願いを一つ流す）
  C.push({
    id: 'malaya', shape: '旅人が自分の願いに気づく', name: 'マラヤナ', sub: 'ほたるの川', time: 'night', screens: 5, far: 'firefly_forest_night', map: [3.4, 101.3],
    hill: '#14241a', ground: ['#3a5a3a', '#243424', '#4a5a40'], tint: 'rgba(60,120,80,.08)', bscale: 1.0,
    props: [['palm', 400, 300], ['reeds', 1600, 120], ['ship_boat', 2300, 80], ['reeds2', 3200, 120], ['palm', 4400, 320], ['leaf_boats', 1900, 45]],
    buildings: [['stilt_house', 800, 0.9], ['sea_stilt', 3800, 0.9]],
    npcs: [
      { id: 'aisha', name: 'アイシャ', actor: 'tribekid', x: 1100, face: 1 },
      { id: 'halim', name: '舟こぎのハリム', actor: 'fisherboy', x: 2600, face: -1 },
      { id: 'laks', name: 'ラクシュミおばさん', actor: 'sari', x: 3500, face: -1 }
    ],
    places: [{ id: 'leaves', name: '川に浮かぶ葉っぱ', x: 1900, verb: '読む' }],
    weather: { clear: 6, drizzle: 3 },
    animals: [['duck', 1500], ['owl', 3000, { mode: 'stay' }], ['cat_black', 4200]],
    talk: {
      aisha(S) {
        const f = S.f;
        if (S.back && f.wished) return [['npc', 'normal', 'ほら、言ったとおり！ 帰り道も、ここを通ったでしょ。'], ['npc', 'normal', 'あなたの葉っぱの願い、ちゃんとかなったね。……いちばん簡単な願いだったけど。']];
        if (S.back) return [['npc', 'normal', '願いなしで通った旅の人、あなたが初めて。……ちょっと、くやしい。']];
        if (f.wished) return [['npc', 'normal', '流れたね！ ほたるが、葉っぱのまわりに集まってた。']];
        if (f.aishaTold) return [['npc', 'normal', '願いがない人なんて、いないよ。言わないだけ。']];
        f.aishaTold = true;
        return [['npc', 'normal', '旅の人！ 願いの葉っぱ、まだでしょ？'], ['npc', 'normal', 'この川ではね、旅の人は、葉っぱに願いを一つ書いて流すの。ほたるが、海まで運んでくれる。'], ['me', '', '……願い、ないかも。'], ['npc', 'normal', 'ええっ。……それ、ここの川では、いちばん困ること。'], ['npc', 'normal', '葉っぱを流さずに行った旅人は、ほたるに顔を覚えてもらえないの。帰り道で、この川が見つからなくなるんだって。']];
      },
      leaves(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（ほたるが、川面の葉っぱを照らしている。きょうも、新しい願いが流れていく）']];
        f.leavesRead = true;
        return [['me', '', '（川面に、葉っぱの舟が流れていく。ほたるの光で、字が読める）'], ['me', '', '（「雨が、ちょうどよく降りますように」「ばあちゃんの足が、また歩けますように」）'], ['me', '', '（「あしたも、この川で舟をこげますように」）'], ['me', '', '（……大きな願いより、あしたも同じことができますように、が多い）']];
      },
      halim(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あんたの葉っぱ、河口のマングローブに引っかかってたよ。海まで、もう少しだったな。'], ['npc', 'normal', '……かなった願いは、海まで行かなくていいんだと。ばあちゃんがそう言ってた。']];
        if (f.halimTold) return [['npc', 'normal', '書いたら、ここから流しな。おれが、真ん中まで舟で押してやる。']];
        f.halimTold = true;
        return [['npc', 'normal', '舟こぎのハリムだ。あしたも、この川で舟をこげますように。……それが、おれの毎晩の願い。'], ['npc', 'normal', '旅の人の願いは、たいてい大きい。見つけたい、会いたい、帰りたい。'], ['npc', 'normal', 'あんたは、どれだい。']];
      },
      laks(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '帰りにもまた寄ってくれたね。……ほたるより、よく光る顔をしてるよ。']];
        if (f.wished) return [['npc', 'normal', 'いい願いね。……それはね、願いというより、決心に近いのよ。']];
        if (!f.leavesRead) return [['npc', 'normal', 'まずは、ほかの人の葉っぱを読んでごらん。願いの大きさは、だいたいみんな同じよ。']];
        f.wished = true;
        return [['npc', 'normal', '書けたかい？ ……まだ？ そう。'], ['npc', 'normal', 'あなた、この川に来るまで、何をしてたの？'], ['me', '', '……歩いてました。ずっと。'], ['npc', 'normal', 'それで、あしたは？'], ['me', '', '……あしたも、歩きたい。帰り道も、この川を通りたい。'], ['npc', 'normal', 'ほら、あるじゃない。願い。'], ['me', '', '（葉っぱに「帰り道も、ここを通れますように」と書いて、川に流した）'], ['insight', '', '願いがないと思っていたのは、歩きつづけたい気持ちに、名前をつけていなかっただけだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 33 ベンチの本（落とし物だと思って持ち歩いた本は、一年続いた文通の、最初の「会いましょう」だった）
  C.push({
    id: 'yorka', pace: 'dense', shape: '旅人の勘違いで起きた騒ぎ', name: 'ニューヨルカ', sub: '夜の摩天楼', time: 'night', screens: 5, far: 'city_lights_night', timeBack: 'morning', map: [40.7, -74],
    hill: '#1a1a2a', ground: ['#5a5a60', '#3a3a40', '#6a6a70'], tint: 'rgba(80,80,140,.06)', bscale: 1.0,
    props: [['stool2', 800, 40], ['ship_lantern', 1000, 150], ['tree_green', 2300, 260], ['ship_lantern', 3700, 150]],
    buildings: [['city_building', 450, 0.9], ['uk_terrace', 1500, 0.9], ['inn', 3100, 0.9], ['city_building', 4300, 0.85]],
    npcs: [
      { id: 'nick', name: '新聞売りのニック', actor: 'courier', x: 1250, face: -1 },
      { id: 'ruth', name: 'ルース', actor: 'doctor', x: 2700, face: -1 },
      { id: 'arthur', name: 'アーサーじいさん', actor: 'scholar', x: 4000, face: -1 }
    ],
    places: [
      { id: 'bench', name: '街灯の下のベンチ', x: 850, verb: '見る', when: f => !(f.bookTaken && f.ruthTold && !f.bookBack) },
      { id: 'bench2', name: '街灯の下のベンチ', x: 850, verb: '本を戻す', when: f => f.bookTaken && f.ruthTold && !f.bookBack }
    ],
    weather: { clear: 6, drizzle: 3, fog: 1 },
    animals: [['dog_pug', 1700], ['crow', 3500], ['cat_black', 4400]],
    talk: {
      bench(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（ベンチには、だれもいない。座面に、二冊の本が並べて置いてある）'], ['me', '', '（一冊ずつ、しおりが一本ずつ。……きょうは、二人で読んでいるらしい）']];
        if (f.bookBack) return [['me', '', '（ベンチの上に、本が一冊。押し花の紙が、少しだけはみ出している）']];
        if (f.bookTaken) return [['me', '', '（ベンチの上は、からっぽ）']];
        f.bookTaken = true;
        return [['me', '', '（街灯の下のベンチに、本が一冊、置き忘れてある）'], ['me', '', '（ページのあいだに、押し花と、小さな紙。「あしたの朝、ここで」）'], ['me', '', '（……大事なものかもしれない。持ち主を探そう）']];
      },
      bench2(S) {
        const f = S.f;
        f.bookBack = true;
        return [['me', '', '（本を、もとの場所に、もとの向きで置く。しおりの紙も、そのまま）'], ['me', '', '（街灯が、ちかちかと一度だけまたたいた）']];
      },
      nick(S) {
        const f = S.f;
        if (S.back && f.bookBack) return [['npc', 'normal', 'けさ、ベンチに二人座ってたよ。白い髪のじいさんと、白いコートのおばさん。'], ['npc', 'normal', '……一年、毎晩すれちがってたのにさ。話しはじめたら、新聞が売れないくらい長かった。']];
        if (S.back) return [['npc', 'normal', 'けさ、白いコートのおばさんが、ベンチでずっと待ってたよ。……だれも来なかったけど。']];
        if (f.bookTaken) return [['npc', 'normal', 'その本？ ベンチの？ ……あーあ、持ってきちゃったのか。'], ['npc', 'normal', 'あれは落とし物じゃない。この街の「置き本」だよ。読んだら置いて、次の人が持っていく。'], ['npc', 'normal', 'でもあのベンチのは、ちょっと特別でね。……同じ二人が、一年も交換してるんだ。']];
        return [['npc', 'normal', '夕刊だよ！ ……旅の人、この街は初めて？ 夜はベンチに座ると、星より街灯がよく見えるよ。']];
      },
      ruth(S) {
        const f = S.f;
        if (S.back && f.bookBack) return [['npc', 'normal', '会えたの。けさ。……思ってたより、ずっとおじいさんだった。'], ['npc', 'normal', '向こうも、「思ってたより、ずっと口が悪い」って。……一年分、本の余白で話してたのにね。'], ['insight', '', '落とし物だと思って持ち歩いた一冊は、一年かけてやっと書けた「会いましょう」だった。']];
        if (S.back) return [['npc', 'normal', 'けさ、ベンチで待ってたの。……来なかった。'], ['npc', 'normal', 'きっと、わたしの返事を読まなかったのね。本が、なかったもの。']];
        if (f.ruthTold) return [['npc', 'normal', 'その本、ベンチに戻してくれる？ ……もとの向きで。向きにも、意味があるの。']];
        if (!f.bookTaken) return [['npc', 'normal', 'こんばんは。……ベンチの本、もう読んだ？ いいえ、なんでもないの。']];
        f.ruthTold = true;
        return [['npc', 'normal', 'あっ……その本！'], ['npc', 'normal', '……ごめんなさい。それ、わたしが置いたの。一年前から、あのベンチで、だれかと本を交換してる。'], ['npc', 'normal', '顔は知らないの。余白に感想を書いて、置いていくだけ。'], ['npc', 'normal', '今夜はじめて、「あしたの朝、ここで」って書いたのに。……相手がまだ読んでいなかったのね。']];
      },
      arthur(S) {
        const f = S.f;
        if (S.back && f.bookBack) return [['npc', 'normal', '会ったよ。……一年、余白の字だけで、若い娘さんだと思っておった。'], ['npc', 'normal', '向こうも、同じように思っておったそうだ。……ふたりで、ずいぶん笑った。']];
        if (S.back) return [['npc', 'normal', 'ゆうべ、ベンチの本がなかった。一年で、初めてだ。……向こうが、やめたのかもしれん。']];
        if (f.bookBack) return [['npc', 'normal', 'さて、夜の散歩だ。……ベンチの本を、読みにな。']];
        return [['npc', 'normal', 'わしは毎晩、この時間にベンチへ行く。本を一冊読みにな。'], ['npc', 'normal', 'だれが置いていくのかは、知らん。知らんほうが、いい本もある。'], ['npc', 'normal', '……今夜は、少し遅れた。まだ、あるといいんだが。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 34 昔話の続き（行きに途中まで聞いた昔話の終わりを、帰りに聞く。それは本当の話だった）
  C.push({
    id: 'sakha', pace: 'dense', shape: '昔話の続きが本当だった', name: 'シベリカ', sub: '凍土の村', time: 'dusk', screens: 5, far: 'tundra_noon', map: [62, 129.7],
    hill: '#2a2a34', ground: ['#a8aca8', '#7a7e7a', '#c0c4c0'], tint: 'rgba(200,210,240,.06)', bscale: 1.0,
    props: [['pine', 400, 280], ['haystack', 1500, 110], ['pine', 3200, 300], ['rock', 4300, 70]],
    buildings: [['yurt_smoke', 800], ['stable', 2000, 0.9], ['yurt', 4000, 0.9]],
    npcs: [
      { id: 'tuyara', name: '語りのトゥヤーラ', actor: 'eskimo', x: 1050, face: 1 },
      { id: 'erel', name: 'エレル', actor: 'chullo', x: 1350, face: -1 },
      { id: 'aikhal', name: '馬飼いのアイハル', actor: 'herdboy', x: 2450, face: -1 }
    ],
    places: [{ id: 'westhorse', name: '西へ歩く白い馬', x: 3600, verb: '見る' }],
    weather: { clear: 4, snow: 4, wind: 2 },
    animals: [['horse', 3700, { mode: 'stay', face: -1, back: 'not' }], ['horse', 1250, { mode: 'stay', back: 'only' }], ['horse_bay', 2200, { mode: 'stay' }], ['dog_husky', 1600]],
    talk: {
      tuyara(S) {
        const f = S.f;
        if (S.back && f.westSeen) { f.taleEnd = true;
          return [['npc', 'normal', '旅の人、帰ってきたね。……約束だ、続きを話そう。'], ['npc', 'normal', '白い馬は、西へ西へ歩いた。主人が最後に火をたいた、川べりの古い野営地まで。'], ['npc', 'normal', '主人はもういない。それでも馬は、毎晩そこで夜を明かして、朝になると村へ帰ってきた。'], ['npc', 'normal', '……その主人はね、わたしの夫。馬は、いまもいる。'], ['me', '', '（……ゆうべ、西へ歩いていった、あの白い馬だ）'], ['insight', '', '昔話だと思って聞いていた白い馬は、ゆうべ、わたしのそばを歩いていった。']]; }
        if (S.back) return [['npc', 'normal', '帰ってきたね。続き？ ……西で、白い馬を見なかったかい。見ていないなら、まだ話せないね。']];
        if (f.taleStart) return [['npc', 'normal', '続きは、帰ってきた人にだけ。それが、この村の昔話の決まり。']];
        f.taleStart = true;
        return [['me', '', '（ゆるい煙の立つ家の前で、女の人が、子どもたちに何か話している）'], ['npc', 'normal', '……そうして白い馬は、主人の帰りを待たずに、ひとりで西へ歩きだした。'], ['npc', 'normal', 'さあ、きょうは、ここまで。'], ['npc', 'normal', '旅の人も聞いていたね。続きは、帰りにここを通ったら話してあげる。昔話の続きは、帰ってきた人にしか話さないの。']];
      },
      erel(S) {
        const f = S.f;
        if (S.back && f.taleEnd) return [['npc', 'normal', '旅の人、ずるい！ ぼく、一年待っても続きを聞けなかったのに。'], ['npc', 'normal', '……ぼくも大きくなったら、西まで歩いて帰ってくる。そしたら、話してもらえる。']];
        if (S.back) return [['npc', 'normal', '続き、聞いた？ ぼく、まだ聞いてない。']];
        return [['npc', 'normal', 'トゥヤーラおばさんの昔話、いつも、いいところで終わるんだ。'], ['npc', 'normal', '続きを聞けるのは、旅に出て、帰ってきた人だけ。……ずるいよね。']];
      },
      aikhal(S) {
        const f = S.f;
        if (S.back && f.taleEnd) return [['npc', 'normal', 'あの白いの、おばさんの旦那さんの馬だったのか。……市には、出さないことにした。'], ['npc', 'normal', '西の川べりまで、毎晩おれがついていく。迷わないように。……迷ったこと、ないけどさ。']];
        if (S.back) return [['npc', 'normal', '白いのは、けさも村へ帰ってきた。……あしたの市で、売られちゃうけど。']];
        return [['npc', 'normal', '馬を見に来たのかい。……西に、白いのが一頭いただろう。'], ['npc', 'normal', 'あいつだけは、つないでも綱をほどく。夕方になると、決まって西へ歩いていく。'], ['npc', 'normal', '朝には戻ってくるから、だれも止めない。……どこへ行くのかは、おれも知らない。'], ['npc', 'normal', 'でも、群れを乱すからって、あさっての市で売ることになった。年寄りだし、しかたないって、大人たちが。']];
      },
      westhorse(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（白い馬の足あとが、雪の上に、西から東へ続いている）']];
        f.westSeen = true;
        return [['me', '', '（年とった白い馬が、ひとりで、ゆっくり西へ歩いていく）'], ['me', '', '（夕日のほうへ。ふり返りもしない）'], ['me', '', '（……どこへ行くんだろう）']];
      }
    }
  });

// ---------------------------------------------------------------- 35 ひと皿多い食卓（毎晩ひとり分多く用意する家に、二十年ぶりの客が来る）
  C.push({
    id: 'jawa', shape: '空けておいた席に座る', name: 'ジャワナ', sub: '火山のふもと', time: 'dusk', screens: 5, far: 'volcano', timeBack: 'morning', map: [-7.6, 110.4],
    hill: '#2a2420', ground: ['#6a6a48', '#4a4434', '#7a7458'], tint: 'rgba(255,140,90,.06)', bscale: 1.0,
    props: [['palm', 350, 300], ['rice_basket', 1250, 60], ['bush', 2200, 90], ['palm', 3300, 320], ['haystack', 4300, 110]],
    buildings: [['stilt_house', 900, 0.9], ['sea_stall', 2700, 0.9], ['thatched_farm', 3900, 0.9]],
    npcs: [
      { id: 'budi', name: 'ブディ', actor: 'islandboy', x: 600, face: 1 },
      { id: 'sari', name: 'サリ（ブディの母）', actor: 'wa_woman', x: 1450, face: -1 },
      { id: 'nur', name: 'ヌルばあちゃん', actor: 'fisher_granny', x: 1900, face: -1 }
    ],
    places: [
      { id: 'ash', name: '灰をかぶった田', x: 3200, verb: '見る' },
      { id: 'table', name: '軒下の食卓', x: 1150, verb: '座る', when: f => f.sariTold }
    ],
    weather: { clear: 5, drizzle: 3, wind: 2 },
    animals: [['rooster', 2300], ['hen', 2420], ['cat_calico', 3600], ['crow', 4100]],
    talk: {
      budi(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'けさ、母ちゃんが自分で、お皿を一枚多く出してた！ ……ばあちゃんより先に。']];
        if (f.ate) return [['npc', 'normal', 'ほらね、来たでしょ。ばあちゃんの言ったとおり！']];
        if (f.budiTold) return [['npc', 'normal', '旅の人、もうすぐ晩ごはん！ 食べていって！']];
        f.budiTold = true;
        return [['me', '', '（男の子が、道のまんなかで、こちらに向かって両手をふっている）'], ['npc', 'normal', '旅の人！ ほんものの旅の人だ！ ……来て、来て！'], ['npc', 'normal', 'うちはね、毎晩、お皿を一枚多く出すの。だれか来たときのために。'], ['npc', 'normal', '……でも、ぼくが生まれてから、だれも来たことないんだ。']];
      },
      sari(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'お皿、けさはわたしが出したの。……来ない夜のほうが多いのは、分かってる。'], ['npc', 'normal', 'でも、出しておくと、今夜はだれか来るかもしれないって、少しだけ思える。']];
        if (f.ate) return [['npc', 'normal', 'ごはん、足りた？ ……今年は少ないの。灰のせいで。'], ['npc', 'normal', 'それでも、あなたの分が残ってて、よかった。']];
        if (f.sariTold) return [['npc', 'normal', '座って。……今夜だけは、遠慮しないで。']];
        if (!f.budiTold) return [['npc', 'normal', '晩ごはんの支度中なの。ごめんなさいね。']];
        f.sariTold = true;
        return [['npc', 'normal', 'ブディ、また旅の人を……あら、本当に旅の人。'], ['npc', 'normal', '……ちょうど、今夜でやめようと話していたの。そのお皿。'], ['npc', 'normal', '去年の噴火の灰で、お米が半分しかとれなかった。二十年、だれも来なかったお皿に、よそう余裕はないって。'], ['npc', 'normal', '……でも、来ちゃったわね。どうぞ、軒下の食卓へ。']];
      },
      nur(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '娘が、お皿を出しておった。……わしは、もう出さんでいいようだね。']];
        if (f.ate) return [['npc', 'normal', '五十年前、わしの夫も、こうして来たんだよ。噴火から逃げてきた、行き場のない旅の人でね。'], ['npc', 'normal', 'あの晩、この家には、よそう皿が一枚も余っていなかった。母は、自分の分を半分にして出した。'], ['npc', 'normal', '……お皿は、客のために出すんじゃない。自分たちも、昔は客だったことを、忘れんために出すんだよ。'], ['insight', '', '二十年あいていた席は、わたしのためではなく、この家の昔の旅人のためにあった。']];
        return [['npc', 'normal', '……娘が、お皿をやめると言うてね。わしは、やめんと言うた。'], ['npc', 'normal', 'どちらも、まちがってはおらん。今年は、お米が少ない。']];
      },
      ash(S) {
        if (S.back) return [['me', '', '（灰をかぶった田の端に、青い苗が少しだけ、植え直されている）']];
        return [['me', '', '（田んぼが、灰色の粉をかぶっている。稲は、半分ほど倒れたままだ）'], ['me', '', '（遠くの山から、細い煙がまだ上がっている）']];
      },
      table(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（朝の食卓に、お皿が五枚。欠けたお皿にだけ、まだ何ものっていない）'], ['me', '', '（……今夜、だれか来るかもしれない）']];
        if (f.ate) return [['me', '', '（食卓の上に、きれいに空になったお皿が一枚）']];
        f.ate = true;
        return [['me', '', '（軒下の食卓に、お皿が五枚。……一枚だけ、ほかより古い。ふちが少し欠けている）'], ['me', '', '（そのお皿に、ご飯と、豆と、焼いた魚が少しずつ、よそわれた）'], ['me', '', '（ブディが、こっちをじっと見ている。ひと口食べると、満足そうにうなずいた）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 36 広場の取り合い（小さい子と大きい子が、日曜の広場をサッカーで取り合う。旅人がキーパーにされる）
  C.push({
    id: 'boca', pace: 'dense', shape: '旅人が子どもの遊びに入る', name: 'アルゼンタ', sub: '色とりどりの港町', time: 'noon', screens: 5, far: 'harbor_morning', map: [-34.6, -58.4],
    hill: '#3a3040', ground: ['#8a7a6a', '#5a4a40', '#9a8a78'], tint: 'rgba(255,220,180,.04)', bscale: 1.0,
    props: [['stool2', 1200, 40], ['bollard', 2500, 60], ['wall_flowers', 3300, 110], ['ship_barrels', 4400, 100]],
    buildings: [['ar_boca', 600], ['ar_boca', 1500, 0.95], ['ar_estancia', 3800, 0.9]],
    npcs: [
      { id: 'tomi', name: 'トミ（小さい子組）', actor: 'alpboy', x: 900, face: 1 },
      { id: 'vale', name: 'バレ（大きい子組）', actor: 'goggles', x: 2700, face: -1 },
      { id: 'dona', name: '二階のドーニャ・ペパ', actor: 'cholita', x: 1650, face: -1 }
    ],
    places: [{ id: 'walk_boca', name: '港への路地', x: 3300, verb: '歩く' }, { id: 'goal', name: '広場のゴール', x: 2100, verb: '守る', when: f => f.tomiTold && f.valeTold }],
    weather: { clear: 7, wind: 2, drizzle: 1 },
    animals: [['dog_spot', 1300], ['cat_orange', 3200], ['crow', 4200]],
    talk: {
      walk_boca(S) {
        if (S.back) return [['me', '', '（同じ路地を、こんどはゆっくり歩く。壁のペンキの色が、走っていたときには見えなかった）']];
        return [['me', '', '（走ったあとの足が、まだ笑っている。……ここの子たちは、毎日この坂を走って帰るのか）']];
      },
      tomi(S) {
        const f = S.f;
        if (S.back && !f.played) return [['npc', 'normal', 'キーパーなしで、ぼろ負けした。……一年、広場は大きい子たちのもの。']];
        if (S.back) return [['npc', 'normal', '広場、まんなかに線を引いたんだ。でも、けっきょく毎週いっしょにやってる。'], ['npc', 'normal', '……キーパーは、もう旅の人じゃなくていいよ。ぼくがやる。']];
        if (f.played) return [['npc', 'normal', '顔、だいじょうぶ？ ボール、まともに当たってたけど。']];
        if (f.tomiTold) return [['npc', 'normal', 'キーパー、頼んだからね！ 手を使っていいのは、キーパーだけだよ！']];
        f.tomiTold = true;
        return [['me', '', '（男の子が、ボールを抱えて、こちらをじろじろ見上げている）'], ['npc', 'normal', '旅の人、背が高いね。……キーパー、できる？'], ['npc', 'normal', 'きょうの試合に勝ったほうが、日曜の広場を使えるの。負けたら、一年、大きい子たちのもの。'], ['npc', 'normal', 'こっちは四人しかいない。キーパーがいないんだ。']];
      },
      vale(S) {
        const f = S.f;
        if (S.back && !f.played) return [['npc', 'normal', 'ことしも勝った。……でも、相手が四人じゃ、勝った気がしないな。']];
        if (S.back) return [['npc', 'normal', 'あの線、ペパばあさんが引いたんだって。……ひいばあちゃんの代から、あの広場は半分ずつだったらしい。'], ['npc', 'normal', '取り合うから、毎年もめるんだよな。']];
        if (f.played) return [['npc', 'normal', '引き分け……！ あの一点、ずるくない？ 顔で止めたんだよ、顔で！']];
        if (f.valeTold) return [['npc', 'normal', 'キーパー、その人？ ……まあ、いいけど。手加減しないよ。']];
        f.valeTold = true;
        return [['npc', 'normal', '小さい子組のキーパー？ ……旅の人が？'], ['npc', 'normal', 'いいよ。こっちは六人。去年も、おととしも、うちが勝った。'], ['npc', 'normal', '……日曜の広場は、町でいちばん平らな場所なんだ。ほかに、ボールを蹴れるところがない。']];
      },
      dona(S) {
        const f = S.f;
        if (S.back && f.played) return [['npc', 'normal', '線を引いてやったよ、広場のまんなかに。白いペンキでね。'], ['npc', 'normal', 'わたしが子どもだったころも、まんなかに線があったのさ。だれかが消して、忘れちまった。'], ['insight', '', '取り合っていた広場には、昔、まんなかに一本の線があっただけだった。']];
        if (S.back) return [['npc', 'normal', 'ことしも大きい子たちの勝ちかい。……毎年同じだと、見てるほうも飽きるね。']];
        if (f.played) return [['npc', 'normal', '見てたよ、二階から。……引き分けだって？ ふふ、それがいちばんさ。']];
        return [['npc', 'normal', '広場の試合かい。毎年、うるさくてかなわないよ。'], ['npc', 'normal', '……わたしが子どものころは、もめなかったんだけどね。どうしてだったかね。'], ['me', '', '（ばあさんの窓辺に、白いペンキの缶が一つ。ふたが、さびついている）']];
      },
      goal(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（ゴールの柱の下に、子どもたちが、わたしの名前を砂で書いていった）']];
        if (f.played) return [['me', '', '（ゴールの柱に、ボールの跡が一つ。……わたしの顔の跡も、どこかにありそうだ）']];
        f.played = true;
        return [['me', '', '（両手を広げて、ゴールの前に立つ。……大きい子たちが、六人で走ってくる）'], ['me', '', '（一本目、右へ跳んだ。ボールは左を抜けていった。0対1）'], ['me', '', '（トミたちが、一点を返す。1対1。……最後の一本が、まっすぐ飛んでくる）'], ['me', '', '（よけようとした顔に、ボールが当たって、外へはねた）'], ['me', '', '（笛が鳴った。……引き分け。鼻が、じんじんする）']];
      }
    }
  });

// ---------------------------------------------------------------- 37 十三番目の鐘（壊れたと思った時計は、亡くなった師匠が弟子に残した最後の宿題だった）
  C.push({
    id: 'bohemia', shape: '師匠の残した宿題', name: 'ボヘミア', sub: '時計塔の町', time: 'noon', screens: 5, far: 'valley', map: [50.1, 14.4],
    hill: '#3a3a2a', ground: ['#8a8070', '#5a5048', '#9a9080'], tint: 'rgba(255,230,190,.04)', bscale: 1.0,
    props: [['ship_bell', 1950, 140], ['stool2', 3100, 40], ['wall_flowers', 4200, 110]],
    buildings: [['uk_tudor', 600, 0.9], ['castle_gate', 1650, 0.8], ['it_townhouse', 2700, 0.9], ['house_small', 3700, 1.3]],
    npcs: [
      { id: 'jiri', name: '時計屋のイジー', actor: 'surveyor', x: 1350, face: 1 },
      { id: 'baker', name: 'パン屋のマルタ', actor: 'baker_girl', x: 2450, face: -1 },
      { id: 'vera', name: 'ヴェラおばあさん', actor: 'kasuri', x: 3950, face: -1 }
    ],
    places: [
      { id: 'tower', name: '時計塔の歯車', x: 1950, verb: '見る' },
      { id: 'tools', name: '師匠の道具箱', x: 3650, verb: '開ける', when: f => f.veraTold }
    ],
    weather: { clear: 6, drizzle: 3, fog: 1 },
    animals: [['crow', 1700], ['cat_white', 2900], ['dog_bulldog', 4400]],
    talk: {
      jiri(S) {
        const f = S.f;
        if (S.back && f.lever) return [['npc', 'normal', 'けさ、正午に十二回だけ鳴った。町じゅうが、少しさびしそうな顔をした。'], ['npc', 'normal', '……師匠の前掛けを着てみた。まだ、ちょっと大きい。']];
        if (S.back) return [['npc', 'normal', 'きょうも十三回。……町の人は、もう笑わなくなった。慣れたらしい。']];
        if (f.lever) return [['npc', 'normal', '……レバーは、まだ引いていません。あしたの正午に引きます。'], ['npc', 'normal', 'あと一回だけ、十三回を聞いておきたいんです。']];
        if (f.noteRead) { f.lever = true;
          return [['me', '', '師匠の道具箱のふたに、紙が。十三番目の槌は、自分で見つけるまで鳴らしておけ、と。'], ['npc', 'normal', '……十三番目の、槌？'], ['me', '', '（イジーは塔へ走っていった。しばらくして、戻ってきた）'], ['npc', 'normal', '……裏の小さなレバー、ありました。壊れてなかったんだ。師匠が、わざと鳴らしてたんだ。']]; }
        if (f.jiriTold) return [['npc', 'normal', '歯車は全部見た。どこも、壊れてない。……なのに、十三回鳴るんだ。']];
        f.jiriTold = true;
        return [['me', '', '（正午の鐘が鳴りはじめた。……十一、十二、十三）'], ['me', '', '（町の人たちが、くすくす笑って空を見上げる。若い男だけが、頭を抱えている）'], ['npc', 'normal', '……聞きましたか。十三回。師匠が死んでから、ずっとです。'], ['npc', 'normal', 'ぼくは弟子です。でも、直せない。来週、町長が新しい時計屋を呼ぶそうです。そうしたら、ぼくはおしまいだ。']];
      },
      tower(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（歯車の音が、ていねいに続いている。十三番目の槌だけが、静かに止まっている）']];
        f.towerSeen = true;
        return [['me', '', '（塔の窓から、大小の歯車が見える。どれも、油でつやつやしている）'], ['me', '', '（鐘を打つ槌が十二本。……その奥に、小さな槌がもう一本。ほかのより、ずっと新しい）']];
      },
      baker(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '十二回になっちゃったのね。……ちょっと、損した気分。'], ['npc', 'normal', 'お昼に一回多く鳴ると、ひとつ多く売れたのよ。']];
        return [['npc', 'normal', '十三番目の鐘？ わたしは好き。お昼が、ちょっとだけ長くなる気がするの。'], ['npc', 'normal', 'イジーは、あれを恥ずかしがってる。師匠のおじいさんは、毎日笑って聞いてたのにね。']];
      },
      vera(S) {
        const f = S.f;
        if (S.back && f.lever) return [['npc', 'normal', 'けさ、十二回だったね。……あの人も、ようやく安心しただろうよ。'], ['insight', '', '壊れていると思った十三番目の鐘は、師匠が弟子に残した、最後の宿題だった。']];
        if (S.back) return [['npc', 'normal', 'まだ十三回だね。……あの子が気づくまで、あの人は鳴らしつづけるのさ。']];
        if (f.veraTold) return [['npc', 'normal', '道具箱は、そこの戸口の横。あの人は、何でもあの箱にしまう人だった。']];
        f.veraTold = true;
        return [['npc', 'normal', 'イジーの話かい。……あの子は、うちの人の最後の弟子でね。'], ['npc', 'normal', '亡くなる前の月、あの人は毎晩、塔にのぼって、何かを足していた。新しい部品をね。'], ['npc', 'normal', '道具箱を見てごらん。わたしには、何が書いてあるのか分からないけど。']];
      },
      tools(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（道具箱は、イジーの店へ運ばれていった。戸口の横に、四角い跡だけが残っている）']];
        if (f.lever && !f.wellDone) { f.wellDone = true;
          return [['me', '', '（ふたの裏の紙をはがすと、その下に、もう一枚。同じ字で）'], ['me', '', '（「よくやった」）'], ['me', '', '（……イジーが見つけたら、渡そう）']]; }
        if (f.lever) return [['me', '', '（ふたの裏は、もう空っぽだ）']];
        if (f.noteRead) return [['me', '', '（紙の字は、ていねいで、少しふるえている）']];
        if (!f.towerSeen) return [['me', '', '（古い道具箱。ふたの裏に、紙が貼ってある。……時計塔の何かのことらしい）']];
        f.noteRead = true;
        return [['me', '', '（ふたの裏の紙。「十三番目の槌は、イジーが自分で見つけるまで鳴らしておくこと。見つけたら、裏のレバーで止めてよい」）'], ['me', '', '（……塔の奥の、新しい小さな槌のことだ。イジーに伝えよう）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 38 片方のコウノトリ（毎年二羽で戻る屋根に、一羽だけ帰ってきた）
  C.push({
    id: 'belarus', shape: '渡り鳥の帰りを待つ', name: 'ベラルシア', sub: 'コウノトリの沼', time: 'dusk', screens: 5, far: 'marsh', timeBack: 'morning', map: [52.1, 27],
    hill: '#2a3424', ground: ['#5a6a40', '#3a4430', '#6a7050'], tint: 'rgba(255,180,120,.05)', bscale: 1.0,
    props: [['reeds', 1300, 120], ['reeds2', 2500, 130], ['stork_tangled', 2860, 80, f => !f.freed], ['reeds', 3200, 120], ['haystack', 4300, 110],
      ['stork_nest1', 790, 130, (f, back) => !(back && f.freed), 205], ['stork_nest2', 790, 130, (f, back) => back && f.freed, 205]],
    buildings: [['thatched_farm', 700, 0.95], ['house_small', 4000, 1.3]],
    npcs: [
      { id: 'misha', name: 'ミーシャ', actor: 'scout', x: 1050, face: 1 },
      { id: 'hanna', name: 'ハンナばあちゃん', actor: 'ru_granny', x: 600, face: 1, when: (f, back) => !f.hannaOut },
      { id: 'hanna2', name: 'ハンナばあちゃん', actor: 'ru_granny', x: 2700, face: -1, when: (f, back) => f.hannaOut && !back },
      { id: 'hanna3', name: 'ハンナばあちゃん', actor: 'ru_granny', x: 400, face: 1, when: (f, back) => back && f.freed }
    ],
    places: [
      { id: 'roof', name: '屋根の車輪の巣', x: 750, verb: '見上げる' },
      { id: 'reedbird', name: '葦の中の白い鳥', x: 2900, verb: '見る' }
    ],
    weather: { clear: 5, drizzle: 3, fog: 2 },
    animals: [['duck', 1600], ['crow', 3600], ['cow', 4500, { mode: 'stay', face: -1 }], ['stork_fly', 1500, { mode: 'fly', when: f => f.freed, back: 'not' }], ['stork', 3700, { mode: 'stay', face: -1, back: 'only' }]],
    talk: {
      misha(S) {
        const f = S.f;
        if (S.back && f.freed) return [['npc', 'normal', '見た？ 屋根に二羽！ くちばしを鳴らして、かちかちかちって、ずっと話してる。']];
        if (S.back) return [['npc', 'normal', '屋根は、きょうも一羽だけ。……ばあちゃん、外に出てこない。']];
        if (f.freed) return [['npc', 'normal', 'ばあちゃんが、沼に入ったの？ ……長靴、三年ぶりにはいたんだって。']];
        return [['npc', 'normal', 'ハンナばあちゃんの屋根のコウノトリ、毎年四月十日に、二羽で帰ってくるの。'], ['npc', 'normal', 'ことしは、一羽だけ。もう五日たった。'], ['npc', 'normal', 'ばあちゃん、それから窓を閉めて、外に出てこなくなっちゃった。……あっちの一羽は、どこかで死んじゃったんだって。']];
      },
      hanna(S) {
        const f = S.f;
        if (f.reedSeen) { f.hannaOut = true;
          return [['me', '', '沼の東の葦の中に、白い鳥がいました。片足に、何かがからまって、飛べないみたいです。'], ['npc', 'normal', '……白い鳥？ 片足？'], ['npc', 'normal', 'はさみと、長靴を。……ミーシャ、灯りを持っておいで。']]; }
        return [['me', '', '（閉じた窓のむこうで、おばあさんが、屋根のほうを見上げている）'], ['npc', 'normal', '……旅の人かい。コウノトリを見に来たなら、ことしは一羽だよ。'], ['npc', 'normal', '六十年、この屋根に二羽で来た。親から子へ、子から孫へ。……とうとう、片方がいなくなった。']];
      },
      roof(S) {
        const f = S.f;
        if (S.back && f.freed) return [['me', '', '（屋根の上の、古い車輪の巣に、白い鳥が二羽。かちかちと、くちばしを鳴らしあっている）']];
        if (S.back) return [['me', '', '（屋根の巣に、一羽。沼のほうを、じっと見ている）']];
        return [['me', '', '（屋根のてっぺんに、古い荷車の車輪。その上に、枝で編んだ大きな巣）'], ['me', '', '（白い鳥が一羽、巣のふちに立って、東の沼のほうばかり見ている）']];
      },
      reedbird(S) {
        const f = S.f;
        if (S.back && f.freed) return [['me', '', '（葦の中に、切れた網の糸が、ひとかたまり落ちている）']];
        if (f.freed) return [['me', '', '（葦のあいだに、切った糸が落ちている。白い鳥は、もういない）']];
        if (f.hannaOut) return [['me', '', '（白い鳥は、さっきと同じ場所で、片足で立っている）']];
        f.reedSeen = true;
        return [['me', '', '（葦のあいだに、白くて大きな鳥が立っている。片足で）'], ['me', '', '（もう片方の足に、古い網の糸が、ぐるぐるに巻きついている。羽ばたこうとして、やめた）'], ['me', '', '（近づくと、首をのばして、くちばしをかちかちと鳴らした。……追いはらわれた）']];
      },
      hanna2(S) {
        const f = S.f;
        if (f.freed) return [['npc', 'normal', '……飛んでいったね。屋根のほうへ。'], ['npc', 'normal', '片方が見えないと、片方は待つ場所から動けない。……鳥も、人も、同じだね。']];
        f.freed = true;
        return [['me', '', '（ハンナばあちゃんが、長靴で葦の中へ入っていく。鳥は、くちばしを鳴らさない）'], ['npc', 'normal', '……そうかい、そうかい。網にかかって、五日も。'], ['me', '', '（ぱちん、ぱちん。はさみが、糸を切る）'], ['me', '', '（白い鳥が、大きく羽をひろげて、夕焼けの中を、屋根のほうへ飛んでいった）']];
      },
      hanna3(S) {
        return [['npc', 'normal', 'けさ、窓を開けたよ。五日ぶりに、全部。'], ['npc', 'normal', '……あの子らは、来年も二羽で来るだろう。わしも、それまでは、窓を開けておくことにする。'], ['insight', '', '片方を待って動けなかった屋根の一羽は、沼で、もう片方を待たせていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 39 年越しの最初の客（新年の真夜中、最初に戸をくぐる「縁起の客」を頼まれる）
  C.push({
    id: 'scotia', shape: '旅人が縁起の役を頼まれる', name: 'スコッティア', sub: '年越しの村', time: 'night', screens: 5, far: 'misty_pines_dawn', timeBack: 'morning', map: [57.2, -4.4],
    hill: '#1a2420', ground: ['#4a5a44', '#2e3a2e', '#5a6a54'], tint: 'rgba(80,100,140,.08)', bscale: 1.0,
    props: [['pine_snow', 350, 300], ['stone_lantern', 1300, 160], ['tree_snow', 2500, 280], ['rock_moss', 3400, 80], ['pine_snow', 4500, 320]],
    buildings: [['uk_terrace', 700, 0.9], ['bakery', 1800, 0.9], ['uk_tudor', 3000, 0.9], ['house_small', 4000, 1.3]],
    npcs: [
      { id: 'robbie', name: 'ロビー', actor: 'greenboy', x: 1000, face: 1 },
      { id: 'moira', name: 'パン屋のモイラ', actor: 'farmgirl', x: 2050, face: -1 },
      { id: 'angus', name: 'アンガスじいさん', actor: 'oldsmith', x: 3750, face: -1, when: (f, back) => !back || !f.footed },
      { id: 'angus2', name: 'アンガスじいさん', actor: 'oldsmith', x: 1500, face: 1, when: (f, back) => back && f.footed }
    ],
    places: [
      { id: 'coal', name: '石炭の山', x: 2700, verb: '拾う' },
      { id: 'door', name: 'アンガスじいさんの戸', x: 3950, verb: 'たたく', when: f => f.bread && f.coal }
    ],
    weather: { snow: 5, clear: 3, fog: 2 },
    animals: [['dog_bulldog', 1300], ['sheep', 4500]],
    talk: {
      robbie(S) {
        const f = S.f;
        if (S.back && f.footed) return [['npc', 'normal', 'アンガスじいさん、けさから村じゅうの戸をたたいて回ってるよ。石炭を配って。'], ['npc', 'normal', '……背が高くて、黒い髪じゃないのに。いいのかな。']];
        if (S.back) return [['npc', 'normal', 'アンガスじいさんの戸、ことしも開かなかった。']];
        if (f.footed) return [['npc', 'normal', '戸、開いた？ ……開いたんだ！']];
        if (f.robbieTold) return [['npc', 'normal', 'パンと、塩と、石炭。三つそろえて、真夜中すぎに戸をたたくんだよ。']];
        f.robbieTold = true;
        return [['me', '', '（真夜中の鐘が鳴り終わるころ、雪の中で男の子が、こちらをじっと見ている）'], ['npc', 'normal', '旅の人！ ……村の人じゃないよね？ よかった！'], ['npc', 'normal', '新年の最初の客は、知らない人がいいの。その人が、その家の一年の運を連れてくるんだ。'], ['npc', 'normal', '東のアンガスじいさんの家、もう五年、だれも最初の客が来てない。じいさん、戸を開けないから。']];
      },
      moira(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あの人、パンのお代を払いに来たのよ。五年分だって、多すぎるくらい置いていった。']];
        if (f.footed) return [['npc', 'normal', '開いたの？ あの戸が？ ……ちょっと、パンをもう一つ焼いてくる。']];
        if (f.bread) return [['npc', 'normal', '石炭は、鍛冶場の裏よ。手が黒くなるけど、それも縁起のうち。']];
        if (!f.robbieTold) return [['npc', 'normal', '新年おめでとう、旅の人。……真夜中に店を開けてるのは、うちくらいよ。']];
        f.bread = true;
        return [['npc', 'normal', 'アンガスさんの最初の客に？ ……まあ。じゃあ、これを。'], ['me', '', '（丸いパンを一つ、手渡された。まだあたたかい）'], ['npc', 'normal', '塩も、中に入れておいたわ。……あの人はね、四十年、この村の最初の客だったの。'], ['npc', 'normal', '背が高くて、髪が黒くて。毎年、村じゅうの戸を回ってた。……でも、あの人の家には、だれも来なかった。']];
      },
      coal(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（石炭の山が、少し低くなっている。雪の上に、黒い粉がこぼれている）']];
        if (f.coal) return [['me', '', '（ポケットの石炭が、まだほんのりあたたかい）']];
        f.coal = true;
        return [['me', '', '（鍛冶場の裏の石炭の山から、小さなかたまりを一つ拾う）'], ['me', '', '（手が真っ黒になった。……縁起の客というのは、手が汚れるものらしい）']];
      },
      door(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（戸口の雪に、新年最初の足あと。……わたしのものと、もうひとつ）']];
        if (f.footed) return [['me', '', '（戸のすきまから、暖炉の火の色がもれている）']];
        f.footed = true;
        return [['me', '', '（とん、とん、とん）'], ['me', '', '（……しばらくして、重い戸が、細く開いた）'], ['npc', 'normal', '……だれだ。この家には、最初の客など、もう来ん。'], ['me', '', '（パンと、石炭を差しだした）'], ['me', '', '（白い眉が、ゆっくり上がった。……戸が、大きく開いた）']];
      },
      angus(S) {
        const f = S.f;
        if (f.footed) return [['npc', 'normal', '……四十年、わしは人の家の最初の客だった。'], ['npc', 'normal', 'わしの家の戸をたたく者は、おらなんだ。最初の客が来ない家だと、思われていたらしい。'], ['npc', 'normal', '五年前、妻が死んで、戸を開けるのをやめた。……開けても、だれも来んと思っておった。'], ['npc', 'normal', '入れ。火にあたっていけ。……ことしの運は、あんたが連れてきた。']];
        return [['me', '', '（窓のむこうで、白い髪の大きな老人が、暖炉の火を見つめている）']];
      },
      angus2(S) {
        return [['npc', 'normal', 'けさは、わしが回っておる。村じゅうの戸を。……五年ぶりだ。'], ['npc', 'normal', '髪は、もう白いがな。それでも、戸を開けてくれる家がある。'], ['insight', '', '四十年、人の家に運を運んだ人の戸を、最後にたたいたのは、通りすがりの旅人だった。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 40 夜明けの石の顔（目の弱った番人と、一年に一度だけ光が届く瞬間を待つ）
  C.push({
    id: 'egypta', shape: 'いっしょに夜明けを待つ', name: 'エジプタ', sub: '砂の神殿', time: 'night', screens: 5, far: 'desert', timeBack: 'morning', map: [25.7, 32.6],
    hill: '#3a2a1e', ground: ['#c0a070', '#8a6a48', '#d0b080'], tint: 'rgba(80,70,140,.08)', bscale: 1.0,
    props: [['palm', 300, 300], ['obelisk', 1400, 260], ['stone_tablet', 2300, 110], ['desert_temple', 3300, 300], ['palm', 4500, 300]],
    buildings: [['adobe', 700, 0.9]],
    npcs: [
      { id: 'sara', name: 'サラ', actor: 'tribekid', x: 950, face: 1 },
      { id: 'hassan', name: '番人のハッサン', actor: 'na_elder', x: 3000, face: -1 }
    ],
    places: [
      { id: 'face', name: '神殿の奥の石の顔', x: 3500, verb: '見る' },
      { id: 'wait', name: 'ハッサンのとなり', x: 2850, verb: '座る', when: f => f.hassanAsk }
    ],
    weather: { clear: 8, wind: 2 },
    animals: [['camel', 600, { mode: 'stay' }], ['dog_brown', 1700], ['owl', 2200, { mode: 'stay', back: 'not' }]],
    talk: {
      sara(S) {
        const f = S.f;
        if (S.back && f.dawn) return [['npc', 'normal', 'おじいちゃん、けさは「来年も見る」って言ったの。……「見る」って。'], ['npc', 'normal', 'わたし、来年はとなりに座る。目じゃなくて、ほっぺたで覚えるんだ。']];
        if (S.back) return [['npc', 'normal', 'おじいちゃん、ひとりで朝を待ったんだって。……光が来たか、わからなかったって。']];
        if (f.dawn) return [['npc', 'normal', 'おじいちゃんの横で、わたしも朝を待つ。……光が来たら、ほっぺたで、教えてあげるの。']];
        if (f.saraTold) return [['npc', 'normal', 'おじいちゃんは、神殿のまんなかにいるよ。']];
        f.saraTold = true;
        return [['me', '', '（夜の砂の上で、女の子が毛布を二枚かかえて、こちらを見ている）'], ['npc', 'normal', '旅の人、今夜は、神殿でいちばん大事な夜なの。一年に一度、朝日が奥の石の顔にとどくの。'], ['npc', 'normal', 'おじいちゃんは五十年、毎年それを見てきた。……でも、ことしは目がよく見えないの。'], ['npc', 'normal', '光が来たのが分からなかったら、もう番人はやめるって。神殿の鍵を、町へ返すって言ってるの。'], ['npc', 'normal', 'わたしは、子どもは夜ふかしだめって、帰されちゃった。……これ、おじいちゃんに。']];
      },
      face(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（朝の光が、石の顔から、ゆっくり離れていく。……また一年後）']];
        if (f.dawn) return [['me', '', '（石の顔は、また影の中。……ほんの数分だけの光だった）']];
        return [['me', '', '（神殿のいちばん奥。暗がりに、大きな石の顔が三つ並んでいる）'], ['me', '', '（入口から、まっすぐ一本、光の通り道があいている）']];
      },
      hassan(S) {
        const f = S.f;
        if (S.back && f.dawn) return [['npc', 'normal', '来年も、見るよ。この頬でな。……鍵は、まだ返さん。'], ['npc', 'normal', 'サラが、となりに座ると言うとる。']];
        if (S.back) return [['npc', 'normal', '……来たのかどうか、わからなんだ。五十年で、はじめてだ。'], ['npc', 'normal', '鍵は、きょう町へ返しに行く。']];
        if (f.dawn) return [['npc', 'normal', '……あたたかかったろう。'], ['npc', 'normal', '五十年、わしはここに座っておった。光は、石の顔にとどく少し前に、わしの右の頬にとどく。'], ['npc', 'normal', 'ことしは目が見えんでも、頬は覚えておった。……あんたに見てもらう必要は、なかったのかもしれん。'], ['npc', 'normal', 'だが、となりに人がおると、夜は短いな。']];
        f.hassanAsk = true;
        return [['npc', 'normal', f.saraTold ? '旅の人か。……サラの毛布だな。ありがとう。' : '旅の人か。こんな夜ふけに、神殿へ。'], ['npc', 'normal', '夜明けまで、ここに座っておる。朝日が、奥の石の顔にとどく、そのときまで。'], ['npc', 'normal', '……目がな、もう光と影しかわからん。とどいた瞬間を、わしのかわりに見てくれんか。']];
      },
      wait(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（ハッサンの座っていた砂に、小さな手のあとが、ふたつ並んでいる）']];
        if (f.dawn) return [['me', '', '（ハッサンのとなりの砂は、まだ少しあたたかい）']];
        f.dawn = true;
        return [['me', '', '（ハッサンのとなりに座って、毛布をかぶる。砂漠の夜は、思ったより寒い）'], ['me', '', '（ハッサンは、五十年分の夜明けの話をしてくれた。砂嵐の年、月食の年、サラが生まれた年）'], ['me', '', '（東の空が白くなる。光が、神殿の入口から、まっすぐに入ってくる）'], ['me', '', '（……あ、と言うより先に、ハッサンが、右の頬に手を当てた）'], ['me', '', '（光が、奥の石の顔にとどいた。三つの顔が、金色になった）'], ['insight', '', 'わたしが見るより先に、夜明けは、五十年座りつづけた人の頬にとどいていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 41 子守歌の最後の一節（西の母が忘れた歌を、東の羊飼いから覚えて帰り道に運ぶ）
  C.push({
    id: 'eire', pace: 'dense', shape: '歌を覚えて運ぶ', name: 'エールランダ', sub: '石垣の丘', time: 'dusk', screens: 5, far: 'mountains', timeBack: 'night', map: [53.3, -8.5],
    hill: '#2a3a2a', ground: ['#5a7a44', '#3a4e30', '#6a8050'], tint: 'rgba(255,170,130,.05)', bscale: 1.0,
    props: [['rock_moss', 300, 80], ['stone_chapel', 1400, 220], ['rock2', 2400, 90], ['rune_stone', 3300, 120], ['rock_moss', 4400, 90]],
    buildings: [['thatched_farm', 600, 0.9], ['inn', 2000, 0.9], ['sheep_pen', 3900, 0.9]],
    npcs: [
      { id: 'siobhan', name: 'シボーン', actor: 'mother', x: 850, face: 1 },
      { id: 'fiddler', name: '酒場のフィドル弾き', actor: 'minstrel', x: 2250, face: -1 },
      { id: 'padraig', name: '羊飼いのパドリグ', actor: 'hermit', x: 3650, face: -1 }
    ],
    places: [{ id: 'wind', name: '丘の上の風', x: 3200, verb: '聞く' }],
    weather: { wind: 4, drizzle: 4, clear: 2 },
    animals: [['sheep', 3800], ['sheep', 3950], ['sheep', 4100], ['dog_spot', 3500], ['crow', 1600]],
    talk: {
      siobhan(S) {
        const f = S.f;
        if (S.back && f.learned) { f.sung = true;
          return [['me', '', '（窓辺で、シボーンが泣く赤ん坊をゆすっている。……もう、三晩目だそうだ）'], ['me', '', '覚えてきました。最後の一節。……上手じゃないけど。'], ['me', '', '（小さな声で、ハミングする。丘の上で、羊飼いが歌っていたとおりに）'], ['npc', 'normal', '……それ。それよ。母さんの声と、同じところで下がる。'], ['me', '', '（赤ん坊が、ふっと泣きやんで、指をくわえた。……眠った）'], ['insight', '', '行きに覚えた歌は、帰り道になって、はじめて届け先に着いた。']];
        }
        if (S.back) return [['npc', 'normal', '……旅の人。この子、今夜も眠らないの。最後の一節さえ、思い出せたら。']];
        if (f.sioTold) return [['npc', 'normal', '歌の終わりで、声が一つ下がるの。……そこまでは覚えてるのに。']];
        f.sioTold = true;
        return [['me', '', '（赤ん坊を抱いた女の人が、戸口で同じ節を、何度もくり返し口ずさんでいる。途中で止まって、また最初から）'], ['npc', 'normal', '……ごめんなさい、うるさいでしょう。この子、母さんの子守歌じゃないと眠らないの。'], ['npc', 'normal', '母さんは去年の冬に亡くなって。……最後の一節だけ、どうしても思い出せない。'], ['npc', 'normal', 'この子、三晩ほとんど眠ってないの。わたしも。']];
      },
      fiddler(S) {
        const f = S.f;
        if (S.back && f.sung) return [['npc', 'normal', 'シボーンの家から、ゆうべ、あの歌の終わりが聞こえたよ。……あんたの声だったのか。音程が、ちょっと旅してたな。']];
        if (S.back) return [['npc', 'normal', '帰りかい。……この丘の歌は、来た道を戻ると、ちがう歌に聞こえるもんさ。']];
        if (f.fiddleTold) return [['npc', 'normal', '東の丘の、パドリグじいさんだ。羊に聞かせて、四十年。']];
        f.fiddleTold = true;
        return [['npc', 'normal', 'シボーンの母さんの子守歌？ ……ああ、あれはこの谷の古い歌だ。'], ['npc', 'normal', '始めは弾けるが、終わりは、おれも知らん。終わりは、家ごとにちがうんだ。'], ['npc', 'normal', '……東の丘の羊飼い、パドリグじいさんなら。あの人は、シボーンの母さんの兄さんだからな。']];
      },
      wind(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（丘の上の風が、今夜は静かだ。羊の鈴だけが、遠くで鳴っている）']];
        f.windHeard = true;
        return [['me', '', '（丘の上で、風にのって、低い歌声が流れてくる）'], ['me', '', '（……シボーンが口ずさんでいた節だ。そして、その先がある。声が、一つ下がる）']];
      },
      padraig(S) {
        const f = S.f;
        if (S.back && f.sung) return [['npc', 'normal', 'シボーンの子が眠ったと、フィドル弾きが知らせに来た。'], ['npc', 'normal', '……妹の歌が、妹の孫を眠らせたか。わしは、羊にしか歌ったことがなかったが。']];
        if (S.back) return [['npc', 'normal', '……羊は、ことしもこの歌で眠る。']];
        if (f.learned) return [['npc', 'normal', '……まだ、ここにおるのか。早う行け。'], ['npc', 'normal', '妹に、よろしくとは言わん。……あの子の娘に、言ってくれ。']];
        if (!f.windHeard) return [['npc', 'normal', '……羊を見に来たのかね。今は、寝かしつけの時間だ。']];
        f.learned = true;
        return [['me', '', 'さっきの歌の、最後の一節を教えてください。西の村の、シボーンさんの子が眠れなくて。'], ['npc', 'normal', '……シボーン？ わしの妹の娘か。'], ['npc', 'normal', '妹とは、四十年前にけんかしたきりでな。……あの歌は、ふたりで母から習ったんだ。'], ['me', '', '（パドリグじいさんが、ゆっくり、最後の一節を三度歌ってくれた。三度目に、いっしょに歌う）'], ['npc', 'normal', '歌は、歩くと忘れる。……忘れんうちに、帰り道で歌ってやってくれ。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 42 コーヒーの木の名前（子どもが生まれた家の木に、最初に通った旅人が名前をつける）
  C.push({
    id: 'ethiopa', shape: '旅人が名前をつける', name: 'エチオピナ', sub: 'コーヒーの高地', time: 'morning', screens: 5, far: 'rainforest_noon', map: [9, 38.7],
    hill: '#24382a', ground: ['#6a6a40', '#4a4030', '#7a7050'], tint: 'rgba(255,220,170,.04)', bscale: 1.0,
    props: [['bush', 500, 100], ['tea_table', 1250, 70], ['bush_berry', 2300, 100], ['tree_green', 3300, 280], ['bush', 4300, 110]],
    buildings: [['thatched_farm', 900, 0.9], ['house_small', 2700, 1.3], ['thatched_farm', 4000, 0.85]],
    npcs: [
      { id: 'abebe', name: 'アベベ（父親）', actor: 'drummer', x: 650, face: 1 },
      { id: 'tigist', name: 'ティギスト（コーヒーをいれる母）', actor: 'wa_woman', x: 1450, face: -1 },
      { id: 'hana_mw', name: '産婆のハナ', actor: 'doctor', x: 2950, face: -1 },
      { id: 'elder_e', name: '村の物知りアト・ケベデ', actor: 'sage', x: 3800, face: -1 }
    ],
    places: [{ id: 'sapling', name: '植えたばかりのコーヒーの苗', x: 1050, verb: '名づける', when: f => f.namesHeard >= 2 }],
    weather: { clear: 5, drizzle: 3, fog: 2 },
    animals: [['rooster', 700], ['hen', 820], ['donkey', 2200, { mode: 'stay' }], ['dog_brown', 3500]],
    talk: {
      abebe(S) {
        const f = S.f;
        if (S.back && f.named) return [['npc', 'normal', '苗の札、見たかい。……あんたの字は読めないけど、ハナが読んでくれた。'], ['npc', 'normal', '娘の名前も、同じにした。木と娘が、同じ年をとっていく。']];
        if (S.back) return [['npc', 'normal', '苗には、まだ名前がない。……つぎの旅人を、待つことにするよ。']];
        if (f.named) return [['npc', 'normal', 'いい名前だ。……どういう意味かは、ゆっくり考えることにするよ。']];
        if (f.abebeTold) return [['npc', 'normal', '名前は、考えてくれた？ ……急がなくていい。日が沈むまでに、なら。']];
        f.abebeTold = true; f.namesHeard = f.namesHeard || 0;
        return [['me', '', '（若い男が、植えたばかりの苗の前で、こちらに大きく手をふっている）'], ['npc', 'normal', '来た！ 旅の人だ！ ……ゆうべ、娘が生まれたんだ。'], ['npc', 'normal', 'この村では、子どもが生まれたらコーヒーの木を植える。その木の名前は、最初に通った旅の人がつけるんだ。'], ['npc', 'normal', '……日が沈むまでに頼むよ。旅の人が名づけない木は、実をつけないって言われてるんだ。']];
      },
      tigist(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'コーヒー、三杯目まで飲んでいって。三杯目が、祝福の杯なの。']];
        if (f.tigTold) return [['npc', 'normal', '名前は、村の人に聞いて回るといいわ。この村の名前は、みんな意味があるから。']];
        f.tigTold = true; f.namesHeard = (f.namesHeard || 0) + 1;
        return [['npc', 'normal', '名前？ ……わたしの名前は、ティギスト。「がまん」っていう意味よ。'], ['npc', 'normal', '母が、わたしを生むとき、三日かかったの。……そういうことを、名前にするの。']];
      },
      hana_mw(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あの子は、よく飲んで、よく眠るよ。木のほうも、葉が一枚ふえた。']];
        if (f.hanaTold) return [['npc', 'normal', 'この村で取り上げた子は、三百人をこえたわ。木も三百本。……丘じゅう、わたしの孫みたいなものね。']];
        f.hanaTold = true; f.namesHeard = (f.namesHeard || 0) + 1;
        return [['npc', 'normal', 'わたしはハナ。「贈り物」っていう意味。……産婆の名前としては、悪くないでしょう。'], ['npc', 'normal', 'ゆうべの子は、夜明けに生まれたの。泣き声で、鳥が起きたわ。']];
      },
      elder_e(S) {
        const f = S.f;
        if (S.back && f.named) return [['npc', 'normal', '旅人の名前は、意味がわからんほうが、いい木になる。……五十年、そう見てきた。']];
        if (S.back) return [['npc', 'normal', '旅人が名づけなかった木も、ちゃんと実はなる。……言い伝えは、言い伝えだ。']];
        if (f.elderTold) return [['npc', 'normal', '名前は、口に出して三回呼んでみるといい。三回目で、木のほうがうなずく。']];
        f.namesHeard = (f.namesHeard || 0) + 1; f.elderTold = true;
        return [['npc', 'normal', 'わしは、ケベデ。「豊か」という意味だが、見てのとおり、豊かなのはひげだけだ。'], ['npc', 'normal', '旅人のつける名前は、たいてい、その人が歩いてきた道の言葉だ。……あんたの道には、どんな言葉があった？']];
      },
      sapling(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（苗のまわりに、だれかが小石を丸く並べていった。札の名前が、ちゃんと読める）']];
        if (f.named) return [['me', '', '（苗の札に、わたしの書いた名前。風に、小さくゆれている）']];
        f.named = true;
        return [['me', '', '（苗の前に、しゃがむ。……歩いてきた道の言葉）'], ['me', '', '（花野の村、棚田、灯台、霧、白い坂、鈴の子羊……）'], ['me', '', '（夜明けに生まれて、泣き声で鳥が起きた子）'], ['me', '', '（札に、「ヨアケ」と書いた。わたしの国の言葉で、夜明け）'], ['insight', '', 'わたしが名づけた木は、わたしが帰り道を通るまで、ここで一緒に年をとって待っている。']];
      }
    }
  });

// ---------------------------------------------------------------- 43 いたずらのイッカク（子どものうそを見に行ったら、本当に来ていた）
  C.push({
    id: 'kalaal', pace: 'dense', shape: 'いたずらが本当になる', name: 'グリーンラナ', sub: '流氷の入り江', time: 'noon', screens: 5, far: 'drift_ice_morning', timeBack: 'morning', map: [64.2, -51.7],
    hill: '#3a4450', ground: ['#c8d0d4', '#9aa4aa', '#dce2e6'], tint: 'rgba(200,220,240,.06)', bscale: 1.0,
    props: [['igloo_shell', 400, 120], ['ship_boat', 1600, 70], ['rock', 2600, 60], ['pine_snow', 4400, 260],
      ['crack_empty', 3700, 300, f => !f.sawIt, -215], ['crack_narwhal', 3700, 300, (f, back) => f.sawIt && !back, -215], ['crack_bubbles', 3700, 300, (f, back) => f.sawIt && back, -215]],
    buildings: [['nordic_red', 800, 0.85], ['nordic_red', 2000, 0.8]],
    npcs: [
      { id: 'naja', name: 'ナヤ', actor: 'eskimo', x: 1100, face: 1 },
      { id: 'pita', name: 'ピタ', actor: 'parka', x: 1400, face: -1 },
      { id: 'tuku', name: 'トゥク老人', actor: 'bearhunter', x: 2350, face: -1 }
    ],
    places: [{ id: 'walk_kalaal', name: '氷の上の道', x: 3000, verb: '歩く' }, { id: 'crack', name: '東の氷の割れ目', x: 3800, verb: 'のぞく' }],
    weather: { clear: 5, wind: 3, snow: 2 },
    animals: [['dog_husky', 600], ['dog_samoyed', 1800], ['crow', 3000]],
    talk: {
      walk_kalaal(S) {
        if (S.back) return [['me', '', '（帰りの氷の道に、自分の足あとが残っている。行きより、ためらいの少ない足あとだ）']];
        return [['me', '', '（氷の上は、一歩ずつ、足の裏で確かめながら進む。……ここの人は、歩いた音で氷の厚さを読むという）']];
      },
      naja(S) {
        const f = S.f;
        if (S.back && f.sawIt) return [['npc', 'normal', '……ほんとに、来てたの？ うそでしょ。'], ['npc', 'normal', 'え、トゥクじいちゃんも見たの？ ……じゃあ、ほんとなんだ。'], ['npc', 'normal', 'ずるい。うそついたの、わたしたちなのに。']];
        if (S.back) return [['npc', 'normal', '旅の人、ほんとに東まで行ったの？ あはは、イッカクなんて、いなかったでしょ。']];
        if (f.crackSeen) return [['npc', 'normal', 'え、見えなかった？ あはは！ ……ひっかかった！']];
        if (f.najaTold) return [['npc', 'normal', '早く早く！ 東の割れ目！ 角が、すぐ引っこんじゃうから！']];
        f.najaTold = true;
        return [['me', '', '（毛皮の服の女の子が、息を切らして走ってきた）'], ['npc', 'normal', '旅の人！ 東の氷の割れ目に、イッカクがいる！ 長い角が、氷から出てるの！'], ['npc', 'normal', '……ほんとだよ。ほんとにほんと。早く行かないと、もぐっちゃう！']];
      },
      pita(S) {
        const f = S.f;
        if (S.back && f.sawIt) return [['npc', 'normal', 'つぎの旅の人には、何てうそつこう……。ほんとのことしか、思いつかなくなっちゃった。']];
        if (S.back) return [['npc', 'normal', 'ナヤのうそ、旅の人はみんなひっかかるんだ。これで十一人目！']];
        if (f.crackSeen) return [['npc', 'normal', 'ごめんね。……ナヤのいたずら。旅の人が来るたび、やるの。']];
        return [['npc', 'normal', '……（男の子が、口をおさえて、笑いをこらえている）']];
      },
      tuku(S) {
        const f = S.f;
        if (S.back && f.sawIt) return [['npc', 'normal', '……見たよ。けさ、割れ目で。二頭だ。角を、空に向けてな。'], ['npc', 'normal', '荷造りしたものは、ほどいた。……海は、まだ死んでおらんかった。'], ['insight', '', 'うそだと分かっていても見に行ったから、十年ぶりの本当に、最初に会えた。']];
        if (S.back) return [['npc', 'normal', 'あさって、町へ移る。荷物は、ほとんどまとめた。']];
        if (f.sawIt) return [['npc', 'normal', '……いたのか？ 本当に？'], ['npc', 'normal', '旅の人まで、子どもらのまねをするようになったか。……いや、その目は、うそじゃないな。'], ['npc', 'normal', 'あしたの朝、自分の目で見に行く。……十年ぶりにな。']];
        if (f.crackSeen) return [['npc', 'normal', 'いなかったろう。……あの子らのいつものいたずらだ。']];
        return [['npc', 'normal', 'イッカク？ ふふ、ナヤにやられたな。'], ['npc', 'normal', 'この入り江に、イッカクはもう十年来ておらん。氷がうすくなって、海が変わった。'], ['npc', 'normal', 'わしも、あさって町へ移る。猟師が、獲るものもない海にしがみついても、しかたない。']];
      },
      crack(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（朝の割れ目は、静かだ。……でも、水の上に、小さな泡が残っている）']];
        if (f.sawIt) return [['me', '', '（割れ目の水面は、静かだ。……さっきの角は、夢じゃない）']];
        if (!f.crackSeen) { f.crackSeen = true;
          return [['me', '', '（東の氷の割れ目。黒い水が、ゆっくり揺れている）'], ['me', '', '（しばらく待つ。……何も出てこない）'], ['me', '', '（……ひっかかったらしい）']]; }
        f.sawIt = true;
        return [['me', '', '（もう一度、割れ目をのぞく。……水が、ふくらんだ）'], ['me', '', '（ぷしゅっと、白い息が上がる。その横に、ねじれた長い角が一本、空を向いた）'], ['me', '', '（すぐ横に、もう一本。……二頭いる）'], ['me', '', '（角は、ゆっくり水にもどっていった）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 44 昼に歩くな（暑さで足が止まった旅人を、牧場の犬が見つける）
  C.push({
    id: 'ozlana', shape: '旅人が助けられる', name: 'オーストラナ', sub: '赤い大地の牧場', time: 'noon', screens: 5, far: 'red_rocks_noon', timeBack: 'dusk', map: [-23.7, 133.9],
    hill: '#5a2a1a', ground: ['#c0704a', '#8a4a30', '#d08a5a'], tint: 'rgba(255,150,80,.08)', bscale: 1.0,
    props: [['tree_dead', 400, 260], ['rock', 2000, 70], ['tree_dead', 3100, 240], ['stone_well', 3900, 100], ['barn_open', 4400, 200]],
    buildings: [['ar_estancia', 800, 0.85]],
    npcs: [
      { id: 'jess', name: 'ジェス', actor: 'flagkid', x: 1050, face: 1 },
      { id: 'doug', name: '木陰のダグ', actor: 'cowboy', x: 1900, face: 1 },
      { id: 'betty', name: 'ベティばあさん', actor: 'herbgranny', x: 4100, face: -1 }
    ],
    places: [{ id: 'heat', name: '赤い道のまんなか', x: 2600, verb: '休む' }],
    weather: { clear: 9, wind: 1 },
    animals: [['dog_brown', 3700, { mode: 'stay', back: 'not', face: -1 }], ['dog_brown', 1300, { back: 'only' }], ['cow', 4600, { mode: 'stay' }], ['crow', 2200]],
    talk: {
      jess(S) {
        const f = S.f;
        if (S.back && f.rescued) return [['npc', 'normal', 'やっぱり、レッドに見つけてもらったんだ。……顔、まだ赤いよ。'], ['npc', 'normal', '帰りは夕方に歩いてきたんだね。それが正解。']];
        if (S.back) return [['npc', 'normal', '夕方の柵は、もう卵が焼けないの。……つまんない。']];
        if (f.jessTold) return [['npc', 'normal', '水、ちゃんと持ってる？ 昼の道は、思ったより長いよ。']];
        f.jessTold = true;
        return [['me', '', '（牧場の柵の上に、女の子が卵を一つ割って、じっと見ている）'], ['me', '', '（……じゅうっと、白身がふちから固まっていく）'], ['npc', 'normal', '見て、目玉焼き。……お昼の柵は、これくらい熱いの。'], ['npc', 'normal', '旅の人、まさか、いまから東へ歩くの？ この上を？'], ['npc', 'normal', 'ここの昼は、歩くもんじゃないよ。牧場の人はみんな、夕方まで日陰で寝てる。'], ['npc', 'normal', '……まあ、行くなら止めないけど。東のベティばあさんちまで、水場はないからね。']];
      },
      doug(S) {
        const f = S.f;
        if (S.back && f.rescued) return [['npc', 'normal', 'レッドが昼に吠えたって？ ……おれは寝てた。ベティに、こっぴどく怒られた。'], ['npc', 'normal', '牧童が、犬に仕事を取られちゃおしまいだな。']];
        if (S.back) return [['npc', 'normal', '夕方は、牛を動かす時間だ。……昼は、生き物が動く時間じゃない。']];
        if (f.dougTold) return [['npc', 'normal', '……ぐう。']];
        f.dougTold = true;
        return [['me', '', '（枯れ木の細い影の中で、帽子を顔にのせた男が寝ている）'], ['npc', 'normal', '……ん。昼に歩いてるのか。牛だって、昼は歩かんぞ。'], ['npc', 'normal', 'この先は、影ひとつない。……おれの水筒、半分残ってる。いや、だめだ、これはおれの昼寝の水だ。'], ['npc', 'normal', '……倒れたら、レッドが来る。レッドが吠えたら、おれが起きる。たぶんな。']];
      },
      heat(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（夕方の赤い道は、昼とはちがう。風が、少しだけ冷たい）'], ['me', '', '（道ばたの石に、小さな犬の足あとが、行き帰りの二本ついている）']];
        if (f.rescued) return [['me', '', '（さっき倒れかけた場所。……石が、まだ熱い）']];
        f.dizzy = true;
        return [['me', '', '（日ざしが、まっすぐ上から落ちてくる。自分の影が、足の下に丸く縮んでいる）'], ['me', '', '（水筒をかたむける。……一滴も出てこない）'], ['me', '', '（足が、重い。地面が、ゆらゆらと波打って見える）'], ['me', '', '（……石の陰にしゃがんだ。立ち上がれない）'], ['me', '', '（遠くから、ワン、と一声。赤茶色の犬が、まっすぐ走ってくる）']];
      },
      betty(S) {
        const f = S.f;
        if (S.back && f.rescued) return [['npc', 'normal', 'レッドは、けさも柵のところで西の道を見張ってたよ。……つぎの、昼に歩くおばかさんをね。'], ['insight', '', '歩くことしか知らなかったわたしを、昼の道で見つけたのは、歩く人を待つ犬だった。']];
        if (S.back) return [['npc', 'normal', '夕方に来たね。正解だよ。……レッドは、昼は柵の陰で、西の道ばかり見てる。']];
        if (f.rescued) return [['npc', 'normal', 'もう一杯飲みな。……水は、のどが渇く前に飲むもんだよ。']];
        if (f.dizzy) { f.rescued = true;
          return [['me', '', '（犬に、マントのすそをくわえられて、引っぱられるように歩いた。……気がつくと、井戸の横の日陰に座っていた）'], ['npc', 'normal', 'ほら、水。ゆっくりね。……昼の赤い道を、ひとりで歩いてきたのかい。'], ['npc', 'normal', 'レッドが吠えたんで、また来たなと思ったよ。この夏で三人目だ。'], ['npc', 'normal', 'あの子は、子犬のときに、昼の道で倒れてたのを、わたしが拾ったんだ。……だから、昼の道を見張ってるのさ。']]; }
        return [['npc', 'normal', '……旅の人かい。昼のうちに、よくここまで来たね。'], ['npc', 'normal', '水場は、うちの井戸だけだよ。好きなだけ飲んでいきな。']];
      }
    }
  });

// ---------------------------------------------------------------- 45 飛んでいったリボン（旅人のなくしたリボンが、雲の中の曲がり角の目印になっていた）
  C.push({
    id: 'huangsha', shape: '旅人の落とし物が役に立つ', name: 'ホアンシャナ', sub: '雲の上の峠', time: 'night', screens: 5, far: 'sea_of_clouds_night', timeBack: 'morning', map: [30.1, 118.2],
    weatherBack: { fog: 7, clear: 1 },
    hill: '#1e2430', ground: ['#6a6a64', '#4a4a46', '#7a7a72'], tint: 'rgba(120,140,200,.06)', bscale: 1.0,
    props: [['pine', 300, 280], ['stone_lantern', 1200, 160], ['rock_moss', 2000, 80], ['pine', 3000, 300], ['rock', 3900, 70]],
    buildings: [['cn_teahouse', 800, 0.8], ['cn_paifang', 4300, 0.8]],
    npcs: [
      { id: 'yun', name: '茶店のシャオユン', actor: 'qipao', x: 1050, face: 1 },
      { id: 'wang', name: '担ぎ屋のラオ・ワン', actor: 'miner2', x: 2200, face: -1 },
      { id: 'chen', name: '峠守りのチェン老人', actor: 'monk', x: 3700, face: -1 }
    ],
    places: [
      { id: 'gust', name: '雲の吹き上がる崖', x: 2700, verb: '見る' },
      { id: 'bend', name: '峠の曲がり角', x: 3350, verb: '見る' }
    ],
    weather: { clear: 6, wind: 4 },
    animals: [['crow', 1600], ['hawk', 2600, { mode: 'fly' }]],
    talk: {
      yun(S) {
        const f = S.f;
        if (S.back && f.ribbonUsed) return [['npc', 'normal', 'けさは霧が濃かったのに、担ぎ屋さんたち、一人も道をまちがえなかったって。'], ['npc', 'normal', '……赤いのが見えたから、って。何のことかしら。']];
        if (S.back) return [['npc', 'normal', '霧の朝は、担ぎ屋さんたちがよく道をまちがえるの。……今朝も、一人。']];
        if (f.yunTold) return [['npc', 'normal', '雲の上の夜は、星が近いでしょう。手をのばしたら、届きそう。']];
        f.yunTold = true;
        return [['me', '', '（峠の茶店で、娘さんが、湯をわかしながら空を見上げている）'], ['npc', 'normal', 'いらっしゃい。……見て、雲が海みたい。この峠の夜だけの景色よ。'], ['npc', 'normal', 'でも、朝になると、この雲がのぼってきて、道を全部かくしちゃうの。'], ['npc', 'normal', '担ぎ屋さんたちは、それでも夜明け前に荷を運ぶ。……東の曲がり角で、去年、ふたり落ちかけたわ。']];
      },
      wang(S) {
        const f = S.f;
        if (S.back && f.ribbonUsed) return [['npc', 'normal', '赤い布、見えたか？ 霧の中で、あれだけが浮かんで見える。曲がるのが、怖くなくなった。']];
        if (S.back) return [['npc', 'normal', '霧の朝は、足の裏で道を探すんだ。……おととい、片足が空を踏んだ。']];
        return [['npc', 'normal', '担ぎ屋のワンだ。夜明け前に、この峠を荷を担いで越える。'], ['npc', 'normal', '霧の朝はな、曲がり角が分からんのよ。白い岩も、白い霧も、同じ色だ。'], ['npc', 'normal', '……何か、目立つ目印があればいいんだがな。白くない、何か。']];
      },
      gust(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（崖の下から、朝の雲が、ゆっくりわき上がってくる）']];
        if (f.ribbonLost) return [['me', '', '（崖の下は、雲の海。……リボンは、もう見えない）']];
        f.ribbonLost = true;
        return [['me', '', '（崖のふちに立つと、下から、ごうっと雲まじりの風が吹き上がった）'], ['me', '', '（あっ、と言うまに、マントを留めていた赤いリボンが、ほどけて空へ）'], ['me', '', '（くるくると回りながら、東のほうへ流されていった）'], ['me', '', '（……旅に出る日に、母さんが結んでくれたリボンだった）']];
      },
      bend(S) {
        const f = S.f;
        if (S.back && f.ribbonUsed) return [['me', '', '（霧の中に、赤いものが一つ、ぽつんと浮かんでいる。……わたしのリボンだ）'], ['me', '', '（曲がり角の杭に結ばれて、霧の中で、道の曲がる方へなびいている）']];
        if (S.back) return [['me', '', '（霧で、白い岩と白い道の区別がつかない。足もとを確かめながら曲がる）']];
        return [['me', '', '（道が急に左へ折れている。右は、雲の海へ落ちる崖）'], ['me', '', '（曲がり角に、古い杭が一本。何も結ばれていない）']];
      },
      chen(S) {
        const f = S.f;
        if (S.back && f.ribbonUsed) return [['npc', 'normal', '赤い布は、霧の朝ほどよく見える。……担ぎ屋たちが、角で手を合わせていくようになった。'], ['insight', '', 'なくして悲しかった赤いリボンは、雲の上の曲がり角で、だれかの足を止める目印になっていた。']];
        if (S.back) return [['npc', 'normal', '……霧の朝は、杭に何か結んでやれればと思うんだがな。白いものしか、持っとらん。']];
        if (f.ribbonUsed) return [['npc', 'normal', '気に入らんかったら、ほどいて持っていけ。……あんたのものだ。']];
        if (f.ribbonLost) { f.ribbonUsed = true;
          return [['npc', 'normal', '旅の人。……ゆうべ、風が赤い布を運んできてな。この崖の、わしの小屋の屋根に引っかかった。'], ['npc', 'normal', 'あんたのマントの留め紐が、ないようだが。……これか。'], ['me', '', '（チェン老人の手に、赤いリボン。……でも、老人は、それを返す前に、曲がり角の杭を見た）'], ['npc', 'normal', '……いや、頼みがある。これを、あの杭に結ばせてくれんか。霧の朝、白くないものが、ひとつほしかった。'], ['me', '', '（少し考えて、うなずいた。老人が、杭にリボンを結んだ）']]; }
        return [['npc', 'normal', '峠守りのチェンだ。四十年、この曲がり角を見ておる。'], ['npc', 'normal', '霧の朝に、この角で何人もが空を踏みかけた。……目印を立てても、白い霧に、白い杭ではな。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 46 炎を運ぶ稜線（教わったことを、こんどは旅人が子どもに教える）
  C.push({
    id: 'hawaina', shape: '旅人が教える側に回る', name: 'ハワイナ', sub: '溶岩の稜線', time: 'night', screens: 5, far: 'lava_night', timeBack: 'morning', map: [19.6, -155.5],
    hill: '#1a1414', ground: ['#3a3434', '#242020', '#4a4040'], tint: 'rgba(255,90,40,.07)', bscale: 1.0,
    props: [['palm', 300, 300], ['tree_dead', 1500, 220], ['rock', 2300, 70], ['rock2', 2700, 90], ['palm', 4400, 320]],
    buildings: [['stilt_house', 700, 0.85], ['thatched_farm', 4000, 0.85]],
    npcs: [
      { id: 'keoni', name: 'ケオニ（足をくじいた兄）', actor: 'islandboy', x: 950, face: 1 },
      { id: 'kai', name: 'カイ', actor: 'leafkid', x: 1350, face: -1 },
      { id: 'tutu', name: 'トゥトゥ・レイ', actor: 'fruitseller', x: 4250, face: -1 }
    ],
    places: [
      { id: 'ridge', name: '細い溶岩の稜線', x: 2500, verb: '教える', when: f => f.kaiTold },
      { id: 'torch', name: '祭りの火床', x: 4450, verb: '見る' }
    ],
    weather: { clear: 7, wind: 3 },
    animals: [['rooster', 500], ['dog_brown', 3600], ['owl', 1900, { mode: 'stay' }]],
    talk: {
      keoni(S) {
        const f = S.f;
        if (S.back && f.kaiCrossed) return [['npc', 'normal', 'カイのやつ、けさ「向こうを見て歩くんだよ」って、おれに教えに来た。……生意気だ。'], ['npc', 'normal', '……足が治ったら、来年は、あいつのうしろを歩くよ。']];
        if (S.back) return [['npc', 'normal', '火は、ことしは届かなかった。……トゥトゥの家の火床、冷たいままだって。']];
        if (f.keoniTold) return [['npc', 'normal', 'カイは、高いところがだめなんだ。木登りも、いつもおれが下で待ってた。']];
        f.keoniTold = true;
        return [['me', '', '（男の子が、足首に布を巻いて、松明を抱えたまま座りこんでいる）'], ['npc', 'normal', '……転んだ。祭りの火を、東のトゥトゥの家まで運ぶ役なのに。'], ['npc', 'normal', '月が昇るまでに火床に火を入れないと、ことしの祭りは始まらない。……弟のカイに頼むしかないんだけど。']];
      },
      kai(S) {
        const f = S.f;
        if (S.back && f.kaiCrossed) return [['npc', 'normal', '灯りが消えたとき、旅の人の声だけ聞いてた。……目をつぶってたのに、まっすぐ歩けた。'], ['npc', 'normal', '……旅の人は、だれに教わったの？']];
        if (S.back) return [['npc', 'normal', '……こわかった。下を見たら、足が動かなくなった。']];
        if (f.kaiCrossed) return [['npc', 'normal', '……渡れた！ 渡れたよ！']];
        if (f.kaiTold) return [['npc', 'normal', '……あの稜線、両側が真っ黒な崖なの。下を見たら、もうだめ。']];
        f.kaiTold = true;
        return [['npc', 'normal', '兄ちゃんの代わりに、火を運べって。……むり。'], ['npc', 'normal', '東へ行くには、細い溶岩の稜線を渡らなきゃいけない。両側は、真っ黒な崖。'], ['npc', 'normal', '足もとを見ないと落ちそうで、足もとを見ると、足が動かなくなるの。']];
      },
      ridge(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（朝の稜線は、夜ほど細く見えない。両側の黒い岩に、小さな草が生えている）']];
        if (f.kaiCrossed) return [['me', '', '（稜線の向こうで、火床の火が、ぱちぱちと燃えている）']];
        f.kaiCrossed = true;
        return [['me', '', '（カイと並んで、稜線の入口に立つ。松明の火が、風でゆれる）'], ['me', '', '手もとを見ないで。向こうの、トゥトゥの家の灯りだけを見て。'], ['me', '', '……湖の国で、カヌーの漕ぎ方を、そう教わったんだ。'], ['me', '', '（カイが、ごくりとつばを飲んで、遠くの灯りを見た。……一歩、二歩、三歩）'], ['me', '', '（そのとき、山から吹き下ろす風で、松明の火がふっと細くなった。……向こうの灯りが、煙に隠れた）'], ['me', '', '（カイの足が止まる。下を見かけて、ぎゅっと目をつぶった）'], ['me', '', '……見るものがなくなったら、わたしの声を聞いて。こっち、まっすぐ。'], ['me', '', '（声をかけながら、うしろを歩く。カイは目をつぶったまま、一歩ずつ進んだ）'], ['me', '', '（煙が晴れると、カイはもう稜線の向こうに立っていた。……湖の国の教えだけでは、足りなかった）']];
      },
      torch(S) {
        const f = S.f;
        if (S.back && f.kaiCrossed) return [['me', '', '（火床の灰が、まだあたたかい。そのまわりに、踊った足あとが、たくさん）']];
        if (S.back) return [['me', '', '（火床は、冷たいままだ）']];
        if (f.kaiCrossed) return [['me', '', '（火床に、カイの松明から火が移った。炎が、夜空に高く上がる）']];
        return [['me', '', '（石で囲んだ火床。まだ、火は入っていない）']];
      },
      tutu(S) {
        const f = S.f;
        if (S.back && f.kaiCrossed) return [['npc', 'normal', 'カイが、ゆうべ一晩じゅう、あんたのまねをして歩いてたよ。顔を上げて、遠くを見て。'], ['insight', '', '教わったとおりにいかなかったとき、わたしは、教わったことの先を、はじめて自分で考えた。']];
        if (S.back) return [['npc', 'normal', '火がなくても、月は昇る。……でも、祭りのない夜は、長いね。']];
        if (f.kaiCrossed) return [['npc', 'normal', 'カイ！ ……弟のほうが来たかい。足が震えてるね。でも、火は消えてない。']];
        return [['npc', 'normal', '……火は、まだかね。月が、山の肩まで来てるよ。']];
      }
    }
  });

// ---------------------------------------------------------------- 47 百歳の内緒（村じゅうで隠すお祝いを、本人はとっくに知っていた）
  C.push({
    id: 'suomi', shape: 'サプライズの裏のサプライズ', name: 'フィンランダ', sub: '雪の湖の村', time: 'noon', screens: 5, far: 'snow', timeBack: 'dusk', map: [62.2, 25.7],
    hill: '#3a4450', ground: ['#d8dce0', '#a8b0b8', '#e8ecf0'], tint: 'rgba(200,210,240,.05)', bscale: 1.0,
    props: [['pine_snow', 300, 300], ['tree_snow', 1400, 260], ['ship_boat', 2700, 60], ['pine_snow', 3400, 320], ['iso_cabin_snow', 4300, 200]],
    buildings: [['nordic_red', 700, 0.9], ['house_small', 1900, 1.3]],
    npcs: [
      { id: 'liisa', name: 'リーサ（ひ孫）', actor: 'braidgirl', x: 900, face: 1 },
      { id: 'aino', name: 'アイノばあちゃん', actor: 'es_granny', x: 2300, face: -1, when: (f, back) => !f.walking || back },
      { id: 'aino2', name: 'アイノばあちゃん', actor: 'es_granny', x: 3100, face: -1, when: (f, back) => f.walking && !back },
      { id: 'matti', name: 'となりのマッティ', actor: 'hunter', x: 1600, face: -1 }
    ],
    places: [{ id: 'hole', name: '湖の氷の穴', x: 3300, verb: '見る', when: f => f.walking }],
    weather: { snow: 5, clear: 4, wind: 1 },
    animals: [['dog_samoyed', 1200], ['crow', 2900]],
    talk: {
      liisa(S) {
        const f = S.f;
        if (S.back && f.cake) return [['npc', 'normal', 'ひいおばあちゃん、知ってたんだって！ ……ずるい！'], ['npc', 'normal', '来年は、もっとうまく隠す。……百一歳のは、ぜったい。']];
        if (S.back) return [['npc', 'normal', 'ひいおばあちゃん、家から出てくれなかったの。……ケーキ、台所で見られちゃった。']];
        if (f.walking) return [['npc', 'normal', '（小声で）……いいよ、その調子！ 夕方まで、湖のほうにお願い！']];
        if (f.liisaTold) return [['npc', 'normal', '（小声で）……夕方まで！ 湖のほう！ ひみつだよ！']];
        f.liisaTold = true;
        return [['me', '', '（女の子が、雪だるまのかげから、手まねきしている）'], ['npc', 'normal', '（小声で）旅の人、おねがい！ きょう、ひいおばあちゃんが百歳になるの。'], ['npc', 'normal', '村じゅうで、ないしょのお祝いを準備してるの。でも、ひいおばあちゃん、ずっと窓から外を見てて。'], ['npc', 'normal', '夕方まで、どこかへ連れ出して！ ……でも、ひみつだって、ぜったい言っちゃだめ！']];
      },
      matti(S) {
        const f = S.f;
        if (S.back && f.cake) return [['npc', 'normal', 'アイノさんの「おどろいたふり」、あれは百年ものだな。村じゅうがだまされた。']];
        if (S.back) return [['npc', 'normal', 'ケーキは、けっきょく窓から丸見えだった。……まあ、おいしかったらしいが。']];
        return [['me', '', '（男の人が、両手いっぱいの旗を、あわてて背中に隠した）'], ['npc', 'normal', '……や、やあ、旅の人。なんでもないよ。'], ['npc', 'normal', '……アイノさんは、この村でいちばん勘がいい。百年、何ひとつ見のがしたことがない。気をつけな。']];
      },
      aino(S) {
        const f = S.f;
        if (S.back && f.cake) return [['npc', 'normal', '……おどろいたよ。ええ、ほんとうに、おどろいた。'], ['me', '', '（ばあちゃんが、片目をつぶった）'], ['npc', 'normal', '九十九回、だまされたふりをしてきたんだ。百回目も、ちゃんとだまされてやらなきゃね。'], ['insight', '', '隠されていたお祝いより、気づかないふりをする百年のほうが、ずっと大きな贈り物だった。']];
        if (S.back) return [['npc', 'normal', 'きょうは、家でゆっくりしておったよ。……台所のほうが、やけににぎやかだったがね。']];
        if (f.ainoTold) { f.walking = true;
          return [['me', '', '……湖を、見に行きませんか。氷の上を、歩いてみたくて。'], ['npc', 'normal', '湖？ 夕方まで？ ……ほう。'], ['me', '', '（ばあちゃんは、窓の外の、旗を隠したマッティを、ちらっと見た）'], ['npc', 'normal', 'いいとも。氷の穴の釣り方を、教えてあげよう。……ゆっくり、ゆっくりね。']]; }
        f.ainoTold = true;
        return [['me', '', '（窓辺の小さなおばあさんが、編み物の手を止めて、外の雪を見ている）'], ['npc', 'normal', '旅の人かい。……きょうは、村がやけに静かだね。'], ['npc', 'normal', 'みんな、わしの顔を見ると、急に用事を思い出すんだ。……ふしぎな日だよ。']];
      },
      aino2(S) {
        const f = S.f;
        if (f.cake) return [['npc', 'normal', 'そろそろ、暗くなってきたね。……帰ろうか。ゆっくり、ゆっくりね。']];
        if (f.fished) { f.cake = true;
          return [['npc', 'normal', '……旅の人。ケーキは、苺かね、それとも木の実かね。'], ['me', '', '……えっ。'], ['me', '', '（ばあちゃんは、くすくす笑った）'], ['npc', 'normal', '……言わんでいい。どちらでもうれしいよ。'], ['npc', 'normal', 'さあ、帰ろう。わしは、ちゃんとおどろく練習をしておくから。']]; }
        return [['npc', 'normal', '穴のそばにお座り。糸をたらして、待つんだよ。……釣りは、待つのがいちばんの仕事さ。']];
      },
      hole(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（夕方の氷の穴に、もう薄い氷が張っている）']];
        if (f.fished) return [['me', '', '（氷の穴の水が、静かに揺れている）']];
        f.fished = true;
        return [['me', '', '（氷にあいた丸い穴に、糸をたらす。……寒い。指先の感覚がなくなっていく）'], ['me', '', '（ばあちゃんは、百年分の冬の話をしながら、小さな魚を三匹釣った。わたしは、ゼロ）'], ['me', '', '（村のほうから、ときどき、どすん、とか、しーっ、とか聞こえる）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 48 いわしから弦へ（市場の物々交換を一周して、ギターの弦を手に入れる）
  C.push({
    id: 'lisboa', shape: '交換の連鎖', name: 'ポルトガーナ', sub: 'タイルの坂の港', time: 'dusk', screens: 5, far: 'sea_dusk', timeBack: 'night', map: [38.7, -9.1],
    hill: '#3a2a30', ground: ['#a08870', '#6a5848', '#b09880'], tint: 'rgba(255,170,130,.06)', bscale: 1.0,
    props: [['ship_barrels', 400, 90], ['wall_flowers', 1300, 110], ['flatbread_table', 2300, 60], ['easel', 3100, 130], ['bollard', 4400, 60]],
    buildings: [['med_white', 700, 0.95], ['it_townhouse', 1700, 0.9], ['es_white', 2700, 0.9], ['sea_shop', 3700, 0.95]],
    npcs: [
      { id: 'zeca', name: 'ゼカ', actor: 'flower_boy', x: 600, face: 1 },
      { id: 'rosa_f', name: '魚売りのロザ', actor: 'ranchwife', x: 1450, face: -1 },
      { id: 'tiago', name: '果物屋のチアゴ', actor: 'grocer', x: 2250, face: -1 },
      { id: 'ines', name: 'タイル絵描きのイネス', actor: 'scarfwoman', x: 3250, face: -1 },
      { id: 'avo', name: 'アヴォ・ジョアキン', actor: 'oldman', x: 4100, face: -1 }
    ],
    weather: { clear: 6, wind: 2, drizzle: 2 },
    animals: [['cat_orange', 1100], ['cat_white', 2600], ['crow', 3500]],
    talk: {
      zeca(S) {
        const f = S.f;
        if (S.back && f.str) return [['npc', 'normal', 'じいちゃん、ゆうべ、港で歌ったんだ！ ……いわし一匹が、歌になったんだよ。']];
        if (S.back) return [['npc', 'normal', 'じいちゃんのギター、きょうも弦が五本。……五本の歌は、ちょっとさびしい。']];
        if (f.strDone) return [['npc', 'normal', 'じいちゃん、六本で弾いてる！ ……いわしが、弦になったんだ！']];
        if (f.str) return [['npc', 'normal', '弦！ ほんとに！ ……早く、じいちゃんのところへ！']];
        if (f.sardine) return [['npc', 'normal', '弦は、タイル絵描きのイネスさんが持ってるって。でも、お金じゃ売ってくれないんだ。']];
        f.sardine = true;
        return [['me', '', '（男の子が、いわしを一匹、両手でささげ持って、困った顔で立っている）'], ['npc', 'normal', 'じいちゃんのギター、弦が一本切れちゃったの。今夜、港の祭りで歌う約束なのに。'], ['npc', 'normal', 'この坂の市場は、お金より交換なんだ。……ぼくが持ってるのは、このいわし一匹だけ。'], ['npc', 'normal', '今夜は、じいちゃんの最後の祭りなの。指がもう動かないから、ことしで港の歌い手をやめるんだって。'], ['npc', 'normal', '旅の人、これで弦まで、たどりつける？']];
      },
      rosa_f(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'いわしが一周して、うちに戻ってきたの？ ……笑っちゃう。']];
        if (f.lemon) return [['npc', 'normal', 'いわしにはレモン。……あたりまえのことよ。']];
        if (!f.sardine) return [['npc', 'normal', 'いわし、いらんかね！ ……って、いわし売りがいわしを欲しがるわけないか。']];
        return [['npc', 'normal', 'いわしと交換？ うちはいわし屋よ。……でも、チアゴがレモンを持て余してたわね。']];
      },
      tiago(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'あのいわし、焼いて食べたよ。……レモンを、たっぷりしぼってね。']];
        if (f.lemon) return [['npc', 'normal', 'いわし、焼く前に、ちょっとだけ眺めてるんだ。……弦になるかもしれなかったいわしだからね。']];
        if (!f.sardine) return [['npc', 'normal', 'レモン、いらないかい。ことしはなりすぎてね。']];
        f.lemon = true;
        return [['npc', 'normal', 'いわし！ ……ちょうど、晩ごはんのおかずを考えてたんだ。'], ['me', '', '（いわし一匹が、レモン三つになった）'], ['npc', 'normal', 'イネスのところへ持っていきな。あの人、絵の具を溶くのに、レモン汁を使うんだ。']];
      },
      ines(S) {
        const f = S.f;
        if (S.back && f.str) return [['npc', 'normal', '黄色、ちゃんと出たわ。……レモンの黄色。港の絵の、夕日のところに使ったの。']];
        if (S.back) return [['npc', 'normal', '黄色が出ないの。……港の絵、夕日だけ白いまま。']];
        if (f.str) return [['npc', 'normal', 'ジョアキンさんに、よろしく。……昔、あの人の歌で、わたし、タイルを描きはじめたのよ。']];
        if (!f.lemon) return [['npc', 'normal', 'ギターの弦？ ……亡くなった父のが一本あるけど。絵の具の黄色が出なくて、それどころじゃないの。']];
        f.str = true;
        return [['npc', 'normal', 'レモン！ ……これで、黄色が出せる。'], ['npc', 'normal', '弦がほしいの？ 父の形見だけど……いいわ。ジョアキンさんのギターなら、父も喜ぶ。'], ['me', '', '（レモン三つが、銀色の弦一本になった）']];
      },
      avo(S) {
        const f = S.f;
        if (S.back && f.str) return [['npc', 'normal', 'ゆうべの歌は、いわしの歌、と呼ばれておる。……港の連中が、そう名づけた。'], ['insight', '', 'いわし一匹は、坂の市場を一周するあいだに、いくつもの晩ごはんと一枚の絵と、一つの歌になった。']];
        if (S.back) return [['npc', 'normal', '五本でも、歌えんことはない。……ただ、低いところが、少しさびしい。']];
        if (f.str) { f.strDone = true;
          return [['me', '', '（弦を渡すと、老人は、ふるえる指で、ゆっくりと張りかえた）'], ['npc', 'normal', '……この弦は、イネスの父さんのものだな。音で、わかる。'], ['me', '', '（ぽろん、と低い音。港の夕暮れに、しみていく）'], ['npc', 'normal', 'ゼカ、行くぞ。……今夜は、六本で歌える。']]; }
        return [['npc', 'normal', '……ゼカのやつ、弦を探しに行ったか。'], ['npc', 'normal', '五十年、この港で歌ってきた。弦が切れたのは、三度目だ。……三度とも、だれかが届けてくれた。']];
      }
    }
  });

// ---------------------------------------------------------------- 49 撮る人が写る（村の写真を五十年撮ってきた人は、一枚も写っていない）
  C.push({
    id: 'fjordia', pace: 'dense', shape: '撮る人が写る', name: 'ノルウェーナ', sub: 'フィヨルドの村', time: 'morning', screens: 5, far: 'fjord_morning2', map: [61.2, 6.9],
    hill: '#2a3438', ground: ['#5a7050', '#3a4838', '#6a7a60'], tint: 'rgba(200,220,240,.04)', bscale: 1.0,
    props: [['pine', 300, 300], ['pier', 1400, 110], ['ship_boat', 1700, 70], ['pine', 3100, 300], ['flatbread_table', 3900, 60]],
    buildings: [['nordic_red', 700, 0.9], ['house_small', 2400, 1.3], ['nordic_red', 4300, 0.85]],
    npcs: [
      { id: 'tor', name: '写真屋のトール', actor: 'wheelchair', x: 2100, face: 1, h: 0.82 },
      { id: 'ingrid', name: 'イングヴァル（孫）', actor: 'florist', x: 1100, face: 1 },
      { id: 'twins', name: '双子のエッバとエルサ', actor: 'twins', x: 3300, face: -1, h: 0.62 },
      { id: 'gudrun', name: 'グズルンばあちゃん', actor: 'granny_nordic', x: 3800, face: -1 }
    ],
    places: [{ id: 'walk_fjordia', name: 'フィヨルドの崖道', x: 4300, verb: '登る' }, { id: 'camera', name: '三脚の上の写真機', x: 2550, verb: '撮る', when: f => f.ingridTold && f.gudrunTold }],
    weather: { clear: 5, fog: 3, drizzle: 2 },
    animals: [['sheep', 600], ['dog_samoyed', 3000], ['crow', 1700]],
    talk: {
      walk_fjordia(S) {
        if (S.back) return [['me', '', '（下りの崖道。村の家の窓が、ひとつずつ近づいてくる）']];
        return [['me', '', '（崖道を登りきると、村がまるごと、写真の枠みたいに見える。……撮る人は、いつもここまで歩いてきたのだ）']];
      },
      ingrid(S) {
        const f = S.f;
        if (S.back && f.shot) return [['npc', 'normal', 'じいちゃん、焼いた写真を見て、しばらく何も言わなかったの。'], ['npc', 'normal', '……それから、「わしは、こんな顔で笑うのか」って。']];
        if (S.back) return [['npc', 'normal', 'ことしの写真も、じいちゃんだけいないの。……いつもどおり。']];
        if (f.ingridTold) return [['npc', 'normal', 'じいちゃんの写真機、使い方は簡単だよ。ふたを取って、ひもを引くだけ。']];
        f.ingridTold = true;
        return [['me', '', '（青年が、桟橋の前で、村の人を一列に並べようとしている。……だれも並ばない）'], ['npc', 'normal', 'きょうは、年に一度の村の写真の日。じいちゃんが五十年、毎年撮ってきたんだ。'], ['npc', 'normal', '……で、気づいたの。五十枚の写真に、じいちゃん、一枚も写ってない。'], ['npc', 'normal', 'でも、じいちゃんは写真機をだれにも触らせない。「撮るのは、わしの仕事だ」って。']];
      },
      tor(S) {
        const f = S.f;
        if (S.back && f.shot) return [['npc', 'normal', '五十一枚目の写真は、少し傾いておる。……旅人の腕だな。'], ['npc', 'normal', 'だが、いちばんいい一枚だ。わしが、写っておる。'], ['insight', '', '村を五十年撮ってきた人は、一度レンズの前に座って、はじめて村の一人になった。']];
        if (S.back) return [['npc', 'normal', '撮ったよ。ことしも、全員そろった。……わしのほかは、な。']];
        if (f.shot) return [['npc', 'normal', '……ひもを引かれる側は、こんなに落ち着かんものか。']];
        if (f.gudrunTold) return [['npc', 'normal', '……旅人に撮らせろと、グズルンが言うのか。'], ['npc', 'normal', 'あの人は、五十年前に写真機を買う金を貸してくれた。……あの人に言われては、断れん。'], ['npc', 'normal', 'ふたを取って、ひもを引け。それだけだ。……手は、震えてもかまわん。']];
        return [['npc', 'normal', '旅人か。いい日に来た。年に一度の、村の写真の日だ。'], ['npc', 'normal', 'わしは脚が悪くて、もう写真機の後ろにしかおれん。……それで、いい。撮るのが、わしの仕事だ。']];
      },
      twins(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'わたしたち、写真の中で、トールおじいちゃんのひざの上にいるの！ ふたりとも！']];
        return [['npc', 'normal', 'ねえねえ、旅の人。写真のとき、どっちがエッバで、どっちがエルサか、わかる？'], ['npc', 'normal', '……トールおじいちゃんは、ファインダーをのぞくと、いつも当てるの。でも、近くで見ると、まちがえるの！']];
      },
      gudrun(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '写真を一枚、もらったよ。トールのとなりに、わしが写っとる。……五十年待ったかいがあった。']];
        if (f.gudrunTold) return [['npc', 'normal', 'トールの写真機は、重いよ。両手で、しっかりね。']];
        f.gudrunTold = true;
        return [['npc', 'normal', 'トールを撮るって？ ……ふふ、あの頑固者が。'], ['npc', 'normal', '旅人のあんたが頼めば、あの人は断れんよ。村の者には「撮るのはわしだ」と言えても、通りすがりには言えん。'], ['npc', 'normal', '……わしの名前を出しなさい。昔、ちょっとした貸しがあるんだ。']];
      },
      camera(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（三脚だけが立っている。写真機は、トールさんのひざの上にあるらしい）']];
        if (f.shot) return [['me', '', '（写真機のふたを、もとに戻した）']];
        f.shot = true;
        return [['me', '', '（写真機の後ろに立つ。のぞくと、村の人たちが、さかさまに映っている）'], ['me', '', '（真ん中に、車いすのトールさん。そのひざに双子。となりに、グズルンばあちゃん）'], ['me', '', '（トールさんが、こちらを見て、困ったような顔をしている。……写る顔を、知らないのだ）'], ['me', '', 'はい、笑って。……五十年ぶんです。'], ['me', '', '（ふたを取って、ひもを引いた。ぱしゃり）']];
      }
    }
  });

  
// ---------------------------------------------------------------- 50 負けたいふたり（最後の鷹くらべで、祖父と孫がおたがいに勝ちをゆずろうとする）
  C.push({
    id: 'arabia', pace: 'dense', shape: 'おたがいに負けてあげる', name: 'アラビアナ', sub: '砂丘の鷹の村', time: 'dusk', screens: 5, far: 'desert', timeBack: 'morning', map: [23.4, 54.5],
    hill: '#5a3a24', ground: ['#d0a870', '#a07848', '#e0b880'], tint: 'rgba(255,170,90,.07)', bscale: 1.0,
    props: [['palm', 300, 300], ['tea_table', 1300, 70], ['palm', 2400, 320], ['rock', 3200, 70], ['palm', 4400, 300]],
    buildings: [['mideast_white', 700, 0.9], ['adobe', 3800, 0.9]],
    npcs: [
      { id: 'saeed', name: '鷹匠のサイード', actor: 'falconer', x: 1000, face: 1 },
      { id: 'omar', name: 'オマル（孫）', actor: 'boy_kite', x: 2700, face: -1 },
      { id: 'layla', name: 'ライラ（オマルの母）', actor: 'levant_woman', x: 1650, face: -1 },
      { id: 'judge', name: '審判の旅商人', actor: 'tuareg', x: 3500, face: -1 }
    ],
    places: [{ id: 'dune', name: '砂丘の稜線', x: 2250, verb: '登る' }],
    weather: { clear: 7, wind: 3 },
    animals: [['camel', 4000, { mode: 'stay' }], ['camel', 4250, { face: -1 }], ['hawk', 2200, { mode: 'fly' }]],
    talk: {
      dune(S) {
        if (S.back) return [['me', '', '（朝の砂丘。ゆうべの足あとが、風でもう半分消えている）']];
        return [['me', '', '（足が砂にしずむ。一歩ずつ、ずり落ちながら、稜線まで登る）'], ['me', '', '（上から見ると、鷹の飛ぶ道がわかる。砂丘の先から止まり木まで、風がまっすぐ吹きぬけている）'], ['me', '', '（稜線には、大人の足あとと、子どもの足あと。……どちらも、同じ場所で、風を読んでいたらしい）']];
      },
      saeed(S) {
        const f = S.f;
        if (S.back && f.race) return [['npc', 'normal', '同着、とはな。四十年で、はじめてだ。'], ['npc', 'normal', '……あの子も、わざと呼びもどしかけておった。わしの孫だ、考えることが同じだよ。'], ['insight', '', '勝ちをゆずりあった祖父と孫のあいだに、鷹は二羽並んで降りてきた。']];
        if (S.back) return [['npc', 'normal', 'ことしも、わしの鷹が勝った。……勝ちたくない年に限って、よく飛ぶ。']];
        if (f.saeedTold) return [['npc', 'normal', '指笛を、少し早く吹く。……それだけでいい。だれにも言うなよ。']];
        f.saeedTold = true;
        return [['me', '', '（白い衣の老人が、腕の鷹に、何かを小声で話しかけている）'], ['npc', 'normal', '旅人か。……ちょうどいい、聞いてくれ。だれかに言わずにおれん。'], ['npc', 'normal', '今夕の鷹くらべは、わしの最後の勝負だ。孫のオマルの鷹と、はじめて飛ぶ。'], ['npc', 'normal', 'わしは、負けるつもりだ。指笛を少し早く吹いて、鷹を呼びもどす。……孫に、一度勝たせてやりたい。']];
      },
      layla(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ふたりとも、ゆうべは同じ顔でふくれてたわ。……勝ちたかったのか、負けたかったのか。']];
        return [['npc', 'normal', '父と息子、……いえ、父とわたしの息子ね。ふたりとも、朝から口をきかないの。'], ['npc', 'normal', '鷹くらべの前は、いつもこう。勝負の前に話すと、手の内がばれるんですって。']];
      },
      omar(S) {
        const f = S.f;
        if (S.back && f.race) return [['npc', 'normal', 'じいちゃんの鷹とぼくの鷹、同じ止まり木に、同時に降りたんだ！'], ['npc', 'normal', '……じいちゃん、知ってたのかな。ぼくが早く呼ぶつもりだったこと。']];
        if (S.back) return [['npc', 'normal', 'じいちゃんの勝ち。……よかった。最後は、じいちゃんが勝たなきゃ。']];
        if (f.omarTold) return [['npc', 'normal', 'しーっ。……じいちゃんには、ぜったいないしょ。']];
        f.omarTold = true;
        return [['npc', 'normal', '旅の人、ないしょの話があるんだ。'], ['npc', 'normal', 'きょうは、じいちゃんの最後の鷹くらべ。……ぼく、わざと負ける。指笛を早く吹いて、鷹を呼びもどすんだ。'], ['npc', 'normal', '四十年勝ちつづけたじいちゃんが、最後に負けるなんて、いやだもん。']];
      },
      judge(S) {
        const f = S.f;
        if (S.back && f.race) return [['npc', 'normal', '旅の人。ふたりが同時に指笛を吹いたのを、聞いたか？ ……そして、鷹がどちらも聞かなかったのを。'], ['npc', 'normal', '鷹は、人の小細工より、風を読む。']];
        if (S.back) return [['npc', 'normal', 'いい勝負だった。……孫のほうの鷹は、来年が楽しみだ。']];
        if (f.saeedTold && f.omarTold) { f.race = true;
          return [['npc', 'normal', '……鷹くらべを始める。あの砂丘の先から、この止まり木まで。'], ['me', '', '（二羽の鷹が、夕焼けの空へ放たれる）'], ['me', '', '（ピイッ。……ピイッ。祖父と孫の指笛が、ほとんど同時に、早すぎるほど早く鳴った）'], ['me', '', '（鷹は、二羽とも、指笛を聞かなかった。風に乗ったまま、まっすぐ飛んで）'], ['me', '', '（同じ止まり木に、羽を並べて降りた）'], ['npc', 'normal', '……同着。四十年の審判で、はじめてだ。']]; }
        return [['npc', 'normal', '鷹くらべの審判をしておる。……今夕の勝負は、見ものだぞ。'], ['npc', 'normal', '四十年負けなしの祖父と、はじめて鷹を持った孫だ。']];
      }
    }
  });

// ---------------------------------------------------------------- 51 ひと晩の隠し味（母のグヤーシュの味が出ない。足りなかったのは、時間だった）
  C.push({
    id: 'hungaria', shape: '時間が隠し味', name: 'ハンガリナ', sub: 'パプリカの平原', time: 'dusk', screens: 5, far: 'wheat_noon', timeBack: 'noon', map: [47.1, 19.5],
    hill: '#4a3a20', ground: ['#a09050', '#706030', '#b0a060'], tint: 'rgba(255,150,90,.06)', bscale: 1.0,
    props: [['haystack', 300, 120], ['bucket', 1250, 50], ['sunflowers', 2200, 130], ['well', 3300, 150], ['haystack', 4400, 130]],
    buildings: [['inn', 800, 0.9], ['thatched_farm', 2600, 0.9], ['house_small', 3900, 1.3]],
    npcs: [
      { id: 'laci', name: '食堂のラツィ', actor: 'chef', x: 1050, face: 1 },
      { id: 'erzsi', name: 'エルジおばさん', actor: 'granny_scarf', x: 2350, face: -1 },
      { id: 'peti', name: 'ペティ', actor: 'boy_cap', x: 3500, face: -1 }
    ],
    places: [{ id: 'pot', name: 'かまどの大鍋', x: 1300, verb: '味見する' }],
    weather: { clear: 6, wind: 2, drizzle: 2 },
    animals: [['rooster', 2000], ['hen', 2120], ['dog_bulldog', 3700], ['horse_bay', 4600, { mode: 'stay' }]],
    talk: {
      laci(S) {
        const f = S.f;
        if (S.back && f.tasted) return [['npc', 'normal', '……一晩、おいただけだった。母さんは、毎晩、あしたの分を煮ていたんだ。'], ['npc', 'normal', '三年、毎朝作りたてを出してた。いちばん大事なものを、毎朝、捨ててたわけだ。'], ['insight', '', '行きに足りなかった隠し味は、帰り道までの、ひと晩という時間だった。']];
        if (S.back) return [['npc', 'normal', '……店は、やっぱり閉めることにした。母さんの味が出せない食堂なんて、看板だけだ。']];
        if (f.lid) return [['npc', 'normal', 'ふたをして、火から下ろした。……あしたの朝、だれかが味見してくれたらな。']];
        if (f.laciTold && f.erzsiTold) { f.lid = true;
          return [['me', '', 'エルジさんが、お母さんは毎晩、あしたの分の鍋を煮ていたって。'], ['npc', 'normal', '……あしたの分？ 夜に作って、朝に出す？'], ['npc', 'normal', 'そういえば、母さんの鍋は、いつも朝には冷めてた。温めなおしてるだけだと思ってた。'], ['me', '', '（ラツィは、煮えたばかりの鍋に、ふたをした）'], ['npc', 'normal', '旅の人、帰りにまた寄ってくれ。……あしたの朝の味を、確かめてほしい。']]; }
        if (f.laciTold) return [['npc', 'normal', 'パプリカも、玉ねぎも、母さんと同じ店のを使ってる。……何が足りないんだ。']];
        f.laciTold = true;
        return [['me', '', '（食堂の前で、コック帽の男が、木のさじをくわえたまま、空をにらんでいる）'], ['npc', 'normal', '……ちがう。また、ちがう。'], ['npc', 'normal', '母さんのグヤーシュの味が、どうしても出ないんだ。三年、毎朝作ってる。'], ['npc', 'normal', '今週出せなかったら、店を閉める。……母さんの店を、母さんの味なしで続ける意味がない。']];
      },
      pot(S) {
        const f = S.f;
        if (S.back && f.lid) { f.tasted = true;
          return [['me', '', '（ひと晩おいた鍋を、温めなおして、ひと口）'], ['me', '', '（……ゆうべとは、ちがう。肉がやわらかくほどけて、パプリカの甘さが奥まで入っている）'], ['me', '', '（ラツィが、となりで、同じさじをくわえたまま、動かなくなった）']]; }
        if (S.back) return [['me', '', '（鍋は、からっぽで洗ってある）']];
        if (f.lid) return [['me', '', '（ふたの閉まった鍋から、まだ湯気がもれている）']];
        return [['me', '', '（ひと口もらう。……おいしい。でも、何かが角ばっている。辛さと甘さが、別々に舌に来る）']];
      },
      erzsi(S) {
        const f = S.f;
        if (S.back && f.tasted) return [['npc', 'normal', 'けさ、ラツィの店の前に、行列ができてたよ。……三年ぶりに、あの匂いがしたからね。']];
        if (S.back) return [['npc', 'normal', 'ラツィの店、閉まっちゃったんだって。……もったいないね。']];
        if (f.lid) return [['npc', 'normal', 'ラツィの台所、今夜は灯りが消えるのが早いね。……煮て、待つだけだからね。']];
        if (f.erzsiTold) return [['npc', 'normal', 'わたしも、あの人のグヤーシュは、いつも朝にもらってたよ。夜にもらったことは、一度もない。']];
        if (!f.laciTold) return [['npc', 'normal', 'いい夕方だね、旅の人。パプリカが、いちばん赤くなる時間だよ。']];
        f.erzsiTold = true;
        return [['npc', 'normal', 'ラツィの母さんのグヤーシュ？ ……うちは、となりだったからね。'], ['npc', 'normal', '材料なんて、ふつうのものさ。それより、あの人は、夜おそくまで台所に灯りがついてた。'], ['npc', 'normal', '「あしたの分を煮てるの」って、いつも言ってたよ。……朝は、温めるだけ。']];
      },
      peti(S) {
        const f = S.f;
        if (S.back && f.tasted) return [['npc', 'normal', 'けさのグヤーシュ、おかわりした！ ……おばあちゃんの味がするって、父ちゃんが泣いてた。']];
        if (S.back) return [['npc', 'normal', '食堂、閉まっちゃった。……あそこのパン、好きだったのに。']];
        return [['npc', 'normal', 'ラツィおじさんのグヤーシュ？ ……うーん、おいしいよ。'], ['npc', 'normal', 'でも、おばあちゃんのとは、ちがう。……どこがって聞かれても、わかんないけど。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 52 地図に載らない村（村を記事にしに来た記者が、高山病で村に助けられる）
  C.push({
    id: 'peruna', shape: '書かずにおく記事', name: 'ペルーナ', sub: '雲の上の村', time: 'morning', screens: 5, far: 'highland', timeBack: 'dusk', map: [-13.5, -72],
    hill: '#2a3424', ground: ['#7a7a4a', '#4a4a30', '#8a8058'], tint: 'rgba(220,230,255,.04)', bscale: 1.0,
    props: [['rock_moss', 300, 80], ['stone_well', 1400, 100], ['rock2', 2300, 90], ['bush', 3300, 90], ['rock', 4300, 70]],
    buildings: [['adobe', 800, 0.9], ['cl_hill_house', 2700, 0.9], ['adobe', 3900, 0.85]],
    npcs: [
      { id: 'felipe', name: '記者のフェリペ', actor: 'reporter', x: 1100, face: 1 },
      { id: 'mama', name: 'ママ・ロサリオ', actor: 'granny_andes', x: 2500, face: -1 },
      { id: 'nina', name: 'ニナ', actor: 'chullo', x: 3600, face: -1 }
    ],
    places: [{ id: 'note', name: '記者の手帳', x: 1300, verb: '見る', when: f => f.felipeSick }],
    weather: { clear: 5, fog: 3, wind: 2 },
    animals: [['llama', 1800, { mode: 'stay' }], ['llama', 3000], ['dog_spot', 2100], ['hawk', 2600, { mode: 'fly' }]],
    talk: {
      felipe(S) {
        const f = S.f;
        if (S.back && f.healed) return [['npc', 'normal', '記事は、書いたよ。題は「どこかにある村」。……村の名前も、道も、書かなかった。'], ['npc', 'normal', '編集長には怒られるだろうな。でも、あのお茶の味を、道しるべつきで売るわけにはいかない。']];
        if (S.back) return [['npc', 'normal', '……下の町へ戻る。記事は、書けなかった。頭が割れそうで、何も覚えていない。']];
        if (f.healed && !f.teaGiven) { f.teaGiven = true;
          return [['me', '', '（ママ・ロサリオのお茶を、ひと口ずつ飲ませる。草の匂いがする）'], ['me', '', '（しばらくすると、記者の唇に、色が戻ってきた）'], ['npc', 'normal', '……村の人が、これを？ おれは、この村を地図に載せに来たのに。'], ['npc', 'normal', '（記者は、手帳の「道の図」のページを、じっと見ている）']].map(l => l[2].startsWith('（記者') ? ['me', '', l[2]] : l); }
        if (f.healed) return [['npc', 'normal', '……ママ・ロサリオに、お茶の礼を言ってくれないか。おれの顔は、見たくないだろうから。']];
        if (f.felipeSick) return [['me', '', '（記者は、石に座りこんで、頭をかかえている。唇が、紫色だ）']];
        f.felipeSick = true;
        return [['me', '', '（山高帽の男が、手帳を開いたまま、ふらふらと坂を上ってくる）'], ['npc', 'normal', '旅の人……この村の名前を、知ってるか。どこの地図にも、載ってないんだ。'], ['npc', 'normal', '「雲の上の幻の村」。記事にすれば、町の新聞の一面だ。……下に道ができて、人がたくさん来るぞ。'], ['npc', 'normal', '……う。なんだ、頭が……。空気が、うすい……。']];
      },
      note(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（石の上に、手帳が置き忘れてある。……「道の図」のページだけ、きれいに破り取られている）']];
        if (f.healed) return [['me', '', '（手帳の最後のページに、大きな字で「どこかにある村」とだけ書いてある）']];
        return [['me', '', '（落ちた手帳に、走り書き。「道の図」「村の名前は？」「観光客が来れば、もうかる」）']];
      },
      mama(S) {
        const f = S.f;
        if (S.back && f.healed) return [['npc', 'normal', 'あの人、帰るとき、帽子をとって頭を下げていったよ。……記者ってのは、案外、礼儀正しいんだね。'], ['insight', '', '村を地図に載せに来た人は、村のお茶に助けられて、村の場所を書かずに帰った。']];
        if (S.back) return [['npc', 'normal', '記者さんは、ふらふらのまま、下りていったよ。……こわいね、いつか道ができるのかね。']];
        if (f.healed) return [['npc', 'normal', '……あの人が、村のことを書くなら、書くでいいさ。お茶を出したのは、困ってたからだよ。']];
        if (f.felipeSick) { f.healed = true;
          return [['me', '', '坂の下で、記者の人が倒れそうで。……この村のことを書きに来た人です。'], ['npc', 'normal', '……そうかい。村を地図に載せに来た人かい。'], ['me', '', '（ばあさんは、しばらく黙って、それから鍋に湯をわかしはじめた）'], ['npc', 'normal', 'この草のお茶を、ゆっくり飲ませな。……高い山に慣れてない人は、みんなああなる。客でも、記者でもね。']]; }
        return [['npc', 'normal', '旅の人かい。この村まで来る人は、めったにいないよ。……道が、ないからね。'], ['npc', 'normal', '道がないから、静かでいられる。……下の町の人は、そこがわからない。']];
      },
      nina(S) {
        const f = S.f;
        if (S.back && f.healed) return [['npc', 'normal', '記者のおじさん、わたしの名前だけ、手帳に書いていったの。「ニナ、九歳、リャマが好き」だって。……それだけ。']];
        if (S.back) return [['npc', 'normal', '下の町に道ができたら、学校に行けるって、父さんが。……でも、ばあちゃんは、いやだって。']];
        return [['npc', 'normal', 'この村、地図にないの。ないけど、ちゃんとあるの。'], ['npc', 'normal', '……地図に載ったら、どうなるのかな。いいことも、あるのかな。']];
      }
    }
  });

// ---------------------------------------------------------------- 53 八十歳の自転車（となり村の妹に会うため、おばあさんが自転車を習う）
  C.push({
    id: 'danmarka', shape: '年寄りがはじめて挑戦する', name: 'デンマルカ', sub: '花畑の自転車道', time: 'noon', screens: 5, far: 'flower', timeBack: 'dusk', map: [55.7, 10.2],
    hill: '#3a4a30', ground: ['#7a9a5a', '#4a6038', '#8aa068'], tint: 'rgba(255,240,210,.03)', bscale: 1.0,
    props: [['bush_berry', 300, 90], ['sunflowers', 1300, 130], ['signboard', 2100, 110], ['bush', 3200, 90], ['well', 4300, 150]],
    buildings: [['house_small', 700, 1.3], ['bakery', 1700, 0.9], ['nordic_red', 3800, 0.9]],
    npcs: [
      { id: 'karen', name: 'カーレンおばあさん', actor: 'granny_apron', x: 1000, face: 1 },
      { id: 'mads', name: '自転車屋のマス', actor: 'bikeman', x: 1500, face: -1 },
      { id: 'freja', name: 'フレデリク', actor: 'boy_sled', x: 2600, face: -1 }
    ],
    places: [{ id: 'lane', name: '花畑のまっすぐな道', x: 2900, verb: '支える', when: f => f.karenTold && f.madsTold }],
    weather: { clear: 6, wind: 3, drizzle: 1 },
    animals: [['cow', 3600, { mode: 'stay' }], ['duck', 2300], ['dog_pug', 1200]],
    talk: {
      karen(S) {
        const f = S.f;
        if (S.back && f.rode) return [['me', '', '（夕方の道の向こうから、自転車がよろよろと近づいてくる。……カーレンおばあさんだ）'], ['npc', 'normal', 'どいてー！ 止まり方を、まだ習ってないのー！'], ['me', '', '（おばあさんは、わたしの横を通りすぎて、垣根に、ふわっと突っこんだ）'], ['npc', 'normal', '……ふふ。妹の家まで、行ってきたよ。六十年ぶりにね。']];
        if (S.back) return [['npc', 'normal', '……やっぱり、八十で自転車は、むりだったね。バスを待つよ。日に一本だけど。']];
        if (f.rode) return [['npc', 'normal', '……手を、離してたのかい？ いつから？ ……言わないでおくれ、こわくなるから。']];
        if (f.karenTold) return [['npc', 'normal', 'マスの店で、いちばん低い自転車を借りたよ。……足が、地面にとどく。それだけが、救いだね。']];
        f.karenTold = true;
        return [['me', '', '（エプロン姿の小さなおばあさんが、料理のおたまを握ったまま、自転車屋の店先をにらんでいる）'], ['npc', 'normal', '旅の人、うしろを持っててくれないかい。……八十年、自転車に乗ったことがないんだ。'], ['npc', 'normal', 'となり村の妹が、寝こんでてね。バスは日に一本、それも行ってしまった。'], ['npc', 'normal', 'この国の人は、みんな自転車で行く。……わしだけ、こわくて、一度も乗らなかった。']];
      },
      mads(S) {
        const f = S.f;
        if (S.back && f.rode) return [['npc', 'normal', 'カーレンさんが、ブレーキの使い方を習いに来たよ。……順番が、ふつうと逆だね。']];
        if (S.back) return [['npc', 'normal', '自転車、返しに来たよ。乗らないまま。……来週、また貸すって言っといた。']];
        if (f.rode) return [['npc', 'normal', '離したんだな。……カーレンさん、気づいてなかったろう。みんな、気づかないんだ。']];
        if (f.madsTold) return [['npc', 'normal', 'カーレンさんは、子どものころ、自転車で転んだ妹を見て、こわくなったらしい。……その妹に、会いに行くんだと。']];
        f.madsTold = true;
        return [['npc', 'normal', 'カーレンさんに自転車を？ ……ああ、貸したよ。子ども用の、いちばん低いのを。'], ['npc', 'normal', '教え方かい？ うしろの荷台を持って、いっしょに走る。そして、本人に言わずに、そっと手を離す。'], ['npc', 'normal', '……みんな、そうやって乗れるようになった。おれも、うちの父さんに、そうされた。']];
      },
      freja(S) {
        const f = S.f;
        if (S.back && f.rode) return [['npc', 'normal', 'カーレンおばあちゃんが、ぼくより先に、となり村まで行ったんだよ！ ……ぼく、まだ補助輪なのに。']];
        if (S.back) return [['npc', 'normal', 'おばあちゃん、バス停で、ずっと座ってた。']];
        return [['npc', 'normal', 'カーレンおばあちゃん、自転車に乗るの？ ……ほんとに？'], ['npc', 'normal', 'ぼくはね、手を離されたとき、気づかなかったんだ。気づいたら、乗れてた。']];
      },
      lane(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（夕方の花畑の道に、細いタイヤのあとが、くねくねと東へ続いている）']];
        if (f.rode) return [['me', '', '（道の先に、小さな背中が、よろよろと遠ざかっていく）']];
        f.rode = true;
        return [['me', '', '（荷台をしっかり持って、いっしょに走る）'], ['npc', 'normal', 'は、離さないでおくれよ！ ぜったいだよ！'], ['me', '', '（十歩、二十歩。……ペダルが、少しずつ、まっすぐに回りはじめた）'], ['me', '', '（そっと、手を離す。……おばあさんは、気づかない）'], ['me', '', '（花畑のまっすぐな道を、小さな背中が、ひとりで遠ざかっていった）'], ['insight', '', '八十年のこわさは、うしろの手がいつ離れたか知らないまま、花畑の道に置いていかれた。']].map(l => l[0] === 'npc' ? ['me', '', '（「' + l[2] + '」）'] : l);
      }
    }
  });

  
// ---------------------------------------------------------------- 54 島を出る言葉（帰るために覚えた島の言葉は、「また来て」という意味だった）
  C.push({
    id: 'samoana', shape: '帰るための言葉を覚える', name: 'サモアナ', sub: '珊瑚の島', time: 'noon', screens: 5, far: 'sea_noon', timeBack: 'dusk', map: [-13.8, -172.1],
    hill: '#2a4a3a', ground: ['#e0d0a0', '#b8a478', '#ecdcb0'], tint: 'rgba(255,240,200,.03)', bscale: 1.0,
    props: [['palm', 300, 320], ['ship_boat', 1300, 70], ['palm', 2300, 300], ['leaf_boats', 3100, 40], ['palm', 4300, 320]],
    buildings: [['stilt_house', 800, 0.85], ['sea_stall', 2700, 0.9], ['stilt_house', 3900, 0.85]],
    npcs: [
      { id: 'sione', name: 'シオネおじさん', actor: 'islander', x: 1000, face: 1 },
      { id: 'kids', name: '浜の子どもたち', actor: 'boy_frog', x: 2000, face: -1 },
      { id: 'anna_n', name: '看護師のアンナ', actor: 'nurse', x: 3500, face: -1, when: (f, back) => !back || !f.annaOk }
    ],
    places: [{ id: 'walk_samoana', name: '浜の道', x: 2750, verb: '歩く' }],
    weather: { clear: 7, squall: 2, wind: 1 },
    animals: [['dog_brown', 1500], ['hen', 2400], ['turtle', 3200]],
    talk: {
      walk_samoana(S) {
        if (S.back) return [['me', '', '（帰りの浜の道。もう、歩幅と言葉の拍子が、ぴったり合っている）']];
        return [['me', '', '（浜の道を歩きながら、口の中で言葉をくり返す。……一歩ごとに、ひと音）']];
      },
      sione(S) {
        const f = S.f;
        if (S.back && f.annaOk) return [['npc', 'normal', 'アンナ先生、けさの船で、ちゃんと言っていったよ。島じゅうに聞こえる声でな。'], ['npc', 'normal', '……島の言葉は、「また来るね」って意味だ。島を出る人が、島に置いていく約束さ。'], ['me', '', '……ファアレ・マイ。（わたしも、この島に、置いていく）'], ['me', '', '（シオネおじさんが、ウクレレを止めて、大きく笑った）'], ['insight', '', '十年言えなかった言葉は、島を出る日に、戻ってくる約束になった。']];
        if (S.back && f.wordOk) return [['me', '', '……ファアレ・マイ。（こんどは、考える前に、口が動いた）'], ['npc', 'normal', '（シオネおじさんが、ウクレレを止めて、大きく笑った）'], ['npc', 'normal', 'ちゃんと言えたな！ ……それは、「また来るね」って意味だ。島を出る人が、島に言う約束さ。'], ['insight', '', '島を出るために覚えた言葉は、また来るという約束だった。']].map(l => l[2].startsWith('（シオネ') ? ['me', '', l[2]] : l);
        if (S.back) return [['npc', 'normal', '言葉、覚えたかい？ ……覚えてなくても、通っていい。ただ、島がちょっとさびしがるだけさ。']];
        if (f.sioneTold) return [['npc', 'normal', 'ファアレ・マイ。……口をまるくして、「ファ」。']];
        f.sioneTold = true;
        return [['me', '', '（花の首飾りのおじさんが、ウクレレを弾きながら、こちらに手をふっている）'], ['npc', 'normal', 'ようこそ！ この島の決まりを、教えてあげよう。'], ['npc', 'normal', '島から帰るときは、島の言葉をひとつ、言っていかなきゃいけない。「ファアレ・マイ」。'], ['npc', 'normal', '……言えなかったら？ ふふ、ずっと島にいることになるかもな。冗談だよ。半分はね。']];
      },
      kids(S) {
        const f = S.f;
        if (S.back && f.wordOk) return [['npc', 'normal', 'ファアレ・マイ！ ……旅の人、もう笑わないよ。上手になったもん。']];
        if (S.back) return [['npc', 'normal', 'ファーレ……マ……あはは！ 旅の人、まだ言えないの？']];
        if (f.practiced) { f.wordOk = true;
          return [['me', '', '……ファアレ・マイ。'], ['npc', 'normal', '……あ。言えた。'], ['npc', 'normal', '（子どもたちが、ぱちぱちと手をたたいた）'], ['npc', 'normal', 'アンナ先生より上手！ 先生、十年いるのに、まだ「ファーレ」って言うんだよ。']].map(l => l[2].startsWith('（子ども') ? ['me', '', l[2]] : l); }
        f.kidsLaugh = true;
        return [['me', '', '……ファーレ・マイ？'], ['npc', 'normal', 'あはははは！ ちがうちがう、それ「ぼくのお尻」って意味！'], ['me', '', '（子どもたちが、砂の上を転げまわって笑っている）'], ['npc', 'normal', '口をまるくして、「ファ」！ それから、ちょっと止まって、「アレ」！']];
      },
      anna_n(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……言えないまま、行くしかないわね。戻ってこられなくても、それも島の決まりだもの。']];
        if (f.annaOk) return [['npc', 'normal', '……言えた。十年かかった。あしたの船で、ちゃんと言ってくるわ。']];
        if (f.wordOk) { f.annaOk = true;
          return [['me', '', '子どもたちに笑われながら、言えるようになりました。……アンナさんも、いっしょに。'], ['npc', 'normal', '……あしたの船で、母のところへ帰るの。母が、もう長くないって。'], ['npc', 'normal', '言えないまま島を出た人は、もう戻ってこない。……島ではそう言われてるの。わたし、戻ってきたいのに。'], ['me', '', '（ふたりで、浜に向かって、何度も言う。ファ……、ひと息止めて、アレ・マイ）'], ['me', '', '（九回目で、アンナさんの声が、すっと通った）'], ['npc', 'normal', '……ファアレ・マイ。']]; }
        if (!f.kidsLaugh) return [['npc', 'normal', '島の看護師のアンナよ。十年前に、海の向こうから来たの。……あしたの船で、いったん島を出るの。']];
        f.practiced = true;
        return [['npc', 'normal', '子どもたちに笑われた？ ……わたしもよ。十年、ずっと。'], ['npc', 'normal', 'こつはね、「ファ」のあとで、息をひとつ止めるの。……わたしは、それができないんだけど。'], ['npc', 'normal', '……島の人たちは、わたしが言えないのを、ちょっと喜んでる気がするの。言えたら、帰っちゃうと思ってるのかしら。']];
      }
    }
  });

// ---------------------------------------------------------------- 55 台所の近道（スコールで足止めされた受験生を、郵便配達が家々の中を通して送る）
  C.push({
    id: 'vietna', shape: '人の家の中を通る近道', name: 'ベトナ', sub: 'スコールの街', time: 'morning', screens: 5, far: 'karst_morning', map: [21, 105.8],
    weather: { squall: 8, drizzle: 2 }, weatherBack: { clear: 7, drizzle: 1 },
    hill: '#24382a', ground: ['#6a7050', '#4a4a38', '#7a7a60'], tint: 'rgba(160,200,180,.05)', bscale: 1.0,
    props: [['bucket2', 600, 50], ['stool2', 1300, 40], ['rice_basket', 2300, 60], ['bucket', 3300, 50], ['palm', 4400, 300]],
    buildings: [['sea_twostory', 800, 0.9], ['sea_shop', 1700, 0.9], ['sea_tall', 2600, 0.9], ['sea_twostory', 3500, 0.9]],
    npcs: [
      { id: 'binh', name: '受験生のビン', actor: 'boy_student', x: 1000, face: 1 },
      { id: 'ba', name: '軒先のバーおばあさん', actor: 'granny_broom', x: 1450, face: -1 },
      { id: 'lan', name: '郵便配達のラン', actor: 'postwoman', x: 1900, face: -1 },
      { id: 'school', name: '試験の門番', actor: 'stationmaster', x: 4300, face: -1 }
    ],
    places: [{ id: 'kitchens', name: '家々の台所', x: 2900, verb: '通り抜ける', when: f => f.lanLead }],
    animals: [['chicks', 2200], ['cat_white', 3100], ['dog_spot', 3800]],
    talk: {
      binh(S) {
        const f = S.f;
        if (S.back && f.arrived) return [['npc', 'normal', '試験、受けられたよ。……答案のはしっこに、ちょっと魚醤のにおいがついてたけど。']];
        if (S.back) return [['npc', 'normal', '……間に合わなかった。来年、また受ける。軒下で、一年分の雨を見た気がする。']];
        if (f.arrived) return [['npc', 'normal', '……間に合った。人の家の台所を、五軒も通ってきた。']];
        if (f.binhTold) return [['npc', 'normal', '大通りは川みたい。……走ったら、答案より先に、ぼくがびしょぬれになる。']];
        f.binhTold = true;
        return [['me', '', '（スコールの軒下に、学生服の男の子が、本の包みを胸に抱いて立ちつくしている）'], ['npc', 'normal', '……九時から、中学の入学試験なんです。あと二十分。'], ['npc', 'normal', '大通りは膝まで水。回り道をしたら、一時間かかる。……三年、この日のために勉強したのに。']];
      },
      ba(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'けさは、うちの台所を、ずいぶんたくさんの足が通ったね。……泥の掃除は、ランにやらせたよ。']];
        return [['npc', 'normal', '雨宿りかい。ここの軒は広いから、遠慮しなさんな。'], ['me', '', '（おばあさんは、ほうきで、軒先に入ってくる水を、せっせと押しもどしている）'], ['npc', 'normal', 'この街のスコールは、一時間は止まないよ。……急ぐ人には、気の毒だがね。']];
      },
      lan(S) {
        const f = S.f;
        if (S.back && f.arrived) return [['npc', 'normal', '台所の道は、郵便配達だけのひみつだったんだけどね。……ま、一度くらいはいいか。']];
        if (S.back) return [['npc', 'normal', '雨の日の手紙は、乾かしてから配るの。……きょうは、ちょっと配達がおそくなった。']];
        if (f.lanLead) return [['npc', 'normal', 'ついてきて。靴は手に持って。……「失礼します」は、大きな声でね。']];
        if (!f.binhTold) return [['npc', 'normal', 'ふう、ずぶぬれ。……手紙だけは、かばんの中で無事よ。']];
        f.lanLead = true;
        return [['npc', 'normal', '試験？ 学校まで二十分？ ……ふうん。'], ['npc', 'normal', '大通りを通るから、遠いのよ。郵便配達の道を教えてあげる。'], ['npc', 'normal', 'この街の家は、裏の台所どうしがつながってるの。手紙を届けるうちに、通らせてもらうようになった。'], ['npc', 'normal', '五軒抜ければ、学校の裏門。……さあ、ふたりとも、ついてきて！']];
      },
      kitchens(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（晴れた台所の窓から、朝ごはんの湯気が流れてくる）']];
        if (f.arrived) return [['me', '', '（台所の戸の向こうから、まだ「がんばってね」の声が聞こえる）']];
        f.arrived = true;
        return [['me', '', '（ランのあとについて、裏戸をくぐる。……一軒目の台所では、おばさんがフォーを煮ていた）'], ['me', '', '（「失礼します！」「あら、ラン。試験の子？ がんばって！」）'], ['me', '', '（二軒目、三軒目。鍋をよけ、鶏をよけ、洗濯物の下をくぐる。だれもが、ひと言かけていく）'], ['me', '', '（五軒目の勝手口を出ると、学校の裏門だった。……鐘が、ちょうど鳴りはじめた）']];
      },
      school(S) {
        const f = S.f;
        if (S.back && f.arrived) return [['npc', 'normal', '台所から出てきた受験生は、四十年で初めてだ。……答案から、フォーのいいにおいがしたよ。'], ['insight', '', 'いちばんの近道は、道ではなく、街じゅうの台所の「がんばって」でできていた。']];
        if (S.back) return [['npc', 'normal', 'けさの試験は、雨で来られなかった子が多かったな。']];
        return [['npc', 'normal', '試験は九時。……門は、時間どおりに閉める。雨でも、晴れでもな。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 56 宿帳の帰りの欄（「帰りにまた泊まる」と書いた客を、宿は四十年待っていた）
  C.push({
    id: 'swissa', pace: 'dense', shape: '宿帳の帰りの欄', name: 'スイシア', sub: '峠の山小屋', time: 'dusk', screens: 5, far: 'snow_peaks_noon', timeBack: 'morning', map: [46.6, 8.2],
    hill: '#2a3438', ground: ['#6a8058', '#445438', '#7a9068'], tint: 'rgba(255,190,150,.05)', bscale: 1.0,
    props: [['pine', 300, 300], ['ship_bell', 1300, 130], ['haystack', 2300, 120], ['pine_snow', 3300, 320], ['rock_moss', 4400, 80]],
    buildings: [['lumber_hut', 800, 1.3], ['inn', 1900, 0.95], ['nordic_red', 3700, 0.85]],
    npcs: [
      { id: 'hans', name: '宿の主人ハンス', actor: 'innkeeper', x: 2150, face: -1 },
      { id: 'beat', name: '大工のベアト', actor: 'builder', x: 1100, face: 1 },
      { id: 'heidi', name: 'ハイニ（主人の孫）', actor: 'alpboy', x: 3000, face: -1 }
    ],
    places: [{ id: 'book', name: '宿帳', x: 2400, verb: '書く', when: f => f.hansTold }],
    weather: { clear: 5, snow: 3, fog: 2 },
    animals: [['cow', 2700, { mode: 'stay' }], ['dog_mastiff', 1600, { mode: 'stay' }], ['crow', 3900]],
    talk: {
      beat(S) {
        const f = S.f;
        if (S.back && f.backSigned) return [['npc', 'normal', '取り壊しはやめだ。……屋根を直すことになった。ハンスさんが、「帰りの欄に、まだ空きがある」ってさ。']];
        if (S.back) return [['npc', 'normal', '来月、宿をたたむそうだ。……おれは、壊す役だ。']];
        return [['me', '', '（大工が、宿の古い屋根を見上げて、首をふっている）'], ['npc', 'normal', '旅の人、この宿に泊まるのかい。……たぶん、最後の客の一人になるよ。'], ['npc', 'normal', '屋根も柱も、限界だ。ハンスさんは、来月で宿をたたむと言ってる。直すより、壊すほうが安い。']];
      },
      hans(S) {
        const f = S.f;
        if (S.back && f.backSigned) return [['npc', 'normal', '……帰りの欄に、あんたの名前が書いてある。'], ['npc', 'normal', '峠を越えて戻る客は多い。だが「東の端まで」と書いた客は、だれも戻らなかった。'], ['npc', 'normal', '……四十年で、あんたが最初だよ。'], ['npc', 'normal', 'あの人は、来なかった。……でも、あんたが来た。宿は、もう少し続けることにする。'], ['insight', '', '四十年空いていた帰りの欄は、わたしの名前で、はじめて閉じた。']];
        if (S.back) return [['npc', 'normal', 'おかえり。……帰りの欄に、書いていくかね。いや、むりにとは言わん。']];
        if (f.signed) return [['npc', 'normal', '帰りの欄は、空けておく。……あんたも、あの人みたいに、空けたままにならんでくれよ。']];
        if (f.hansTold) return [['npc', 'normal', '宿帳は、そこの台の上だ。名前と、どこへ行くか。それから、帰りに寄るかどうか。']];
        f.hansTold = true;
        return [['npc', 'normal', 'いらっしゃい。……宿帳に、名前を書いてくれるかね。'], ['npc', 'normal', 'この宿の宿帳には、欄が二つある。「行き」と「帰り」。峠を越える人は、たいてい戻ってくるからね。'], ['npc', 'normal', '……四十年前、「東の端まで歩いて、帰りにまた泊まる」と書いた旅人がおった。'], ['npc', 'normal', 'その人の帰りの欄は、まだ空いておる。……部屋も、そのままにしてある。それも、来月までだが。']];
      },
      book(S) {
        const f = S.f;
        if (S.back && !f.backSigned) { f.backSigned = true;
          return [['me', '', '（宿帳を開く。行きの欄に、自分の名前。そのとなりの帰りの欄は、空いている）'], ['me', '', '（ペンを取って、帰りの欄に、もう一度名前を書いた）'], ['me', '', '（ずっと前のページの、四十年空いたままの帰りの欄が、ふと目に入った）']]; }
        if (S.back) return [['me', '', '（帰りの欄に、インクがまだ乾ききっていない）']];
        if (f.signed) return [['me', '', '（行きの欄に、わたしの名前。帰りの欄は、空いている）']];
        f.signed = true;
        return [['me', '', '（古い宿帳。行きの欄は、びっしり。帰りの欄は、ところどころ空いている）'], ['me', '', '（行きの欄に、名前と「東の端まで」と書いた。……帰りの欄は、空けておく）']];
      },
      heidi(S) {
        const f = S.f;
        if (S.back && f.backSigned) return [['npc', 'normal', 'じいちゃん、ゆうべ、四十年前の客の部屋を開けて、窓をふいてたよ。……「また、だれか来るかもしれん」って。']];
        if (S.back) return [['npc', 'normal', '来月から、ぼくら下の町に住むんだって。……牛は、連れていけるかな。']];
        return [['npc', 'normal', 'じいちゃんの宿帳、見た？ ぼくが生まれた日も、書いてあるんだよ。「孫、来る」って。'], ['npc', 'normal', '……あの空いてる帰りの欄の人、どうして来なかったんだろう。']];
      }
    }
  });

// ---------------------------------------------------------------- 57 父の宝の地図（屋根裏の地図をたどると、子ども時代の父の手紙が埋まっていた）
  C.push({
    id: 'kiwia', pace: 'dense', shape: '宝の正体は親の子ども時代', name: 'ニュージーラ', sub: '羊の丘', time: 'noon', screens: 5, far: 'valley', timeBack: 'dusk', map: [-41.3, 174.8],
    hill: '#2a4a2a', ground: ['#6a9a50', '#446a34', '#7aaa60'], tint: 'rgba(255,250,220,.03)', bscale: 1.0,
    props: [['tree_green', 400, 280], ['rock_moss', 1600, 80], ['big_tree1', 2600, 330], ['rock2', 3400, 90], ['haystack', 4300, 120]],
    buildings: [['thatched_farm', 800, 0.9], ['sheep_pen', 3800, 0.9]],
    npcs: [
      { id: 'jack', name: 'ジャック', actor: 'boy_cap', x: 1000, face: 1 },
      { id: 'ruby', name: 'ルビー（ジャックの妹）', actor: 'schoolgirl', x: 1350, face: -1 },
      { id: 'dad', name: 'ジャックの父さん', actor: 'ranchhand', x: 3600, face: -1 }
    ],
    places: [
      { id: 'tree', name: '「巨人の木」', x: 2650, verb: '掘る', when: f => f.mapRead },
      { id: 'map', name: '屋根裏の地図', x: 1180, verb: '読む', when: f => f.jackTold }
    ],
    weather: { clear: 6, wind: 2, drizzle: 2 },
    animals: [['sheep', 3900], ['sheep', 4050], ['sheep', 4200], ['dog_spot', 3400], ['crow', 2000]],
    talk: {
      jack(S) {
        const f = S.f;
        if (S.back && f.dug) return [['npc', 'normal', '父さん、ゆうべ、箱の手紙を読んで、ずっと笑ってた。それから、ちょっと泣いてた。'], ['npc', 'normal', '……こんどは、ぼくたちの手紙を埋めるんだ。三十年後の、ぼくへ。']];
        if (S.back) return [['npc', 'normal', '宝、見つからなかった。……地図、まちがってたのかな。']];
        if (f.dug) return [['npc', 'normal', '金貨じゃなかった……。でも、なんか、父さんに見せたい。']];
        if (f.jackTold) return [['npc', 'normal', '地図、読める？ ぼくらの字じゃないんだ。すごく下手な字。']];
        f.jackTold = true;
        return [['me', '', '（男の子と女の子が、古い紙を地面に広げて、額をくっつけている）'], ['npc', 'normal', '旅の人！ 宝の地図、見つけたんだ！ 屋根裏の、古いトランクの底で！'], ['npc', 'normal', '「巨人の木」から、西へ十歩、羊一頭ぶん下。……でも、巨人の木って、どれ？'], ['npc', 'normal', 'あしたは羊の毛刈りで、一日じゅう手伝いなんだ。きょうしか、探せない！'], ['npc', 'normal', '……それに、丘の古い木、毛刈りが済んだら切るんだって。根っこごと。']];
      },
      ruby(S) {
        const f = S.f;
        if (S.back && f.dug) return [['npc', 'normal', '父さん、九歳のとき、羊を百頭数えたかったんだって。いま、三百頭いるよ。']];
        if (S.back) return [['npc', 'normal', '……あの地図、父さんに見せたら、変な顔してた。']];
        return [['npc', 'normal', '地図のすみに、名前が書いてあるの。「トム、九さい」。……トムって、だれ？'], ['npc', 'normal', '……父さんの名前も、トムなんだけど。まさかね。']];
      },
      map(S) {
        const f = S.f;
        if (S.back && f.dug) return [['me', '', '（地図は、缶といっしょに父さんの手に渡った。地面には、紙の四すみを押さえていた小石だけ）']];
        if (S.back) return [['me', '', '（地図は風にあおられて、すみの「トム、九さい」だけが、ぱたぱた見える）']];
        if (f.mapRead) return [['me', '', '（「巨人の木」の絵は、枝が一本だけ、ぐいっと横に突き出している）']];
        f.mapRead = true;
        return [['me', '', '（下手な字と、羊の絵がたくさん。丘の真ん中に、大きな木の絵）'], ['me', '', '（木の枝が一本だけ、ぐいっと横に突き出している。……丘の上の、あの大木に、そんな枝がある）']];
      },
      tree(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（大木の根もとに、掘りかえした跡。新しい土を、だれかがまた踏み固めてある）']];
        if (f.dug) return [['me', '', '（根もとの穴は、ふたりが埋め戻した）']];
        f.dug = true;
        return [['me', '', '（横に突き出た枝の下から、西へ十歩。……羊一頭ぶんの深さを、三人で掘る）'], ['me', '', '（かちん。さびたクッキーの缶が出てきた）'], ['me', '', '（中には、ビー玉が三つと、羊の毛のかたまりと、折りたたんだ手紙）'], ['me', '', '（「大人になったぼくへ。羊は百頭になった？ まだ、ひとりで寝られる？ トム、九さい」）']];
      },
      dad(S) {
        const f = S.f;
        if (S.back && f.dug) return [['npc', 'normal', '……三十年、すっかり忘れてた。あの木の下に、ぼくが埋まってたなんて。'], ['npc', 'normal', '木を起こす前で、よかった。……根っこごと、九歳のぼくを捨てるところだった。'], ['npc', 'normal', '羊は、三百頭になったよ。……ひとりで寝られるかは、まあ、聞かないでくれ。'], ['insight', '', '子どもたちが掘りあてた宝は、三十年前の、九歳の父親そのものだった。']];
        if (S.back) return [['npc', 'normal', 'あの地図？ ……どこかで見た気もするんだがな。思い出せない。']];
        return [['npc', 'normal', '旅の人、ジャックたちを見なかったか。毛刈りの準備を、手伝わせたいんだが。'], ['npc', 'normal', '丘の上の大木も、もう中が空っぽでな。毛刈りが済んだら、根っこごと起こす。'], ['npc', 'normal', '……宝の地図？ ははは、子どものころは、だれでも作るもんさ。おれも作った気がする。忘れたけど。']];
      }
    }
  });

  
// ---------------------------------------------------------------- 58 掃くものを残す（引退する掃除夫のために、町は散らかさない。それが、いちばん困らせた）
  C.push({
    id: 'wiena', shape: '最後の仕事をとっておく', name: 'オーストリカ', sub: '石だたみの都', time: 'morning', screens: 5, far: 'twilight', timeBack: 'dusk', map: [48.2, 16.4],
    hill: '#2a2a3a', ground: ['#9a9088', '#6a6058', '#aaa098'], tint: 'rgba(255,220,180,.04)', bscale: 1.0,
    props: [['tree_autumn', 400, 280], ['stool2', 1300, 40], ['tree_autumn', 2300, 300], ['wall_flowers', 3200, 110], ['tree_autumn', 4300, 290]],
    buildings: [['it_townhouse', 800, 0.9], ['bakery', 1800, 0.9], ['uk_terrace', 2800, 0.9], ['house_large', 3800, 0.9]],
    npcs: [
      { id: 'franz', name: '掃除夫のフランツ', actor: 'sweeper', x: 1000, face: 1 },
      { id: 'mitzi', name: 'パン屋のミッツィ', actor: 'baker_girl', x: 2000, face: -1 },
      { id: 'otto', name: 'オットー（郵便局の子）', actor: 'greenboy', x: 3500, face: -1 }
    ],
    places: [{ id: 'leaves', name: '石だたみの通り', x: 2600, verb: '見る' }],
    weather: { clear: 5, wind: 4, drizzle: 1 },
    animals: [['dog_dane', 1500], ['crow', 2800], ['cat_white', 3900]],
    talk: {
      franz(S) {
        const f = S.f;
        if (S.back && f.leafPlan) return [['npc', 'normal', '……落ち葉が、一枚ずつ、手紙つきだった。「四十年ありがとう」「坂のところ、助かりました」。'], ['npc', 'normal', '町じゅうの戸口から一枚ずつ。……ぜんぶ掃いて、ぜんぶ持って帰った。'], ['insight', '', '掃除夫への最後の贈り物は、掃いて集められる、ひと通りぶんの落ち葉だった。']];
        if (S.back) return [['npc', 'normal', '……最後の日に、掃くものがひとつもなかった。いい町だ。いい町だが。']];
        if (f.franzTold) return [['me', '', '（フランツさんは、ほうきを持ったまま、きれいすぎる通りを、端から端まで見わたしている）']];
        f.franzTold = true;
        return [['me', '', '（ほうきとちり取りを持ったおじいさんが、石だたみの真ん中で、ぽつんと立っている）'], ['npc', 'normal', '……旅の人、この通りに、ごみが落ちていないかね。葉っぱ一枚でも。'], ['npc', 'normal', 'きょうで、四十年の掃除の仕事が終わりなんだ。……なのに、けさから、町に何も落ちていない。'], ['npc', 'normal', '最後の日くらい、ゆっくり掃いて終わりたかったんだがね。']];
      },
      mitzi(S) {
        const f = S.f;
        if (S.back && f.leafPlan) return [['npc', 'normal', 'ゆうべ、掃いておこうって言い出したの、わたしなの。……よかれと思って。'], ['npc', 'normal', 'だから、うちのは長く書いた。「ごめんなさい。それと、四十年ぶんの朝のパン、焼きたてで待ってます」']];
        if (S.back) return [['npc', 'normal', 'ぴかぴかの町でお別れ。……でもフランツさん、さびしそうだったわ。']];
        if (f.leafPlan) return [['npc', 'normal', '落ち葉に手紙！ ……オットーが、町じゅうに知らせて回ってるわ。']];
        if (!f.franzTold) return [['npc', 'normal', 'おはよう、旅の人。きょうは町じゅう、早起きして掃除したのよ。フランツさんの最後の日だから。']];
        return [['npc', 'normal', 'フランツさんの最後の日でしょう。町じゅうで決めたの。ゆっくり休んでもらおうって。'], ['npc', 'normal', 'だから、ゆうべから、みんなで自分の家の前を掃いたのよ。……葉っぱ一枚、残さずに。']];
      },
      leaves(S) {
        const f = S.f;
        if (S.back && f.leafPlan) return [['me', '', '（夕方の通りは、やっぱりきれいだ。……ただ、ほうきの跡が、ていねいに一本ずつ残っている）']];
        if (S.back) return [['me', '', '（通りは、朝と同じに、ぴかぴかのまま）']];
        return [['me', '', '（並木は、こんなに葉を落としているのに、石だたみには一枚もない）'], ['me', '', '（……どの家の戸口にも、落ち葉を詰めた袋が、こっそり置いてある）']];
      },
      otto(S) {
        const f = S.f;
        if (S.back && f.leafPlan) return [['npc', 'normal', '三百枚くらい集まったよ。フランツさん、一枚ずつ、ゆっくり掃いてた。……ぜんぶ読みながら。']];
        if (S.back) return [['npc', 'normal', 'フランツさん、ほうきを返しに来たよ。……一度も使ってない顔をしてた。']];
        if (f.leafPlan) return [['npc', 'normal', '書けた人から、戸口の前に一枚ずつ！ ……ぼく、まだ十軒しか回れてない！']];
        if (!f.franzTold) return [['npc', 'normal', 'フランツさん、きょうで終わりなんだって。……ぼく、毎朝、あの人のほうきの音で起きてたんだ。']];
        f.leafPlan = true;
        return [['me', '', 'フランツさん、掃くものがなくて、困っていました。……最後の日くらい、ゆっくり掃いて終わりたいって。'], ['npc', 'normal', '……え。きれいにしたら、喜ぶと思ってた。'], ['npc', 'normal', 'そうだ！ 落ち葉を、一枚ずつ置いてもらおう。葉っぱに、ありがとうって書いて。'], ['npc', 'normal', 'ぼく、町じゅうに知らせてくる！ 郵便局の子は、足が速いんだ！']];
      }
    }
  });

// ---------------------------------------------------------------- 59 壁の向こうの遊び相手（知らないふりを、おたがいに続けていた）
  C.push({
    id: 'maltia', shape: '壁の向こうの遊び相手', name: 'マルティア', sub: '石垣の島', time: 'noon', screens: 5, far: 'sea_noon', timeBack: 'dusk', map: [35.9, 14.5],
    hill: '#8a7a5a', ground: ['#c8b088', '#a08860', '#d8c098'], tint: 'rgba(255,230,180,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 220], ['stone_well', 1200, 90], ['tree_olive', 2600, 240], ['wall_flowers', 3000, 110], ['tree_green', 4300, 260]],
    buildings: [['med_white', 700, 0.9], ['caravan_wall', 1900, 0.9], ['gr_chapel', 2700, 0.85], ['es_white', 3600, 0.9]],
    npcs: [
      { id: 'ninamt', name: 'ニーナ', actor: 'braidgirl', x: 1000, face: 1 },
      { id: 'carmela', name: 'カルメラばあさん', actor: 'fisher_granny', x: 2400, face: -1 },
      { id: 'salvu', name: 'サルヴじいさん', actor: 'wheelchair', x: 3400, face: -1 }
    ],
    places: [{ id: 'walk_maltia', name: '石垣ぞいの坂道', x: 2900, verb: '歩く' }, { id: 'wall', name: '高い石垣', x: 1800, verb: '見る' }],
    weather: { clear: 6, wind: 3 },
    animals: [['cat_calico', 1500], ['hen', 2900], ['dog_spot', 4000]],
    talk: {
      walk_maltia(S) {
        if (S.back) return [['me', '', '（帰りの石垣ぞい。ボールの道はまっすぐ一本。人の道は、ぐるりと遠回りだ）']];
        return [['me', '', '（石垣にそって、ぐるりと回る。……向こう側の門まで、子どもの足なら、ずいぶん遠い）']];
      },
      ninamt(S) {
        const f = S.f;
        if (f.ballBack) {
          if (f.ninaGot && S.back) return [['npc', 'normal', 'さっき、紙を巻いて投げたの。……石垣の向こうで、だれかが、はなをすすってた。']];
          if (f.ninaGot) return [['npc', 'normal', '石垣の上で、レモンの枝がゆれてる。……向こうで、聞いてるのかな。']];
          f.ninaGot = true;
          return [['me', '', '（赤いボールと、レモンを渡す。……だれが返したかは、言わずに）'], ['npc', 'normal', '……ありがとう。あのね、旅の人。ほんとは、知ってたの。'], ['npc', 'normal', 'レモンの木があるの、この島じゃサルヴさんちだけだもん。'], ['npc', 'normal', 'サルヴさん、子どものふりしてるでしょ。だから、わたしも知らないふりしてたの。'], ['npc', 'normal', '……お別れは、紙に書いて巻いて投げる。「サルヴさんへ。夏休みには、また投げにくるね」'], ['insight', '', '石垣ごしの遊び相手は、知らないふりを、おたがいに続けてくれていた。']];
        }
        if (S.back) return [['npc', 'normal', '……ボール、まだ返ってこない。向こうの子、もう遊ぶの、いやになったのかな。']];
        if (f.ninaTold) return [['npc', 'normal', '石垣、ぐるっと回れば向こうに出られるよ。わたしは、井戸より先、行っちゃだめなの。']];
        f.ninaTold = true;
        return [['me', '', '（女の子が、空っぽの両手を、石垣のほうへ伸ばしたまま立っている）'], ['npc', 'normal', '旅の人。毎日三時に、この石垣の向こうへボールを投げるの。'], ['npc', 'normal', 'すぐ投げ返してくれるの。ときどき、レモンが一個、くっついてくる。'], ['npc', 'normal', '……でも、きょうは返ってこない。向こうの子、どうしたんだろう。'], ['npc', 'normal', '来週、本島に引っ越すの。……その前に、一回でいいから、お別れを言いたいのに。'], ['npc', 'normal', '見たことないの。声も聞いたことない。……見てきてくれる？']];
      },
      wall(S) {
        const f = S.f;
        if (S.back && f.ballBack) return [['me', '', '（石垣の向こうで、車いすのきしむ音。……だれかが、こちら側の音を待っている）']];
        if (S.back) return [['me', '', '（石垣の上に、レモンの枝の先だけが、のぞいている）']];
        return [['me', '', '（大人の背の倍はある石垣。上から、レモンの枝が一本だけ、こちらへはみ出している）'], ['me', '', '（石のすき間に、赤いゴムのかすが、いくつもこびりついている。……何年ぶんだろう）']];
      },
      carmela(S) {
        const f = S.f;
        if (S.back && f.ballBack) return [['npc', 'normal', 'サルヴが、庭の石垣のきわまで出てきてるよ。……あんなとこ、何年ぶりかね。']];
        if (S.back) return [['npc', 'normal', '石垣の向こう？ ……あの人、きょうは窓も開けてないね。']];
        if (!f.ninaTold) return [['npc', 'normal', 'いい風だろう。この島の石垣は、風よけなんだよ。人よけじゃない。']];
        return [['npc', 'normal', 'あの高い石垣の向こうは、サルヴの庭さ。レモンの木のある家。'], ['npc', 'normal', '脚を悪くしてから、門の外へ出なくなってね。……子どもなんか、いない家だよ。']];
      },
      salvu(S) {
        const f = S.f;
        if (S.back && f.ballBack) return [['npc', 'normal', '……三時は、とうに過ぎたな。あの子、待ちくたびれていないかね。'], ['npc', 'normal', 'あの子、来週ここを出るそうだ。……それまでに、肩、治さんとな。']];
        if (S.back) return [['npc', 'normal', '……ボールは、そこの棚にある。投げられないなら、もう終わりだ。']];
        if (f.salvuMet) return [['npc', 'normal', 'ボール、届けてくれたかね。……わしのことは、言わんでくれよ。']];
        if (!f.ninaTold) return [['npc', 'normal', '……旅の人か。うちの庭は、レモンしかないよ。']];
        f.salvuMet = true; f.ballBack = true;
        return [['me', '', '（車いすのおじいさんが、ひざの上に、赤いボールをのせている）'], ['npc', 'normal', '……あの子に、頼まれたのか。きょうは、肩が上がらなくてな。'], ['npc', 'normal', 'あの子は、向こうに同い年の友だちがいると思っとる。……がっかりさせたくない。'], ['npc', 'normal', 'これを、あの子に。レモンもつけて。……だれが返したかは、内緒だ。'], ['me', '', '（赤いボールと、レモンを一個、あずかった）']];
      }
    }
  });

// ---------------------------------------------------------------- 60 まちがいを模様にする（ほどかずに、もう一本足す）
  C.push({
    id: 'persia', shape: 'まちがいを模様にする', name: 'ペルシャナ', sub: '絨毯の村', time: 'morning', screens: 5, far: 'mountains', timeBack: 'dusk', map: [34.0, 51.4],
    hill: '#6a5040', ground: ['#b89870', '#8a6a48', '#c8a880'], tint: 'rgba(255,210,170,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 230], ['mint_table', 1300, 60], ['textile_stall', 2400, 140], ['stone_well', 3100, 90], ['tree_green', 4300, 270]],
    buildings: [['mideast_white', 700, 0.9], ['adobe', 1800, 0.9], ['in_market', 2900, 0.85], ['mideast_white', 3800, 0.9]],
    npcs: [
      { id: 'leila', name: 'レイラ', actor: 'hijab', x: 900, face: 1 },
      { id: 'dariush', name: '絨毯屋のダリウシュ', actor: 'turban', x: 2000, face: -1 },
      { id: 'maryam', name: 'マルヤムばあさん', actor: 'granny_scarf', x: 3400, face: -1 }
    ],
    places: [{ id: 'rug', name: '店先の古い絨毯', x: 2500, verb: '見る' }],
    weather: { clear: 6, wind: 3, drizzle: 1 },
    animals: [['cat_persian', 1500], ['donkey', 2800], ['rooster', 4000]],
    talk: {
      leila(S) {
        const f = S.f;
        if (f.river && S.back) return [['npc', 'normal', '二本めの青、あと半分。……夕方の糸は、川の色がちょっと深く見えるね。']];
        if (f.river) return [['npc', 'normal', '反対がわにも、青を一列！ ……二本で、川にする！ 手、止まらない！']];
        if (f.grannyTold) {
          f.river = true;
          return [['me', '', 'おばあさんの最初の絨毯にも、青い一列があるそうです。……ほどかなかったって。'], ['npc', 'normal', '……おばあちゃんも？ ほどかずに、どうしたの？'], ['me', '', '反対がわにも、もう一本、足したそうです。'], ['npc', 'normal', '……もう一本。そっか。一本だと、まちがい。二本だと……。'], ['npc', 'normal', '川！ 花の野原を流れる、青い川にする！'], ['npc', 'normal', '花嫁さんの家の前にも、ほんとうに川が流れてるの。……ぴったり。'], ['insight', '', 'まちがいは、ほどかずに、もう一本足すと、模様になる。']];
        }
        if (S.back) return [['npc', 'normal', '……ほどくのは、一週間かかる。あしたには、間に合わない。']];
        if (f.leilaTold) return [['npc', 'normal', 'おばあちゃんには、まだ言えない。……わたしの、はじめての絨毯なのに。']];
        f.leilaTold = true;
        return [['me', '', '（女の子が、機の前で手を止めて、糸の一列をじっとにらんでいる）'], ['npc', 'normal', '旅の人、見て、ここ。赤のはずが、一列だけ、青になってる。'], ['npc', 'normal', 'あしたの朝、いとこの嫁入りに持っていくの。……はじめて、ひとりで織った絨毯。'], ['npc', 'normal', 'ほどいたら、一週間かかる。……おばあちゃんに、どう言えばいいの。']];
      },
      dariush(S) {
        const f = S.f;
        if (S.back && f.grannyTold) return [['npc', 'normal', 'ばあさん、きょうは孫の機のほうを、わざと見ないようにしてる。……わざとらしくてね。']];
        if (S.back) return [['npc', 'normal', '夕方の糸は、色がよく見えん。織るのは、朝のうちさ。']];
        return [['npc', 'normal', 'いらっしゃい。店先の古いのは、マルヤムばあさんの絨毯だよ。'], ['npc', 'normal', 'ばあさんのは、どれも一か所だけ、どこかがちがう。……わざとだって言う人もいる。']];
      },
      rug(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（夕日のなかで、古い絨毯の、さかさまの星がひとつ、光っている）']];
        f.rugSeen = true;
        return [['me', '', '（赤と紺の、星の模様。……すみのひとつだけ、星がさかさまだ）'], ['me', '', '（となりの絨毯は、鳥が一羽だけ、反対を向いている。……たしかに、どれも一か所ずつ）']];
      },
      maryam(S) {
        const f = S.f;
        if (S.back && f.grannyTold) return [['npc', 'normal', 'あの子の母さんの嫁入りの絨毯にも、わたしの青が二列あるのよ。'], ['npc', 'normal', '……あの子は、まだ知らない。いつか、自分で見つけるでしょう。']];
        if (S.back) return [['npc', 'normal', 'レイラ、夕ごはんにも来ないの。……あの子、なにか困ってるのね。']];
        if (!f.leilaTold) return [['npc', 'normal', 'おはよう。孫が、はじめての絨毯を仕上げているのよ。……のぞいちゃだめって言われてるの。']];
        if (!f.rugSeen) return [['npc', 'normal', 'レイラが、困った顔？ ……店先の、わたしの古い絨毯を見てきてごらんなさい。']];
        f.grannyTold = true;
        return [['npc', 'normal', '……さかさまの星を見たのね。あれは、わざとよ。まちがいのない絨毯は、息ができないの。'], ['npc', 'normal', 'でも、いちばん最初のは、ほんとうのまちがいだった。青を一列、まちがえた。'], ['npc', 'normal', 'ほどかないで、反対のはしにも、青を一列足したの。……そうしたら、模様になった。'], ['npc', 'normal', 'わたしから聞いたって、言わなくていいのよ。あの子が、自分で決めればいい。']];
      }
    }
  });

// ---------------------------------------------------------------- 61 探し物を隠したのは本人（針の飛ぶところを、生の音で埋める）
  C.push({
    id: 'kubana', pace: 'dense', shape: '探し物を隠したのは本人', name: 'キューバナ', sub: '色の港町', time: 'noon', screens: 5, far: 'beach_noon', timeBack: 'dusk', map: [23.1, -82.4],
    hill: '#5a7a8a', ground: ['#c8a878', '#a08058', '#d8b888'], tint: 'rgba(255,220,170,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['stool2', 1300, 40], ['palm', 2400, 320], ['wall_painting', 3100, 120], ['palm', 4300, 290]],
    buildings: [['br_townhouse', 800, 0.9], ['mx_house', 1800, 0.9], ['sea_twostory', 2800, 0.9], ['br_townhouse', 3800, 0.9]],
    npcs: [
      { id: 'pepe', name: 'ペペ', actor: 'boy_kite', x: 900, face: 1 },
      { id: 'rosacu2', name: 'ロサばあちゃん', actor: 'es_granny', x: 1350, face: -1, when: (f, back) => back && f.cu_liveFill },
      { id: 'chucho', name: '太鼓のチューチョ', actor: 'drummer', x: 2100, face: -1 },
      { id: 'rosacu', name: 'ロサばあちゃん', actor: 'es_granny', x: 3500, face: -1 }
    ],
    places: [{ id: 'hatbox', name: '窓ぎわの帽子箱', x: 3300, verb: '見る', when: f => f.cu_chuchoTold }],
    weather: { clear: 6, wind: 2, squall: 1 },
    animals: [['cat_orange', 1500], ['rooster', 2700], ['dog_brown', 4000]],
    talk: {
      rosacu2(S) {
        return [['me', '', '（ロサばあちゃんが、広場のはしで、そっと立っている）'], ['npc', 'normal', '……ペペの手、じいさんと同じ角度で上がるのね。ここからなら、よく見える。']];
      },
      pepe(S) {
        const f = S.f;
        if (f.cu_liveFill && !f.cu_gave) {
          f.cu_gave = true;
          return [['me', '', '（レコードを渡す。……どこにあったかは、言わずに）'], ['npc', 'normal', 'あった！ ……どこに？ いいや、聞かない。楽団のとこへ走る！'], ['npc', 'normal', '今夜は、ぼくが針を置く係だ。二番の頭で、太鼓に合図する。……じいちゃんの代わりに。']];
        }
        if (S.back && f.cu_liveFill) return [['npc', 'normal', '針を置く練習、十回やった。二番の頭で手を上げると、太鼓がぴたっと入るんだ。'], ['npc', 'normal', '……じいちゃんの歌と、いまの太鼓が、つながって聞こえた。'], ['npc', 'normal', '……あれ。広場のはしにいるの、ばあちゃん？ ……手、ふってる。ぼくのほう、見てたんだ。']];
        if (S.back) return [['npc', 'normal', '……レコード、どこにもない。今夜のパーティー、じいちゃんの歌なしで始まっちゃう。']];
        if (f.cu_liveFill) return [['npc', 'normal', '楽団、二番の頭だけ、何回もやりなおしてる。……なんでそこだけ？']];
        if (f.cu_pepeTold) return [['npc', 'normal', '楽団は、夕方までに曲を覚えなきゃいけないんだ。……時間がない！']];
        f.cu_pepeTold = true;
        return [['me', '', '（男の子が、家じゅうの引き出しを開けっぱなしにして、通りに座りこんでいる）'], ['npc', 'normal', '旅の人！ 今夜、ばあちゃんの八十のお祝いなんだ。'], ['npc', 'normal', 'じいちゃんが若いころ、ばあちゃんのために歌って、レコードにした曲がある。世界に一枚だけ。'], ['npc', 'normal', '楽団がそれを聞いて、今夜、生で演奏するはずだった。……なのに、レコードが消えた。'], ['npc', 'normal', '夕方までに見つけないと、楽団が曲を覚えられない！']];
      },
      chucho(S) {
        const f = S.f;
        if (S.back && f.cu_liveFill) return [['npc', 'normal', '二番の頭、四小節だけ、針が飛ぶ。……そこは、おれたちが叩く。じいさんの声の続きを。']];
        if (S.back) return [['npc', 'normal', '曲なしでも、なにか叩くさ。……でも、あの曲じゃなきゃ、ロサは踊らない。']];
        if (f.cu_liveFill) return [['npc', 'normal', 'ロサが、二番の頭を練習しとけって？ ……六十年ぶりの注文だ。叩いてやるさ。']];
        if (f.cu_chuchoTold) return [['npc', 'normal', '帽子箱は、ロサの家の窓ぎわさ。……あそこだけ、日が当たらない。']];
        f.cu_chuchoTold = true;
        return [['npc', 'normal', 'あのレコード？ 一度だけ、ロサの家で聞いたことがある。'], ['npc', 'normal', '……二番に入るところで、針が飛ぶんだ。傷がある。じいさんの、いちばんいいところで。'], ['npc', 'normal', 'ロサは、あのとき、すぐ針を上げた。……それきり、だれにも聞かせなくなった。'], ['npc', 'normal', '帽子箱を探してみな。ロサの大事なものは、昔から、ぜんぶそこだ。']];
      },
      hatbox(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（帽子箱は、ふたを開けたまま。中には、薄紙だけが、レコードの形にへこんで残っている）']];
        f.cu_boxSeen = true;
        return [['me', '', '（開いた窓の奥に、色あせた帽子箱。薄紙に包んで、レコードが一枚）'], ['me', '', '（紙に、ふるえた字で「わたしの歌」。……隠したのは、ロサばあちゃん本人だ）']];
      },
      rosacu(S) {
        const f = S.f;
        if (S.back && f.cu_liveFill) return [['npc', 'normal', '……あの人の声の、飛んだところに、いまの太鼓が入るのね。'], ['npc', 'normal', '六十年、そこだけ聞けなかった。今夜は、そこで踊るわ。'], ['insight', '', '傷のある歌は、隠さなくていい。飛んだところは、いま生きている音で埋められる。']];
        if (S.back) return [['npc', 'normal', 'パーティー？ ……ええ、行くわよ。歌がなくても、ケーキはあるもの。']];
        if (f.cu_liveFill) return [['npc', 'normal', '……チューチョに、二番の頭を練習しておけって、伝えてちょうだい。']];
        if (!f.cu_boxSeen) return [['npc', 'normal', 'あら、旅の人。ペペが騒いでるでしょう。……あの子には、悪いことをしてるの。']];
        f.cu_liveFill = true;
        return [['npc', 'normal', '……見つけちゃったのね。そう、隠したのは、わたし。'], ['npc', 'normal', 'あの人の歌の、いちばんいいところで、針が飛ぶの。……みんなの前で、あれを聞くのがこわかった。'], ['me', '', 'チューチョさんが言っていました。……飛ぶところは、楽団が叩けるって。'], ['npc', 'normal', '……あの人の声の続きを、いまの人が？ ……それなら、聞ける気がする。'], ['npc', 'normal', 'レコードは、ペペに持っていって。わたしから、だなんて言わないで。']];
      }
    }
  });

// ---------------------------------------------------------------- 62 数え歌の数が合わない（消えた一頭は、孫の行く先で数えられていた）
  C.push({
    id: 'namibia', shape: '数え歌の数が合わない', name: 'ナミビナ', sub: '赤い砂の村', time: 'noon', screens: 5, far: 'red_rocks_noon', timeBack: 'dusk', map: [-19.5, 13.5],
    hill: '#8a4a30', ground: ['#c87a50', '#a05a38', '#d88a60'], tint: 'rgba(255,190,140,.06)', bscale: 1.0,
    props: [['tree_dead', 400, 260], ['rock2', 1400, 80], ['cactus', 2300, 150], ['rock', 3200, 70], ['tree_dead', 4300, 280]],
    buildings: [['adobe', 700, 0.85], ['thatched_farm', 1700, 0.85], ['kr_school', 3600, 0.85]],
    npcs: [
      { id: 'tuli', name: 'トゥリ', actor: 'tribekid', x: 900, face: 1 },
      { id: 'meme', name: 'メメばあちゃん', actor: 'granny_andes', x: 2000, face: -1 },
      { id: 'mwalimu', name: '寄宿学校の先生', actor: 'teacher', x: 3400, face: -1 }
    ],
    places: [{ id: 'hoof', name: '東へのびる足あと', x: 2700, verb: '見る' }],
    weather: { clear: 7, wind: 3 },
    animals: [['cow', 1300], ['cow', 1450], ['hawk', 2600], ['cow', 3800]],
    talk: {
      tuli(S) {
        const f = S.f;
        if (f.nmTeacher && !f.nmVerse) {
          f.nmVerse = true;
          return [['me', '', 'ナンガは、学校にいました。……あした入る子みんなに、毎朝ミルクを出すそうです。'], ['npc', 'normal', '……ぼくの学校？ ばあちゃん、ナンガで、ぼくの学校代を……。'], ['npc', 'normal', 'だから十二番、歌えなかったんだ。……歌ったら、泣くから。'], ['npc', 'normal', 'じゃあ、十二番、つくりなおす。「学校のナンガ、白いしっぽ」。'], ['npc', 'normal', 'ぼくが、あっちで数える。……そしたら、数え歌は、ちゃんと十二になる。'], ['insight', '', '数え歌から消えた一頭は、孫の行く先で、まだ数えられていた。']];
        }
        if (S.back && f.nmVerse) return [['npc', 'normal', '十一番まで歌って、それから、十二番。「学校のナンガ、白いしっぽ」。'], ['npc', 'normal', '……あしたから、ぼくが毎朝、ナンガを数える番なんだ。']];
        if (S.back) return [['npc', 'normal', '……もうすぐ日が沈む。夜は、ハイエナが出る。ナンガ、どこ行ったんだ。']];
        if (f.nmVerse) return [['npc', 'normal', '十二番、つくりなおす！ ……「学校のナンガ」。ばあちゃんに、教えてやるんだ。']];
        if (f.nmTuli) return [['npc', 'normal', '足あと、東へ続いてる。……ぼくは、牛囲いを見てなきゃ。']];
        f.nmTuli = true;
        return [['me', '', '（男の子が、牛囲いの柵に足をかけて、牛の背中を指で数えている）'], ['npc', 'normal', '旅の人。ばあちゃんは毎晩、数え歌で牛を数えるんだ。一番から十二番まで。'], ['npc', 'normal', '十二番は「白いしっぽのナンガ」。……けさ、ばあちゃん、十二番を飛ばして、歌い終わった。'], ['npc', 'normal', 'いま数えたら、十一頭。ナンガがいない。……日が沈む前に見つけないと。'], ['npc', 'normal', 'ぼく、あしたから、遠くの学校に行くんだ。その前に、ちゃんと十二頭にしておきたい。']];
      },
      meme(S) {
        const f = S.f;
        if (S.back && f.nmVerse) return [['npc', 'normal', '……トゥリが、十二番を、つくりなおしたって？ あの子の声で、聞かせてもらおうかね。']];
        if (S.back && f.nmTeacher) return [['npc', 'normal', '学校の先生に、会ったのかい。……あの子には、あしたの朝、わたしから言うつもりだったのよ。']];
        if (S.back) return [['npc', 'normal', '……十二番はね、もう歌わないの。歌わなくていい番なのよ。']];
        if (!f.nmTuli) return [['npc', 'normal', '暑いだろう。日陰に入りな。……牛は、日が傾いたら帰ってくる。']];
        return [['npc', 'normal', 'ナンガ？ ……あの子は、いい牛だったよ。よく乳の出る、白いしっぽの。'], ['npc', 'normal', '……「だった」なんて言っちゃったね。孫には、言わないでおくれ。']];
      },
      hoof(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（東への足あとの上に、学校へ向かう、小さな靴のあとが重なっている）']];
        return [['me', '', '（ひづめのあとが一頭ぶん、東へ。……となりに、大人のサンダルのあとが並んでいる）'], ['me', '', '（迷った牛の足あとじゃない。だれかが、つないで連れていった）']];
      },
      mwalimu(S) {
        const f = S.f;
        if (S.back && f.nmTeacher) return [['npc', 'normal', '白いしっぽの牛は、名前を変えずに飼います。「ナンガ」のまま。……そう、伝えてください。']];
        if (S.back) return [['npc', 'normal', 'あしたの朝は、新入生が来ます。……ミルクの用意は、もうできていますよ。']];
        if (f.nmTeacher) return [['npc', 'normal', '入学の名簿に、トゥリの名前があります。……学費は、牛一頭で払われました。']];
        f.nmTeacher = true;
        return [['me', '', '（学校の庭で、白いしっぽの牛が草をはんでいる。首の札に、ふるえた字で「トゥリの分」）'], ['npc', 'normal', 'その札ですか。けさ、メメさんが牛を連れてきて、自分で結んでいきました。'], ['npc', 'normal', '寄宿の子どもたちに、毎朝ミルクを出してもらいます。……あしたから、その孫の分も。'], ['npc', 'normal', 'メメさんは、孫には言わないでくれと。……でも、旅の人は、孫じゃありませんね。']];
      }
    }
  });

// ---------------------------------------------------------------- 63 こっそりの練習は町じゅうに聞こえていた（隠れて重ねた音を、町はもう覚えていた）
  C.push({
    id: 'tunisia', shape: 'こっそりの練習は町じゅうに聞こえていた', name: 'チュニジナ', sub: '青い扉の町', time: 'noon', screens: 5, far: 'sea_noon', timeBack: 'dusk', map: [36.9, 10.3],
    hill: '#6a8aa0', ground: ['#d8c8a8', '#b0a080', '#e8d8b8'], tint: 'rgba(200,230,255,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['wall_flowers', 1200, 110], ['stone_well', 1800, 90], ['palm', 2900, 290], ['wall_flowers', 4200, 110]],
    buildings: [['med_white', 700, 0.9], ['mideast_white', 1500, 0.9], ['es_white', 2700, 0.9], ['med_white', 3700, 0.9]],
    npcs: [
      { id: 'amina', name: 'アミーナおばさん', actor: 'levant_woman', x: 900, face: 1 },
      { id: 'karim', name: 'カリム', actor: 'boy_student', x: 2600, face: -1 },
      { id: 'youssef', name: 'ラッパのユーセフじいさん', actor: 'teaseller', x: 3500, face: -1 }
    ],
    places: [{ id: 'walk_tunisia', name: '井戸のある路地', x: 3050, verb: '歩く' }, { id: 'cistern', name: '古い貯水槽の入り口', x: 1850, verb: '見る' }],
    weather: { clear: 7, wind: 3 },
    animals: [['cat_white', 1300], ['donkey', 3100], ['cat_calico', 4100]],
    talk: {
      walk_tunisia(S) {
        if (S.back) return [['me', '', '（夜の路地。井戸の口から、かすかに、港の歌がのぼってくる）']];
        return [['me', '', '（路地のあちこちに、ふたをした井戸。……耳を近づけながら歩くと、どの井戸も、地面の下でつながっている気がする）']];
      },
      amina(S) {
        const f = S.f;
        if (S.back && f.tn_yes) return [['npc', 'normal', '合図の三つめで裏返るんでしょう。……町じゅう、そこで歌いだすつもりよ。']];
        if (S.back) return [['npc', 'normal', '合図なしで灯すしかないわね。……毎年、あの音が楽しみだったのに。']];
        if (f.tn_yes) return [['npc', 'normal', 'カリムが吹くの？ ……三つめが裏返ったら、わたし、いちばんに歌うわ。']];
        if (f.tn_amina) return [['npc', 'normal', 'じつはね、あの下手なラッパ、毎晩、窓を開けて聞いてたの。……三つめで、つい笑っちゃう。']];
        f.tn_amina = true;
        return [['me', '', '（女の人が、青い扉の前で、手書きのびらを見つめて、ため息をついている）'], ['npc', 'normal', '旅の人。今夜は港の灯り祭り。ラッパの合図で、船がいっせいに灯りをつけるの。'], ['npc', 'normal', '毎年吹くユーセフじいさんが、きのう前歯が抜けて、吹けなくなっちゃった。'], ['npc', 'normal', 'ふしぎなのよ。この一か月、夜になると、町の下からラッパの音がするの。'], ['npc', 'normal', '……下手なの。三つめの音で、いつも裏返る。でも、だれが吹いてるのか、わからない。']];
      },
      cistern(S) {
        const f = S.f;
        if (S.back && f.tn_yes) return [['me', '', '（貯水槽の入り口に、だれかが、青い扉と同じ色のリボンを結んでいった）']];
        if (S.back) return [['me', '', '（石段の下は、しんとしている。今夜は、だれも吹かないらしい）']];
        return [['me', '', '（石段が、地面の下へ降りている。古い貯水槽の入り口だ）'], ['me', '', '（石段の途中に、ラッパの吹き口を磨く布が、ひとつ落ちている）']];
      },
      karim(S) {
        const f = S.f;
        if (f.tn_old && !f.tn_yes) {
          f.tn_yes = true;
          return [['me', '', 'ユーセフさんが言っていました。三つめの音で、町じゅうがくすっと笑って、一緒に口ずさむって。'], ['npc', 'normal', '……え。聞こえてたの？ 地面の下なのに？'], ['me', '', '貯水槽は、町じゅうの井戸とつながっているそうです。'], ['npc', 'normal', '……じゃあ、一か月ぶん、ぜんぶ。裏返るところも、ぜんぶ。'], ['npc', 'normal', '……わかった。吹く。裏返ったら、みんなが歌ってくれるんでしょ。'], ['insight', '', '隠れて重ねた練習を、町じゅうが、とっくに一緒に覚えていた。']];
        }
        if (S.back && f.tn_yes) return [['npc', 'normal', '三つめ、裏返った。……そしたら港じゅうが歌って、船の灯りが、いっせいについた。']];
        if (S.back) return [['npc', 'normal', '……ラッパ？ 持ってないよ。ぼく、なんにも吹けないし。']];
        if (f.tn_yes) return [['npc', 'normal', '日が沈んだら、港の先で吹く。……三つめ、わざと裏返そうかな。']];
        if (f.tn_karim) return [['npc', 'normal', '……貯水槽？ 知らない。ぼく、あそこには、行ってない。']];
        f.tn_karim = true;
        return [['me', '', '（男の子が、背中に布の包みを隠して、壁にもたれている。金色のはしがのぞく）'], ['npc', 'normal', '旅の人。……ねえ、夜に、変な音、聞こえたりする？'], ['npc', 'normal', '聞こえないよね。地面の下なら、だれにも聞こえないもんね。'], ['npc', 'normal', '……なんでもない。祭りなんて、ぼく、関係ないし。']];
      },
      youssef(S) {
        const f = S.f;
        if (S.back && f.tn_yes) return [['me', '', '（港のほうから、ラッパ。三つめで、ぷわっと裏返る。……町じゅうの歌声が、それを追いかける）'], ['npc', 'normal', '……聞こえるか。わしの耳でも、ちゃんと聞こえる。あの裏返り、わしの若いころと、そっくりじゃ。']];
        if (S.back) return [['npc', 'normal', '今夜は、合図なしか。……地面の下の音も、きのうから止まっとる。']];
        if (f.tn_old) return [['npc', 'normal', 'わしのラッパも貸すぞ。……あの子のより、ちと、裏返りにくい。']];
        if (!f.tn_amina) return [['me', '', '（おじいさんが、口を手でおさえて、ふがふが笑っている）'], ['npc', 'normal', 'ふぁふぁ。旅の人か。歯が一本、休みをとってな。']];
        f.tn_old = true;
        return [['me', '', '（前歯の抜けたおじいさんが、窓辺でラッパを磨いている）'], ['npc', 'normal', 'ふぁふぁ。歯が一本、休みをとってな。今夜の合図は、吹けんのじゃ。'], ['npc', 'normal', '代わり？ もう、おる。毎晩、地面の下から聞こえとる。カリムじゃよ。'], ['npc', 'normal', '三つめで裏返るたびに、町じゅうがくすっと笑って、それから一緒に口ずさむ。'], ['npc', 'normal', '本人は、だれにも聞かれとらんと思っとる。……伝えてやってくれんか。']];
      }
    }
  });

// ---------------------------------------------------------------- 64 動物が助けを呼びに来た（言葉のない使いが、いちばん確かだった）
  C.push({
    id: 'bhutan', shape: '動物が助けを呼びに来た', name: 'ブータナ', sub: '祈りの旗の谷', time: 'noon', screens: 5, far: 'snow_peaks_noon', timeBack: 'dusk', map: [27.5, 90.4],
    hill: '#4a6a5a', ground: ['#7a8a5a', '#5a6a40', '#8a9a6a'], tint: 'rgba(220,235,255,.05)', bscale: 1.0,
    props: [['pine', 400, 300], ['prayer_flags', 1700, 220], ['rock_moss', 2600, 110], ['pine_snow', 3100, 300], ['prayer_flags', 4200, 230]],
    buildings: [['house_small', 700, 0.9], ['pk_mountain', 2300, 0.85], ['lumber_hut', 3700, 0.85]],
    npcs: [
      { id: 'pema', name: 'ペマばあちゃん', actor: 'herbgranny', x: 900, face: 1 },
      { id: 'tashi', name: '小僧のタシ', actor: 'almsmonk', x: 2400, face: -1 },
      { id: 'dorji', name: 'ドルジじいさん', actor: 'oldman', x: 3500, face: -1 }
    ],
    places: [{ id: 'flags', name: '道に落ちた祈りの旗', x: 1750, verb: '見る' }],
    weather: { clear: 4, wind: 4, snow: 2 },
    animals: [['yak', 1150, { mode: 'stay' }], ['crow', 2700], ['yak', 3300, { mode: 'stay' }]],
    talk: {
      pema(S) {
        const f = S.f;
        if (S.back && f.bt_done) return [['npc', 'normal', 'ノルブが毛布を取りに来て、あんたまで連れていったのかい。'], ['npc', 'normal', '……子ヤクの名前？ じいさんが決めたのかい。「ペマ」？ まったく、あの人は。']];
        if (S.back) return [['npc', 'normal', '……雪の雲が、峠まで来てる。じいさん、ひと晩、外で過ごす気かね。']];
        if (f.bt_done) return [['npc', 'normal', '子ヤクが生まれた？ ……あのじいさん、今夜は、子ヤクの横で寝る気だね。']];
        if (f.bt_blanket) return [['npc', 'normal', 'ノルブ、あんたが毛布を持ったら、さっさと坂を登りだしたよ。……ついていっておくれ。']];
        f.bt_blanket = true;
        return [['me', '', '（おばあさんが、戸口で、ヤクの鼻づらを押し返している）'], ['npc', 'normal', '旅の人。うちのノルブが、昼に一頭だけ、山から帰ってきたの。'], ['npc', 'normal', 'じいさんは、ゆうべから上の小屋。……今夜は雪が来る。わたしの脚じゃ、登れない。'], ['npc', 'normal', 'それにこの子、戸口の毛布の箱を、角でつついてばかり。……何が言いたいんだか。'], ['me', '', '（毛布をひと抱え取り出すと、ノルブは鼻を鳴らして、坂のほうへ向きを変えた）']];
      },
      flags(S) {
        const f = S.f;
        if (S.back && f.bt_done) return [['me', '', '（落ちていた旗は、だれかが結びなおしてある。風に、五色がそろって鳴る）']];
        if (S.back) return [['me', '', '（落ちた旗の上に、うっすらと雪が積もりはじめている）']];
        return [['me', '', '（祈りの旗のひもが一本、道に落ちている。ヤクの角に引っかけて、ちぎれたらしい）'], ['me', '', '（ノルブが立ち止まって、こちらをふり返る。……ついてこいと、言っているみたいだ）']];
      },
      tashi(S) {
        const f = S.f;
        if (S.back && f.bt_done) return [['npc', 'normal', '子ヤクが生まれたって？ ……あしたの朝のお祈り、ひとつ増やします。']];
        if (S.back) return [['npc', 'normal', 'お寺の鐘、もう鳴らしました。雪の前の鐘です。……みんな、家に入る時間。']];
        return [['npc', 'normal', 'ドルジさん？ けさ、上の小屋で、母ヤクのそばにしゃがんでました。'], ['npc', 'normal', '子が生まれそうだから、離れられないって。……ノルブに何か言ってましたよ。'], ['npc', 'normal', 'ノルブは、毎朝ペマさんが毛布を干すのを、じっと見てるんです。どこにあるか、知ってるんですよ。']];
      },
      dorji(S) {
        const f = S.f;
        if (S.back && f.bt_done) return [['npc', 'normal', '子ヤクは、毛布の中で寝とる。……ばあさんの名前をつけた。怒られるかな。']];
        if (S.back) return [['npc', 'normal', '……毛布はまだか。ノルブのやつ、ちゃんと家に着いたかな。']];
        if (f.bt_done) return [['npc', 'normal', '雪がやんだら、三頭で下りる。ノルブと、母さんと、ちびと。']];
        if (!f.bt_blanket) return [['me', '', '（おじいさんが、母ヤクの横にしゃがみこんで、手をこすり合わせている）'], ['npc', 'normal', '……旅の人か。すまんが、いまは、ここを離れられん。']];
        f.bt_done = true;
        return [['me', '', '（小屋のわきで、母ヤクが横たわり、生まれたての子ヤクが、雪の中でふるえている）'], ['npc', 'normal', '……毛布！ ノルブ、ほんとに持ってこさせたのか。'], ['npc', 'normal', '「毛布を取ってこい」と言って帰したんだ。……ヤクにだぞ。半分は、やけくそさ。'], ['me', '', '（毛布でくるむと、子ヤクのふるえが、ゆっくり止まった）'], ['npc', 'normal', 'ノルブのやつ、手伝いまで連れてきた。……手紙より、よっぽど確かだ。'], ['insight', '', '言葉を持たない使いは、言われたことに、自分で一つ足して帰ってきた。']];
      }
    }
  });

// ---------------------------------------------------------------- 65 ふたりの記憶はどちらも正しかった（ちがっていたのは、木のあった年だけ）
  C.push({
    id: 'georgia', shape: 'ふたりの記憶はどちらも正しかった', name: 'ジョージナ', sub: 'くるみの谷', time: 'noon', screens: 5, far: 'vineyard_morning', timeBack: 'dusk', map: [41.7, 44.8],
    hill: '#5a6a40', ground: ['#9a8a60', '#7a6a40', '#aa9a70'], tint: 'rgba(255,230,190,.05)', bscale: 1.0,
    props: [['tree_green', 400, 290], ['clay_oven', 1200, 100], ['stump2', 1650, 60], ['tree_old_roots', 2700, 310], ['grape_vat', 4200, 80]],
    buildings: [['house_small', 700, 0.9], ['it_tuscan', 2100, 0.85], ['house_large', 3700, 0.85]],
    npcs: [
      { id: 'nino', name: 'ニノおばあさん', actor: 'ru_granny', x: 900, face: 1 },
      { id: 'giorgi', name: 'ギオルギじいさん', actor: 'oldsmith', x: 2300, face: -1 },
      { id: 'tamar', name: 'タマルおばあさん', actor: 'granny_apron', x: 3500, face: -1 }
    ],
    places: [{ id: 'stump', name: '大きな切り株', x: 1650, verb: '見る' }],
    weather: { clear: 6, wind: 3, drizzle: 1 },
    animals: [['rooster', 1400], ['dog_spot', 2600], ['sheep', 4100]],
    talk: {
      nino(S) {
        const f = S.f;
        if (S.back && f.gj_walnut) return [['npc', 'normal', 'タマルが、くるみを割りに来たの。五十年ぶりに、並んで台所に立ったわ。'], ['npc', 'normal', '……あの子、くるみの殻を割るのが、わたしより下手。そこだけは、昔のまま。']];
        if (S.back) return [['npc', 'normal', '……パンは焼いたわ。くるみ入りでね。タマルは、きっと手をつけない。']];
        if (f.gj_nino) return [['npc', 'normal', '小さいころ、母さんの横で、くるみを割る係だったの。……指が覚えてるのよ、あの殻の音。']];
        f.gj_nino = true;
        return [['me', '', '（おばあさんが、かまどの前で、こねた生地を、こぶしでぎゅっと押している）'], ['npc', 'normal', '旅の人。今夜は、孫娘の婚礼。うちの母さんのパンを焼くの。'], ['npc', 'normal', '母さんのパンには、くるみが入ってた。まちがいない。わたしは、この舌で覚えてる。'], ['npc', 'normal', 'なのに妹のタマルは、くるみなんか入ってなかったって。……それで、ひと月、口もきいてない。'], ['npc', 'normal', 'かまどは一つ。夕方までに一回しか焼けない。……どっちかが、婚礼でむくれることになるのよ。']];
      },
      stump(S) {
        const f = S.f;
        if (S.back && f.gj_walnut) return [['me', '', '（切り株のわきの若木に、だれかが、婚礼の白いリボンを結んでいった）']];
        if (S.back) return [['me', '', '（切り株の上に、くるみの殻がひとつ。夕日で、まだあたたかい）']];
        return [['me', '', '（両手を広げても足りない、大きな切り株。まん中に、雷に打たれたような黒い割れ目）'], ['me', '', '（すぐわきに、背丈ほどの若いくるみの木が、一本だけ育っている）']];
      },
      giorgi(S) {
        const f = S.f;
        if (S.back && f.gj_walnut) return [['npc', 'normal', '若木のくるみが、婚礼のパンに入る。……親の木も、文句はなかろう。']];
        if (S.back) return [['npc', 'normal', '姉妹げんかか。……あの家は、昔から、パンのことになると、ゆずらん。']];
        if (f.gj_giorgi) return [['npc', 'normal', 'くるみは、その袋ぶん持っていけ。若木の、はじめての実だ。']];
        f.gj_giorgi = true;
        return [['npc', 'normal', '切り株を見たかね。あれは、谷でいちばんのくるみの木だった。'], ['npc', 'normal', 'タマルが生まれた年の冬に、雷で割れてな。切るしかなかった。'], ['npc', 'normal', 'それから何年も、谷には、くるみがなかった。……パンにも、入れようがなかったろう。'], ['npc', 'normal', 'わきの若木は、わしが、親の木の実から育てた。ことし、はじめて実をつけた。持っていけ。'], ['me', '', '（くるみを、ひと袋あずかった）']];
      },
      tamar(S) {
        const f = S.f;
        if (S.back && f.gj_walnut) return [['npc', 'normal', '姉さん、殻を割るのが、昔からうまいのよ。……くやしいから、言わないけど。']];
        if (S.back) return [['npc', 'normal', '……くるみ入り？ 知らないわ。わたしの母さんのパンには、入ってなかった。']];
        if (f.gj_walnut) return [['npc', 'normal', 'くるみ、割ってから行くわ。……姉さんのかまどに、ふたり分の手で。']];
        if (!f.gj_giorgi) return [['me', '', '（おばあさんが、くるみ割り器を、引き出しの奥へしまいこんでいる）'], ['npc', 'normal', '姉さんの使い？ ……パンに、くるみなんか、入ってなかったわよ。']];
        f.gj_walnut = true;
        return [['npc', 'normal', '……くるみの木が、わたしの生まれた冬に？'], ['npc', 'normal', 'じゃあ、姉さんが小さいころは、入ってたのね。わたしが食べたのは、くるみのないパン。'], ['npc', 'normal', 'ふたりとも、母さんのパンを、ちゃんと覚えてたんだわ。……ずるい、姉さんだけ。'], ['npc', 'normal', 'そのくるみ、半分は、わたしが割る。母さんのパンを、ふたつ合わせて焼くの。'], ['insight', '', 'ふたりの記憶は、どちらも正しかった。ちがっていたのは、木のあった年だけだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 66 手放すのが遅れていたのは人のほう（鷹は、とっくに決めていた）
  C.push({
    id: 'kazakh', pace: 'dense', shape: '手放すのが遅れていたのは人のほう', name: 'カザフナ', sub: '鷹の草原', time: 'noon', screens: 5, far: 'highland', timeBack: 'dusk', map: [43.2, 76.9],
    hill: '#6a7a50', ground: ['#a0a070', '#7a7a50', '#b0b080'], tint: 'rgba(255,230,190,.05)', bscale: 1.0,
    props: [['rock', 600, 80], ['haystack', 1500, 120], ['rock2', 2700, 110], ['cairn_built', 2850, 120], ['rock_moss', 4200, 90]],
    buildings: [['yurt', 800, 0.9], ['yurt_smoke', 1900, 0.9], ['stable', 3800, 0.85]],
    npcs: [
      { id: 'erlan', name: 'エルラン', actor: 'herdboy', x: 900, face: 1 },
      { id: 'aigul', name: 'アイグル（エルランの母）', actor: 'scarfwoman', x: 2000, face: -1 },
      { id: 'bolat', name: '鷹使いのボラトじいさん', actor: 'falconer', x: 3500, face: -1 }
    ],
    places: [{ id: 'ridge', name: '高い岩場', x: 2800, verb: '見上げる' }],
    weather: { clear: 6, wind: 4 },
    animals: [['horse_bay', 1300], ['hawk', 2850, { mode: 'fly' }], ['sheep', 3200], ['horse', 4100]],
    talk: {
      erlan(S) {
        const f = S.f;
        if (f.kz_grand && !f.kz_yes) {
          f.kz_yes = true;
          return [['me', '', '岩場の上で、野生の鷹が二羽、輪をかいていました。……アクは、毎夕そこを見ているそうです。'], ['me', '', 'それと、おじいさんは、ほんとうは去年、放すはずだったそうです。'], ['npc', 'normal', '……じいちゃんも、放したくなかったの？ 一年も？'], ['npc', 'normal', '……アクは、とっくに決めてたんだ。決められなかったのは、ぼくたちのほう。'], ['npc', 'normal', 'わかった。フードは、ぼくがはずす。……最後に、目を見て、いってらっしゃいって言う。'], ['insight', '', '手放すのが遅れていたのは、鷹ではなく、人のほうだった。']];
        }
        if (S.back && f.kz_yes) return [['npc', 'normal', 'フードをはずしたら、アク、一回だけふり返った。……それから、岩場まで、まっすぐ。']];
        if (S.back) return [['npc', 'normal', '……日が沈んだら、アクを放すんだって。ぼく、見に行かないから。']];
        if (f.kz_yes) return [['npc', 'normal', '夕方、岩場の下で。……泣かないように、いまから練習しとく。']];
        if (f.kz_erlan) return [['npc', 'normal', 'じいちゃんに言ってよ。アクは、ぼくたちといたいんだって。']];
        f.kz_erlan = true;
        return [['me', '', '（男の子が、革の小さなフードを、両手でにぎりしめている）'], ['npc', 'normal', '旅の人。じいちゃんが、きょうの日暮れに、鷹のアクを山へ放すって言うんだ。'], ['npc', 'normal', '十年いっしょに狩りをしたら、山に返す。そういう決まりなんだって。'], ['npc', 'normal', 'でも、アクは、ぼくたちといたいんだ。……だから、フード、隠してきた。'], ['npc', 'normal', 'じいちゃんに言ってよ。旅の人の言うことなら、聞くかもしれない。']];
      },
      aigul(S) {
        const f = S.f;
        if (S.back && f.kz_yes) return [['npc', 'normal', '今夜は、鷹の止まり木が空っぽね。……あしたから、エルランが羊の番をするって。']];
        if (S.back) return [['npc', 'normal', '日が沈むわ。……あの子、フードを持ったまま、どこへ行ったのかしら。']];
        if (!f.kz_erlan) return [['npc', 'normal', 'いらっしゃい。お茶をどうぞ。……鷹？ 奥の岩場のほうに、いるかもね。']];
        return [['npc', 'normal', 'フードを隠した？ ……あの子らしいわ。'], ['npc', 'normal', 'でもね、アクは、このひと月、夕方になると、岩場のほうばかり見てるのよ。']];
      },
      ridge(S) {
        const f = S.f;
        if (S.back && f.kz_yes) return [['me', '', '（夕焼けの岩場の上を、鷹が三羽、輪をかいている）'], ['me', '', '（アラビアナの砂丘では、鷹が、人のあいだに降りてきた。……ここの鷹は、空へ帰る）']];
        if (S.back) return [['me', '', '（岩場の上を、二羽の鷹が、日の沈むほうへ帰っていく）'], ['me', '', '（アラビアナの砂丘では、鷹が、人のあいだに降りてきた。……ここの鷹は、空へ帰る）']];
        f.kz_ridge = true;
        return [['me', '', '（見上げると、岩場の上で、野生の鷹が二羽、ゆっくり輪をかいている）'], ['me', '', '（足もとの石の上に、大きな羽根が一本。……アクのものとは、色がちがう）']];
      },
      bolat(S) {
        const f = S.f;
        if (S.back && f.kz_yes) return [['npc', 'normal', 'フードは、エルランがはずした。……わしより、ずっと上手にな。']];
        if (S.back) return [['npc', 'normal', '……フードがないと、アクを岩場まで運べん。今夜は、無理かもしれんな。']];
        if (f.kz_grand) return [['npc', 'normal', '十年前、アクを山から連れてきたのは、わしと、まだ赤ん坊のエルランだった。']];
        if (!f.kz_ridge) return [['me', '', '（おじいさんの腕の上で、大きな鷹が、遠くの岩場をじっと見ている）'], ['npc', 'normal', '……旅の人。この鷹の見ているほうを、見てきたかね。']];
        f.kz_grand = true;
        return [['me', '', '（おじいさんの腕の上で、大きな鷹が、遠くの岩場をじっと見ている）'], ['npc', 'normal', '岩場の二羽を見たか。……アクは、ひと月前から、あれを見とる。'], ['npc', 'normal', 'ほんとうは、去年の春に放すはずだった。……わしが、決められなんだ。一年、のばした。'], ['npc', 'normal', 'エルランは、わしが鷹を追い出すと思うとる。……逆だよ。わしが、引きとめとった。'], ['npc', 'normal', 'あの子に、伝えてくれんか。わしが言うと、言い訳に聞こえる。']];
      }
    }
  });

// ---------------------------------------------------------------- 67 ゆずり合いで止まった橋（まん中で会えば、どちらも先ではない）
  C.push({
    id: 'papua', pace: 'pass', shape: 'ゆずり合いで止まった橋', name: 'パプアナ', sub: 'つり橋の谷', time: 'noon', screens: 5, far: 'rainforest_noon', timeBack: 'dusk', map: [-6.0, 145.0],
    hill: '#2a5a3a', ground: ['#6a7a40', '#4a5a30', '#7a8a50'], tint: 'rgba(200,255,200,.04)', bscale: 1.0,
    props: [['palm', 400, 300], ['bush', 1200, 80], ['rice_basket', 1500, 60], ['bush_berry', 3300, 80], ['palm', 4300, 290]],
    buildings: [['stilt_house', 750, 0.85], ['rope_bridge_fixed', 2300, 0.9], ['stilt_house', 3900, 0.85]],
    npcs: [
      { id: 'kopa', name: '西の村のコパ', actor: 'feather', x: 1000, face: 1 },
      { id: 'tobi', name: 'トビ', actor: 'islandboy', x: 3000, face: -1 },
      { id: 'wena', name: '東の村のウェナ', actor: 'tribewarrior', x: 3600, face: -1 }
    ],
    places: [{ id: 'bridge', name: 'つり橋', x: 2300, verb: '見る' }],
    weather: { clear: 4, drizzle: 3, squall: 1 },
    animals: [['hen', 1300], ['chicks', 1380], ['dog_puppy', 3200]],
    talk: {
      kopa(S) {
        const f = S.f;
        if (f.pp_east && !f.pp_yes) {
          f.pp_yes = true;
          return [['me', '', '東の村も、同じことを言っていました。「客を先に通すのが礼儀だ」と。'], ['me', '', 'それで、トビという子が言ったんです。まん中で会えばいいのに、って。'], ['npc', 'normal', '……まん中？ どちらも、先ではない。どちらも、客ではない。'], ['npc', 'normal', 'ふむ。子どもの言うことは、ときどき、長老より礼儀正しい。'], ['npc', 'normal', '芋を担げ！ 東の村と、同時に渡る。橋のまん中で、交換だ！'], ['insight', '', 'ゆずり合いで止まった橋は、まん中で会うことで、やっと動いた。']];
        }
        if (S.back && f.pp_yes) return [['npc', 'normal', '橋のまん中で、ウェナと肩がぶつかった。……橋がゆれて、ふたりで手すりにしがみついたよ。']];
        if (S.back) return [['npc', 'normal', '日が沈む。……今年の芋の交換は、また来年か。']];
        if (f.pp_yes) return [['npc', 'normal', '芋は重いぞ。……まん中まで、だれよりも先に着いてやる。いや、同時にだったな。']];
        if (f.pp_kopa) return [['npc', 'normal', '東の村が先に渡れば、すぐにでも迎える。……向こうが動かんのだ。']];
        f.pp_kopa = true;
        return [['me', '', '（羽根飾りの男の人が、芋の山の前で、腕を組んで橋の向こうをにらんでいる）'], ['npc', 'normal', '旅の人。きょうは、年にいちどの芋の交換だ。日が沈むまでに、橋を渡って贈り合う。'], ['npc', 'normal', 'わが村の礼儀では、客を先に通す。だから、東の村が渡ってくるのを待っている。'], ['npc', 'normal', '……朝から待っている。まだ、だれも渡ってこない。']];
      },
      bridge(S) {
        const f = S.f;
        if (S.back && f.pp_yes) return [['me', '', '（つり橋のまん中に、芋の皮が少し落ちている。ここで、ふたつの村が会ったらしい）']];
        if (S.back) return [['me', '', '（つり橋の両はしに、芋の山がひとつずつ。どちらも、手つかずのまま）']];
        return [['me', '', '（谷をまたぐ、長いつり橋。両はしに、芋の山がひとつずつ置いてある）'], ['me', '', '（橋の上は、からっぽ。両方の村の人が、橋のたもとで、向こうを見ている）']];
      },
      tobi(S) {
        const f = S.f;
        if (S.back && f.pp_yes) return [['npc', 'normal', 'ぼくの考え、ほんとにやったの？ ……大人って、ときどき、すなおだね。']];
        if (S.back) return [['npc', 'normal', 'お芋、腐っちゃうよ。……大人って、なんで先に渡らないの？']];
        f.pp_tobi = true;
        return [['npc', 'normal', '旅の人、西から来たの？ 西の村、まだ渡ってこないの？'], ['npc', 'normal', 'うちの村は、客を先に通すのが礼儀なんだって。だから、朝からずっと待ってる。'], ['npc', 'normal', '……まん中で会えばいいのにね。そしたら、どっちも先じゃないでしょ。']];
      },
      wena(S) {
        const f = S.f;
        if (S.back && f.pp_yes) return [['npc', 'normal', 'コパの芋は、今年も大きい。……くやしいから、来年は、うちが先に渡ってやる。']];
        if (S.back) return [['npc', 'normal', 'まだ来ない。……西の村は、礼儀を忘れたのか。']];
        if (f.pp_east) return [['npc', 'normal', '西の村が、まん中に来るなら、わしらも行く。……先に動いたら、負けだがな。']];
        if (!f.pp_tobi) return [['me', '', '（大きな男の人が、芋の山の前で、腕を組んで橋の向こうをにらんでいる）'], ['npc', 'normal', '……西から来たのか。向こうの村は、まだ動かんか。']];
        f.pp_east = true;
        return [['me', '', '（大きな男の人が、芋の山の前で、腕を組んで橋の向こうをにらんでいる）'], ['npc', 'normal', 'わが村の礼儀では、客を先に通す。西の村が来るまで、わしらは待つ。'], ['me', '', 'トビくんが、まん中で会えばいいのに、と言っていました。'], ['npc', 'normal', '……まん中。ふむ。同時に、なら、どちらの礼儀にも、そむかんな。'], ['npc', 'normal', '西の村が、まん中に来ると言うなら、わしらも行こう。伝えてくれ。']];
      }
    }
  });

// ---------------------------------------------------------------- 68 送れないものを送る（聞いた人の言葉にすれば、波の音も届く）
  C.push({
    id: 'pilipina', pace: 'pass', shape: '送れないものを送る', name: 'フィリピナ', sub: 'ヤシの浜', time: 'morning', screens: 5, far: 'sea_morning', timeBack: 'dusk', map: [11.0, 124.0],
    hill: '#3a6a5a', ground: ['#e0d0a0', '#c0b080', '#f0e0b0'], tint: 'rgba(255,240,200,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['canoe', 1300, 60], ['palm', 2200, 300], ['pier', 3100, 90], ['palm', 4300, 300]],
    buildings: [['sea_stilt', 800, 0.85], ['sea_shop', 2600, 0.85], ['sea_stall', 3800, 0.85]],
    npcs: [
      { id: 'mayumi', name: 'マユミ', actor: 'schoolgirl', x: 900, face: 1 },
      { id: 'lito', name: '漁師のリトじいさん', actor: 'old_fisher', x: 2000, face: -1 },
      { id: 'rosa_pl', name: '郵便のロサ', actor: 'postwoman', x: 3500, face: -1 }
    ],
    places: [{ id: 'shore', name: '波打ちぎわ', x: 2900, verb: '聞く' }],
    weather: { clear: 6, wind: 2, squall: 1 },
    animals: [['hen', 1500], ['dog_brown', 2400], ['crow', 4000]],
    talk: {
      mayumi(S) {
        const f = S.f;
        if (f.pl_words && !f.pl_sent) {
          f.pl_sent = true;
          return [['me', '', '浜の人たちが、波の音を、自分の言葉で書いてくれました。……郵便のロサさんが、夕方まで待つそうです。'], ['npc', 'normal', '「朝は、ざざん」「昼は、しゃらしゃら」「舟が出るときは、どぶん」……。'], ['npc', 'normal', 'みんな、ちがう音を書いてる。……でも、ぜんぶ、うちの浜の音だ。'], ['npc', 'normal', 'わたしのは、「おばあちゃんの足もとに来る、ちいさい、さわ」。……これで、送る。'], ['insight', '', '送れない波の音も、聞いた人の言葉にすれば、手紙になって届く。']];
        }
        if (S.back && f.pl_sent) return [['npc', 'normal', 'ロサさん、手紙を持って、舟に乗った。……おばあちゃん、どの音から読むかな。']];
        if (S.back) return [['npc', 'normal', '……貝がらじゃ、だめなのかな。耳に当てると、ちゃんと、ごうごう言うのに。']];
        if (f.pl_may) return [['npc', 'normal', '郵便の舟は、日が沈む前に出ちゃう。……それまでに、海の音、入れなきゃ。']];
        f.pl_may = true;
        return [['me', '', '（女の子が、からっぽの封筒を、波のほうへ向けてかざしている）'], ['npc', 'normal', '旅の人。おばあちゃんが、寒い国の町へ引っ越したの。目の手術で、病院の近くに。'], ['npc', 'normal', '手紙に書いてあったの。「海の音が聞きたい」って。……でも、音って、封筒に入る？'], ['npc', 'normal', '郵便の舟は、日が沈む前に出ちゃう。……それまでに、なんとかして入れたいの。']];
      },
      lito(S) {
        const f = S.f;
        if (S.back && f.pl_sent) return [['npc', 'normal', 'わしの「どぶん」も入ったか。……あれは、六十年、舟を出すたびに聞いた音だ。']];
        if (S.back) return [['npc', 'normal', '貝がらか。……あれは、聞く人の耳の音さ。海の音とは、ちょっとちがう。']];
        return [['npc', 'normal', '海の音を送る？ ……ははは、網ですくっても、こぼれちまう。'], ['npc', 'normal', 'だがな、マユミのばあさんは、目が悪くなってから、手紙を読んでもらってる。'], ['npc', 'normal', '読む人の声で聞くんだ。……なら、音を「字」で書けば、声になって届くかもしれん。']];
      },
      shore(S) {
        const f = S.f;
        if (S.back && f.pl_sent) return [['me', '', '（夕方の波は、朝より低い。……ちいさく、さわ、と足もとに来る）']];
        if (S.back) return [['me', '', '（夕方の波が、浜に落ちた貝がらを、ひとつずつ転がしていく）']];
        f.pl_heard = true;
        return [['me', '', '（耳をすます。寄せる波と、引く波で、音がちがう。……引くときのほうが、細かい）'], ['me', '', '（同じ浜にいても、聞く人ごとに、ちがう音に聞こえそうだ）']];
      },
      rosa_pl(S) {
        const f = S.f;
        if (S.back && f.pl_sent) return [['npc', 'normal', '封筒、ぱんぱんよ。浜じゅうの音が入ってるんだから。……切手、一枚じゃ足りないかも。']];
        if (S.back) return [['npc', 'normal', '舟が出るわ。……マユミちゃんの手紙、まだかしら。']];
        if (f.pl_words) return [['npc', 'normal', '書けた人から、わたしのかばんへ！ ……船頭さんには、もう昼寝してもらってるわ。']];
        if (!f.pl_may) return [['npc', 'normal', '郵便です。日が沈む前に、舟で本島へ。……出す手紙は、ある？']];
        f.pl_words = true;
        return [['npc', 'normal', '海の音を、手紙に？ ……マユミちゃんのおばあさんね。手紙は、わたしが読んであげてたの。'], ['me', '', '漁師のリトさんが、音を字で書けば、読む人の声で届くかもって。'], ['npc', 'normal', '……それ、いいわ。浜じゅうの人に、ひとつずつ書いてもらいましょう。'], ['npc', 'normal', '「ざざん」でも「しゃら」でも。……舟は、わたしが乗るまで出さないから。']];
      }
    }
  });

// ---------------------------------------------------------------- 69 店の名前になった客はずっと来ていた（窓の外から、五十年）
  C.push({
    id: 'belgica', shape: '店の名前になった客はずっと来ていた', name: 'ベルギカ', sub: '運河の町', time: 'morning', screens: 5, far: 'river_bridge_night', timeBack: 'dusk', map: [51.2, 3.2],
    hill: '#4a4a5a', ground: ['#8a8078', '#6a6058', '#9a9088'], tint: 'rgba(255,220,180,.05)', bscale: 1.0,
    props: [['tree_green', 400, 280], ['signboard', 1150, 100], ['stool2', 1900, 40], ['wall_flowers', 3100, 110], ['tree_autumn', 4300, 280]],
    buildings: [['uk_terrace', 750, 0.9], ['bakery', 1500, 0.9], ['stone_bridge', 2800, 0.9], ['it_townhouse', 3800, 0.9]],
    npcs: [
      { id: 'jules', name: 'チョコレート屋のジュール', actor: 'innkeeper', x: 950, face: 1 },
      { id: 'lotte', name: 'ロッテ', actor: 'girl', x: 2100, face: -1 },
      { id: 'emma', name: '編み物のおばあさん', actor: 'granny_nordic', x: 3500, face: -1 }
    ],
    places: [{ id: 'walk_belgica', name: '運河沿いの道', x: 1500, verb: '歩く' }, { id: 'canal', name: '運河の橋', x: 2800, verb: '見る' }],
    weather: { clear: 4, drizzle: 4, fog: 2 },
    animals: [['duck', 2600], ['duck', 2700], ['cat_black', 3900]],
    talk: {
      walk_belgica(S) {
        if (S.back) return [['me', '', '（帰りに数えたら、九十八歩だった。少しだけ、近くなった気がする）']];
        return [['me', '', '（店から橋まで、運河沿いに歩いて、ちょうど百歩。……五十年、この百歩が遠かったのだ）']];
      },
      jules(S) {
        const f = S.f;
        if (f.bg_emma && !f.bg_done) {
          f.bg_done = true;
          return [['me', '', '橋の上で編み物をしているおばあさんが、エマさんでした。毎週土曜、孫に、おつかいをさせているそうです。'], ['npc', 'normal', '……ロッテのおばあさんが？ 五十年、毎週？'], ['me', '', 'あの日のお金は、お姉さんの貯金箱からで、こっぴどく叱られて。……顔を出せなかったそうです。'], ['npc', 'normal', '……「また来る」。ちゃんと、来てたんだな。店の外から、五十年。'], ['npc', 'normal', 'この「エマのぶん」の箱、ロッテに持たせよう。中に、ひと言だけ。「次は、店の中で」。'], ['insight', '', '店の名前になった客は、五十年、窓の外から通いつづけていた。']];
        }
        if (S.back && f.bg_done) return [['npc', 'normal', '来週の土曜、店の椅子をひとつ、窓ぎわに出しておく。……橋がよく見える席だ。']];
        if (S.back) return [['npc', 'normal', '……五十年目の箱は、きょうも店に残った。まあ、来年も作るさ。']];
        if (f.bg_jules) return [['npc', 'normal', '「エマのぶん」の箱、窓ぎわに置いてある。……取りに来るなら、きょうなんだが。']];
        f.bg_jules = true;
        return [['me', '', '（ひげのおじさんが、店の窓ぎわに、リボンのかかった小箱をひとつ置いている）'], ['npc', 'normal', '旅の人。うちの店の名前は「エマ」。……五十年前の、開店の日の、最初のお客さんの名前だ。'], ['npc', 'normal', '小さな女の子でね。小銭ぜんぶで、ひと粒だけ買って、「おいしい！ また来る！」って。'], ['npc', 'normal', '……それきり、一度も来なかった。きょうで、店は五十年。あの子のぶんの箱を作ったんだ。']];
      },
      lotte(S) {
        const f = S.f;
        if (S.back && f.bg_done) return [['npc', 'normal', '箱をわたしたら、おばあちゃん、泣いて笑ってた。……来週は、いっしょに店に入るって！']];
        if (S.back && f.bg_emma) return [['npc', 'normal', 'おばあちゃん、きょうは橋から帰ってこないの。……ずっと、お店の窓を見てる。']];
        if (S.back) return [['npc', 'normal', 'あしたは土曜。またおつかい。……おばあちゃん、どうして自分で行かないのかな。']];
        f.bg_lotte = true;
        return [['npc', 'normal', 'わたし、毎週土曜に、エマのお店に来るの。おばあちゃんのおつかい。'], ['npc', 'normal', 'お母さんも、子どものころ、毎週来てたんだって。……おばあちゃんの、おつかいで。'], ['npc', 'normal', 'でもね、おばあちゃんは、ぜったい店に入らないの。橋のところで、待ってるだけ。'], ['npc', 'normal', 'おばあちゃんの名前もエマなの。お店と同じ。……聞いたら、「よくある名前よ」だって。']];
      },
      canal(S) {
        const f = S.f;
        if (S.back && f.bg_done) return [['me', '', '（橋の手すりに、チョコレートの包み紙が一枚。リボンと同じ色だ）']];
        if (S.back) return [['me', '', '（夕方の運河に、店の窓の灯りが映っている。橋の上から、いちばんよく見える）']];
        return [['me', '', '（橋の上から、チョコレート屋の窓が、まっすぐ見える）'], ['me', '', '（手すりの一か所だけ、ペンキがすり減っている。……だれかが、何年も、ここにもたれていたみたいだ）']];
      },
      emma(S) {
        const f = S.f;
        if (S.back && f.bg_done) return [['npc', 'normal', '「次は、店の中で」ですって。……五十年ぶんの返事ね。こわいけど、行ってみる。']];
        if (S.back && f.bg_emma) return [['npc', 'normal', 'あの人、なんて言うかしら。……五十年、橋の上から見てただけなんて。']];
        if (S.back) return [['npc', 'normal', '……日が暮れるわ。編み目が、見えなくなってきた。']];
        if (f.bg_emma) return [['npc', 'normal', '顔を見せる勇気は、まだないの。……でも、伝えるだけなら。']];
        if (!f.bg_lotte) return [['me', '', '（おばあさんが、運河のほとりで編み物をしている。ときどき、橋のほうを見る）'], ['npc', 'normal', 'いいお天気ね、旅の人。……あら、雨が来そう。']];
        f.bg_emma = true;
        return [['me', '', '（おばあさんが、運河のほとりで編み物をしている。ときどき、橋のほうを見る）'], ['npc', 'normal', 'ロッテに会った？ ……そう。あの子は、わたしの孫。'], ['npc', 'normal', '……あのお店の名前、わたしなの。七つのとき、姉さんの貯金箱のお金で、ひと粒買ったの。'], ['npc', 'normal', 'こっぴどく叱られてね。もう一度行く顔がなかった。そしたら、店の名前が「エマ」になってて。'], ['npc', 'normal', '……ますます、入れなくなっちゃった。だから、子どもと孫に、毎週、行ってもらってるの。']];
      }
    }
  });

// ---------------------------------------------------------------- 70 時間ちがいで守られていた約束（朝と夕方で、五十年すれ違っていた）
  C.push({
    id: 'rapanui', pace: 'dense', shape: '時間ちがいで守られていた約束', name: 'ラパヌイナ', sub: '石積みの崖', time: 'morning', screens: 5, far: 'cliffs_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-27.1, -109.4],
    hill: '#4a6a4a', ground: ['#7a8a5a', '#5a6a40', '#8a9a6a'], tint: 'rgba(255,240,210,.05)', bscale: 1.0,
    props: [['palm', 400, 290], ['canoe', 1400, 60], ['rock_moss', 2300, 110], ['cairn_built', 2950, 130], ['rock2', 4200, 100]],
    buildings: [['thatched_farm', 750, 0.85], ['sea_barrack', 1900, 0.85]],
    npcs: [
      { id: 'tane', name: 'タネ', actor: 'fisherboy', x: 900, face: 1 },
      { id: 'vai', name: '網つくろいのヴァイばあさん', actor: 'fisher_granny', x: 2050, face: -1 },
      { id: 'hotu', name: 'ホトゥじいさん', actor: 'hermit', x: 3450, face: -1 },
      { id: 'moana', name: 'モアナ', actor: 'ranchwife', x: 3750, face: -1, when: (f, back) => back }
    ],
    places: [{ id: 'cairn', name: '崖の上の石積み', x: 2950, verb: '見る' }],
    weather: { clear: 5, wind: 4, drizzle: 1 },
    animals: [['hen', 1200], ['horse_bay', 2500], ['crow', 4000]],
    talk: {
      tane(S) {
        const f = S.f;
        if (S.back && f.rn_meet) return [['npc', 'normal', 'じいちゃん、来年からは夕方に登るって。モアナさんと、芋を半分こするんだって。']];
        if (S.back) return [['npc', 'normal', '……じいちゃん、まだ下りてこない。崖の道、暗くなると危ないのに。']];
        if (f.rn_tane) return [['npc', 'normal', '去年、じいちゃんの残した芋を、こっそり食べたら、すごく怒られた。……半分は、だれかのなんだって。']];
        f.rn_tane = true;
        return [['me', '', '（男の子が、崖のほうを見上げて、つま先立ちしている）'], ['npc', 'normal', '旅の人。じいちゃんのホトゥは、毎年きょう、朝いちばんに、芋を持って崖を登るんだ。'], ['npc', 'normal', 'なんでかって聞いても、「約束だ」って。……なんの約束か、本人も、もう覚えてない。'], ['npc', 'normal', '崖の道は危ないから、父さんが、今年で最後にしろって。……せめて、なんの約束か、思い出させてあげたい。']];
      },
      vai(S) {
        const f = S.f;
        if (S.back && f.rn_meet) return [['npc', 'normal', '朝のホトゥと、夕方のテア。……五十年、すれ違ってたのかい。あきれた二人だよ。']];
        if (S.back) return [['npc', 'normal', '夕方の崖は、風が強い。……ホトゥ、帽子を飛ばされてなきゃいいけど。']];
        return [['npc', 'normal', 'ホトゥの約束？ ……若いころ、島の反対側の村の、テアって子と、いつもカヌーで競争してたね。'], ['npc', 'normal', 'どっちが先に着くかで、毎回けんか。ホトゥは、いつも夜明け前に出てた。'], ['npc', 'normal', 'テアは、去年の冬に亡くなったよ。……ホトゥには、まだ、ちゃんと伝わってないかもしれないね。']];
      },
      cairn(S) {
        const f = S.f;
        if (S.back && f.rn_meet) return [['me', '', '（石積みの上の芋は、きれいに半分ずつ、なくなっている）']];
        if (S.back) return [['me', '', '（夕日の石積みの上に、朝の芋が、半分だけ残っている）']];
        f.rn_cairn = true;
        return [['me', '', '（崖の上の、古い石積み。てっぺんに、芋をのせるくぼみが、二つ並んでいる）'], ['me', '', '（ひとつは朝日の側、もうひとつは夕日の側。……どちらも、長いあいだ使われてきたように、すり減っている）']];
      },
      hotu(S) {
        const f = S.f;
        if (S.back && f.rn_meet) return [['npc', 'normal', '……テア。そうだ。「先に来たほうが、半分残しておく」。それが約束だった。'], ['npc', 'normal', 'あいつ、負けずぎらいでな。最後まで残ったほうが勝ちだと言って、夕方にしか来なかったのか。'], ['npc', 'normal', 'わしは、いちばんに着こうとして、朝に来た。……五十年、ちゃんと、半分ずつ食べてたんだな。'], ['insight', '', '時間ちがいで、ふたりは五十年、同じ約束を守りあっていた。']];
        if (S.back) return [['npc', 'normal', '……日が沈むな。きょうも、だれも来ん。来るはずのだれかが、いた気がするんだが。']];
        if (f.rn_hotu) return [['npc', 'normal', '芋は、半分、ここに置いていく。……なぜ半分なのかも、思い出せんのだ。']];
        f.rn_hotu = true;
        return [['me', '', '（おじいさんが、石積みのわきに座って、芋をふたつに割っている）'], ['npc', 'normal', '……旅の人か。ここに来ると、だれかを待っとる気がする。だが、だれを待っとるのか、思い出せん。'], ['npc', 'normal', '芋は、毎年、半分食べて、半分残す。手が覚えとる。……頭は、忘れちまった。'], ['npc', 'normal', '今年で最後だそうだ。……日が沈むまで、ここにおるよ。']];
      },
      moana(S) {
        const f = S.f;
        if (f.rn_meet) return [['npc', 'normal', '父の分の芋も、ちゃんと持ってきたの。……今年は、三人で半分こね。']];
        f.rn_meet = true;
        return [['me', '', '（夕方の崖の道を、女の人が、芋の籠を抱えて登ってきた）'], ['npc', 'normal', 'あら、先客？ ……わたしはモアナ。島の反対側の村から来たの。'], ['npc', 'normal', '父のテアは、毎年この日の夕方、ここで芋を食べてた。「先に来たほうが、半分残す」約束だって。'], ['npc', 'normal', '父は、「あいつは毎年、ちゃんと半分残してる」って笑ってた。……今年から、わたしが代わりに来たの。'], ['npc', 'normal', '……あそこに座ってるおじいさんが、もしかして？']];
      }
    }
  });

// ---------------------------------------------------------------- 71 みんなが自白する（かばうための嘘が、ひとつずつ持ち寄られる）
  C.push({
    id: 'ryukyu', shape: 'みんなが自白する', name: 'リュウキュア', sub: '赤瓦の島', time: 'noon', screens: 5, far: 'beach_noon', timeBack: 'dusk', map: [26.2, 127.7],
    hill: '#3a7a5a', ground: ['#d8c8a0', '#b0a078', '#e8d8b0'], tint: 'rgba(255,240,200,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['wall_flowers', 1250, 110], ['stool', 1700, 50], ['tree_green', 2700, 270], ['palm', 4300, 300]],
    buildings: [['cn_house', 800, 0.85], ['machiya', 2200, 0.85], ['cn_house', 3400, 0.85]],
    npcs: [
      { id: 'kanta', name: 'カンタ', actor: 'boy_kite', x: 900, face: 1 },
      { id: 'uncle_ok', name: 'カンタのじいちゃん', actor: 'oldman', x: 2050, face: -1 },
      { id: 'uto', name: 'ウトおばあ', actor: 'granny_scarf', x: 3000, face: -1 },
      { id: 'kamado', name: 'となりのカマドじい', actor: 'teaseller', x: 3700, face: -1 }
    ],
    places: [{ id: 'altar', name: '縁側の供え物の皿', x: 1600, verb: '見る' }],
    weather: { clear: 5, wind: 3, squall: 2 },
    animals: [['cat_calico', 3950, { mode: 'stay' }], ['rooster', 1400], ['dog_shiba', 2500]],
    talk: {
      kanta(S) {
        const f = S.f;
        if (f.ok_cat && !f.ok_done) {
          f.ok_done = true;
          return [['me', '', 'じいちゃんも、ウトおばあも、カマドじいも、「自分が食べた」と言っていました。'], ['npc', 'normal', '……え。三人とも？ ……おばあ、甘いの食べられないのに。'], ['me', '', 'それと、カマドじいの家の猫が、けさから砂糖まみれだそうです。'], ['npc', 'normal', '……みんな、ぼくのために、うそついたの？ ……ほんとは猫なのに？'], ['npc', 'normal', 'ぼく、ちゃんと言ってくる。食べたのは猫で、うそをついたのは、みんなだって！'], ['insight', '', 'かばうための嘘は、みんなが一つずつ持ち寄ったら、笑い話になった。']];
        }
        if (S.back && f.ok_done) return [['npc', 'normal', 'おばあが、もういちど揚げてくれてる。……味見係は、ぼく。猫はだめ。']];
        if (S.back) return [['npc', 'normal', '……ぼく、食べてないのに。今夜のお盆に、ご先祖さまのお菓子がない。']];
        if (f.ok_done) return [['npc', 'normal', '猫、どこ行った？ ……おしおきに、ひげを三本だけ、くすぐってやるんだ。']];
        if (f.ok_kanta) return [['npc', 'normal', 'ほんとに食べてない！ ……縁側のお皿、見てきてよ。']];
        f.ok_kanta = true;
        return [['me', '', '（男の子が、縁側の柱にしがみついて、べそをかいている）'], ['npc', 'normal', '旅の人！ ご先祖さまに供えたお菓子が、ぜんぶなくなったの。'], ['npc', 'normal', '母ちゃんは、ぼくが食べたって。……食べてない！ でも、だれも信じてくれない。'], ['npc', 'normal', '今夜はお盆の迎え日。日が沈む前に、お菓子がないと、ご先祖さまが帰ってこれない。']];
      },
      altar(S) {
        const f = S.f;
        if (S.back && f.ok_done) return [['me', '', '（皿の上に、揚げたてのお菓子が山盛り。湯気の向こうに、香炉の煙）']];
        if (S.back) return [['me', '', '（空っぽの皿の横で、線香だけが、細く燃えている）']];
        f.ok_altar = true;
        return [['me', '', '（縁側の小さな台に、からっぽの皿。まわりに、白い砂糖の粉が散っている）'], ['me', '', '（砂糖の粉は、縁側から庭のほうへ、点々と続いて、垣根のところで消えている）']];
      },
      uncle_ok(S) {
        const f = S.f;
        if (S.back && f.ok_done) return [['npc', 'normal', 'わしのうそは、いちばん下手だったそうだ。……甘いものは、医者に止められとるからな。']];
        if (S.back) return [['npc', 'normal', '……カンタの顔が、まだ晴れん。わしが食べたと、言ったのにな。']];
        f.ok_c1 = true;
        return [['npc', 'normal', 'お菓子？ ……あれは、わしが食べた。うん、わしだ。'], ['npc', 'normal', '腹がへってな。ひとつのつもりが、ぜんぶ。……カンタは悪くない。そう伝えてくれ。']];
      },
      uto(S) {
        const f = S.f;
        if (S.back && f.ok_done) return [['npc', 'normal', 'また揚げるわよ。……三人ぶん、うその罰として、粉をこねてもらうからね。']];
        if (S.back) return [['npc', 'normal', '揚げなおす粉は、ある。……でも、だれが食べたのか、はっきりしないとね。']];
        f.ok_c2 = true;
        return [['npc', 'normal', 'じいさんが食べた？ ……ちがうわ。食べたのは、わたし。'], ['npc', 'normal', '……甘いもの、ほんとは、そんなに好きじゃないけどね。カンタは、悪くないの。']];
      },
      kamado(S) {
        const f = S.f;
        if (S.back && f.ok_done) return [['npc', 'normal', 'うちの猫、今夜は、縁側の出入り禁止だ。……ご先祖さまに、あいさつだけさせてやる。']];
        if (S.back) return [['npc', 'normal', '……猫が、まだ、ひげについた砂糖をなめとる。']];
        if (!(f.ok_c1 && f.ok_c2)) return [['npc', 'normal', '旅の人。……お菓子のこと？ わしが食べたよ。たぶんな。']];
        f.ok_cat = true;
        return [['npc', 'normal', '……ふたりとも、自分が食べたと？ じゃあ、わしも食べた。三人で分けたことにしよう。'], ['me', '', '（足もとで、三毛猫が、ひげについた白い粉を、しきりになめている）'], ['npc', 'normal', '……うちの猫か。けさから、砂糖まみれでな。そういえば、縁側のほうから帰ってきた。'], ['npc', 'normal', 'カンタに伝えてくれ。……犯人は猫で、うそつきは、大人三人だと。']];
      }
    }
  });

// ---------------------------------------------------------------- 72 上も下も見えないまま支え合う（人の塔は、見えない相手を信じて立つ）
  C.push({
    id: 'catalna', pace: 'pass', shape: '上も下も見えないまま支え合う', name: 'カタルナ', sub: '人の塔の広場', time: 'morning', screens: 5, far: 'valley', farBack: 'twilight', timeBack: 'dusk', map: [41.4, 2.2],
    hill: '#6a5a4a', ground: ['#b0a080', '#8a7a60', '#c0b090'], tint: 'rgba(255,225,190,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 240], ['stool2', 1300, 40], ['castle_flag', 2700, 220], ['wall_flowers', 3300, 110], ['tree_olive', 4300, 250]],
    buildings: [['es_white', 750, 0.9], ['mx_church', 2350, 0.9], ['it_townhouse', 3800, 0.9]],
    npcs: [
      { id: 'nuria', name: 'ヌリア', actor: 'braidgirl', x: 900, face: 1 },
      { id: 'jordi', name: 'ヌリアの父ジョルディ', actor: 'builder', x: 2000, face: -1 },
      { id: 'avi', name: '土台のアビじいさん', actor: 'mustache', x: 3500, face: -1 }
    ],
    places: [{ id: 'bell', name: '教会の鐘', x: 2650, verb: '見上げる' }],
    weather: { clear: 7, wind: 2 },
    animals: [['dog_spot', 1500], ['crow', 2700], ['cat_orange', 4000]],
    talk: {
      nuria(S) {
        const f = S.f;
        if (f.ct_avi && !f.ct_yes) {
          f.ct_yes = true;
          return [['me', '', 'アビじいさんが言っていました。いちばん下からも、上は見えないそうです。'], ['me', '', '見えなくても、足の重さで、だれが乗ったかわかる。……五十年、そうやって立ってきたって。'], ['npc', 'normal', '……下からも、見えないの？ わたしだけじゃ、なかったんだ。'], ['npc', 'normal', 'じゃあ、登りながら、名前を呼ぶ。父さん、アビじい。……呼んだら、返事してもらう。'], ['npc', 'normal', 'てっぺんで手を上げたら、いちばん下まで、ちゃんと届くよね。'], ['insight', '', '見えない相手を信じて立つのは、塔の上も下も、同じだった。']];
        }
        if (S.back && f.ct_yes) return [['npc', 'normal', '名前を呼んだら、下から、ぜんぶ返事がきた。……アビじいの声が、いちばん大きかった。']];
        if (S.back) return [['npc', 'normal', '……塔は、きょうは建たなかった。わたしが、登らなかったから。']];
        if (f.ct_yes) return [['npc', 'normal', '鐘が鳴ったら、登る。……いまのうちに、みんなの名前、もういちど覚えとく。']];
        if (f.ct_nuria) return [['npc', 'normal', 'てっぺんは、いちばん小さい子の役なの。……代わりは、いない。']];
        f.ct_nuria = true;
        return [['me', '', '（女の子が、頭の小さなヘルメットのひもを、何度もしめなおしている）'], ['npc', 'normal', '旅の人。きょうはお祭り。正午の鐘で、みんなで人の塔を建てるの。'], ['npc', 'normal', 'わたしは、いちばん上の役。てっぺんで、手を上げるの。……でも、先週の練習で、すべっちゃった。'], ['npc', 'normal', '上からは、下が見えないの。だれが支えてるのか、わからない。……こわいの。']];
      },
      jordi(S) {
        const f = S.f;
        if (S.back && f.ct_yes) return [['npc', 'normal', 'ヌリアが、てっぺんで、わしの名前を呼んだ。……肩の上の重さが、ふっと軽くなった。']];
        if (S.back) return [['npc', 'normal', '……無理はさせられん。来年もある。……来年も、あるさ。']];
        return [['npc', 'normal', 'ヌリアの父だ。わしは、二段目。あの子の足は、いつも、わしの肩の上を通っていく。'], ['npc', 'normal', '上が軽いと、下はみんな楽になる。……あの子は、自分が重荷だと思っとるらしい。'], ['npc', 'normal', 'わしも子どものころ、てっぺんの役だった。こわくて泣いた。……下にいたのが、アビじいだ。']];
      },
      bell(S) {
        const f = S.f;
        if (S.back && f.ct_yes) return [['me', '', '（夕方の鐘が鳴る。広場の石だたみに、人の輪のあとが、まだ白く残っている）']];
        if (S.back) return [['me', '', '（夕方の鐘が鳴る。広場は、もう片づけられている）']];
        return [['me', '', '（教会の鐘楼。正午まで、あと少し。……鐘つきが、綱に手をかけて待っている）']];
      },
      avi(S) {
        const f = S.f;
        if (S.back && f.ct_yes) return [['npc', 'normal', '五十一年目の塔だった。……あの子の足、思ったより、どっしりしとったぞ。']];
        if (S.back) return [['npc', 'normal', '……てっぺんの子がおらんと、塔は、ただの人の山さ。']];
        if (f.ct_avi) return [['npc', 'normal', 'わしの肩は、もう若くない。……だが、てっぺんの子の足音だけは、ちゃんと聞こえる。']];
        if (!f.ct_nuria) return [['npc', 'normal', 'おう、旅の人。わしは、塔の土台。五十年、いちばん下で立ってきた。']];
        f.ct_avi = true;
        return [['me', '', '（白い腰帯のおじいさんが、広場の石だたみの真ん中で、足をふんばっている）'], ['npc', 'normal', 'ヌリアが、こわがっとる？ ……下が見えんから、か。'], ['npc', 'normal', 'わしは五十年、いちばん下だ。下からも、上は見えん。肩と、人の背中しか見えん。'], ['npc', 'normal', 'それでも、てっぺんにだれが乗ったか、足の重さでわかる。……伝えてやってくれ。おたがい様だと。']];
      }
    }
  });

// ---------------------------------------------------------------- 73 父の遺言はよそ者に歩いてもらえ（けんかを見越した物差し）
  C.push({
    id: 'ecuadra', shape: '父の遺言はよそ者に歩いてもらえ', name: 'エクアドラ', sub: '赤道の畑', time: 'morning', screens: 5, far: 'mountains', timeBack: 'dusk', map: [-0.2, -78.5],
    hill: '#4a6a3a', ground: ['#8a7a50', '#6a5a38', '#9a8a60'], tint: 'rgba(255,235,200,.05)', bscale: 1.0,
    props: [['tree_green', 400, 280], ['haystack', 1300, 110], ['rock', 2250, 60], ['bush', 3000, 80], ['tree_green', 4300, 290]],
    buildings: [['adobe', 750, 0.85], ['thatched_farm', 3800, 0.85]],
    npcs: [
      { id: 'luis', name: '兄のルイス', actor: 'ranchhand', x: 900, face: 1 },
      { id: 'inti', name: 'インティ', actor: 'chullo', x: 2900, face: -1 },
      { id: 'pablo_ec', name: '弟のパブロ', actor: 'cowboy', x: 3500, face: -1 }
    ],
    places: [{ id: 'field', name: '父さんの畑', x: 2200, verb: '歩いて測る' }],
    weather: { clear: 5, wind: 2, drizzle: 2 },
    animals: [['llama', 1500], ['donkey', 2600], ['hen', 4000]],
    talk: {
      luis(S) {
        const f = S.f;
        if (S.back && f.ec_note) return [['npc', 'normal', '……親父のやつ、おれたちのけんかまで、畑の計算に入れてたのか。'], ['npc', 'normal', '百歩なら、五十と五十。……文句のつけようがない。親父の勝ちだ。']];
        if (S.back) return [['npc', 'normal', '……あしたは種まきの月だってのに、畑の線が、まだ引けない。']];
        if (f.ec_note) return [['npc', 'normal', '親父のノート？ ……弟が、おれより先に読んだのか。まあいい、どうせ、おれにも読ませる。']];
        if (f.ec_luis) return [['npc', 'normal', 'なわは、ヤギが食っちまった。……物差しは、もう、だれかの足しかない。']];
        f.ec_luis = true;
        return [['me', '', '（男の人が、畑のはしで、ちぎれたなわの切れはしを、ぶら下げている）'], ['npc', 'normal', '旅の人。親父の畑を、弟と半分に分ける。あしたから種まきだから、きょうじゅうに。'], ['npc', 'normal', '測りなわを、ヤギが食っちまった。おれの歩幅で測ると、弟が文句を言う。'], ['npc', 'normal', '弟の歩幅だと、おれが文句を言う。……旅の人、あんたの足で、端から端まで歩いてくれないか。']];
      },
      field(S) {
        const f = S.f;
        if (S.back && f.ec_note) return [['me', '', '（畑のまん中に、新しい杭が一本。そのわきに、古い腰かけ石）']];
        if (S.back) return [['me', '', '（夕方の畑に、自分の足あとが、まっすぐ一列に残っている）']];
        f.ec_walked = true;
        return [['me', '', '（畑の西のはしから、東のはしまで、まっすぐ歩いて数える）'], ['me', '', '（……九十八、九十九、百。ちょうど百歩）'], ['me', '', '（五十歩目のところに、平たい腰かけ石がひとつ。まわりの土だけ、よく踏み固められている）']];
      },
      inti(S) {
        const f = S.f;
        if (S.back && f.ec_note) return [['npc', 'normal', 'じいちゃんのノート、最後のページだけ、字がふるえてた。……でも、ちょっと笑ってる字だった。']];
        if (S.back) return [['npc', 'normal', '父ちゃんとルイスおじさん、また口をきいてない。……じいちゃんがいたら、怒るよ。']];
        return [['npc', 'normal', 'じいちゃんは、毎夕、畑のまん中の石に座ってたの。両方の畑を見ながら。'], ['npc', 'normal', 'じいちゃんのノート、父ちゃんが持ってる。……最後のページ、まだ、だれも読んでないの。']];
      },
      pablo_ec(S) {
        const f = S.f;
        if (S.back && f.ec_note) return [['npc', 'normal', '兄貴に、ノートを見せた。……ふたりで、腰かけ石に座って、もういちど読んだよ。']];
        if (S.back) return [['npc', 'normal', '……兄貴の足は、長すぎるんだ。親父ゆずりでな。おれの足もだが。']];
        if (f.ec_note) return [['npc', 'normal', '百歩か。……親父の字に、旅の人の足が、ぴったり合ったってわけだ。']];
        if (!f.ec_walked) return [['me', '', '（男の人が、古いノートを胸ポケットに入れたまま、畑の反対のはしをにらんでいる）'], ['npc', 'normal', '兄貴に頼まれた？ ……まず歩いてみてくれ。話は、それからだ。']];
        f.ec_note = true;
        return [['npc', 'normal', '百歩？ ……ちょっと待て。親父のノートに、何か書いてあった気がする。'], ['me', '', '（男の人が、ノートの最後のページを開く。ふるえた字で、短く書いてある）'], ['me', '', '（「畑を分けるときは、通りすがりの人に歩いてもらえ。おまえたちの足は、どっちも、わしに似すぎている」）'], ['npc', 'normal', '……親父。おれたちが、けんかするって、わかってたのか。'], ['insight', '', '父は、息子たちのけんかを見越して、通りすがりの足を物差しにしていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 74 地図の空白を残す（行きたい場所を、ひとつ持ちつづける）
  C.push({
    id: 'hrvata', pace: 'pass', shape: '地図の空白を残す', name: 'クロアチナ', sub: '島めぐりの岬', time: 'noon', screens: 5, far: 'sea_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [43.5, 16.4],
    hill: '#5a7a6a', ground: ['#c8b898', '#a09070', '#d8c8a8'], tint: 'rgba(220,240,255,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 240], ['stool2', 1200, 40], ['tree_olive', 2100, 250], ['lighthouse', 3000, 300], ['stool', 4100, 50]],
    buildings: [['med_white', 800, 0.9], ['sea_twostory', 1800, 0.85]],
    npcs: [
      { id: 'marija', name: '地図描きのマリヤばあさん', actor: 'herbgranny', x: 950, face: 1 },
      { id: 'ivo', name: 'イヴォ', actor: 'boy_frog', x: 1900, face: -1 },
      { id: 'ante', name: '灯台守のアンテ', actor: 'sailor', x: 2800, face: -1 }
    ],
    places: [{ id: 'cape', name: '岬のはし', x: 4100, verb: '見る' }],
    weather: { clear: 7, wind: 3 },
    animals: [['cat_white', 1400], ['crow', 3300], ['hen', 2200]],
    talk: {
      marija(S) {
        const f = S.f;
        if (f.hv_cape && !f.hv_done) {
          f.hv_done = true;
          return [['me', '', '岬のはしには、ベンチと野の花。イヴォくんの貝がら。……ばあさんが描いた島が、ぜんぶ見えました。'], ['npc', 'normal', '……ぜんぶ、見えるの。そう。'], ['npc', 'normal', 'ありがとう。でも、描かないわ。……わざと、残してたのよ。'], ['npc', 'normal', 'ぜんぶ描いたら、行きたいところが、なくなっちゃうでしょう。博物館には、白いまま渡すわ。'], ['npc', 'normal', 'あなたも、描かないでね。……あそこは、わたしの、まだ行ってない場所なの。'], ['insight', '', '地図に一か所の空白を残すのは、まだ行きたい場所を持ちつづけるためだった。']];
        }
        if (S.back && f.hv_done) return [['npc', 'normal', '博物館の人には、「ここは未完成です」って言うわ。……六十年かけた、未完成よ。']];
        if (S.back) return [['npc', 'normal', '……あしたの朝、博物館の人が来る。白いところは、白いまま？ 描いてしまう？']];
        if (f.hv_mar) return [['npc', 'normal', '岬のはしまで、歩いてきてくれる？ ……わたしの足じゃ、もう、灯台までも無理なの。']];
        f.hv_mar = true;
        return [['me', '', '（おばあさんが、膝の上に大きな地図を広げて、一か所だけを、指でなぞっている）'], ['npc', 'normal', '旅の人。わたしは六十年、この海岸を歩いて、地図を描いてきたの。島も、道も、ぜんぶ。'], ['npc', 'normal', '一か所だけ、白いままなの。灯台の先の、岬のはし。'], ['npc', 'normal', 'あしたの朝、この地図を、町の博物館に渡すの。「完成品」としてね。……見てきてくれる？']];
      },
      ivo(S) {
        const f = S.f;
        if (S.back && f.hv_done) return [['npc', 'normal', 'ばあちゃん、地図をたたむとき、白いところだけ、指でなでてた。']];
        if (S.back) return [['npc', 'normal', '岬のはし、ぼく、行ったことあるよ。……ばあちゃんには、言ってないけど。']];
        return [['npc', 'normal', 'ばあちゃんの地図、すごいでしょ。ぼくの家も、学校も、ぜんぶ描いてある。'], ['npc', 'normal', '……でも、ふしぎなんだ。岬のはしだけ、何度聞いても、「まだ」って言うの。'], ['npc', 'normal', 'ぼく、こっそり行って、ベンチに貝がらを置いてきた。……いつか、ばあちゃんが見つけるように。']];
      },
      ante(S) {
        const f = S.f;
        if (S.back && f.hv_done) return [['npc', 'normal', 'マリヤの地図の白いところか。……灯台の明かりは、あそこまでしか届かんのさ。']];
        if (S.back) return [['npc', 'normal', '日が沈む。灯台に火を入れる時間だ。']];
        return [['npc', 'normal', 'マリヤばあさん？ 若いころから、よく、ここまで来てたよ。地図の板を抱えてな。'], ['npc', 'normal', 'でも、灯台の先には、いつも行かなかった。ここで、岬のほうを見て、引き返していく。'], ['npc', 'normal', '道が悪いわけじゃない。……「あそこは、とっておくの」って、笑ってたよ。']];
      },
      cape(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（夕日の岬。ベンチの影が長くのびて、島々が、ひとつずつ暗くなっていく）']];
        f.hv_cape = true;
        return [['me', '', '（岬のはし。古いベンチの上に、小さな貝がらがひとつ。足もとに、白い野の花）'], ['me', '', '（ふり返ると、海に浮かぶ島が、ぜんぶ見える。……ばあさんの地図に描かれた、すべての島だ）']];
      }
    }
  });

// ---------------------------------------------------------------- 75 寝言で手を貸す町（昼寝の町は、眠ったまま助けてくれた）
  C.push({
    id: 'mallorca', shape: '寝言で手を貸す町', name: 'マヨルカナ', sub: '昼寝の村', time: 'noon', screens: 5, far: 'beach_noon', timeBack: 'dusk', map: [39.6, 2.9],
    hill: '#7a8a5a', ground: ['#d8c090', '#b0a070', '#e8d0a0'], tint: 'rgba(255,235,190,.06)', bscale: 1.0,
    props: [['tree_olive', 400, 240], ['stool2', 1750, 40], ['tree_green', 2600, 280], ['stool', 3250, 50], ['wall_flowers', 4200, 110]],
    buildings: [['es_white', 750, 0.9], ['bakery', 1500, 0.9], ['med_white', 3000, 0.9], ['es_white', 3900, 0.85]],
    npcs: [
      { id: 'pau', name: 'パウ', actor: 'boy_cap', x: 900, face: 1 },
      { id: 'baker_mc', name: '昼寝中のパン屋', actor: 'baker_girl', x: 1800, face: -1 },
      { id: 'tomeu', name: '昼寝中のトメウじいさん', actor: 'old_fisher', x: 3250, face: -1 }
    ],
    places: [{ id: 'walk_mallorca', name: '忍び足の路地', x: 1350, verb: '歩く' }, { id: 'fig', name: 'いちじくの木', x: 2600, verb: '実をとる' }, { id: 'donkey', name: '花壇の中のロバ', x: 3750, verb: '呼ぶ' }],
    weather: { clear: 8, wind: 1 },
    animals: [['donkey', 3700, { mode: 'stay' }], ['cat_orange', 1300], ['rooster', 2200]],
    talk: {
      walk_mallorca(S) {
        if (S.back) return [['me', '', '（昼寝の終わった路地。つま先で歩かなくていいのが、足には少しさびしい）']];
        return [['me', '', '（村じゅうが寝ている。……足音を立てないよう、つま先で歩くと、石だたみの一つ一つがよくわかる）']];
      },
      pau(S) {
        const f = S.f;
        if (f.mc_home && !f.mc_done) {
          f.mc_done = true;
          return [['me', '', 'ロバのペペは、小屋にもどりました。門も、ちゃんと閉めておきました。'], ['npc', 'normal', '……ほんと？ だれも起こさずに？'], ['me', '', 'パン屋さんと、トメウじいさんが、寝言で教えてくれたんです。いちじくと、口笛三回。'], ['npc', 'normal', '……寝てる大人って、起きてる大人より、やさしいね。'], ['insight', '', '昼寝の町は、眠ったまま、寝言でちゃんと手を貸してくれた。']];
        }
        if (S.back && f.mc_done) return [['npc', 'normal', 'トメウじいさん、起きてきて、「ゆめの中で口笛を吹いた」って。……ぼく、ずっと内緒にする。']];
        if (S.back) return [['npc', 'normal', '……昼寝が終わる。トメウじいさんが起きたら、ぼく、おしまいだ。']];
        if (f.mc_done) return [['npc', 'normal', '（ひそひそ）……あとは、ぼくが起きてたことも、内緒ね。']];
        if (f.mc_pau) return [['npc', 'normal', 'しーっ。……大人が起きる前に、ペペを小屋にもどさなきゃ。']];
        f.mc_pau = true;
        return [['me', '', '（男の子が、通りのまん中で、つま先立ちのまま固まっている）'], ['npc', 'normal', '（ひそひそ）旅の人。いま、村じゅう昼寝の時間なんだ。'], ['npc', 'normal', 'ぼく、トメウじいさんのロバ小屋の門、開けっぱなしにしちゃった。ロバのペペが逃げたの。'], ['npc', 'normal', 'じいさんが起きる前に、もどさなきゃ。……でも、ペペ、ぼくの言うこと、ぜんぜん聞かないの。']];
      },
      baker_mc(S) {
        const f = S.f;
        if (S.back && f.mc_done) return [['npc', 'normal', 'ふぁあ。……いちじくが、ふたつ、へってる。ゆめの中で、だれかにあげた気がするわ。']];
        if (S.back) return [['npc', 'normal', 'ふぁあ……よく寝た。さ、夕方のパンを焼かなきゃ。']];
        f.mc_fighint = true;
        return [['me', '', '（パン屋のおかみさんが、店先の椅子で、口をあけて眠っている）'], ['npc', 'normal', '……むにゃ。ペペは……いちじくが……好き……ほら、ほら……むにゃ。'], ['me', '', '（……寝言だ）']];
      },
      fig(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（夕方のいちじくの木。実がふたつぶん、すき間があいている）']];
        if (f.mc_fig) return [['me', '', '（いちじくは、もうポケットにふたつ入っている）']];
        f.mc_fig = true;
        return [['me', '', '（熟れたいちじくを、ふたつもいだ。甘いにおいがする）']];
      },
      tomeu(S) {
        const f = S.f;
        if (S.back && f.mc_done) return [['npc', 'normal', 'ゆめの中で、ペペに口笛を吹いた。……起きたら、ペペが小屋で、いちじくくさい息をしとった。']];
        if (S.back) return [['npc', 'normal', 'ん？ 門が開いとる。……ペペは、どこ行った。']];
        f.mc_whistle = true;
        return [['me', '', '（おじいさんが、木かげの椅子で、帽子を顔にのせて眠っている）'], ['npc', 'normal', '……ぴ、ぴ、ぴゅう……。ペペ……帰るぞ……ぴ、ぴ、ぴゅう……。'], ['me', '', '（寝言で、口笛を三回。……これが、ロバを呼ぶ合図らしい）']];
      },
      donkey(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（花壇には、ロバのひづめのあとと、いちじくの皮がひとつ）']];
        if (f.mc_home) return [['me', '', '（ペペは、小屋の中で、しっぽをふっている）']];
        if (!(f.mc_fig && f.mc_whistle)) return [['me', '', '（ロバが、花壇の花を、むしゃむしゃ食べている。呼んでも、知らん顔だ）']];
        f.mc_home = true;
        return [['me', '', '（いちじくを見せて、口笛を三回。ぴ、ぴ、ぴゅう）'], ['me', '', '（いちじくにつられて、ロバが小屋までついてきた。門を、そっと閉める）']];
      }
    }
  });

// ---------------------------------------------------------------- 76 うるさい音が子守歌だった（止めた音を、もういちど頼みに行く）
  C.push({
    id: 'sverige', shape: 'うるさい音が子守歌だった', name: 'スヴェリア', sub: '鍛冶の谷', time: 'morning', screens: 5, far: 'birch_noon', timeBack: 'dusk', map: [60.6, 15.6],
    hill: '#3a5a4a', ground: ['#7a8a6a', '#5a6a4a', '#8a9a7a'], tint: 'rgba(220,240,255,.04)', bscale: 1.0,
    props: [['pine', 400, 300], ['bucket', 1300, 40], ['pine', 2200, 300], ['stump', 3000, 60], ['pine', 4300, 300]],
    buildings: [['nordic_red', 800, 0.85], ['nordic_red', 1900, 0.85], ['lumber_hut', 3300, 0.85]],
    npcs: [
      { id: 'lina', name: '赤ちゃんを抱いたリーナ', actor: 'mother', x: 900, face: 1 },
      { id: 'britt', name: 'となりのブリットおばあさん', actor: 'granny_broom', x: 2000, face: -1 },
      { id: 'olle', name: '鍛冶屋のオッレ', actor: 'smith', x: 3600, face: -1 }
    ],
    places: [{ id: 'walk_sverige', name: '谷の道', x: 2550, verb: '歩く' }, { id: 'forge', name: '火の消えた鍛冶場', x: 3100, verb: '見る' }],
    weather: { clear: 4, drizzle: 3, fog: 2 },
    animals: [['cat_black', 1400], ['crow', 2600], ['dog_husky', 4000]],
    talk: {
      walk_sverige(S) {
        if (S.back) return [['me', '', '（トン、トン、トン。谷の道を歩くと、鎚の音が、足の拍子と合ってくる）']];
        return [['me', '', '（谷の道を歩くと、鍛冶場とリーナの家は、思ったより近い。……鎚の音が、まっすぐ届く距離だ）']];
      },
      lina(S) {
        const f = S.f;
        if (S.back && f.sv_done) return [['npc', 'normal', '……寝たわ。鎚の音が三つ鳴ったら、すうっと。三日ぶりよ。'], ['npc', 'normal', 'あした、オッレさんに、パンを焼いて持っていく。……ゆっくり三つずつ、ありがとうって。']];
        if (S.back) return [['npc', 'normal', '……今夜も、寝てくれないのかしら。わたしが先に、たおれそう。']];
        if (f.sv_done) return [['npc', 'normal', '……あ、鎚の音。トン、トン、トン。この子、まぶたが重くなってきた。']];
        if (f.sv_lina) return [['npc', 'normal', 'ミルクも飲んだ、おむつもかえた、熱もない。……なのに、ぜんぜん寝ないの。']];
        f.sv_lina = true;
        return [['me', '', '（若いお母さんが、赤ちゃんをゆすりながら、目の下にくまをつくっている）'], ['npc', 'normal', '旅の人。この子、三日前から、ぜんぜん寝ないの。夜も、昼も。'], ['npc', 'normal', 'この谷に越してきて、ひと月。それまでは、よく寝る子だったのに。'], ['npc', 'normal', '何が変わったのか、わからないの。……わたし、もう、ふらふら。']];
      },
      britt(S) {
        const f = S.f;
        if (S.back && f.sv_done) return [['npc', 'normal', 'ほら、鎚の音。……やっと、谷が谷らしくなった。']];
        if (S.back) return [['npc', 'normal', '静かすぎる谷は、なんだか、落ち着かないねえ。']];
        f.sv_britt = true;
        return [['npc', 'normal', 'リーナの赤ちゃん？ ……三日前からって、オッレの鍛冶場が止まった日じゃないか。'], ['npc', 'normal', 'あの子、越してきた日から、鎚の音が鳴るたびに、すとんと寝てたよ。窓から見てた。'], ['npc', 'normal', 'リーナが熱の日に、「きょうは静かに」って頼んだんだ。……オッレは、気にしいだからね。']];
      },
      forge(S) {
        const f = S.f;
        if (S.back && f.sv_done) return [['me', '', '（鍛冶場に、また火が入っている。トン、トン、トン。……三つずつ、ゆっくり）']];
        if (S.back) return [['me', '', '（冷えた炉。戸口の札は「休業」のまま）']];
        return [['me', '', '（炉の火は消えて、灰が白い。戸口に、手書きの札。「しばらく休業」）'], ['me', '', '（作業台の上で、鎚が三本、きちんと並べて置いてある）']];
      },
      olle(S) {
        const f = S.f;
        if (S.back && f.sv_done) return [['npc', 'normal', '三つずつ、ゆっくり。……母さんの子守歌の拍子だ。打つほうも、眠くなる。']];
        if (S.back) return [['npc', 'normal', '……あしたから、谷の外れの小屋で打つ。ここは、静かなほうがいい。']];
        if (f.sv_done) return [['npc', 'normal', 'トン、トン、トン。……赤ん坊に聞こえる強さで、な。']];
        if (!f.sv_britt) return [['me', '', '（大きな男の人が、冷えた炉の前で、腕を組んで座っている）'], ['npc', 'normal', '……鍛冶場は休みだ。うるさいと、迷惑だからな。']];
        f.sv_done = true;
        return [['me', '', '（大きな男の人が、冷えた炉の前で、腕を組んで座っている）'], ['me', '', 'リーナさんの赤ちゃん、鎚の音が止まった日から、眠れなくなったそうです。'], ['npc', 'normal', '……おれの鎚で、寝てた？ ……うるさいと言われたから、止めたのに。'], ['npc', 'normal', 'おれは、ずっと三つずつ打つ。母さんの子守歌の拍子だ。……赤ん坊にも、わかったのか。'], ['npc', 'normal', '火を入れる。……ゆっくり、三つずつ、な。'], ['insight', '', 'うるさいと思われていた音は、聞く人によっては、子守歌だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 77 誕生日をあげる（生まれた日を知らない人に、来た日を）
  C.push({
    id: 'senegal', shape: '誕生日をあげる', name: 'セネガラ', sub: 'バオバブの港', time: 'morning', screens: 5, far: 'savanna_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [14.7, -17.4],
    hill: '#8a6a40', ground: ['#c8a070', '#a07850', '#d8b080'], tint: 'rgba(255,220,170,.06)', bscale: 1.0,
    props: [['big_tree2', 500, 340], ['textile_stall', 1500, 140], ['canoe', 2600, 60], ['pier', 3300, 90], ['palm', 4300, 290]],
    buildings: [['adobe', 900, 0.85], ['sea_shop', 2100, 0.85], ['sea_barrack', 3800, 0.85]],
    npcs: [
      { id: 'aminata', name: 'アミナタ', actor: 'schoolgirl', x: 950, face: 1 },
      { id: 'awa', name: '布売りのアワ', actor: 'wa_woman', x: 1700, face: -1 },
      { id: 'harbor', name: '港番のディウフ', actor: 'navylantern', x: 2900, face: -1 },
      { id: 'ousmane', name: 'ウスマンじいさん', actor: 'oldman', x: 3600, face: -1 }
    ],
    places: [{ id: 'walk_senegal', name: '港へ下る道', x: 2300, verb: '歩く' }],
    weather: { clear: 7, wind: 3 },
    animals: [['hen', 1300], ['cat_orange', 2400], ['crow', 4000]],
    talk: {
      walk_senegal(S) {
        if (S.back) return [['me', '', '（夕方、港から町へ登る。……ウスマンじいさんが、はじめて歩いたのと、同じ向きで）']];
        return [['me', '', '（バオバブから港へ、まっすぐ下る道。……六十年前、男の子は、この道を逆に、ひとりで登ってきたのだ）']];
      },
      aminata(S) {
        const f = S.f;
        if (f.sn_day && !f.sn_done) {
          f.sn_done = true;
          return [['me', '', '六十年前のきょう、ウスマンさんは、ひとりで、この港に着いたそうです。バオバブが咲いた朝に。'], ['npc', 'normal', '……きょう？ 六十年前の、きょう？'], ['npc', 'normal', 'じゃあ、きょうが、ウスマンじいさんの誕生日だ！ この町に、生まれた日！'], ['npc', 'normal', '名前の札、書きなおす！ 「ウスマン、この町で六十さい」って！'], ['insight', '', '生まれた日を知らない人には、この町に来た日を、誕生日にすればよかった。']];
        }
        if (S.back && f.sn_done) return [['npc', 'normal', 'じいさん、札を首にかけたまま、ずっと港を見てる。……ちょっと泣いてた。']];
        if (S.back) return [['npc', 'normal', '……お祝いの札、じいさんのだけ、白いまま。']];
        if (f.sn_ami) return [['npc', 'normal', '誕生日がわからない人なんて、いるの？ ……でも、だれにでも、何かの日はあるよね。']];
        f.sn_ami = true;
        return [['me', '', '（女の子が、色紙の札を何枚も抱えて、バオバブの下に並べている）'], ['npc', 'normal', '旅の人。きょうは、町のお年寄りのお祝いの日。今年の誕生日の人に、札をかけるの。'], ['npc', 'normal', 'でもね、ウスマンじいさんの札だけ、書けないの。……じいさん、誕生日を知らないんだって。'], ['npc', 'normal', '子どものとき、ひとりで舟で来たから。……日が沈むまでに、なんとかしたいの。']];
      },
      awa(S) {
        const f = S.f;
        if (S.back && f.sn_day) return [['npc', 'normal', '六十年前のきょう？ ……お祝いの布、いちばんいいのを出しておこうかね。']];
        if (S.back) return [['npc', 'normal', '……ウスマンの札、白いままかい。かわいそうにねえ。']];
        return [['npc', 'normal', 'ウスマン？ あの子が来た朝のことなら、母さんから聞いたよ。'], ['npc', 'normal', '港のバオバブが、いっせいに白い花をつけた朝だったって。年にいちど、ひと晩だけ咲く花さ。'], ['npc', 'normal', '……そういえば、ゆうべ、咲いてたね。']];
      },
      harbor(S) {
        const f = S.f;
        if (S.back && f.sn_day) return [['npc', 'normal', '帳面のあのページに、しおりをはさんでおいた。……おやじも、喜ぶだろう。']];
        if (S.back) return [['npc', 'normal', '日が沈む。港の帳面を、しまう時間だ。']];
        f.sn_log = true;
        return [['npc', 'normal', '港の帳面なら、六十年ぶんある。……おやじの代のは、字がひどいがね。'], ['me', '', '（古い帳面をめくる。六十年前の、ちょうど、きょうの日付）'], ['me', '', '（「小舟一そう、漂着。乗っていた男の子、ひとり。名はウスマンと言う。バオバブ満開」）']];
      },
      ousmane(S) {
        const f = S.f;
        if (S.back && f.sn_day) return [['npc', 'normal', '来た日を、帳面に書いてくれた人がおったとはな。……六十年か。'], ['npc', 'normal', 'あの朝の水の味は、覚えとる。……誕生日の味なんて、知らんが。']];
        if (S.back) return [['npc', 'normal', '……わしの札は、いらんよ。祝う日が、ないんだから。']];
        if (f.sn_day) return [['npc', 'normal', '六十年、毎年あの花を見てきた。……自分の花だとは、知らずにな。']];
        if (!f.sn_log) return [['me', '', '（おじいさんが、桟橋に座って、網をつくろっている）'], ['npc', 'normal', '誕生日？ ……知らんのだよ。舟に乗る前のことは、なんにも。']];
        f.sn_day = true;
        return [['me', '', '（おじいさんが、桟橋に座って、網をつくろっている）'], ['me', '', '港の帳面に、ウスマンさんが着いた日が書いてありました。六十年前の、きょうです。'], ['npc', 'normal', '……きょう？ バオバブが咲いた朝か。'], ['npc', 'normal', 'あの朝、木の下で、だれかに水をもらった。……あれが、この町での、最初の日だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 78 失敗作がだれかにはちょうどいい（ゆがみが、その人の手の形だった）
  C.push({
    id: 'romania', shape: '失敗作がだれかにはちょうどいい', name: 'ルマーニア', sub: '焼きものの村', time: 'morning', screens: 5, far: 'autumn_morning', timeBack: 'dusk', map: [45.8, 24.9],
    hill: '#5a5a3a', ground: ['#9a8a60', '#7a6a40', '#aa9a70'], tint: 'rgba(255,225,180,.05)', bscale: 1.0,
    props: [['tree_autumn', 400, 290], ['clay_oven', 1300, 110], ['burnt_pot', 1500, 40], ['tree_autumn', 2700, 300], ['stool2', 3600, 40]],
    buildings: [['house_small', 800, 0.9], ['thatched_farm', 2200, 0.85], ['house_large', 3800, 0.85]],
    npcs: [
      { id: 'ana', name: '見習いのアナ', actor: 'farmgirl', x: 950, face: 1 },
      { id: 'mihai', name: '親方のミハイ', actor: 'oldsmith', x: 2000, face: -1 },
      { id: 'ileana', name: 'イレアナおばあさん', actor: 'ru_granny', x: 3500, face: -1 }
    ],
    places: [{ id: 'walk_romania', name: '窯へ続く坂', x: 2600, verb: '登る' }, { id: 'shelf', name: 'イレアナの台所の棚', x: 3250, verb: '見る', when: f => f.rm_ilea }],
    weather: { clear: 5, wind: 3, drizzle: 2 },
    animals: [['hen', 1200], ['dog_brown', 2600], ['cat_white', 3900]],
    talk: {
      walk_romania(S) {
        if (S.back) return [['me', '', '（下り坂。両手に何も持っていないと、谷の景色がよく見える）']];
        return [['me', '', '（窯まで、器をかかえて登る坂。……落とさないように、足もとばかり見てしまう）']];
      },
      ana(S) {
        const f = S.f;
        if (f.rm_shelf && !f.rm_done) {
          f.rm_done = true;
          return [['me', '', 'イレアナさんの棚、アナさんのゆがんだ器ばかりでした。……へこみに、親指がぴったり入るそうです。'], ['npc', 'normal', '……わたしの失敗作が？ 指が痛い人の、ちょうどいい形？'], ['npc', 'normal', 'まんまるには、まだ作れない。……でも、へこみなら、だれよりうまく作れる。'], ['npc', 'normal', '親方に言う。へこみを、わざと作らせてくださいって。村じゅうの、手の痛い人のぶん。'], ['insight', '', 'ゆがみは、だれかの手には、ちょうどいい形だった。']];
        }
        if (S.back && f.rm_done) return [['npc', 'normal', '親方が、「へこみの係」って札をくれた。……まんまるの練習も、ちゃんと続けるよ。']];
        if (S.back) return [['npc', 'normal', '……夕方の窯出し。まんまるは、またひとつも、できなかった。']];
        if (f.rm_ana) return [['npc', 'normal', '手が、勝手に、ここで力を入れちゃうの。……親指のところ。']];
        f.rm_ana = true;
        return [['me', '', '（女の子が、ろくろの前で、ゆがんだ器を両手で持ち上げている）'], ['npc', 'normal', '旅の人。わたし、見習い三年目。……でも、まんまるの器が、ひとつも作れないの。'], ['npc', 'normal', '親方が、きょうの窯出しまでに、まんまるを作れなかったら、見習いは、おしまいだって。'], ['npc', 'normal', '……ふしぎなの。ゆがんだのばっかり、市場で、ひとりのおばあさんが、ぜんぶ買っていくの。']];
      },
      mihai(S) {
        const f = S.f;
        if (S.back && f.rm_shelf) return [['npc', 'normal', 'イレアナばあさんの棚を見た？ ……わしは、まんまるしか見とらんかった。'], ['npc', 'normal', '癖はなおらん、と言ったな。……なおさんでいい癖も、あるのかもしれん。']];
        if (S.back) return [['npc', 'normal', '……まんまるは、焼きものの基本だ。基本ができんものに、窯はまかせられん。']];
        return [['npc', 'normal', 'アナの器か。どれも、同じところが、ぽこんとへこむ。……右の親指のところだ。'], ['npc', 'normal', '癖は、なおらん。……なおらんなら、焼きもの屋は向かん。きびしいが、そういうものだ。']];
      },
      shelf(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（棚に、新しいへこみの器が、ひとつ増えている）']];
        f.rm_shelf = true;
        return [['me', '', '（台所の棚に、ゆがんだ器が、ずらりと並んでいる。……どれも、同じところがへこんでいる）'], ['me', '', '（まんまるの器は、棚のいちばん奥で、ほこりをかぶっている）']];
      },
      ileana(S) {
        const f = S.f;
        if (S.back && f.rm_shelf) return [['npc', 'normal', 'あの子に伝えて。……へこみの器、来週も、ひとつ取っておいてって。']];
        if (S.back) return [['npc', 'normal', 'あの子の器が、もう市場に出ないの？ ……困るわ。ほんとうに、困る。']];
        if (f.rm_ilea) return [['npc', 'normal', '棚を見ていって。……わたしの台所は、あの子の器で、できてるのよ。']];
        f.rm_ilea = true;
        return [['me', '', '（おばあさんが、指の節の太い手で、器を両手で包むように持っている）'], ['npc', 'normal', 'アナの器？ ええ、ぜんぶ買ってるわ。……わたし、指が痛くてね。まるい器は、つるっとすべるの。'], ['npc', 'normal', 'あの子のは、へこみに親指がぴったり入る。……落とさないの。何年ぶりかしら、自分でスープを飲めるの。']];
      }
    }
  });

// ---------------------------------------------------------------- 79 雨宿りの軒先で、困りごとを交換する（ひとりの困りごとが、となりの得意）
  C.push({
    id: 'ceylona', pace: 'dense', shape: '雨宿りの軒先で、困りごとを交換する', name: 'セイロナ', sub: '茶畑の町', time: 'noon', screens: 5, far: 'rainforest_noon', timeBack: 'dusk', map: [7.0, 80.8],
    weather: { squall: 10 }, weatherBack: { clear: 6, wind: 2 },
    hill: '#2a5a3a', ground: ['#6a7a4a', '#4a5a30', '#7a8a5a'], tint: 'rgba(200,230,210,.06)', bscale: 1.0,
    props: [['tea_tree', 400, 120], ['tea_tree', 900, 120], ['tea_table', 2100, 70], ['tea_tree', 3600, 120], ['tea_tree', 4200, 120]],
    buildings: [['in_market', 2150, 0.95], ['in_blue', 3900, 0.85]],
    npcs: [
      { id: 'nimal', name: '試験帰りのニマル', actor: 'boy_student', x: 1750, face: 1, when: (f, back) => !(back && f._end && f.sl_done) },
      { id: 'nimal2', name: '試験帰りのニマル', actor: 'boy_student', x: 350, face: 1, when: (f, back) => back && f._end && f.sl_done }, // 見送り（帰り道）
      { id: 'kumari', name: '茶摘みのクマリ', actor: 'sari', x: 2150, face: -1 },
      { id: 'silva', name: '仕立て屋のシルバじいさん', actor: 'in_elder', x: 2550, face: -1 }
    ],
    places: [],
    animals: [['cat_siamese', 2350, { mode: 'stay' }], ['crow', 3700]],
    talk: {
      nimal2(S) {
        return [['me', '', '（町はずれの茶畑の道で、ニマルくんが、バナナの葉を一枚持って待っている）'], ['npc', 'normal', '答案、ぬれなかった。先生に「字がきれいだ」って言われたよ。'], ['npc', 'normal', 'これ、旅の人の分。雨の日は、旅日誌をこれで包んで。'], ['me', '', '（バナナの葉を、旅日誌といっしょに、かばんにしまう）']];
      },
      nimal(S) {
        const f = S.f;
        if (S.back && f.sl_done) return [['npc', 'normal', '答案、ぬれなかった。……バナナの葉っぱ、先生に返さなくていいよね。']];
        if (S.back) return [['npc', 'normal', '雨、やんだ。……答案、ちょっとにじんだけど、読めるかな。']];
        f.sl_boy = true;
        return [['me', '', '（男の子が、紙のたばを胸に押しつけて、軒先の奥で小さくなっている）'], ['npc', 'normal', '旅の人。きょうの試験の答案、先生の家に届けなきゃいけないの。日が暮れるまでに。'], ['npc', 'normal', 'でも、この雨じゃ、一歩出たら、ぜんぶにじむ。……包むものが、なんにもない。'], ['npc', 'normal', '……ぼく、目だけはいいんだけどな。こんなとき、なんの役にも立たない。']];
      },
      kumari(S) {
        const f = S.f;
        if (S.back && f.sl_done) return [['npc', 'normal', 'かごのひも、前より丈夫。……あの子の目と、じいさんの針のおかげね。']];
        if (S.back) return [['npc', 'normal', '雨はやんだけど、ひもは切れたまま。……抱えて帰るしかないわね。']];
        f.sl_tea = true;
        return [['me', '', '（茶摘みの女の人が、背負いかごを下ろして、切れたひもを見つめている）'], ['npc', 'normal', 'ひもが切れちゃったの。摘んだ茶葉を、夕方までに工場へ持っていかなきゃいけないのに。'], ['npc', 'normal', '雨よけのバナナの葉なら、かごいっぱいあるのよ。……ひもだけ、どうにもならない。']];
      },
      silva(S) {
        const f = S.f;
        if (S.back && f.sl_done) return [['npc', 'normal', '雨宿りで、仕事がひとつ、できた。……針に糸を通してもらったのは、何十年ぶりかな。']];
        if (S.back) return [['npc', 'normal', '雨がやんだな。……さて、針と糸を、しまうとするか。']];
        if (f.sl_done) return [['npc', 'normal', 'ひと針、ふた針。……若い目は、ありがたい。']];
        if (!(f.sl_boy && f.sl_tea)) return [['me', '', '（おじいさんが、針と糸を手に、軒先の明かりのほうへ目を細めている）'], ['npc', 'normal', '……雨宿りかね。わしは仕立て屋だが、針の穴が、もう見えんのだよ。']];
        f.sl_done = true;
        return [['me', '', '（おじいさんが、針と糸を手に、軒先の明かりのほうへ目を細めている）'], ['npc', 'normal', '……針の穴が、もう見えん。糸さえ通れば、ひもなんぞ、すぐ縫えるのにな。'], ['me', '', '（男の子は目がよくて、茶摘みの人はひもを縫ってほしくて、バナナの葉を持っている）'], ['me', '', '（ニマルくんを呼ぶ。「針？ 貸して」……すっと一回で、糸が通った）'], ['me', '', '（クマリさんが、切れたかごを差し出す。じいさんの針が、ひもを、すいすい縫っていく）'], ['me', '', '（クマリさんが、バナナの葉を一枚、答案に巻いてやる。「これで、にじまないわ」）'], ['npc', 'normal', 'ほれ、ひもは縫えた。坊主の答案は、バナナの葉で包め。……雨宿りも、悪くない。'], ['insight', '', '雨宿りの軒先では、ひとりの困りごとが、となりの人の得意だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 80 いちばん遅い足に合わせる（ゆっくりの行列が、いちばんきれいな時間に着く）
  C.push({
    id: 'myanma', pace: 'pass', shape: 'いちばん遅い足に合わせる', name: 'ミャンマナ', sub: '金の塔の丘', time: 'noon', screens: 5, far: 'karst_morning', farBack: 'twilight', timeBack: 'dusk', map: [21.2, 94.9],
    hill: '#6a5a3a', ground: ['#b09060', '#8a7040', '#c0a070'], tint: 'rgba(255,220,160,.06)', bscale: 1.0,
    props: [['palm', 400, 300], ['prayer_flags', 1400, 200], ['tree_green', 2300, 280], ['temple_gold', 4100, 340], ['palm', 3200, 290]],
    buildings: [['stilt_house', 800, 0.85], ['teahouse', 1900, 0.85]],
    npcs: [
      { id: 'min', name: '小僧になるミン', actor: 'almsmonk', x: 900, face: 1 },
      { id: 'daw', name: 'ミンの母さん', actor: 'levant_woman', x: 1800, face: -1 },
      { id: 'zaw', name: '太鼓のゾー', actor: 'drummer', x: 2700, face: -1 },
      { id: 'utin', name: 'ひいじいさんのウー・ティン', actor: 'cn_elder', x: 3500, face: -1 }
    ],
    places: [],
    weather: { clear: 7, wind: 2 },
    animals: [['horse_bay', 1500], ['dog_brown', 2400], ['crow', 3800]],
    talk: {
      min(S) {
        const f = S.f;
        if (S.back && f.my_done) return [['npc', 'normal', '着いたら、塔がいちばん金色の時間だった。……ひいじいちゃん、ずっと、ぼくの手をにぎってた。']];
        if (S.back) return [['npc', 'normal', '……ひいじいちゃん、やっぱり、家で待ってるって。ぼくだけ、先に着いちゃった。']];
        if (f.my_done) return [['npc', 'normal', 'ゆっくり、ゆっくり。……太鼓より速く歩いたら、だめなんだって。']];
        if (f.my_min) return [['npc', 'normal', '塔に着くのは、日が沈む前。……ひいじいちゃん、間に合うかな。']];
        f.my_min = true;
        return [['me', '', '（頭をそったばかりの男の子が、金の冠をのせて、丘のほうを見上げている）'], ['npc', 'normal', '旅の人。ぼく、きょう、お寺の小僧になるの。丘の上の塔まで、行列で歩くんだ。'], ['npc', 'normal', 'ひいじいちゃんと、いっしょに歩きたい。九十八さい。……でも、みんな、遅れるからだめだって。'], ['npc', 'normal', 'かごに乗せて運ぶって言っても、ひいじいちゃん、「歩く」って、きかないの。']];
      },
      daw(S) {
        const f = S.f;
        if (S.back && f.my_done) return [['npc', 'normal', '……行列が、あんなに長くなるなんて。村の人が、みんな、ゆっくりの足に合わせてついてきたの。']];
        if (S.back) return [['npc', 'normal', '式は、ちゃんと終わったわ。……でも、ミン、塔の上で、ずっと下の道を見てた。']];
        return [['npc', 'normal', '日が沈む前に、塔に着かないといけないの。お坊さまたちが、待っているから。'], ['npc', 'normal', 'おじいさんの足だと、日暮れに間に合わない。……先に行ってもらうしかないの。'], ['npc', 'normal', 'ミンが生まれた日、いちばんに抱いたのは、あの人なの。……腕が、ふるえてたわ。']];
      },
      zaw(S) {
        const f = S.f;
        if (S.back && f.my_done) return [['npc', 'normal', 'こんなに、ゆっくり叩いたの、はじめて。……手が、ゆっくりを覚えた。']];
        if (S.back) return [['npc', 'normal', '行列の太鼓、速すぎたかな。……みんな、走るみたいに登ってった。']];
        f.my_zaw = true;
        return [['npc', 'normal', '行列の太鼓は、ぼく。……でもさ、なんでみんな、急ぐの？'], ['npc', 'normal', '太鼓を、ゆっくり叩けばいいじゃん。そしたら、みんな、ゆっくり歩くよ。']];
      },
      utin(S) {
        const f = S.f;
        if (S.back && f.my_done) return [['npc', 'normal', '……九十八年で、いちばん長い坂だった。いちばん、短かった気もする。']];
        if (S.back) return [['npc', 'normal', '……わしの足に合わせたら、日が暮れる。先に行けと言ったのは、わしだ。']];
        if (f.my_done) return [['npc', 'normal', '太鼓の音に、足を合わせる。……合わせてもらうのは、なんだか、くすぐったいのう。']];
        if (!f.my_zaw) return [['me', '', '（おじいさんが、杖を二本ついて、丘の坂をにらんでいる）'], ['npc', 'normal', '……わしの足に合わせたら、日が暮れる。わかっとる。']];
        f.my_done = true;
        return [['me', '', '（おじいさんが、杖を二本ついて、丘の坂をにらんでいる）'], ['me', '', 'ミンくんが、いっしょに歩きたいそうです。……太鼓のゾーくんが、ゆっくり叩くと言っています。'], ['npc', 'normal', '……行列を、わしの足に合わせる？ 日暮れぎりぎりになるぞ。'], ['me', '', '（坂の上の金の塔が、日がかたむくにつれて、少しずつ色を変えていく）'], ['npc', 'normal', '……日暮れの塔が、いちばん金色だったな。ミンに見せてやりたかった。行こう。'], ['insight', '', 'いちばん遅い足に合わせた行列は、いちばんきれいな時間に着いた。']];
      }
    }
  });

// ---------------------------------------------------------------- 81 同じ願いはまとめられる（一本の太い布になる）
  C.push({
    id: 'armenia', shape: '同じ願いはまとめられる', name: 'アルメニナ', sub: '願いの木の峠', time: 'noon', screens: 5, far: 'mountains', timeBack: 'dusk', map: [40.2, 44.5],
    weatherBack: { wind: 8, drizzle: 2 },
    hill: '#6a5a4a', ground: ['#a08a68', '#806a48', '#b09a78'], tint: 'rgba(255,225,190,.05)', bscale: 1.0,
    props: [['tree_old_roots', 2500, 360], ['rock2', 1300, 90], ['stool2', 3100, 40], ['cairn_built', 4200, 120]],
    buildings: [['elder_house', 800, 0.85], ['gr_chapel', 3700, 0.85]],
    npcs: [
      { id: 'ani', name: 'アニ', actor: 'ukr_girl', x: 900, face: 1 },
      { id: 'lusine', name: '杏売りのルシネ', actor: 'florist', x: 1800, face: -1 },
      { id: 'aram', name: '木守りのアラムじいさん', actor: 'ca_elder', x: 3400, face: -1 }
    ],
    places: [{ id: 'wishtree', name: '願いの木', x: 2500, verb: '読む' }],
    weather: { clear: 5, wind: 4 },
    animals: [['sheep', 1400], ['crow', 2500], ['dog_spot', 4000]],
    talk: {
      ani(S) {
        const f = S.f;
        if (S.back && f.am_done) return [['npc', 'normal', 'わたしの「おばあちゃんの足」、村の七人と同じだった。……七人ぶん、太い布になったよ。'], ['npc', 'normal', '風がすごいのに、枝、ちゃんと持ってる。……七人で、ひっぱってるみたい。']];
        if (S.back) return [['npc', 'normal', '……風、強くなってきた。わたしの布、どうなるの。']];
        if (f.am_done) return [['npc', 'normal', '「おばあちゃんの足」の布、わたしが名前を集めて回る！ ……字のきれいな人から。']];
        if (f.am_ani) return [['npc', 'normal', '自分の布を外す人なんて、いないよ。……わたしも、外したくない。']];
        f.am_ani = true;
        return [['me', '', '（女の子が、峠の大きな木を見上げて、手に残った布の切れはしをにぎっている）'], ['npc', 'normal', '旅の人。あれは願いの木。村の人は、願いを布に書いて、枝に結ぶの。'], ['npc', 'normal', '今夜、嵐が来るの。布が重すぎて、いちばん大きい枝が、折れそうなんだって。'], ['npc', 'normal', 'アラムじいさんが、布を半分外せって。……でも、だれも、自分の願いは外したくないの。']];
      },
      lusine(S) {
        const f = S.f;
        if (S.back && f.am_done) return [['npc', 'normal', '「雨を」の布、十二人ぶんよ。……今夜の嵐は、願いすぎかしら。']];
        if (S.back) return [['npc', 'normal', '杏の木は、風に強いの。……願いの木も、そうだといいんだけど。']];
        return [['npc', 'normal', 'わたしの布？ 「杏の畑に、雨を」。……毎年、同じことを書いてるの。'], ['npc', 'normal', '外すなんて、とんでもない。去年は、ちゃんと降ったんだから。']];
      },
      wishtree(S) {
        const f = S.f;
        if (S.back && f.am_done) return [['me', '', '（嵐の風に、太い布が何本も、旗のようになびいている。枝は、しなっても折れない）']];
        if (S.back) return [['me', '', '（嵐の風に、布がばたばた鳴る。大きな枝が、ぎしりときしんだ）']];
        f.am_read = true;
        return [['me', '', '（枝という枝に、色とりどりの布。……読んでみる）'], ['me', '', '（「杏の畑に雨を」「雨を」「畑に雨」……。「おばあちゃんの足がよくなりますように」が、筆跡ちがいで、いくつも）'], ['me', '', '（同じ願いが、ちがう手で、何度も結ばれている）']];
      },
      aram(S) {
        const f = S.f;
        if (S.back && f.am_done) return [['npc', 'normal', '布は半分になった。願いは、ひとつも減っとらん。……わしの木守り、五十年で、いちばんの仕事だ。']];
        if (S.back) return [['npc', 'normal', '……嵐が来る。枝が折れたら、願いもいっしょに落ちる。']];
        if (f.am_done) return [['npc', 'normal', '同じ願いの人は、同じ布に名前を書きに来い。……村じゅうに、そう伝えてくれ。']];
        if (!f.am_read) return [['me', '', '（おじいさんが、木の根もとで、はしごに手をかけたまま、ためらっている）'], ['npc', 'normal', '……布を外せと言っても、だれも外さん。わしにも、自分の布がある。']];
        f.am_done = true;
        return [['me', '', '（おじいさんが、木の根もとで、はしごに手をかけたまま、ためらっている）'], ['me', '', '布を読みました。「雨を」と「おばあちゃんの足」が、何人ぶんも、別々に結ばれていました。'], ['npc', 'normal', '……同じ願いが、ばらばらに。なら、外さんでいい。まとめればいい。'], ['npc', 'normal', '同じ願いは、一本の布に、全員の名前を書いて結びなおす。……布は減る。願いは減らん。'], ['insight', '', '同じ願いは、まとめると、一本の太い布になった。']];
      }
    }
  });

// ---------------------------------------------------------------- 82 同じ人への贈り物で競り合う（二人は、同じ歌を返そうとしていた）
  C.push({
    id: 'parisia', pace: 'pass', shape: '同じ人への贈り物で競り合う', name: 'パリジア', sub: 'のみの市', time: 'morning', screens: 5, far: 'river_bridge_night', timeBack: 'dusk', map: [48.9, 2.35],
    hill: '#5a5a6a', ground: ['#9a9088', '#7a7068', '#aaa098'], tint: 'rgba(255,225,200,.05)', bscale: 1.0,
    props: [['tree_green', 400, 280], ['iso_stall', 1000, 120], ['stool2', 1900, 40], ['signboard', 2700, 100], ['tree_autumn', 4300, 280]],
    buildings: [['it_townhouse', 1500, 0.9], ['uk_terrace', 3000, 0.9], ['it_townhouse', 3900, 0.9]],
    npcs: [
      { id: 'gaston', name: '古道具屋のガストン', actor: 'bookmerchant', x: 850, face: 1 },
      { id: 'marc', name: '帽子の男マルク', actor: 'chef', x: 2000, face: -1 },
      { id: 'lea', name: 'レア', actor: 'nurse', x: 3500, face: -1 }
    ],
    places: [{ id: 'musicbox', name: '古いオルゴール', x: 1100, verb: '聞く' }],
    weather: { clear: 5, drizzle: 3, fog: 1 },
    animals: [['crow', 1300], ['cat_black', 2400], ['dog_pug', 3000]],
    talk: {
      gaston(S) {
        const f = S.f;
        if (S.back && f.pa_done) return [['npc', 'normal', '札を出してた二人が、親子だったとはね。……代金は、ふたりで半分ずつ。わしも、ちょいとまけた。']];
        if (S.back) return [['npc', 'normal', '……日暮れだ。札の数字は、もう、どっちも上がらんらしい。']];
        if (f.pa_done) return [['npc', 'normal', '札の相手が、親子？ ……そりゃあ、値段が下がらんわけだ。血は争えん。']];
        if (f.pa_gas) return [['npc', 'normal', '札は、日暮れまで。……いい勝負だよ。どっちも、財布が苦しそうだがね。']];
        f.pa_gas = true;
        return [['me', '', '（古道具屋のおじさんが、小さな紙の札を二枚、オルゴールの横に並べている）'], ['npc', 'normal', '旅の人。このオルゴールに、買い手が二人ついてね。顔は見せずに、値段を書いた札を置いていく。'], ['npc', 'normal', 'ひとりが上げると、もうひとりも上げる。……けさから、ずっとその繰り返しさ。'], ['npc', 'normal', '日暮れに、高いほうに売る。……どっちも、もう、ぎりぎりの数字だがね。']];
      },
      musicbox(S) {
        const f = S.f;
        if (S.back && f.pa_done) return [['me', '', '（オルゴールの台に、「売約済み」の札。その下に、ふたつの名前が並んでいる）']];
        if (S.back) return [['me', '', '（夕方のオルゴールは、ねじが切れかけて、ゆっくりと同じ節を鳴らしている）']];
        f.pa_box = true;
        return [['me', '', '（ねじを巻くと、ゆっくりした子守歌が鳴る）'], ['me', '', '（ふたの裏に、ひっかいたような小さな字。「C・D」）']];
      },
      marc(S) {
        const f = S.f;
        if (S.back && f.pa_done) return [['npc', 'normal', 'レアと、半分ずつ。……母さんの八十の誕生日に、ふたりで渡すよ。娘と並ぶなんて、何年ぶりかな。']];
        if (S.back) return [['npc', 'normal', '……あの札の相手、だれなんだ。顔くらい、見せてほしいもんだ。']];
        return [['npc', 'normal', '札の片方は、わたしだ。……あのオルゴールは、母さんが子どものころ持っていたものなんだ。'], ['npc', 'normal', '苦しい年に、手放した。ふたに、母さんの名前の頭文字がある。クレール・デュボワ。'], ['npc', 'normal', '来週、母さんは八十になる。……あの子守歌を、もう一度、聞かせたいんだ。']];
      },
      lea(S) {
        const f = S.f;
        if (S.back && f.pa_done) return [['npc', 'normal', 'パパとわたし、同じ店で、ずっと競ってたなんて。……おばあちゃんに言ったら、笑うだろうな。']];
        if (S.back) return [['npc', 'normal', '……もう、これ以上は書けない。今月のお給料、ぜんぶになっちゃう。']];
        if (f.pa_done) return [['npc', 'normal', 'パパに会いに行かなきゃ。……札、二枚とも、やぶって。']];
        if (!(f.pa_box && f.pa_gas)) return [['me', '', '（看護師の服の女の人が、紙の札とペンを持って、数字をにらんでいる）'], ['npc', 'normal', '……あ、ごめんなさい。いま、ちょっと、計算中なの。']];
        f.pa_done = true;
        return [['me', '', '（看護師の服の女の人が、紙の札とペンを持って、数字をにらんでいる）'], ['npc', 'normal', 'あのオルゴール？ ……おばあちゃんが、毎晩、口ずさんでた歌が入ってるの。'], ['me', '', 'もう一枚の札の人は、マルクさんでした。お母さんのクレールさんに、来週、渡したいそうです。'], ['npc', 'normal', '……マルク？ それ、パパよ！ クレールは、わたしのおばあちゃん！'], ['npc', 'normal', 'パパと、ずっと、競り合ってたの？ ……ふたりとも、同じ人に、同じ歌を。'], ['insight', '', '競り合っていた二人は、同じ人に、同じ歌を返そうとしていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 83 遊び方を忘れた大人（あべこべの日、足が覚えていた）
  C.push({
    id: 'trinida', pace: 'pass', shape: '遊び方を忘れた大人', name: 'トリニダ', sub: 'あべこべ祭りの島', time: 'noon', screens: 5, far: 'beach_noon', timeBack: 'dusk', map: [10.7, -61.5],
    hill: '#3a7a5a', ground: ['#d8c090', '#b0a070', '#e8d0a0'], tint: 'rgba(255,230,190,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['wall_flowers', 1300, 110], ['stool2', 2100, 40], ['palm', 3100, 300], ['palm', 4300, 290]],
    buildings: [['br_townhouse', 800, 0.9], ['sea_shop', 1900, 0.85], ['mx_house', 3800, 0.9]],
    npcs: [
      { id: 'keisha', name: 'ケイシャ', actor: 'festival', x: 900, face: 1 },
      { id: 'merle', name: '果物売りのマールおばさん', actor: 'fruitseller', x: 2100, face: -1 },
      { id: 'winston', name: 'ウィンストンじいさん', actor: 'mustache', x: 3500, face: -1 }
    ],
    places: [{ id: 'stilts', name: '物置の古い竹馬', x: 2800, verb: '見る', when: f => f.tr_merle }],
    weather: { clear: 7, wind: 2 },
    animals: [['rooster', 1500], ['dog_brown', 2600], ['cat_orange', 4000]],
    talk: {
      keisha(S) {
        const f = S.f;
        if (S.back && f.tr_done) return [['npc', 'normal', 'じいちゃん、ちっちゃい竹馬で、ぼくらより上手だった。……あしたも、あべこべの日にしたい。']];
        if (S.back) return [['npc', 'normal', '……日が沈む。あべこべの日、おしまい。じいちゃん、最後まで、つっ立ってた。']];
        if (f.tr_done) return [['npc', 'normal', 'じいちゃんが竹馬？ ……うそ、見に行く！ 大人のくせに、ずるい！']];
        if (f.tr_kei) return [['npc', 'normal', '子ども役は、だれかを遊びにさそわなきゃいけないの。それが決まり。']];
        f.tr_kei = true;
        return [['me', '', '（女の子が、大きなネクタイをしめて、腕組みをしている。……大人のまねらしい）'], ['npc', 'normal', '旅の人！ きょうは、あべこべの日。子どもが大人の役、大人が子どもの役をするの。'], ['npc', 'normal', '子ども役の大人は、だれかを遊びにさそう決まり。……なのに、うちのじいちゃん、つっ立ってるだけ。'], ['npc', 'normal', '「遊び方なんて、忘れた」って。……日が沈んだら、あべこべの日は、おしまいなのに。']];
      },
      merle(S) {
        const f = S.f;
        if (S.back && f.tr_done) return [['npc', 'normal', 'ウィンストンの竹馬、六十年ぶりに見た。……腰は曲がっても、足は、あのころのまま。']];
        if (S.back) return [['npc', 'normal', 'ウィンストンは、昔から、意地っぱりでね。……子ども役なんて、照れくさいのさ。']];
        f.tr_merle = true;
        return [['npc', 'normal', 'ウィンストンが遊び方を忘れた？ ……あの子は、島でいちばんの竹馬乗りだったよ。'], ['npc', 'normal', '祭りの日には、家の屋根より高い竹馬で歩いてた。……わたしは、いつも下で見上げてた。'], ['npc', 'normal', '高いところのマンゴーを、竹馬の上から、わたしにだけ取ってくれたのよ。……内緒だけどね。'], ['npc', 'normal', 'あの家の物置に、まだ、ちっちゃい竹馬があるはずさ。あの子が、はじめて乗ったやつ。']];
      },
      stilts(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（物置の戸が開いたまま。竹馬が一組、なくなっている）']];
        f.tr_stilt = true;
        return [['me', '', '（物置の奥に、子ども用の小さな竹馬が一組。足をのせる台が、すり減ってつるつるだ）'], ['me', '', '（台の裏に、子どもの字で「ウィンストン 7さい」）']];
      },
      winston(S) {
        const f = S.f;
        if (S.back && f.tr_done) return [['npc', 'normal', '子ども役は、くたびれる。……だが、あしたの腰の痛みも、悪くない気がする。']];
        if (S.back) return [['npc', 'normal', '……遊び方なんて、もう忘れた。わしは、ここで日が沈むのを待つよ。']];
        if (f.tr_done) return [['npc', 'normal', 'ほれ、孫を呼んでこい。……竹馬の乗り方くらいは、教えてやる。']];
        if (!f.tr_stilt) return [['me', '', '（おじいさんが、子ども用の紙の帽子をかぶったまま、むっつり立っている）'], ['npc', 'normal', '……子ども役だと。遊び方なんぞ、とっくに忘れたわい。']];
        f.tr_done = true;
        return [['me', '', '（おじいさんが、子ども用の紙の帽子をかぶったまま、むっつり立っている）'], ['me', '', '物置に、小さな竹馬がありました。台の裏に「ウィンストン 7さい」と。'], ['npc', 'normal', '……あれが、まだ、あったのか。'], ['me', '', '（おじいさんが、竹馬を受け取る。足をのせると、ぐらりともせず、一歩、二歩）'], ['npc', 'normal', '……頭は忘れとったが、足が覚えとった。おい、だれか、いっしょに遊ばんか。'], ['insight', '', '遊び方を忘れた大人も、足が、ちゃんと覚えていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 84 こわがりの耳が役に立つ（だれより先に、氷の声を聞いていた）
  C.push({
    id: 'latvia', pace: 'pass', shape: 'こわがりの耳が役に立つ', name: 'ラトヴィナ', sub: '凍った湖', time: 'morning', screens: 5, far: 'snow', timeBack: 'dusk', map: [56.9, 24.1],
    hill: '#6a7a8a', ground: ['#e8eef2', '#c8d0d8', '#f0f4f8'], tint: 'rgba(210,225,255,.06)', bscale: 1.0,
    props: [['pine_snow', 400, 300], ['reeds', 1500, 90], ['reeds2', 2600, 90], ['iso_cabin_snow', 3300, 140], ['tree_snow', 4300, 290]],
    buildings: [['nordic_red', 800, 0.85], ['lumber_hut', 3900, 0.85]],
    npcs: [
      { id: 'janis', name: 'ヤーニス', actor: 'boy_sled', x: 900, face: 1 },
      { id: 'ilze', name: 'ヤーニスの母さん', actor: 'parka', x: 1800, face: -1 },
      { id: 'ojars', name: '漁師のオヤールスじいさん', actor: 'old_fisher', x: 3500, face: -1 }
    ],
    places: [{ id: 'reedice', name: '葦の近くの氷', x: 2600, verb: '耳をすます', when: f => f.lv_jan }],
    weather: { snow: 5, clear: 3, wind: 2 },
    animals: [['crow', 1300], ['dog_samoyed', 2200], ['owl', 4100]],
    talk: {
      janis(S) {
        const f = S.f;
        if (S.back && f.lv_done) return [['npc', 'normal', 'ぼく、湖のまん中で、スケートしたよ。……ピンって言わない氷は、すべすべだった。']];
        if (S.back) return [['npc', 'normal', '……みんな、葦の近くで、まだ穴を掘ってる。ぼく、見てられない。']];
        if (f.lv_done) return [['npc', 'normal', 'ほんと？ ぼくの言ったこと、信じてもらえたの？ ……こわがりでも、役に立つの？']];
        if (f.lv_jan) return [['npc', 'normal', '葦のあたりだよ。耳をすませば、聞こえる。……みんな、気のせいだって言うけど。']];
        f.lv_jan = true;
        return [['me', '', '（男の子が、湖の岸で、そりの綱をにぎったまま、氷に足をのせられずにいる）'], ['npc', 'normal', '旅の人。きょうは、氷の上で、魚つりの大会なの。お昼から、村じゅう湖に出る。'], ['npc', 'normal', 'ぼく、こわくて、氷にのれない。……みんな、こわがりだって笑う。'], ['npc', 'normal', 'でも、ほんとは、こわいんじゃないの。……葦の近くの氷が、「ピン」って言うんだ。ずっと。']];
      },
      ilze(S) {
        const f = S.f;
        if (S.back && f.lv_done) return [['npc', 'normal', '大会の場所、湖のまん中にうつしたの。……あの子、胸をはって、いちばん先に歩いてったわ。']];
        if (S.back) return [['npc', 'normal', '大会は、もう始まってる。……あの子、岸から一歩も動かない。']];
        return [['npc', 'normal', 'ヤーニスの「ピン」？ ……あの子、耳がよすぎるの。夜中の雪の音でも、起きるくらい。'], ['npc', 'normal', '大会の穴は、毎年、葦の近くに掘るのよ。魚が、いちばん集まるから。'], ['npc', 'normal', '……わたしも、あの子を「こわがり」って笑っちゃった。子どものころ、自分が言われて、いやだったのに。']];
      },
      reedice(S) {
        const f = S.f;
        if (S.back && f.lv_done) return [['me', '', '（葦のまわりに、赤い旗が立てられている。「ここから先、入るな」）']];
        if (S.back) return [['me', '', '（葦の近くの氷の上に、大会の穴が、いくつも並んでいる）']];
        f.lv_hear = true;
        return [['me', '', '（しゃがんで、耳をすます。……ピン。……ピン。高く、細い音）'], ['me', '', '（雪を手ではらうと、氷の下が、そこだけ黒っぽい。まわりより、ずっと薄そうだ）']];
      },
      ojars(S) {
        const f = S.f;
        if (S.back && f.lv_done) return [['npc', 'normal', 'わしの耳は、もう遠い。……あの子の耳が、湖の番をしてくれた。']];
        if (S.back) return [['npc', 'normal', '……葦のあたりで、穴を掘っとる連中がおるな。今年の冬は、あたたかかったが。']];
        if (f.lv_done) return [['npc', 'normal', '赤い旗を立ててくる。……こわがりの耳は、宝だ。']];
        if (!f.lv_hear) return [['me', '', '（おじいさんが、氷に穴をあける道具を、念入りに研いでいる）'], ['npc', 'normal', '大会か。……わしは、湖のまん中でつる。年寄りは、人ごみがきらいでな。']];
        f.lv_done = true;
        return [['me', '', '（おじいさんが、氷に穴をあける道具を、念入りに研いでいる）'], ['me', '', '葦の近くの氷が、「ピン」と鳴っていました。ヤーニスくんが、ずっと聞いていた音です。'], ['npc', 'normal', '……あそこは、湧き水が出る。あたたかい冬の年は、氷が薄くなるんだ。'], ['npc', 'normal', 'わしの耳には、もう聞こえん。……大会は、まん中へうつそう。その子に、礼を言っといてくれ。'], ['insight', '', 'こわがりの耳は、だれより先に、氷の声を聞いていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 85 兄になる日（昔の兄も、同じ木の下でふてくされていた）
  C.push({
    id: 'madagasca', pace: 'pass', shape: '兄になる日', name: 'マダガスカ', sub: 'バオバブの並木', time: 'noon', screens: 5, far: 'savanna_morning', timeBack: 'dusk', map: [-20.3, 44.3],
    hill: '#8a5a3a', ground: ['#c88a5a', '#a06a40', '#d89a68'], tint: 'rgba(255,215,170,.06)', bscale: 1.0,
    props: [['big_tree2', 1500, 360], ['big_tree2', 2800, 380], ['rock', 2300, 60], ['big_tree2', 4000, 350]],
    buildings: [['thatched_farm', 800, 0.85], ['adobe', 2000, 0.85]],
    npcs: [
      { id: 'rado', name: 'ヘリーの父さんラド', actor: 'islander', x: 900, face: 1 },
      { id: 'bako', name: '取り上げ婆のバコ', actor: 'wa_woman', x: 2000, face: -1 },
      { id: 'hery', name: 'ヘリー', actor: 'sailor_boy', x: 3500, face: -1 }
    ],
    places: [{ id: 'baobab', name: 'いちばん太いバオバブ', x: 2850, verb: '見る' }],
    weather: { clear: 7, wind: 2 },
    animals: [['hen', 1200], ['cow', 2400], ['crow', 3900]],
    talk: {
      rado(S) {
        const f = S.f;
        if (S.back && f.mg_done) return [['npc', 'normal', '……ヘリーが、赤ん坊のほっぺを、指でつついてる。「ちっちゃ」だってさ。']];
        if (S.back) return [['npc', 'normal', '日が沈む。……ヘリー、まだ帰ってこない。']];
        if (f.mg_done) return [['npc', 'normal', '……バオバブの木に、おれの名前？ 弟が生まれた日の？ ……覚えてるよ。ばれたか。']];
        if (f.mg_rado) return [['npc', 'normal', '並木の奥のほうへ行ったって、子どもたちが言ってた。……おれが行くと、もっと逃げる。']];
        f.mg_rado = true;
        return [['me', '', '（男の人が、生まれたての赤ん坊を片手に抱いて、並木道の奥を見つめている）'], ['npc', 'normal', '旅の人。けさ、娘が生まれた。……そしたら、上の子のヘリーが、家を飛び出しちまった。'], ['npc', 'normal', '「妹なんか、いらない」って。……日が沈む前に、つれ戻したいんだが。'], ['npc', 'normal', 'おれが行くと、よけいにすねる。……どうしたもんかな。'], ['npc', 'normal', '……おれも昔、似たようなことをした気がする。いや、なんでもない。']];
      },
      bako(S) {
        const f = S.f;
        if (S.back && f.mg_done) return [['npc', 'normal', '三代、取り上げてきたよ。ラドも、ヘリーも、けさの子も。……みんな、最初は、しわくちゃさ。']];
        if (S.back) return [['npc', 'normal', '赤ん坊は、よく寝とる。……兄ちゃんのほうが、寝つけんらしいね。']];
        return [['npc', 'normal', 'ヘリーが家出？ ……ふふ。わたしは、この村の子をみんな取り上げてきた。ラドもね。'], ['npc', 'normal', 'ラドの弟が生まれた日も、あの子、家を飛び出したんだよ。並木のいちばん太いバオバブの下で、ふてくされてた。'], ['npc', 'normal', 'わたしが迎えに行ったら、木に、なにか刻んでたっけ。……まだ、残ってるかねえ。']];
      },
      baobab(S) {
        const f = S.f;
        if (S.back && f.mg_done) return [['me', '', '（幹に、まだ白い、新しい刻み。「いもうと」。その横に、古い「おとうと」）']];
        if (S.back) return [['me', '', '（夕日の中の、太いバオバブ。古い刻みが、影になって浮かんでいる）']];
        f.mg_tree = true;
        return [['me', '', '（太い幹の、子どもの背の高さに、古い刻み。……「ラド　おとうと　いらない」）'], ['me', '', '（その下に、別の日の、もっと下手な字。「やっぱり　いる」）']];
      },
      hery(S) {
        const f = S.f;
        if (S.back && f.mg_done) return [['npc', 'normal', '妹、ちっちゃかった。……ぼくの指、にぎって、はなさないの。']];
        if (S.back) return [['npc', 'normal', '……帰らない。妹なんか、いらない。']];
        if (f.mg_done) return [['npc', 'normal', 'ナイフ、かして。……ぼくも、刻むんだ。父ちゃんの、となりに。']];
        if (!f.mg_tree) return [['me', '', '（男の子が、木の根に背中をあずけて、ひざを抱えている）'], ['npc', 'normal', '……なに。帰らないよ。妹なんか、いらない。']];
        f.mg_done = true;
        return [['me', '', '（男の子が、木の根に背中をあずけて、ひざを抱えている）'], ['me', '', 'すぐそこのバオバブに、お父さんの字がありました。「おとうと　いらない」。'], ['npc', 'normal', '……父ちゃんも？ ……ここで、すねてたの？'], ['me', '', 'その下に、もうひとつ。「やっぱり　いる」。'], ['npc', 'normal', '……やっぱり、いる、か。……ぼくも、刻んでから帰る。'], ['insight', '', '兄になる日、昔の兄も、同じ木の下でふてくされていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 86 ことばが通じなくても、手が覚えあう（祖母と孫の、同じ速さ）
  C.push({
    id: 'guatema', pace: 'pass', shape: 'ことばが通じなくても、手が覚えあう', name: 'グアテマナ', sub: '火山の湖の村', time: 'morning', screens: 5, far: 'volcano', timeBack: 'dusk', map: [14.7, -91.2],
    hill: '#3a5a4a', ground: ['#8a8058', '#6a6040', '#9a9068'], tint: 'rgba(230,240,220,.05)', bscale: 1.0,
    props: [['tree_green', 400, 280], ['textile_stall', 2800, 140], ['rice_basket', 1600, 60], ['tree_green', 4300, 290]],
    buildings: [['adobe', 800, 0.85], ['mx_house', 2100, 0.85], ['adobe', 3800, 0.85]],
    npcs: [
      { id: 'sofi_gt', name: '都会から来たソフィ', actor: 'schoolgirl', x: 900, face: 1, leaveWhen: f => f.gu_go, leaveDir: 1 },
      { id: 'tono', name: '通訳見習いのトニョ', actor: 'flower_boy', x: 1400, face: -1 },
      { id: 'ixchel', name: 'イシュチェルおばあさん', actor: 'cholita', x: 3500, face: -1 },
      { id: 'sofi_gt2', name: 'ソフィ', actor: 'schoolgirl', x: 3150, face: 1, when: f => f.gu_go }
    ],
    places: [{ id: 'loom', name: '軒先の機', x: 2850, verb: '見る' }],
    weather: { clear: 5, drizzle: 2, fog: 2 },
    animals: [['hen', 1100], ['dog_brown', 2300], ['crow', 4000]],
    talk: {
      sofi_gt(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……あしたの朝、帰るの。何も、教われなかったな。']];
        if (f.gu_done) return [['me', '', '（ソフィは、もう、おばあちゃんの機のところにいる）']];
        if (f.sofi_gt) return [['npc', 'normal', 'ことばが通じないのに、どうやって教わればいいの。']];
        f.sofi_gt = true;
        return [['me', '', '（女の子が、色あせた布の切れはしを、指でなでている）'], ['npc', 'normal', '旅の人。わたし、都会から、はじめておばあちゃんに会いに来たの。……あしたの朝、帰る。'], ['npc', 'normal', 'この布、死んだママが、おばあちゃんに教わった模様なの。わたしも、織ってみたい。'], ['npc', 'normal', 'でも、おばあちゃんは、村のことばしか話さない。わたし、ひとことも、わからないの。']];
      },
      tono(S) {
        const f = S.f;
        if (S.back && f.gu_done) return [['npc', 'normal', '通訳、いらなかったね。……ぼくのいちばん楽な仕事だった。']];
        if (S.back) return [['npc', 'normal', '……通訳、やればよかったかな。半分しか、伝えられなくても。']];
        if (f.gu_done) return [['npc', 'normal', 'いま、ばあちゃんが言ったの、聞こえた。「あの子の母さんと、同じ指をしてる」って。'], ['npc', 'normal', '……これだけは、こぼさずに伝えてくる。ぼくの、いちばん大事な通訳だ。']];
        if (f.gu_go) return [['npc', 'normal', '機のところ、行ってみて。……ぼくの出番は、たぶん、ないよ。']];
        if (!f.sofi_gt) return [['npc', 'normal', '観光の人？ 通訳しようか。……下手だけどね。']];
        f.gu_go = true;
        return [['npc', 'normal', '通訳？ ……ぼく、観光の人の通訳で、おこづかいかせいでるけど、うまくないんだ。'], ['npc', 'normal', '村のことばは、言いかえると、半分こぼれる。……大事な話ほど、こぼれる。'], ['npc', 'normal', 'でもさ、イシュチェルばあちゃんの機なら、ことば、いらないかも。……ソフィ、行ってみなよ！'], ['me', '', '（ソフィが、うなずいて、機のほうへ歩いていった）']];
      },
      loom(S) {
        const f = S.f;
        if (S.back && f.gu_done) return [['me', '', '（機の布が、ひと手ぶん、のびている。そこだけ、少し目がふぞろいだ）']];
        if (S.back) return [['me', '', '（機は、織りかけのまま。夕方の風に、糸がゆれている）']];
        return [['me', '', '（腰にまわして織る、細長い機。織りかけの布に、鳥の模様）'], ['me', '', '（ソフィの持っていた切れはしと、同じ鳥だ）']];
      },
      sofi_gt2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '指が、まだ、おばあちゃんの手の速さを覚えてる。……帰っても、忘れない。']];
        if (f.gu_done) return [['npc', 'normal', 'いま、ひと手ぶん、ふたりで織ったの。……ことば、ひとつもなしで。']];
        return [['npc', 'normal', '来ちゃった。……でも、なんて言えばいいの。']];
      },
      ixchel(S) {
        const f = S.f;
        if (S.back && f.gu_done) return [['npc', 'normal', '「マティオシュ」。……（おばあさんが、旅人の手を、両手で包んだ）']];
        if (S.back) return [['me', '', '（おばあさんが、機の前で、ひとりで糸をさばいている）']];
        if (f.gu_done) return [['me', '', '（おばあさんが、孫の手の上に、自分の手を重ねたまま、ゆっくり糸を通している）']];
        if (!f.gu_go) return [['me', '', '（おばあさんが、機の前で、こちらを見て、にっこりした。ことばは、わからない）']];
        f.gu_done = true;
        return [['me', '', '（ソフィが、切れはしを差し出す。おばあさんの目が、大きくなる）'], ['me', '', '（おばあさんが、機のひもを、ソフィの腰にまわした。自分の手を、ソフィの手に重ねる）'], ['me', '', '（糸を通す。打ちこむ。……ひと言もなく、手がおなじ速さで動いていく）'], ['me', '', '（おばあさんが、ソフィの手の甲を、とん、とん、とやさしくたたいた。……ほめているのが、わかる）'], ['insight', '', 'ことばが通じなくても、手は、同じ速さで覚えあえた。']];
      }
    }
  });

// ---------------------------------------------------------------- 87 涙のわけを聞き違える（泣いて見えたのは、上手に泣く練習）
  C.push({
    id: 'bulgara', shape: '涙のわけを聞き違える', name: 'ブルガリナ', sub: 'バラの谷', time: 'morning', screens: 5, far: 'flower', timeBack: 'dusk', map: [42.6, 25.4],
    hill: '#6a7a4a', ground: ['#8a9a5a', '#6a7a40', '#9aaa6a'], tint: 'rgba(255,215,225,.06)', bscale: 1.0,
    props: [['wall_flowers', 500, 110], ['wall_flowers', 1300, 110], ['bush_berry', 2200, 80], ['wall_flowers', 2900, 110], ['tree_green', 4300, 280]],
    buildings: [['house_small', 800, 0.9], ['house_large', 3800, 0.85]],
    npcs: [
      { id: 'stoyan', name: '花婿のストヤン', actor: 'alpboy', x: 900, face: 1 },
      { id: 'vela', name: 'ストヤンの母さんヴェラ', actor: 'mother', x: 1900, face: -1 },
      { id: 'rada', name: '花嫁のラダ', actor: 'farmgirl', x: 3000, face: -1 },
      { id: 'baba', name: 'バラ摘みのババ・ツヴェタ', actor: 'granny_apron', x: 3650, face: -1 }
    ],
    places: [{ id: 'walk_bulgara', name: 'バラ畑のあぜ道', x: 2450, verb: '歩く' }],
    weather: { clear: 6, fog: 2, drizzle: 1 },
    animals: [['hen', 1400], ['sheep', 2500], ['dog_spot', 4100]],
    talk: {
      walk_bulgara(S) {
        if (S.back) return [['me', '', '（夕方のあぜ道に、ふたり分の足あとが並んでいる。片方は、とちゅうで、くるっと回っている）']];
        return [['me', '', '（あぜ道を歩くと、足もとからバラの香りが立つ。……花嫁は毎朝、この道を、歌いながら来ていたのだろう）']];
      },
      stoyan(S) {
        const f = S.f;
        if (S.back && f.bg2_done) return [['npc', 'normal', 'ラダが、泣く歌を教えてくれた。……ぼくが歌ったら、ラダが笑いころげた。']];
        if (S.back) return [['npc', 'normal', '……あした、ほんとうに来てくれるのかな。']];
        if (f.bg2_done) return [['npc', 'normal', '練習？ ……泣く歌の？ ぼく、泣かれてると思って、三日、眠れなかった。']];
        if (f.bg2_sto) return [['npc', 'normal', '毎朝、バラ畑で泣いてるんだ。……ぼくに、言えないことがあるのかな。']];
        f.bg2_sto = true;
        return [['me', '', '（若い男の人が、花かんむりを手に、うろうろしている）'], ['npc', 'normal', '旅の人。ぼく、あした結婚するんだ。相手は、バラ摘みのラダ。'], ['npc', 'normal', 'でも、ラダが毎朝、バラ畑で泣いてるって、村じゅうのうわさなんだ。'], ['npc', 'normal', '……ほんとは、ぼくと結婚したくないのかな。きょうのうちに、知りたい。']];
      },
      vela(S) {
        const f = S.f;
        if (S.back && f.bg2_done) return [['npc', 'normal', 'わたしの泣き歌も、ひどかったのよ。……ストヤンには、内緒にしといてね。']];
        if (S.back) return [['npc', 'normal', '……あしたの婚礼、ほんとうに、やっていいのかしら。']];
        return [['npc', 'normal', 'わたしも、ラダが泣いてるのを見たわ。……息子に、何か、いけないところがあるのかしら。'], ['npc', 'normal', 'わたしの嫁入りの朝は、泣くどころじゃなかった。……泣かなきゃいけないのに、緊張で、笑っちゃって。']];
      },
      rada(S) {
        const f = S.f;
        if (f.bg2_baba && !f.bg2_done) {
          f.bg2_done = true;
          return [['me', '', '（さっきの娘さんが、また、節をつけてつぶやいている。……よく聞くと、とちゅうで、くすっと笑った）'], ['me', '', 'ババ・ツヴェタさんから聞きました。嫁入りの朝の、泣き歌の練習ですか？'], ['npc', 'normal', '……ばれた。そう。母さんの家を出るとき、泣きながら歌うの。この谷の決まり。'], ['npc', 'normal', 'でも、わたし、歌ってると、とちゅうで笑っちゃうの。うれしいから。……だから、毎朝、練習してた。'], ['npc', 'normal', '……ストヤン、心配してた？ ばかね。うれしくて泣けないなんて、言えなかっただけ。'], ['insight', '', '泣いているように見えたのは、うれしすぎて泣けない人の、泣く練習だった。']];
        }
        if (S.back && f.bg2_done) return [['npc', 'normal', 'あしたは、ちゃんと泣けそう。……ストヤンの顔を見たら、笑っちゃうかもだけど。']];
        if (S.back) return [['npc', 'normal', '♪……ああ、また、とちゅうで笑っちゃった。']];
        if (f.bg2_done) return [['npc', 'normal', 'ストヤンに、言っちゃったの？ ……はずかしい。でも、よかった。']];
        return [['me', '', '（娘さんが、バラの茂みの中で、目をこすりながら、何か節をつけてつぶやいている）'], ['npc', 'normal', '……あっ。み、見ないで。いま、だめなの。']];
      },
      baba(S) {
        const f = S.f;
        if (S.back && f.bg2_done) return [['npc', 'normal', 'あしたの朝は、谷じゅうで泣き歌を聞くよ。……笑い声まじりのね。']];
        if (S.back) return [['npc', 'normal', '夕方のバラは、においがやさしい。……あの子の歌も、もう少しだね。']];
        f.bg2_baba = true;
        return [['npc', 'normal', 'ラダが泣いてる？ ははは。あれは、泣き歌の練習さ。嫁入りの朝に、母親の家を出ながら歌うんだ。'], ['npc', 'normal', '節は、わたしが教えた。……でもね、あの子、とちゅうで、どうしても笑っちまうんだよ。'], ['npc', 'normal', 'うれしい嫁入りほど、泣き歌は難しい。……村の連中は、勘違いしてるがね。']];
      }
    }
  });

// ---------------------------------------------------------------- 88 迷子は大人のほう（道を知っていたのは、地図を持たない子ども）
  C.push({
    id: 'botswa', pace: 'pass', shape: '迷子は大人のほう', name: 'ボツワナ', sub: '塩の平原', time: 'noon', screens: 5, far: 'salt_lake_noon', timeBack: 'dusk', map: [-20.7, 25.9],
    hill: '#a09070', ground: ['#e8e0d0', '#c8c0b0', '#f0ece0'], tint: 'rgba(255,240,220,.06)', bscale: 1.0,
    props: [['big_tree2', 600, 330], ['salt_pile', 1600, 70], ['rock', 2400, 60], ['big_tree2', 3100, 340], ['salt_pile', 4200, 70]],
    buildings: [['thatched_farm', 900, 0.85]],
    npcs: [
      { id: 'kago', name: 'カゴ', actor: 'tribekid', x: 950, face: 1 },
      { id: 'neo', name: '塩運びのネオおばさん', actor: 'levant_woman', x: 2000, face: -1 },
      { id: 'thabo', name: 'カゴの父さんタボ', actor: 'ranchhand', x: 3600, face: -1 }
    ],
    places: [{ id: 'tracks', name: 'ぐるりと回る足あと', x: 2700, verb: '見る' }],
    weather: { clear: 9, wind: 1 },
    animals: [['hen', 1200], ['donkey', 2200], ['hawk', 3300, { mode: 'fly' }]],
    talk: {
      kago(S) {
        const f = S.f;
        if (S.back && f.bw_done) return [['npc', 'normal', '父ちゃん、ぼくのうしろを歩いて帰ってきた。……「近道は、おまえにまかせる」だって。']];
        if (S.back) return [['npc', 'normal', '……父ちゃん、まだ帰ってこない。日が沈んだら、塩原は真っ暗だよ。']];
        if (f.bw_done) return [['npc', 'normal', '父ちゃんが迷子？ ……ばあちゃんの歌、教えてあげればよかった。']];
        if (f.bw_kago) return [['npc', 'normal', '父ちゃんは、「近道を知ってる」って、ひとりで行っちゃったの。……地図、逆さに持ってた。']];
        f.bw_kago = true;
        return [['me', '', '（男の子が、白い塩の平原のふちで、つま先立ちで遠くを見ている）'], ['npc', 'normal', '旅の人。父ちゃんが、塩の市場への近道を見つけたって、けさ、ひとりで出かけたの。'], ['npc', 'normal', '昼には帰るって言ったのに、まだ帰ってこない。……日が沈んだら、塩原は真っ暗。'], ['npc', 'normal', 'ぼくは道、知ってるよ。ばあちゃんの歌で覚えたの。「曲がった腕の木を、左に見て」……']];
      },
      neo(S) {
        const f = S.f;
        if (S.back && f.bw_done) return [['npc', 'normal', 'タボが、息子のうしろを歩いてた。……あんな顔のタボ、はじめて見たよ。']];
        if (S.back) return [['npc', 'normal', '日が沈む。……タボのやつ、まだ、ぐるぐる回ってるのかね。']];
        return [['npc', 'normal', 'タボ？ けさ、地図を広げて、得意そうに歩いてったよ。……二回、同じところを通った。'], ['npc', 'normal', 'わたしは三十年、塩を運んでるけど、地図なんか見たことない。'], ['npc', 'normal', '子どものころ、母さんの歌で覚えたのさ。「曲がった腕の木を、左に見て」ってね。']];
      },
      tracks(S) {
        const f = S.f;
        if (S.back && f.bw_done) return [['me', '', '（ぐるりと回る大きな足あとの外に、小さな足あとと大きな足あとが、まっすぐ並んでいる）']];
        if (S.back) return [['me', '', '（夕日で、足あとの輪が、長い影になっている）']];
        f.bw_tr = true;
        return [['me', '', '（白い塩の上に、大人の足あとが、大きな輪をかいている。……三周している）'], ['me', '', '（輪のまん中に、地図の切れはしが落ちている。……北の矢印が、下を向いている）']];
      },
      thabo(S) {
        const f = S.f;
        if (S.back && f.bw_done) return [['npc', 'normal', '……息子に道を教わるのは、悪くない。地図より、ずっとわかりやすい。']];
        if (S.back) return [['npc', 'normal', '……休んでるだけだ。道は、わかってる。……たぶん。']];
        if (f.bw_done) return [['npc', 'normal', '地図は、たたんでしまっておく。……いや、カゴに逆さの読み方を教えてやるか。笑い話にな。']];
        if (!f.bw_tr) return [['me', '', '（男の人が、木かげで、地図をくるくる回しながら座っている）'], ['npc', 'normal', '……休んでるだけだ。道は、わかっとる。']];
        f.bw_done = true;
        return [['me', '', '（男の人が、木かげで、地図をくるくる回しながら座っている）'], ['me', '', '向こうに、輪になった足あとがありました。……地図、逆さみたいです。'], ['npc', 'normal', '……逆さ？ ……そうか。三回、同じ岩を見たわけだ。'], ['me', '', 'カゴくんは、おばあさんの歌で道を覚えているそうです。「曲がった腕の木を、左に見て」。'], ['npc', 'normal', '……母さんの歌だ。わしも子どものころ、歌ってた。息子のほうが、覚えてたのか。'], ['insight', '', '道を知っていたのは、地図を持たない子どものほうだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 89 いちばん熱心な観客は隠れていた（納屋の小窓から、毎日）
  C.push({
    id: 'doitsuna', pace: 'pass', shape: 'いちばん熱心な観客は隠れていた', name: 'ドイチナ', sub: '麦畑の村', time: 'noon', screens: 5, far: 'wheat_noon', timeBack: 'dusk', map: [49.4, 11.1],
    hill: '#7a8a4a', ground: ['#c8b070', '#a08a50', '#d8c080'], tint: 'rgba(255,235,190,.05)', bscale: 1.0,
    props: [['tree_green', 400, 290], ['haystack', 1500, 120], ['signboard', 2100, 100], ['haystack', 3000, 130], ['tree_green', 4300, 290]],
    buildings: [['house_large', 800, 0.85], ['stable', 2700, 0.9], ['house_small', 3900, 0.85]],
    npcs: [
      { id: 'lukas', name: 'ルーカス', actor: 'boy_student', x: 950, face: 1 },
      { id: 'jens', name: 'ルーカスの父さんイェンス', actor: 'builder', x: 1900, face: -1 },
      { id: 'opa', name: 'オーパ（ルーカスのじいちゃん）', actor: 'smith', x: 3600, face: -1 }
    ],
    places: [{ id: 'loft', name: '納屋の小窓', x: 2700, verb: '見上げる' }],
    weather: { clear: 6, wind: 3 },
    animals: [['hen', 1300], ['cow', 2300], ['crow', 3300]],
    talk: {
      lukas(S) {
        const f = S.f;
        if (S.back && f.de_done) return [['npc', 'normal', '試合、勝った！ ……じいちゃん、こんどは小窓じゃなくて、柵のいちばん前にいた。']];
        if (S.back) return [['npc', 'normal', '……試合、終わった。じいちゃんは、やっぱり来なかった。']];
        if (f.de_done) return [['npc', 'normal', 'じいちゃんが？ 毎日？ ……だから、シュートが決まると、納屋のほうで、ごとんって音がしたんだ。']];
        if (f.de_luk) return [['npc', 'normal', '納屋の小窓、ときどき、ちらって光るの。……おばけかな。']];
        f.de_luk = true;
        return [['me', '', '（男の子が、麦畑の横の空き地で、ボールを、ひとりで蹴りつづけている）'], ['npc', 'normal', '旅の人。きょうの夕方、村の大会の決勝なんだ。ぼく、はじめて先発。'], ['npc', 'normal', 'じいちゃんに見に来てほしいの。じいちゃん、昔、村でいちばんのキーパーだったんだって。'], ['npc', 'normal', 'でも、父ちゃんと、けんかしてから、ぜんぜん家に来ない。……来るわけないよね。']];
      },
      jens(S) {
        const f = S.f;
        if (S.back && f.de_done) return [['npc', 'normal', '親父と、柵のところで並んで見た。……「あの子の左足は、わしゆずりだ」だとさ。']];
        if (S.back) return [['npc', 'normal', '……親父に、ひと言あやまれば、来てくれたのかな。']];
        if (f.de_done) return [['npc', 'normal', '親父が、納屋に？ ……毎日？ ばかだな。……ばかなのは、おれもか。']];
        return [['npc', 'normal', 'ルーカスの父親だ。……親父とは、ひと冬、口をきいてない。'], ['npc', 'normal', '「ボールなんか蹴ってないで、畑を手伝わせろ」って、おれが言った。昔、親父に言われたのと、同じことをな。'], ['npc', 'normal', '親父は、黙って出ていった。……あやまりたいが、どの面さげて。']];
      },
      loft(S) {
        const f = S.f;
        if (S.back && f.de_done) return [['me', '', '（納屋の小窓は、からっぽ。窓わくに、古いキーパー手袋が、ひとつ置いてある）']];
        if (S.back) return [['me', '', '（夕日を受けて、納屋の小窓が、ちらりと光った）']];
        f.de_loft = true;
        return [['me', '', '（見上げると、納屋の小窓に、古い双眼鏡のレンズが、ちらりと光る）'], ['me', '', '（はしごの下に、パイプのたばこの灰。……ここに毎日、だれかが登っているらしい）']];
      },
      opa(S) {
        const f = S.f;
        if (S.back && f.de_done) return [['npc', 'normal', '柵の前は、よく見える。……双眼鏡は、もういらんな。']];
        if (S.back) return [['npc', 'normal', '……試合は、見とらん。用事があってな。']];
        if (f.de_done) return [['npc', 'normal', '……イェンスが、そう言ったのか。ばか息子め。……わしも、ばか親父だがな。']];
        if (!f.de_loft) return [['me', '', '（おじいさんが、家の前で、パイプをくわえたまま、麦畑のほうを向いている）'], ['npc', 'normal', '……孫の試合？ 知らんな。わしには、関係ない。'], ['npc', 'normal', 'イェンスに言われたのさ。「親父は、もう口を出すな」と。……言われたとおりに、しとるだけだ。']];
        f.de_done = true;
        return [['me', '', '（おじいさんが、家の前で、パイプをくわえたまま、麦畑のほうを向いている）'], ['me', '', '納屋の小窓に、双眼鏡がありました。はしごの下に、パイプの灰も。'], ['npc', 'normal', '……ばれたか。毎日、登っとった。あの子の左足は、いい。わしゆずりだ。'], ['me', '', 'イェンスさんが、あやまりたいと言っていました。……昔、言われたのと同じことを言ってしまったって。'], ['npc', 'normal', '……そうか。なら、きょうは、小窓じゃなくて、柵の前で見る。あいつのとなりでな。'], ['insight', '', 'いちばん熱心な観客は、納屋の小窓に隠れて、毎日見ていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 90 半人前がふたりで一人前（歌う子と、織る子）
  C.push({
    id: 'ghana', pace: 'pass', shape: '半人前がふたりで一人前', name: 'ガーナナ', sub: '織り布の町', time: 'morning', screens: 5, far: 'savanna_morning', timeBack: 'dusk', map: [6.7, -1.6],
    hill: '#6a5a3a', ground: ['#b08858', '#8a6a40', '#c09868'], tint: 'rgba(255,220,170,.06)', bscale: 1.0,
    props: [['palm', 400, 300], ['textile_stall', 1300, 140], ['textile_stall', 2700, 140], ['big_tree2', 3300, 340], ['palm', 4300, 290]],
    buildings: [['adobe', 800, 0.85], ['sea_shop', 2100, 0.85], ['thatched_farm', 3900, 0.85]],
    npcs: [
      { id: 'kofi', name: '手の速いコフィ', actor: 'islandboy', x: 950, face: 1 },
      { id: 'adjoa', name: '布売りのアジョアおばさん', actor: 'fruitseller', x: 1900, face: -1 },
      { id: 'ama', name: '模様を覚えたアマ', actor: 'braidgirl', x: 2800, face: -1 },
      { id: 'nana', name: '織り師のナナじいさん', actor: 'in_elder', x: 3600, face: -1 }
    ],
    places: [],
    weather: { clear: 7, wind: 2 },
    animals: [['hen', 1500], ['dog_brown', 2400], ['crow', 4000]],
    talk: {
      kofi(S) {
        const f = S.f;
        if (S.back && f.gh_done) return [['npc', 'normal', 'アマが歌って、ぼくが織る。……歌が速くなると、ぼくの手も速くなるんだ。']];
        if (S.back) return [['npc', 'normal', '……布、間に合わない。ぼくの手だけじゃ、模様が、ちぐはぐになる。']];
        if (f.gh_done) return [['npc', 'normal', 'アマと、いっしょに？ ……あいつ、手、遅いのに。……でも、模様は、まちがえないんだよな。']];
        if (f.gh_kofi) return [['npc', 'normal', 'アマ？ あいつは、手が遅すぎる。いっしょにやったら、日が暮れるよ。']];
        f.gh_kofi = true;
        return [['me', '', '（男の子が、細い機の前で、すごい速さで杼を飛ばしている。……でも、模様がずれている）'], ['npc', 'normal', '旅の人。じいちゃんの目が悪くなって、王さまの祭りの布を、ぼくが織ることになったの。日暮れまでに。'], ['npc', 'normal', 'ぼく、手は村でいちばん速い。……でも、模様を、すぐ忘れちゃう。三段目で、もう、ずれる。']];
      },
      adjoa(S) {
        const f = S.f;
        if (S.back && f.gh_done) return [['npc', 'normal', 'あの子たちの歌、市場じゅうに聞こえてたよ。……ナナのお母さんたちの歌と、同じ節さ。']];
        if (S.back) return [['npc', 'normal', '祭りの布が間に合わないなんて、何十年ぶりかね。']];
        f.gh_adj = true;
        return [['npc', 'normal', 'ナナじいさんの家の布？ この市場で、いちばんの布さ。……もとは、ナナのお母さんと、その妹が織ってた。'], ['npc', 'normal', '妹が、模様を歌にして歌う。姉さんが、その歌に合わせて織る。……ふたりで、ひとりの織り手だった。'], ['npc', 'normal', 'わたしは、子どものころ、その歌で眠ったもんさ。'], ['npc', 'normal', '……半分くらいなら、いまでも歌える。アマが詰まったら、横で助け舟を出してやるよ。']];
      },
      ama(S) {
        const f = S.f;
        if (S.back && f.gh_done) return [['npc', 'normal', '歌ってたら、手が勝手に、杼を渡す合図をしてた。……コフィと、ぴったりだった。']];
        if (S.back) return [['npc', 'normal', '……模様は、ぜんぶ覚えてるのに。わたしの手、遅すぎるの。']];
        if (f.gh_done) return [['npc', 'normal', 'コフィと、いっしょに？ ……わたしが歌って、あいつが織る？ ……やってみる。']];
        f.gh_ama = true;
        return [['me', '', '（女の子が、機の前で、ゆっくりゆっくり糸を通している。模様は、まちがいない）'], ['npc', 'normal', 'わたし、じいちゃんの模様、ぜんぶ覚えてるの。歌みたいに、頭の中で鳴ってる。'], ['npc', 'normal', 'でも、手が遅いの。祭りの布なんて、一年かかっちゃう。……コフィは速いけど、まちがえるし。']];
      },
      nana(S) {
        const f = S.f;
        if (S.back && f.gh_done) return [['npc', 'normal', '母さんたちの歌が、また聞こえた。……目が見えんでも、布の出来は、耳でわかる。']];
        if (S.back) return [['npc', 'normal', '……わしの目が、もう少し、もってくれたらな。']];
        if (f.gh_done) return [['npc', 'normal', '半人前がふたり。……ちょうど、わしの母さんたちと同じだ。']];
        if (!(f.gh_kofi && f.gh_ama && f.gh_adj)) return [['me', '', '（白い布をまとったおじいさんが、目を細めて、遠くの機の音に耳をすませている）'], ['npc', 'normal', '……わしの目は、もう模様を追えん。孫たちに、まかせるしかない。']];
        f.gh_done = true;
        return [['me', '', '（白い布をまとったおじいさんが、目を細めて、遠くの機の音に耳をすませている）'], ['me', '', 'コフィくんは手が速くて、模様を忘れる。アマちゃんは模様を覚えていて、手が遅い。'], ['npc', 'normal', '……ふたりで、半人前ずつか。'], ['me', '', '市場のアジョアさんが、昔、ナナさんのお母さんたちは、歌う人と織る人で、ふたりでひとりだったと。'], ['npc', 'normal', '……そうだった。叔母が歌い、母が織った。わしは、その歌を聞いて育ったんだ。'], ['npc', 'normal', 'アマに歌わせろ。コフィに織らせろ。……半人前がふたりで、一人前だ。'], ['insight', '', '歌が一節すすむたび、杼が一往復した。ふたりの音が、そのまま一枚の布になっていく。']];
      }
    }
  });

// ---------------------------------------------------------------- 91 みんなが言えなかった一言（あの人は、それをいちばん待っていた）
  C.push({
    id: 'petrana', pace: 'dense', shape: 'みんなが言えなかった一言', name: 'ペトラナ', sub: 'バラ色の岩の谷', time: 'noon', screens: 5, far: 'red_rocks_noon', timeBack: 'dusk', map: [30.3, 35.4],
    hill: '#a0604a', ground: ['#d0a080', '#b08060', '#e0b090'], tint: 'rgba(255,210,190,.06)', bscale: 1.0,
    props: [['rock2', 500, 110], ['mint_table', 1500, 60], ['tea_table', 2850, 70], ['rock', 3300, 70], ['rock2', 4300, 120]],
    buildings: [['mideast_white', 900, 0.85], ['caravan_wall', 2200, 0.85], ['adobe', 3900, 0.85]],
    npcs: [
      { id: 'khalid', name: 'ハーリド', actor: 'boy_kite', x: 950, face: 1, leaveWhen: f => f.pt_hearth && f.pt_kha, leaveDir: 1 },
      { id: 'khalid2', name: 'ハーリド', actor: 'boy_kite', x: 3250, face: 1, when: (f, back) => f.pt_hearth && f.pt_kha && !(back && f._end && f.pt_done) },
      { id: 'khalid3', name: 'ハーリド', actor: 'boy_kite', x: 350, face: 1, when: (f, back) => back && f._end && f.pt_done && f.pt_kha }, // 見送り（帰り道）
      { id: 'ummrami', name: 'となりのウンム・ラーミ', actor: 'hijab', x: 2000, face: -1 },
      { id: 'abusalem', name: 'アブ・サーレムじいさん', actor: 'tuareg', x: 3500, face: -1 }
    ],
    places: [{ id: 'hearth', name: 'たき火のコーヒー道具', x: 2850, verb: '見る' }],
    weather: { clear: 8, wind: 2 },
    animals: [['camel', 1300], ['donkey', 2500], ['crow', 4000]],
    talk: {
      khalid(S) {
        const f = S.f;
        if (S.back && f.pt_done) return [['npc', 'normal', 'じいちゃんに教わったとおり、豆を焼いた。……じいちゃん、鼻はきかないけど、「色がいい」って。']];
        if (S.back) return [['npc', 'normal', '……客人が来ちゃう。今夜も、あの苦いコーヒーだ。']];
        if (f.pt_done) return [['npc', 'normal', 'ぼくが豆を焼くの？ ……ずっと、じいちゃんの手もとを見てたから、たぶん、できる。']];
        if (f.pt_kha) return [['npc', 'normal', '言えないよ。じいちゃんのコーヒーは、この谷の自慢なんだ。']];
        f.pt_kha = true;
        return [['me', '', '（男の子が、小さな陶の杯を手に、顔をしかめている）'], ['npc', 'normal', '旅の人。今夜、婚礼の客人が、じいちゃんのコーヒーを飲みに来るの。谷でいちばんのコーヒー。'], ['npc', 'normal', 'でも、先週から、すごく苦いの。こげてるみたいに。……みんな、だまって飲んでる。'], ['npc', 'normal', 'じいちゃんに、言えない。……じいちゃんの誇りを、きずつけたくない。']];
      },
      khalid3(S) {
        return [['me', '', '（谷の出口の岩かげで、ハーリドくんが、小さな火で豆を焼いている）'], ['npc', 'normal', '言えた。……じいちゃん、怒るどころか、笑ってた。'], ['npc', 'normal', 'ちょうど焼けた。谷を出ていく客人には、一杯。ぼくの焼いた豆だよ。'], ['me', '', '（火のそばで、ひと口。……苦くない。カルダモンの香りが、口の中に残る）']];
      },
      khalid2(S) {
        const f = S.f;
        if (S.back && f.pt_done) return [['npc', 'normal', '言えた。……じいちゃん、怒るどころか、笑ってた。']];
        if (f.pt_done) return [['npc', 'normal', '豆、焼いてくる。……じいちゃんに見てもらいながら。']];
        return [['npc', 'normal', '……ついてきちゃった。旅の人がじいちゃんのコーヒーを飲むとこ、見てたくて。']];
      },
      ummrami(S) {
        const f = S.f;
        if (S.back && f.pt_done) return [['npc', 'normal', '「苦い」って言えばよかったのね。四十年、うまいとしか言ったことがなかったから。']];
        if (S.back) return [['npc', 'normal', '……今夜も、三杯、にっこり飲むわ。それが、となりの礼儀だから。']];
        return [['npc', 'normal', 'アブ・サーレムのコーヒー？ 四十年、毎日飲んでるわ。……先週から、たしかに、苦い。'], ['npc', 'normal', 'でも、言えないわよ。客がまずいと言うのは、この谷では、いちばんの失礼だもの。'], ['npc', 'normal', '……そういえば、あの人、風邪のあと、香草の束に鼻をつっこんでは、首をかしげてたわ。'], ['npc', 'normal', 'わたしの鼻なら、ちゃんときく。でも、あの人のなべに口を出すのは、四十年、遠慮してきたの。']];
      },
      hearth(S) {
        const f = S.f;
        if (S.back && f.pt_done) return [['me', '', '（たき火の上で、豆が茶色に焼けていく。カルダモンの甘いにおい）']];
        if (S.back) return [['me', '', '（夕方のたき火。黒く焼けた豆が、また、なべの中でいぶっている）']];
        f.pt_hearth = true;
        return [['me', '', '（たき火のわきに、豆を焼く長い柄のなべ。中の豆が、まっ黒だ）'], ['me', '', '（カルダモンのつぼは、ふたが閉まったまま。……いつもは、香りで加減を見るのだろうか）']];
      },
      abusalem(S) {
        const f = S.f;
        if (S.back && f.pt_done) return [['npc', 'normal', '鼻がもどるまで、豆はハーリドにまかせる。……あいつの焼き色、わしの若いころに、そっくりだ。']];
        if (S.back) return [['npc', 'normal', '……みんな、うまいと言う。なのに、なぜか、気持ちが晴れん。']];
        if (f.pt_done) return [['npc', 'normal', 'ハーリドを呼んできてくれ。……豆の焼き方を、目で覚えとるはずだ。']];
        if (!f.pt_hearth) return [['me', '', '（白い頭布のおじいさんが、小さな杯にコーヒーをついで、差し出してくる）'], ['npc', 'normal', 'ようこそ、旅の人。まずは一杯。……この谷のもてなしだ。']];
        f.pt_done = true;
        return [['me', '', '（白い頭布のおじいさんが、小さな杯にコーヒーをついで、差し出してくる）'], ['me', '', '（ひと口。……とても、苦い。思わず、うしろのハーリドくんを見る）'], ['me', '', '（ハーリドくんが、こぶしをにぎって、一歩前に出た。「……じいちゃん。苦いよ。焼きすぎだよ」）'], ['npc', 'normal', '……苦い？ ……やっと、言ってくれた！'], ['npc', 'normal', '風邪のあと、鼻がきかんのだ。焼き加減が、わからん。みんな、うまいと言うから、よけいに、わからんかった。'], ['insight', '', 'みんなが言えなかった一言を、あの人は、いちばん待っていた。孫の声で。']];
      }
    }
  });

// ---------------------------------------------------------------- 92 背くらべに負けた木に登る（同じ日に生まれた木が、遠くを見せる）
  C.push({
    id: 'fijina', pace: 'pass', shape: '背くらべに負けた木に登る', name: 'フィジナ', sub: 'ヤシの村', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-17.7, 178.0],
    hill: '#3a7a5a', ground: ['#d8c898', '#b0a070', '#e8d8a8'], tint: 'rgba(230,250,240,.05)', bscale: 1.0,
    props: [['palm', 500, 300], ['palm', 1400, 320], ['canoe', 2000, 60], ['palm', 2900, 380], ['palm', 4200, 300]],
    buildings: [['thatched_farm', 900, 0.85], ['sea_stilt', 3700, 0.85]],
    npcs: [
      { id: 'jone', name: 'ジョネ', actor: 'fisherboy', x: 1000, face: 1 },
      { id: 'mere', name: '姉さんのメレ', actor: 'lanterngirl', x: 2100, face: -1 },
      { id: 'bu', name: 'ブーおばあさん', actor: 'granny_scarf', x: 3400, face: -1 }
    ],
    places: [{ id: 'palmtree', name: 'ジョネのヤシ', x: 2900, verb: '見上げる' }],
    weather: { clear: 6, wind: 3, squall: 1 },
    animals: [['hen', 1200], ['dog_puppy', 2400], ['crow', 4000]],
    talk: {
      jone(S) {
        const f = S.f;
        if (S.back && f.fj_done) return [['npc', 'normal', 'てっぺん、ゆれた。……でも、となりの島まで見えた！ ぼくの木、ぼくより、ずっと遠くを見てたんだ。']];
        if (S.back) return [['npc', 'normal', '……十さいの日、もうすぐ終わる。登れなかった。']];
        if (f.fj_done) return [['npc', 'normal', '登る！ ……おばあちゃんに、足のかけかた、教わったから。']];
        if (f.fj_jone) return [['npc', 'normal', 'ぼくのヤシ、ぼくの十倍もある。……ずるいよ。同じ日に生まれたのに。']];
        f.fj_jone = true;
        return [['me', '', '（男の子が、一本の高いヤシの木を、くやしそうに見上げている）'], ['npc', 'normal', '旅の人。この村では、子どもが生まれた日に、ヤシを一本植えるの。あれが、ぼくのヤシ。'], ['npc', 'normal', 'きょう、ぼく、十さい。十さいの日に、自分のヤシに登るのが、この村の決まり。'], ['npc', 'normal', 'でも、こわい。……それに、くやしい。木のほうが、ずっと大きくなっちゃった。']];
      },
      mere(S) {
        const f = S.f;
        if (S.back && f.fj_done) return [['npc', 'normal', '下で、ずっと名前を呼んでた。ジョネと、ジョネのヤシの。……声、かれちゃった。']];
        if (S.back) return [['npc', 'normal', '……弟、登れなかったって。わたしの十さいの日も、ほんとは、こわかったんだけどな。']];
        return [['npc', 'normal', 'ジョネの姉さん。わたしのヤシは、三年前の台風で折れちゃったの。十さいで、一回登っただけ。'], ['npc', 'normal', 'いまは、折れたところから、若い芽を植えなおした。……まだ、わたしのひざくらい。'], ['npc', 'normal', '弟の木は、まだ立ってる。……登れるうちに、登ってほしいの。'], ['npc', 'normal', '弟が登るとき、わたし、下で、木の名前を呼んでやる。……わたしのときは、だれも呼んでくれなかったから。']];
      },
      palmtree(S) {
        const f = S.f;
        if (S.back && f.fj_done) return [['me', '', '（ヤシのてっぺんが、夕日の中でゆれている。幹に、小さな足あとの泥）']];
        if (S.back) return [['me', '', '（夕方の風に、ジョネのヤシが、大きくしなっている）']];
        f.fj_tree = true;
        return [['me', '', '（見上げると首が痛くなるほどのヤシ。幹に、刻み目が、足をかけやすい間隔で並んでいる）'], ['me', '', '（刻み目は、古いものと、新しいものがある。……だれかが、毎年、刻み足しているらしい）']];
      },
      bu(S) {
        const f = S.f;
        if (S.back && f.fj_done) return [['npc', 'normal', 'あの子、てっぺんで手をふった。……十年刻んだ足場、むだにならなかったね。']];
        if (S.back) return [['npc', 'normal', '……刻み目は、来年も、刻み足しておくよ。いつ登ってもいいように。']];
        if (f.fj_done) return [['npc', 'normal', '右足、左足、そして、空を見ない。幹だけを見るんだよ。……ジョネに伝えて。']];
        if (!f.fj_tree) return [['me', '', '（おばあさんが、浜で、ナイフを研いでいる）'], ['npc', 'normal', 'ジョネの十さいの日かい。……ヤシは、見てきたかい。']];
        f.fj_done = true;
        return [['me', '', '（おばあさんが、浜で、ナイフを研いでいる）'], ['me', '', 'ジョネくんのヤシに、刻み目がありました。毎年、だれかが刻み足しているみたいでした。'], ['npc', 'normal', '……わたしさ。あの子が生まれた年から、毎年ひとつずつ。木が伸びたぶんだけ、足場もね。'], ['npc', 'normal', '背くらべで負けたって？ ……ばかだね。木が高いのは、あの子に、遠くを見せるためさ。'], ['insight', '', '背くらべに負けた木は、登れば、いちばん遠くを見せてくれる。']];
      }
    }
  });

// ---------------------------------------------------------------- 93 ほら話の証人（手のひらで覚えている人がいた）
  C.push({
    id: 'tanzania', pace: 'pass', shape: 'ほら話の証人', name: 'タンザニナ', sub: '雪の山のふもと', time: 'noon', screens: 5, far: 'snow_peaks_noon', farBack: 'savanna_morning', timeBack: 'dusk', map: [-3.3, 37.3],
    hill: '#5a6a3a', ground: ['#a09060', '#807040', '#b0a070'], tint: 'rgba(255,230,190,.05)', bscale: 1.0,
    props: [['big_tree2', 500, 330], ['rock', 1500, 60], ['bush', 2300, 80], ['big_tree2', 3100, 350], ['rock2', 4200, 100]],
    buildings: [['thatched_farm', 900, 0.85], ['kr_school', 2000, 0.8], ['thatched_farm', 3800, 0.85]],
    npcs: [
      { id: 'baraka', name: 'バラカ', actor: 'boy_frog', x: 950, face: 1 },
      { id: 'mwalimu2', name: 'ザウディア先生', actor: 'teacher', x: 2050, face: -1 },
      { id: 'babu', name: 'ババ・ジョセフ（バラカのじいちゃん）', actor: 'ca_elder', x: 2900, face: -1 },
      { id: 'bibi', name: 'ビビ・ネエマ', actor: 'granny_andes', x: 3600, face: -1 }
    ],
    places: [],
    weather: { clear: 7, wind: 2 },
    animals: [['hen', 1300], ['cow', 2500], ['crow', 4100]],
    talk: {
      baraka(S) {
        const f = S.f;
        if (S.back && f.tz_done) return [['npc', 'normal', 'じいちゃんの話、今夜、ぼくが続きを話すんだ。「その雪玉はね、ばあちゃんの手で、とけました」って。']];
        if (S.back) return [['npc', 'normal', '……今夜、じいちゃん、また雪玉の話をする。みんな、笑うのかな。']];
        if (f.tz_done) return [['npc', 'normal', 'ばあちゃんが？ 雪玉を、もらった人？ ……じゃあ、ほんとの話なんだ！']];
        if (f.tz_bar) return [['npc', 'normal', '山のてっぺんから、ここまで、まる一日かかるんだよ。雪玉なんて、とけるに決まってる。']];
        f.tz_bar = true;
        return [['me', '', '（男の子が、遠くの白い山を見上げて、口をとがらせている）'], ['npc', 'normal', '旅の人。うちのじいちゃん、毎年、村の話の夜に、同じほら話をするんだ。'], ['npc', 'normal', '「若いころ、あの山のてっぺんの雪を、雪玉にして、村まで持って帰った」って。'], ['npc', 'normal', '今夜も話すの。友だちがみんな、ほら吹きの孫って笑う。……ほんとか、うそか、知りたいの。']];
      },
      mwalimu2(S) {
        const f = S.f;
        if (S.back && f.tz_done) return [['npc', 'normal', '教室の「村の本当の話」の帳面に、書き足すわ。証人の名前つきでね。']];
        if (S.back) return [['npc', 'normal', '……証拠はないけど、わたしは、あの話が好き。それじゃ、だめかしら。']];
        return [['npc', 'normal', 'ジョセフさんの雪玉の話？ わたしも子どものころ、聞いたわ。……信じたかったけど、証拠がなくて。'], ['npc', 'normal', '先生になってからは、「村の本当の話」を帳面に集めてるの。あの話だけ、まだ書けてない。'], ['npc', 'normal', '……ひとつだけ、ひっかかるの。あの話、いつも「そして、あの子の手で」で、ぷつっと終わるのよ。'], ['npc', 'normal', '今夜こそ、手をあげて聞いてみようかしら。「あの子って、だれ？」って。……三十年、聞けなかった質問。']];
      },
      babu(S) {
        const f = S.f;
        if (S.back && f.tz_done) return [['npc', 'normal', 'ばあさんが、しゃべったのか。……五十年、わしの話を、だまって聞いとったくせに。']];
        if (S.back) return [['npc', 'normal', '……ほら話でいいさ。孫に笑われても、話すよ。']];
        f.tz_babu = true;
        return [['npc', 'normal', '雪玉の話かね。ほんとうだよ。……だれも信じんがね。'], ['npc', 'normal', '帽子に雪をつめて、一日じゅう走った。村に着いたら、こぶしくらいに小さくなっとった。'], ['npc', 'normal', '……それを、ある子にわたした。だれにかは、言わん。それは、わしの話じゃないからな。']];
      },
      bibi(S) {
        const f = S.f;
        if (S.back && f.tz_done) return [['npc', 'normal', 'あの冷たさは、五十年たっても、手のひらにある。……今夜は、わたしも、いちばん前で聞くよ。']];
        if (S.back) return [['npc', 'normal', '……あの人の話は、いつも、いいところで終わるねえ。']];
        if (f.tz_done) return [['npc', 'normal', 'バラカに伝えておくれ。……雪は、ほんとうに、冷たかったって。']];
        if (!f.tz_babu) return [['me', '', '（おばあさんが、日なたで、両手を、膝の上で重ねている）'], ['npc', 'normal', 'いいお天気だねえ。山の雪が、よく見える。']];
        f.tz_done = true;
        return [['me', '', '（おばあさんが、日なたで、両手を、膝の上で重ねている）'], ['me', '', 'ジョセフさんの雪玉、だれにわたしたのか、言わないんです。……「それは、わしの話じゃない」って。'], ['npc', 'normal', '……あの人らしい。もらったのは、わたしだよ。十二の夏。'], ['npc', 'normal', 'こぶしくらいの雪が、わたしの手のひらで、とけていった。生まれてはじめての、雪だった。'], ['npc', 'normal', 'とけるまでに、願いごとをした。……あの人と、いっしょになれますように、ってね。'], ['insight', '', 'ほら話に聞こえた話にも、手のひらで覚えている証人がいた。']];
      }
    }
  });

// ---------------------------------------------------------------- 94 一軒だけちがう色の理由（海の上から、家を見つける目印）
  C.push({
    id: 'hellas', pace: 'dense', shape: '一軒だけちがう色の理由', name: 'ヘラーシア', sub: '白い島の階段', time: 'noon', screens: 5, far: 'sea_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [36.4, 25.4],
    hill: '#7a8a9a', ground: ['#e8e4dc', '#c8c4bc', '#f4f0e8'], tint: 'rgba(220,235,255,.05)', bscale: 1.0,
    props: [['wall_flowers', 500, 110], ['stool2', 1400, 40], ['wall_flowers', 2300, 110], ['pier', 3300, 90], ['lighthouse', 4300, 300]],
    buildings: [['med_white', 800, 0.9], ['gr_chapel', 1900, 0.85], ['es_white', 2700, 0.9]],
    npcs: [
      { id: 'kostas', name: '町役場のコスタス', actor: 'stationmaster', x: 950, face: 1 },
      { id: 'eleni', name: 'エレニおばあさん', actor: 'granny_nordic', x: 2500, face: -1 },
      { id: 'yorgos', name: '桟橋の子ヨルゴ', actor: 'boy_cap', x: 3500, face: -1 },
      { id: 'nikos', name: '船乗りのニコス', actor: 'sailor_boy', x: 3800, face: -1, when: (f, back) => back }
    ],
    places: [],
    weather: { clear: 8, wind: 3 },
    animals: [['cat_white', 1200], ['cat_black', 2200], ['donkey', 3000]],
    talk: {
      kostas(S) {
        const f = S.f;
        if (S.back && f.gr_done) return [['npc', 'normal', '決まりの帳面に、一行書き足した。「ただし、海から家を探す者のある家は、この限りにあらず」。']];
        if (S.back) return [['npc', 'normal', '……あしたの祭りまでに、白く塗りなおす。決まりは、決まりだ。']];
        if (f.gr_done) return [['npc', 'normal', '……海から？ ……わしの親父も、船乗りだった。港に入るとき、いつも、教会の塔を探してたっけ。']];
        if (f.gr_kos) return [['npc', 'normal', 'この島の家は、白と青。昔からの決まりだ。……桃色の家は、一軒だけ。']];
        f.gr_kos = true;
        return [['me', '', '（役人ふうの男の人が、ペンキの缶と、決まりの帳面を抱えて、汗をふいている）'], ['npc', 'normal', '旅の人。あしたは島の祭り。役場は、家をぜんぶ白と青にそろえる決まりでね。'], ['npc', 'normal', '一軒だけ、桃色の家があるんだ。エレニばあさんの家。……塗りなおしてくれと、もう三年、頼んでる。'], ['npc', 'normal', '今年こそ、あしたまでに塗るって約束させたい。……あのばあさん、がんこでね。']];
      },
      eleni(S) {
        const f = S.f;
        if (S.back && f.gr_done) return [['npc', 'normal', 'ニコスが帰ってきたよ。……海の上から、桃色が見えたって。']];
        if (S.back) return [['npc', 'normal', '……白く塗られちまう前に、あの子、帰ってくればいいんだけど。']];
        f.gr_ele = true;
        return [['me', '', '（おばあさんが、桃色の壁の前で、刷毛を握ったまま、海のほうを見ている）'], ['npc', 'normal', '役場の人に頼まれたのかい。……塗りなおすつもりは、あるんだよ。ほんとうに。'], ['npc', 'normal', 'でもね、孫のニコスが、船で外国へ行ってるの。帰ってくるのは、いつも夕方。'], ['npc', 'normal', '……それ以上は、言いたくない。年寄りの、わがままだからね。']];
      },
      yorgos(S) {
        const f = S.f;
        if (S.back && f.gr_done) return [['npc', 'normal', 'ニコス兄ちゃんの船、来た！ 甲板で、桃色の家に手をふってたよ。'], ['me', '', '（坂の上から、海を見下ろす。……チリーノでは鈴の音が、ここでは家の色が、帰り道になる）']];
        if (S.back) return [['npc', 'normal', '船が見えた！ ……でも、まだ、どの家がどれか、わからないくらい遠い。'], ['me', '', '（坂の上から、海を見下ろす。……チリーノでは鈴の音が、ここでは家の色が、帰り道になる）']];
        if (f.gr_done) return [['npc', 'normal', '役場の人に、話してくれる？ ……ぼく、子どもだから、役場の人には言えなくて。']];
        if (!f.gr_ele) return [['npc', 'normal', 'ぼく、桟橋で、船を待ってるの。……毎日、港に入る船を、数えてる。']];
        f.gr_done = true;
        return [['npc', 'normal', 'エレニばあちゃんの家？ ……あれ、海から見ると、すっごく目立つんだよ。'], ['npc', 'normal', 'ニコス兄ちゃんが言ってた。「島の家は、海からだと、ぜんぶ同じに見える。でも、ばあちゃんちだけは、すぐわかる」って。'], ['npc', 'normal', '……白く塗ったら、兄ちゃん、迷子になっちゃうよ。'], ['insight', '', '町の決まりに合わない一軒の色は、海の上から家を見つける目印だった。']];
      },
      nikos(S) {
        const f = S.f;
        if (f.gr_done) return [['npc', 'normal', '……ただいま。海の上から、いつもあの桃色を探すんだ。ばあちゃんには、照れくさくて言ってないけど。']];
        return [['npc', 'normal', 'ただいま。……あれ、ばあちゃんの家、まだ桃色だ。よかった。']];
      }
    }
  });

// ---------------------------------------------------------------- 95 人ちがいで歓迎される（本物が入ってくる道を、先にあたためる）
  C.push({
    id: 'nigeria', shape: '人ちがいで歓迎される', name: 'ナイジェリナ', sub: '布の市場の町', time: 'noon', screens: 5, far: 'savanna_morning', timeBack: 'dusk', map: [6.5, 7.5],
    hill: '#6a5a3a', ground: ['#b89060', '#907040', '#c8a070'], tint: 'rgba(255,220,170,.06)', bscale: 1.0,
    props: [['palm', 400, 300], ['textile_stall', 1500, 140], ['signboard', 2600, 100], ['textile_stall', 3200, 140], ['palm', 4300, 290]],
    buildings: [['br_townhouse', 800, 0.9], ['sea_shop', 2100, 0.85], ['adobe', 3900, 0.85]],
    npcs: [
      { id: 'ngozi', name: 'ンゴジおばさん', actor: 'wa_woman', x: 950, face: 1 },
      { id: 'ada', name: 'いとこのアダ', actor: 'schoolgirl', x: 2000, face: -1 },
      { id: 'chidi', name: '市場のはしの青年', actor: 'boyscholar', x: 3600, face: -1 }
    ],
    places: [{ id: 'banner', name: '手書きの横断幕', x: 2650, verb: '見る' }],
    weather: { clear: 7, wind: 2 },
    animals: [['hen', 1200], ['dog_brown', 2300], ['crow', 4000]],
    talk: {
      ngozi(S) {
        const f = S.f;
        if (S.back && f.ng_done) return [['npc', 'normal', 'チディが来たよ！ ……抱きしめたら、あんたより、ずっと細かった。ちゃんと食べさせなきゃ。']];
        if (S.back) return [['npc', 'normal', '……日が暮れる。宴のごはん、冷めちゃうよ。チディ、どこにいるんだい。']];
        if (f.ng_done) return [['npc', 'normal', 'チディが、市場のはしに？ ……あの子ったら！ 宴の火を、もういちど強くしなきゃ！']];
        if (f.ng_ngo) return [['npc', 'normal', 'ごめんね、旅の人。……あんまり待ってたもんだから、来る人みんな、チディに見えるのさ。']];
        f.ng_ngo = true;
        return [['me', '', '（大柄なおばさんが、両手を広げて、まっすぐこちらへ走ってくる）'], ['npc', 'normal', 'チディ！ やっと来た！ 写真より、ずいぶん背が低いねえ！'], ['me', '', '……あの、人ちがいです。わたしは、通りすがりの旅人で。'], ['npc', 'normal', '……あら。あらあら。ごめんなさい！ 外国で育った甥っ子が、きょう、はじめて会いに来るはずなの。'], ['npc', 'normal', '昼の乗り合いは、とっくに着いたのに、まだ顔を見せないの。……宴の支度は、ぜんぶできてるのに。']];
      },
      ada(S) {
        const f = S.f;
        if (S.back && f.ng_done) return [['npc', 'normal', '「ハロー、ナイス、トゥー、ミーチュー」って言ったら、兄ちゃん、こっちのことばで「ありがとう」って返してくれた！'], ['npc', 'normal', 'ひとことだけ、練習してきたんだって。……おたがい、練習してたんだね。']];
        if (S.back) return [['npc', 'normal', '……あいさつの練習、むだになっちゃった。']];
        return [['npc', 'normal', 'わたし、チディ兄ちゃんのいとこ。外国のことばで、あいさつを練習したの。「ハロー、ナイス、トゥー、ミーチュー」。'], ['npc', 'normal', '……でもね、ほんとは、ちょっと心配。兄ちゃんは、こっちのことば、話せないんだって。'], ['npc', 'normal', 'わたしたちのこと、こわがってないかな。……だって、おばさん、声が大きいんだもん。']];
      },
      banner(S) {
        const f = S.f;
        if (S.back && f.ng_done) return [['me', '', '（横断幕の「チデイ」の「イ」が、小さな「ィ」に、ていねいに書き直されている）']];
        if (S.back) return [['me', '', '（夕風に、横断幕がはためいている。だれも、その下を通らない）']];
        f.ng_ban = true;
        return [['me', '', '（市場の入り口に、大きな手書きの布。「ようこそ　チデイ」。……字が、ひとつまちがっている）'], ['me', '', '（その下から、旅行かばんを持った若い人が、そっと市場のはしのほうへ離れていった）']];
      },
      chidi(S) {
        const f = S.f;
        if (S.back && f.ng_done) return [['npc', 'normal', '……おばさん、ぼくを見るなり、泣きながら笑ってた。ことばなんか、関係なかった。']];
        if (S.back) return [['npc', 'normal', '……もう少しだけ、ここにいる。心の準備が、まだ。']];
        if (f.ng_done) return [['npc', 'normal', '……行ってみる。旅の人を抱きしめるくらいなら、ぼくでも、だいじょうぶかな。']];
        if (!f.ng_ban) return [['me', '', '（若い人が、旅行かばんにすわって、市場の入り口のほうを、遠くから見ている）'], ['npc', 'normal', '……あ、いえ。ちょっと、休んでるだけです。']];
        f.ng_done = true;
        return [['me', '', '（若い人が、旅行かばんにすわって、市場の入り口のほうを、遠くから見ている）'], ['npc', 'normal', '……横断幕、見ました？ ぼくがチディです。……でも、こっちのことば、ひとことも話せない。'], ['npc', 'normal', 'がっかりされたら、どうしようって。……昼から、ずっと、ここにすわってた。'], ['me', '', 'おばさんは、さっき、通りすがりのわたしを、チディさんと思って抱きしめました。'], ['me', '', 'それくらい、待っていたんです。……ことばより先に、両手が出る人でした。'], ['npc', 'normal', '……人ちがいで、抱きしめられたんですか。……ふふ。それなら、ぼくでも、平気かも。'], ['insight', '', '人ちがいの歓迎は、本物が入ってくる道を、先にあたためていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 96 道をこわすと思った根が、道を守っていた（切る前に、雨の年を思い出す）
  C.push({
    id: 'kambojina', pace: 'dense', shape: '道をこわすと思った根が、道を守っていた', name: 'カンボジナ', sub: '遺跡の森の村', time: 'morning', screens: 5, far: 'rainforest_noon', timeBack: 'dusk', map: [13.4, 103.9],
    hill: '#2a5a3a', ground: ['#8a7048', '#6a5030', '#9a8058'], tint: 'rgba(220,240,210,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['tree_old_roots', 2400, 380], ['stool', 2650, 50], ['jungle_temple_tree', 3350, 320], ['palm', 4300, 290]],
    buildings: [['stilt_house', 800, 0.85], ['thatched_farm', 1700, 0.85], ['stilt_house', 3900, 0.85]],
    npcs: [
      { id: 'sok', name: '村長のソック', actor: 'mustache', x: 950, face: 1, leaveWhen: f => f.kh_done, leaveDir: 1 },
      { id: 'sok2', name: '村長のソック', actor: 'mustache', x: 2500, face: 1, when: f => f.kh_done },
      { id: 'srey', name: 'スレイ', actor: 'aodai', x: 1900, face: -1, when: (f, back) => !(back && f._end && f.kh_done) },
      { id: 'srey2', name: 'スレイ', actor: 'aodai', x: 350, face: 1, when: (f, back) => back && f._end && f.kh_done }, // 見送り（帰り道）
      { id: 'yay', name: 'もち売りのヤイばあさん', actor: 'granny_broom', x: 2700, face: -1 }
    ],
    places: [{ id: 'root', name: '道をまたぐ大きな根', x: 2350, verb: '見る' }],
    weather: { clear: 4, drizzle: 3, squall: 2 },
    animals: [['hen', 1300], ['dog_brown', 3100], ['crow', 4000]],
    talk: {
      sok2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '行列は、根の上を、またいで通る。……斧は、物置にしまった。']];
        return [['npc', 'normal', '……ほんとうだ。根の両側だけ、土がしまっとる。'], ['npc', 'normal', '二十年前の大雨の年、わしは都に出ておった。……この根が道を守ったのを、知らなかった。'], ['npc', 'normal', 'ヤイばあさん。……あしたの朝、行列の先頭で、もちを配ってくれんか。']];
      },
      sok(S) {
        const f = S.f;
        if (S.back && f.kh_done) return [['npc', 'normal', '行列は、根の上を、またいで通る。……少しゆっくりになるが、それも祭りのうちだ。']];
        if (S.back) return [['npc', 'normal', '……あしたの朝、切る。村のためだ。わしだって、切りたくはない。']];
        if (f.kh_done) return [['npc', 'normal', '大雨の年、根のところだけ、道が流れなかった……？ そうだ、わしは、その年、村にいなかった。']];
        if (f.kh_sok) return [['npc', 'normal', '根で、道がもり上がって、割れている。……祭りの行列が、つまずいたら、たいへんだ。']];
        f.kh_sok = true;
        return [['me', '', '（村長らしい男の人が、地図を広げて、森の道を指でなぞっている）'], ['npc', 'normal', '旅の人。あしたは寺の祭り。村じゅうの行列が、森の道を通って遺跡まで行く。'], ['npc', 'normal', 'その道を、大木の根がまたいで、割ってしまった。……あしたの朝、木を切ることにした。'], ['npc', 'normal', '子どもたちは泣くし、もち売りのばあさんは、口をきいてくれん。……でも、道は、村の命だからな。']];
      },
      srey2(S) {
        return [['me', '', '（森の出口の道の石の上で、スレイが、片足で立って待っている）'], ['npc', 'normal', '根っこ、切られなかった！ 行列のみんな、ぴょんって、またいで通ったよ。'], ['npc', 'normal', '旅の人の帰り道にも、根っこ、ある？ あったら、いちばん高いとこで、ぴょんだよ。'], ['me', '', '（……うん。帰り道の根っこは、ひとつずつ、またいで帰ろう）']];
      },
      srey(S) {
        const f = S.f;
        if (S.back && f.kh_done) return [['npc', 'normal', '根っこ、切られない！ ……あした、行列のみんなに、またぎかたを教えてあげるの。']];
        if (S.back) return [['npc', 'normal', '……あしたの朝、根っこにさよならを言いに行く。']];
        return [['npc', 'normal', 'わたし、毎朝、あの根っこをまたいで、学校に行くの。いちばん高いとこで、ぴょんって。'], ['npc', 'normal', '切っちゃうなんて、いや。……でも、わたし、子どもだから、村長さんに勝てない。'], ['npc', 'normal', 'だから、あしたの朝は、根っこの上にすわりこむの。……斧が来ても、どかないって、決めたの。'], ['npc', 'normal', 'ヤイばあちゃんなら、根っこのこと、ずっと前から知ってるよ。根っこの上で、もちを売ってるもん。']];
      },
      root(S) {
        const f = S.f;
        if (S.back && f.kh_done) return [['me', '', '（根の上に、子どもの足あとと、小さな花がひとつ置いてある）']];
        if (S.back) return [['me', '', '（根のわきに、斧が一本、立てかけてある）']];
        f.kh_root = true;
        return [['me', '', '（大木の根が、道を横切って、地面をもり上げている。道の石が、割れてかたむいている）'], ['me', '', '（でも、根の両側の土は、かたくしまっている。……ほかの道ばたは、雨でえぐれているのに）']];
      },
      yay(S) {
        const f = S.f;
        if (S.back && f.kh_done) return [['npc', 'normal', 'あしたも、ここで、もちを売る。……行列の人に、一個ずつ配ってやろうかね。']];
        if (S.back) return [['npc', 'normal', '……四十年、この根の上で、もちを売ってきた。あしたからは、どこで売ろうかね。']];
        if (f.kh_done) return [['npc', 'normal', 'ほら、村長が来たよ。……自分の目で、根の両側を見な。']];
        if (!f.kh_root) return [['me', '', '（おばあさんが、太い根に腰かけて、葉に包んだもちを並べている）'], ['npc', 'normal', 'もち、ひとつどうだい。……あしたからは、売る場所が、なくなるかもしれないけどね。']];
        f.kh_done = true;
        return [['me', '', '（おばあさんが、太い根に腰かけて、葉に包んだもちを並べている）'], ['me', '', '根の両側の土だけ、雨でえぐれていませんでした。'], ['npc', 'normal', '……見たんだね。二十年前の大雨の年、森の道は、ぜんぶ流れた。この根のところだけ、残ったのさ。'], ['npc', 'normal', '根っこが、土をつかんで、はなさなかったんだよ。……道をこわしてるんじゃない。道を、守ってるのさ。'], ['npc', 'normal', 'スレイ！ 村長を、ここへ呼んでおいで。……わたしの口より、根を見せたほうが早い。'], ['insight', '', '道をこわしていると思った根が、雨の年には、道を守っていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 97 おまもりの中身はただの石（力は、にぎりしめる手のほう）
  C.push({
    id: 'malina', pace: 'dense', shape: 'おまもりの中身はただの石', name: 'マリナ', sub: '泥の塔の町', time: 'morning', screens: 5, far: 'desert', timeBack: 'dusk', map: [13.9, -4.6],
    hill: '#a07850', ground: ['#c8a070', '#a08050', '#d8b080'], tint: 'rgba(255,215,170,.06)', bscale: 1.0,
    props: [['palm', 400, 290], ['rock', 1400, 60], ['rock2', 2600, 90], ['rock', 2750, 50], ['desert_temple', 3900, 330]],
    buildings: [['adobe', 800, 0.9], ['adobe', 3100, 0.85]],
    npcs: [
      { id: 'amadou', name: 'アマドゥ', actor: 'tribekid', x: 950, face: 1, leaveWhen: f => f.ml_done, leaveDir: 1 },
      { id: 'fanta', name: '姉さんのファンタ', actor: 'braidgirl', x: 1900, face: -1 },
      { id: 'nene', name: 'ネネばあちゃん', actor: 'granny_apron', x: 3400, face: -1, leaveWhen: f => f.ml_done, leaveDir: -1 },
      { id: 'amadou2', name: 'アマドゥ', actor: 'tribekid', x: 2500, face: 1, when: f => f.ml_done },
      { id: 'nene2', name: 'ネネばあちゃん', actor: 'granny_apron', x: 2900, face: -1, when: f => f.ml_done }
    ],
    places: [{ id: 'riverbed', name: '干上がった川の石', x: 2700, verb: '拾う' }],
    weather: { clear: 8, wind: 2 },
    animals: [['donkey', 1500], ['hen', 2300], ['camel', 4100]],
    talk: {
      amadou(S) {
        const f = S.f;
        if (S.back && f.ml_done) return [['npc', 'normal', '三番だった！ ……走ってるあいだ、ずっと、石をにぎってた。ぼくが拾った石。']];
        if (S.back) return [['npc', 'normal', '……競走、終わっちゃった。ぼく、走らなかった。']];
        if (f.ml_done) return [['npc', 'normal', 'ただの石？ ……じゃあ、ぼくも、自分で拾ってくる！']];
        if (f.ml_ama) return [['npc', 'normal', 'おまもりがないと、足が、すくむの。……ばあちゃんに、なんて言えばいいの。']];
        f.ml_ama = true;
        return [['me', '', '（男の子が、首にかけたひもを、何度もさわっている。ひもの先には、何もついていない）'], ['npc', 'normal', '旅の人。きょうのお昼、町の子どもの競走があるの。泥の塔のまわりを、三周。'], ['npc', 'normal', 'ばあちゃんにもらった、おまもりの袋をなくしちゃった。……あれがないと、走れない。'], ['npc', 'normal', 'ばあちゃんは、「中の石が、足を速くする」って。……どこで落としたのかも、わからない。']];
      },
      fanta(S) {
        const f = S.f;
        if (S.back && f.ml_done) return [['npc', 'normal', 'アマドゥ、ゴールで、石を空にかざしてた。……わたしの石と、同じ顔してた。']];
        if (S.back) return [['npc', 'normal', '……アマドゥ、来なかった。いっしょに練習したのに。']];
        return [['npc', 'normal', 'アマドゥの姉さん。わたしも、去年、同じ競走で走ったの。'], ['npc', 'normal', '……じつはね、わたしも、競走の前の日に、おまもりをなくした。だれにも言わなかったけど。'], ['npc', 'normal', 'それで、川の石を、こっそり拾って走ったの。……二番だった。ばあちゃんには、まだ、ないしょ。'], ['npc', 'normal', '……きょうの競走が終わったら、ばあちゃんに、白状する。弟だけに、うそをつかせたくないもの。']];
      },
      riverbed(S) {
        const f = S.f;
        if (S.back && f.ml_done) return [['me', '', '（川底に、小さな手でほじった穴が、ひとつ）'], ['me', '', '（泥の塔を見上げる。……マロッカの迷路の町は、曲がっても曲がっても、壁だった）']];
        if (S.back) return [['me', '', '（夕日で、川底の石が、ひとつずつ赤く光っている）'], ['me', '', '（泥の塔を見上げる。……マロッカの迷路の町は、曲がっても曲がっても、壁だった）']];
        f.ml_river = true;
        return [['me', '', '（干上がった川底に、丸い小石が、いちめんに転がっている）'], ['me', '', '（どれも、手のひらにちょうどおさまる大きさ。……おまもりの袋に、入りそうだ）']];
      },
      amadou2(S) {
        if (S.back) return [['npc', 'normal', 'この石、ぼくが選んだんだ。……ばあちゃんは、ひと言も口を出さなかった。']];
        return [['npc', 'normal', 'ばあちゃんが、川に来た！ ……「好きなのを拾いな」だって。どれにしよう。']];
      },
      nene2(S) {
        if (S.back) return [['npc', 'normal', 'あの子が選んだ石は、いちばん、でこぼこだった。……にぎりやすいんだとさ。']];
        return [['npc', 'normal', '袋の中身はね、ここの石さ。……どれでもいい。自分の手で拾ったのが、いちばん効く。']];
      },
      nene(S) {
        const f = S.f;
        if (S.back && f.ml_done) return [['npc', 'normal', '自分で拾った石で走ったのかい。……そっちのほうが、よっぽど効くよ。']];
        if (S.back) return [['npc', 'normal', '……アマドゥは、走らなかったのかい。袋なんか、どうでもいいのにねえ。']];
        if (f.ml_done) return [['npc', 'normal', 'ファンタも、去年、自分の石で走ったって？ ……知ってたよ。袋の重さが、ちがったもの。']];
        if (!(f.ml_river && f.ml_ama)) return [['me', '', '（おばあさんが、泥の塔の日かげで、革の小袋を縫っている）'], ['npc', 'normal', '競走の日は、袋を縫うのが、わたしの仕事でね。']];
        f.ml_done = true;
        return [['me', '', '（おばあさんが、泥の塔の日かげで、革の小袋を縫っている）'], ['me', '', 'アマドゥくんが、おまもりの袋をなくして、走れないそうです。中の石が足を速くするって。'], ['npc', 'normal', '……あの袋の中身はね、ただの石だよ。そこの、干上がった川で拾った。'], ['npc', 'normal', 'どの石でもいいのさ。にぎりしめて走る手のほうに、力がある。……わたしが、川まで行って言ってやろう。'], ['insight', '', 'おまもりの力は、中の石ではなく、にぎりしめる手のほうにあった。']];
      }
    }
  });

// ---------------------------------------------------------------- 98 字のかわりの絵（町じゅうの扉に、子どもの絵）
  C.push({
    id: 'albania', shape: '字のかわりの絵', name: 'アルバニナ', sub: '石の屋根の町', time: 'morning', screens: 5, far: 'mountains', timeBack: 'dusk', map: [40.1, 20.1],
    hill: '#6a6a5a', ground: ['#a8a090', '#888070', '#b8b0a0'], tint: 'rgba(240,230,215,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 240], ['wall_flowers', 1200, 110], ['stool2', 2100, 40], ['wall_flowers', 3000, 110], ['tree_olive', 4300, 250]],
    buildings: [['house_small', 800, 0.9], ['it_townhouse', 1700, 0.9], ['house_large', 2700, 0.85], ['it_townhouse', 3800, 0.9]],
    npcs: [
      { id: 'agron', name: '郵便のアグロンじいさん', actor: 'postman', x: 950, face: 1, leaveWhen: f => f.al_done, leaveDir: 1 },
      { id: 'agron2', name: '郵便のアグロンじいさん', actor: 'postman', x: 3200, face: 1, when: f => f.al_done },
      { id: 'besnik', name: '喫茶店のベスニク', actor: 'chef', x: 2000, face: -1 },
      { id: 'elira', name: 'エリラ', actor: 'farmgirl', x: 3500, face: -1 }
    ],
    places: [{ id: 'walk_albania', name: '石段の坂', x: 1450, verb: '登る' }, { id: 'doors', name: '扉の小さな絵', x: 2800, verb: '見る' }],
    weather: { clear: 6, fog: 2, drizzle: 1 },
    animals: [['cat_black', 1400], ['donkey', 2400], ['crow', 4000]],
    talk: {
      walk_albania(S) {
        if (S.back) return [['me', '', '（夕方の石段。すり減った段の角を、こんどは自分の足でも、ひとつずつ踏んでいく）']];
        return [['me', '', '（町は坂だらけ。郵便かばんを肩に、毎日この石段を何往復するのだろう。段の角が、すり減って丸い）']];
      },
      agron(S) {
        const f = S.f;
        if (S.back && f.al_done) return [['npc', 'normal', 'あしたの試験では、扉の絵の話をするよ。……字は読めんが、この町なら、ぜんぶ読める。']];
        if (S.back) return [['npc', 'normal', '……あした、試験だ。三十年、配ってきたが、字は、ひとつも読めん。']];
        if (f.al_done) return [['npc', 'normal', '……あの絵、ベスニクたちが描いたのか。三十年前の、ちびすけどもが。……知らなかった。']];
        if (f.al_agr) return [['npc', 'normal', 'わしは、宛名を見ずに配る。……扉を見て、配るんだ。それだけは、だれにも負けん。']];
        f.al_agr = true;
        return [['me', '', '（年とった郵便屋さんが、手紙のたばを、じっと見つめている。……宛名ではなく、封筒の色を見ているようだ）'], ['npc', 'normal', '旅の人。わしは三十年、この町の手紙を配ってきた。一通も、まちがえたことはない。'], ['npc', 'normal', 'あした、都から試験官が来る。宛名を読む試験だそうだ。……わしは、字が読めんのだ。'], ['npc', 'normal', '子どものころ、学校に行けなかった。……三十年、だれにも言わずに、やってきたんだがな。']];
      },
      agron2(S) {
        if (S.back) return [['npc', 'normal', 'あしたの試験では、扉の絵の話をする。……ブドウの子も、立ち会ってくれるそうだ。']];
        return [['npc', 'normal', '……このブドウ、あんたが描いたのか。三十年、毎朝、見てたよ。'], ['npc', 'normal', '子どもらが、知ってたとはな。……読めないのは、わしだけの秘密だと思っとった。']];
      },
      besnik(S) {
        const f = S.f;
        if (S.back && f.al_done) return [['npc', 'normal', 'あしたは、試験官にコーヒーを出してやる。「この町の地図」の話を、たっぷりしながらね。']];
        if (S.back) return [['npc', 'normal', '……あしたの試験、アグロンじいさん、だいじょうぶかな。']];
        return [['npc', 'normal', '喫茶店のベスニク。アグロンじいさんの手紙は、いつも、ちゃんと届くよ。'], ['npc', 'normal', '……そういえば、子どものころ、町じゅうの子で、扉に絵を描いたんだ。先生に言われて。'], ['npc', 'normal', '「郵便屋さんが、迷わないように」って。……なんで迷うのか、あのころは、わからなかったけど。'], ['npc', 'normal', '……あした、あのころの子どもを、店に集めてみるか。絵を描いた本人が、何人そろうかな。']];
      },
      doors(S) {
        const f = S.f;
        if (S.back && f.al_done) return [['me', '', '（扉の絵の横に、新しい絵が、ひとつ増えている。郵便かばんを持った、おじいさんの絵）']];
        if (S.back) return [['me', '', '（夕方の石の町。扉ごとの小さな絵が、ひとつずつ、影になっていく）']];
        f.al_door = true;
        return [['me', '', '（どの家の扉にも、手のひらほどの、色あせた絵が描いてある。魚、太陽、ヤギ、ブドウ……）'], ['me', '', '（同じ絵の扉は、ひとつもない。……子どもの描いた絵だ）']];
      },
      elira(S) {
        const f = S.f;
        if (S.back && f.al_done) return [['npc', 'normal', '扉の絵、うちの子たちにも、描きなおしてもらおうかな。……色が、あせてきたから。']];
        if (S.back) return [['npc', 'normal', '……試験官の人、絵の話、聞いてくれるかな。']];
        if (f.al_done) return [['npc', 'normal', 'アグロンさん、来てくれた。……三十年ぶりに、絵の前で、ちゃんと目が合ったの。']];
        if (!f.al_door) return [['me', '', '（女の人が、自分の家の扉の前で、ブドウの絵を、指でなぞっている）'], ['npc', 'normal', 'おはよう。……この絵？ 子どものころ、わたしが描いたの。']];
        f.al_done = true;
        return [['me', '', '（女の人が、自分の家の扉の前で、ブドウの絵を、指でなぞっている）'], ['npc', 'normal', 'このブドウ、子どものころ、わたしが描いたの。……先生が、そっと教えてくれたのよ。'], ['npc', 'normal', '「郵便屋さんは、字が読めない。だから、みんなで、町に地図を描こう」って。……大人には、ないしょで。'], ['npc', 'normal', '三十年、手紙は一通もまちがえずに届いた。……わたしたちの絵を、ちゃんと読んでくれてたのよ。'], ['npc', 'normal', 'アグロンさんを、ここへ呼んできて。……このブドウの前で、自分で言いたいの。'], ['insight', '', '字の読めない配達人のために、町じゅうの扉に、子どもの絵の地図が描かれていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 99 手を出さずに見守る（見ていることも、手伝いのひとつ）
  C.push({
    id: 'omana', shape: '手を出さずに見守る', name: 'オマーナ', sub: '入り江の舟の村', time: 'noon', screens: 5, far: 'sea_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [22.6, 59.5],
    hill: '#8a6a4a', ground: ['#d8c098', '#b8a078', '#e8d0a8'], tint: 'rgba(255,225,180,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['canoe', 1500, 60], ['pier', 2600, 90], ['ship_rope', 2900, 50], ['palm', 4300, 290]],
    buildings: [['mideast_white', 800, 0.9], ['sea_shop', 3800, 0.85]],
    npcs: [
      { id: 'salim', name: 'サリム', actor: 'boy_student', x: 1000, face: 1 },
      { id: 'khamis', name: 'おじのハミース', actor: 'tuareg', x: 2000, face: -1 },
      { id: 'rashid', name: 'サリムの父さんラシード', actor: 'islander', x: 3500, face: -1, when: (f, back) => back }
    ],
    places: [{ id: 'knot', name: '桟橋のもやい結び', x: 2700, verb: '見る' }, { id: 'om_walk', name: '入り江の砂の道', x: 3300, verb: '歩く' }],
    weather: { clear: 7, wind: 3 },
    animals: [['cat_orange', 1300], ['crow', 2300], ['dog_brown', 4100]],
    talk: {
      salim(S) {
        const f = S.f;
        if (S.back && f.om_done) return [['npc', 'normal', '結び目、父さんが引っぱっても、ほどけなかった！ ……父さん、何も言わずに、うなずいただけ。']];
        if (S.back) return [['npc', 'normal', '……父さんの舟、もうすぐ入ってくる。結び目、まだ、ぐらぐらする。']];
        if (f.om_done) return [['npc', 'normal', 'だれも手を出さないの？ ……じゃあ、もう一回、ひとりで結んでみる。']];
        if (f.om_sal) return [['npc', 'normal', 'おじさんが来ると、すぐ「貸してみろ」って、結んじゃうの。……ぼくの結び目じゃなくなっちゃう。']];
        f.om_sal = true;
        return [['me', '', '（男の子が、桟橋の柱に太い綱を巻きつけては、ほどき、また巻きつけている）'], ['npc', 'normal', '旅の人。夕方、父さんの舟が漁から帰ってくるの。舟をつなぐ綱を、ぼくが結ぶって約束した。'], ['npc', 'normal', 'もやい結び。……でも、何回やっても、ゆるむの。'], ['npc', 'normal', 'それに、大人がみんな、手を出してくるの。ひとりで、結びたいのに。']];
      },
      khamis(S) {
        const f = S.f;
        if (S.back && f.om_done) return [['npc', 'normal', '見てるだけってのは、結ぶより、手がむずむずするな。……でも、あの子の結び目だった。']];
        if (S.back) return [['npc', 'normal', '……やっぱり、わしが結んでやったほうが早かったか。']];
        if (f.om_done) return [['npc', 'normal', '……手を出すな、か。わかった。わしは、ここで、腕を組んで見てる。']];
        f.om_kha = true;
        return [['npc', 'normal', 'サリムのおじだ。あの子の結び目は、まだ甘い。わしが結んでやれば、一瞬だ。'], ['npc', 'normal', '……わしの息子のときも、そうした。いつも、わしが結んでやった。'], ['npc', 'normal', 'いまじゃ、あいつは街で暮らして、綱ひとつ結べん。……わしのせいかもしれんな。']];
      },
      knot(S) {
        const f = S.f;
        if (S.back && f.om_done) return [['me', '', '（夕日の桟橋。父さんの舟の綱に、少しいびつな、でも固いもやい結び）']];
        if (S.back) return [['me', '', '（桟橋の柱に、ゆるんだ結び目。綱のはしが、波にゆれている）']];
        if (!(f.om_sal && f.om_kha)) return [['me', '', '（桟橋の柱に、何度も結んではほどいた跡。綱の毛羽が、白く立っている）']];
        f.om_done = true;
        return [['me', '', '（男の子が、また柱に綱を巻きはじめた。おじさんが、うしろから一歩、近づいてくる）'], ['me', '', '（……おじさんに、首をふってみせる。手を出さないで、と）'], ['me', '', '（おじさんは、腕を組んで、足を止めた。男の子は、気づかずに、ひとりで綱を引きしめる）'], ['me', '', '（いびつな輪。でも、引っぱっても、ゆるまない）'], ['insight', '', '手を出さずに見ていることも、手伝いのひとつだった。']];
      },
      om_walk(S) {
        if (S.back) return [['me', '', '（夕方の入り江の道。帰ってくる舟の影が、砂の上を、ゆっくり横切っていく）']];
        return [['me', '', '（入り江の砂の道。……ここから、沖へ出る舟がよく見える。父さんの舟も、この道から見送るのだろう）']];
      },
      rashid(S) {
        const f = S.f;
        if (f.om_done) return [['npc', 'normal', 'ただいま。……綱、だれが結んだ？ ……そうか。いい結び目だ。'], ['me', '', '（父さんが、結び目に手を伸ばしかけて、そっと引っこめた）'], ['npc', 'normal', '……ほどくのが、もったいないな。今夜は、このまま、舟をつないでおこう。']];
        return [['npc', 'normal', 'ただいま。……綱、まだ結べてないか。まあ、いい。来年もある。']];
      }
    }
  });

// ---------------------------------------------------------------- 100 階段を上るたびに知り合いが増える（高い家の、てっぺんの人）
  C.push({
    id: 'yemena', shape: '階段を上るたびに知り合いが増える', name: 'イエメナ', sub: '泥の高い家の町', time: 'morning', screens: 5, far: 'mountains', timeBack: 'dusk', map: [15.4, 44.2],
    hill: '#8a5a3a', ground: ['#b89068', '#987048', '#c8a078'], tint: 'rgba(255,215,175,.06)', bscale: 1.0,
    props: [['rock2', 500, 100], ['stool2', 1500, 40], ['ship_rope', 2500, 50], ['rock', 4300, 70]],
    buildings: [['mideast_white', 800, 0.95], ['yemen_tower', 2700, 1.0], ['mideast_white', 3900, 0.9]],
    npcs: [
      { id: 'yusra', name: 'ユスラ', actor: 'flower_boy', x: 950, face: 1 },
      { id: 'floor2', name: '二階のファティマ', actor: 'hijab', x: 2100, face: -1 },
      { id: 'floor5', name: '五階のアリ', actor: 'veiled', x: 2450, face: -1 },
      { id: 'top', name: 'てっぺんのザハラばあさん', actor: 'herbgranny', x: 3100, face: -1 }
    ],
    places: [{ id: 'stairs', name: '暗いらせん階段', x: 2800, verb: '上る' }],
    weather: { clear: 7, wind: 3 },
    animals: [['crow', 1300], ['cat_white', 1900], ['donkey', 4000]],
    talk: {
      yusra(S) {
        const f = S.f;
        if (S.back && f.ye_done) return [['npc', 'normal', '凧、ザハラおばあちゃんが窓から投げてくれた！ ……それと、なつめやしも、ひと袋。'], ['npc', 'normal', '毎日、窓から見てたんだって。……あしたは、てっぺんの窓のほうに、凧をあげる。']];
        if (S.back) return [['npc', 'normal', '……凧、まだ、てっぺんに引っかかってる。']];
        if (f.ye_done) return [['npc', 'normal', 'てっぺんまで行ったの？ ……あのおうち、だれが住んでるか、ぜんぜん知らなかった。']];
        if (f.ye_yus) return [['npc', 'normal', 'あのたかーい家の、いちばん上の窓。……知らない家の階段、ひとりじゃ、こわくて上れない。']];
        f.ye_yus = true;
        return [['me', '', '（男の子が、空っぽの糸巻きを持って、高い泥の家を見上げている）'], ['npc', 'normal', '旅の人。ぼくの凧、あの高い家の、いちばん上の窓に引っかかっちゃった。'], ['npc', 'normal', 'あの家、七階まであるの。階ごとに、ちがう家族が住んでるんだって。'], ['npc', 'normal', '知らない人のおうちの階段、ひとりじゃ上れない。……いっしょに、行ってくれる？']];
      },
      floor2(S) {
        const f = S.f;
        if (S.back && f.ye_done) return [['npc', 'normal', 'てっぺんのザハラさん、窓から凧を投げたんですって？ ……十年、顔を見てなかったわ。今度、お茶を持っていく。']];
        if (S.back) return [['npc', 'normal', '凧は取れた？ ……てっぺんまでは、遠いでしょう。']];
        f.ye_f2 = true;
        return [['npc', 'normal', '二階のファティマよ。凧を取りに？ ……それなら、この揚げパンを持っていって。上は、遠いから。'], ['npc', 'normal', '……てっぺんの人？ そういえば、引っ越してきて十年、一度も会ったことがないわ。']];
      },
      floor5(S) {
        const f = S.f;
        if (S.back && f.ye_done) return [['npc', 'normal', 'お月さんは、おばあさんだったか。……毎晩の歌も、あの人か。こんど、ちゃんと名前を聞きに上るよ。']];
        if (S.back) return [['npc', 'normal', '……てっぺんの窓、夜になると、灯りがつくんだよな。']];
        f.ye_f5 = true;
        return [['npc', 'normal', '五階のアリだ。凧か。……ほら、この長い棒を使え。窓から手を伸ばしても届かんだろう。'], ['npc', 'normal', 'てっぺん？ ……夜、灯りはつく。でも、階段で会ったことは、ない。'], ['npc', 'normal', '……じつは、あの灯りに、勝手に「お月さん」って名前をつけてた。どんな人か、帰りに教えてくれ。']];
      },
      stairs(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（らせん階段を下りる。どの階の扉も、少しだけ開いている。……行きは、みんな閉まっていたのに）']];
        f.ye_climb = true;
        return [['me', '', '（暗いらせん階段。一段ずつ、壁に手をつきながら上る）'], ['me', '', '（二階、三階、……五階。扉の前を通るたび、だれかが顔を出して、何か持たせてくれる）'], ['me', '', '（七階。息が切れる。……てっぺんの扉だけ、色あせた手形の飾りがついている）']];
      },
      top(S) {
        const f = S.f;
        if (S.back && f.ye_done) return [['npc', 'normal', '下の人たちが、ひとりずつ、あいさつに来たよ。……十年分の、あいさつだね。']];
        if (S.back) return [['npc', 'normal', '……下りるのは、もう、ひざがゆるしてくれないのさ。']];
        if (f.ye_done) return [['npc', 'normal', '凧は、窓から投げてやる。……階段は、あんたたちが上ってくればいい。']];
        if (!(f.ye_climb && f.ye_f2 && f.ye_f5)) return [['me', '', '（てっぺんの窓から、だれかが、こちらを見下ろしている）']];
        f.ye_done = true;
        return [['me', '', '（てっぺんの扉が開く。ひざに毛布をかけたおばあさんが、凧を抱いている）'], ['npc', 'normal', '……凧の持ち主の、使いかい。毎日、窓から見てたよ。あの子が、凧をあげるのを。'], ['npc', 'normal', 'ひざが悪くて、十年、下りてないのさ。……下の階の人の顔も、知らない。'], ['me', '', '二階の人が揚げパンを、五階の人が長い棒を。……みんな、てっぺんに、だれがいるのか知らなかったそうです。'], ['npc', 'normal', '……そうかい。じゃあ、こんどは、あいさつに来るように、言っておくれ。階段は、上るほうが楽だろう？'], ['insight', '', '高い家の階段を一段上るたびに、知らなかった隣人が、ひとりずつ増えていった。']];
      }
    }
  });

// ---------------------------------------------------------------- 101 前の国で覚えたことを、次の国で使う（旅は、手に残る）
  C.push({
    id: 'estonia', shape: '前の国で覚えたことを、次の国で使う', name: 'エストニナ', sub: '湖のほとりの村', time: 'morning', screens: 5, far: 'lake_reeds_morning', timeBack: 'dusk', map: [58.4, 26.7],
    hill: '#4a6a4a', ground: ['#7a8a5a', '#5a6a40', '#8a9a6a'], tint: 'rgba(220,240,230,.05)', bscale: 1.0,
    props: [['pine', 400, 300], ['reeds', 1300, 90], ['tree_swing', 2300, 340], ['reeds2', 3300, 90], ['pine', 4300, 300]],
    buildings: [['nordic_red', 800, 0.85], ['lumber_hut', 3800, 0.85]],
    npcs: [
      { id: 'liis', name: 'リース', actor: 'ukr_girl', x: 1000, face: 1 },
      { id: 'peeter', name: '弟のペーテル', actor: 'boy_frog', x: 2650, face: -1 },
      { id: 'mart', name: '漁師のマルトじいさん', actor: 'old_fisher', x: 3500, face: -1 }
    ],
    places: [{ id: 'swing', name: '大木のぶらんこ', x: 2300, verb: '結ぶ' }, { id: 'es_walk', name: '湖ぞいの小道', x: 1650, verb: '歩く' }],
    weather: { clear: 5, drizzle: 3, fog: 2 },
    animals: [['duck', 1500], ['duck', 1580], ['crow', 2800]],
    talk: {
      liis(S) {
        const f = S.f;
        if (S.back && f.es_done) return [['npc', 'normal', 'ぶらんこ、ずっとこいでも、ほどけない！ ……旅の人の結び方、村じゅうに教えたよ。']];
        if (S.back) return [['npc', 'normal', '……ぶらんこ、またほどけちゃった。']];
        if (f.es_done) return [['npc', 'normal', 'その結び方、どこで覚えたの？ ……遠くの国の、舟の子に？ すごい、旅の結び目だ！']];
        if (f.es_liis) return [['npc', 'normal', '大木のぶらんこ。……結んでも結んでも、こいでるうちに、ずるずるほどけるの。']];
        f.es_liis = true;
        return [['me', '', '（女の子が、ほどけたぶらんこの綱を、大木の下で引きずっている）'], ['npc', 'normal', '旅の人。湖のぶらんこ、きょうの夏至の祭りで、村の子がみんな乗るの。'], ['npc', 'normal', 'でも、綱を枝に結んでも、こいでるうちに、ほどけちゃう。父さんたちは、祭りの支度で手がいっぱい。'], ['npc', 'normal', '弟のペーテル、去年、ほどけたぶらんこから落ちて、腕を折ったの。……それから、ぶらんこを見ようともしない。'], ['npc', 'normal', '夏至のぶらんこは、いちばん高くこいだ子の願いがかなうの。……今年こそ、弟を乗せてあげたい。']];
      },
      es_walk(S) {
        if (S.back) return [['me', '', '（夕方の湖ぞいの小道。白夜の空が、いつまでも明るい）']];
        return [['me', '', '（湖ぞいの小道。葦のあいだに、小舟が何そうもつながれている。……どの舟の綱も、同じ形の結び目だ）']];
      },
      swing(S) {
        const f = S.f;
        if (S.back && f.es_done) return [['me', '', '（ぶらんこの綱に、いびつだけれど、固い結び目。子どもたちの笑い声が、湖まで届く）']];
        if (S.back) return [['me', '', '（枝から、ほどけた綱がたれさがっている）']];
        if (f.es_done) return [['me', '', '（結び目は、引っぱっても、びくともしない）']];
        if (f.om_done) {
          f.es_done = true;
          return [['me', '', '（綱を手に取る。……手が、勝手に動く。輪をつくって、くぐらせて、引きしめる）'], ['me', '', '（オマーナの桟橋で、サリムが、ひとりで結んでいた結び方だ）'], ['me', '', '（いびつな輪。でも、引っぱっても、ゆるまない）'], ['insight', '', '前の国で見て覚えたことが、手に残って、次の国で役に立った。旅は、手にも積もる。']];
        }
        if (f.es_mart) {
          f.es_done = true;
          return [['me', '', '（マルトじいさんに教わったとおり、輪をつくって、くぐらせて、引きしめる）'], ['me', '', '（いびつな輪。でも、引っぱっても、ゆるまない）'], ['insight', '', 'この村で教わった結び方は、この先の旅でも、手に残っていくだろう。']];
        }
        return [['me', '', '（大木の枝に、ほどけた綱の跡。結び目の形を知らないと、なおせそうにない）']];
      },
      peeter(S) {
        const f = S.f;
        if (S.back && f.es_done) return [['npc', 'normal', 'いちばん高くまで、こいだ！ ……願いごと？ ないしょ。でも、もう、こわくない。']];
        if (S.back) return [['npc', 'normal', '……ぶらんこなんか、乗らない。']];
        if (f.es_done) return [['npc', 'normal', '……その結び目、ぼくが引っぱっても、ほどけない？'], ['me', '', '（男の子が、綱に体重をかける。……びくともしない）'], ['npc', 'normal', '……乗る。姉ちゃん、うしろから押して！']];
        return [['me', '', '（男の子が、大木から離れたところで、片腕をさすっている）'], ['npc', 'normal', 'ぼく、ぶらんこは乗らない。……また、ほどけたら、いやだもん。']];
      },
      mart(S) {
        const f = S.f;
        if (S.back && f.es_done) return [['npc', 'normal', 'ぶらんこの結び目、見たよ。……舟の結び方だな。湖でも、海でも、結び目は同じだ。']];
        if (S.back) return [['npc', 'normal', '……白夜は、日が沈んでも、なかなか暗くならん。']];
        if (f.es_done) return [['npc', 'normal', 'その結び目なら、嵐の夜でも、舟は流されん。……どこで覚えた？']];
        f.es_mart = true;
        return [['me', '', '（おじいさんが、小舟の綱を、慣れた手つきで杭に結んでいる）'], ['npc', 'normal', 'ぶらんこがほどける？ ……舟の結び方を使えばいい。輪をつくって、くぐらせて、引きしめる。'], ['npc', 'normal', '湖の舟は、みんなこれだ。……ほれ、手で覚えな。頭で覚えると、忘れる。']];
      }
    }
  });

// ---------------------------------------------------------------- 102 道案内がみんなちがう（教えた人の好きな景色が見える）
  C.push({
    id: 'jamaica', shape: '道案内がみんなちがう', name: 'ジャマイカナ', sub: '青い山のふもと', time: 'morning', screens: 5, far: 'rainforest_noon', timeBack: 'dusk', map: [18.1, -76.8],
    hill: '#2a5a4a', ground: ['#7a8a50', '#5a6a38', '#8a9a60'], tint: 'rgba(220,250,230,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['tea_tree', 1500, 120], ['bush_berry', 2300, 80], ['tree_green', 3200, 290], ['waterfall', 4000, 380], ['palm', 4500, 300]],
    buildings: [['br_townhouse', 800, 0.9], ['sea_shop', 1900, 0.85], ['thatched_farm', 2700, 0.85]],
    npcs: [
      { id: 'desmond', name: 'デズモンド', actor: 'islandboy', x: 950, face: 1 },
      { id: 'pearl', name: '果物売りのパール', actor: 'fruitseller', x: 1650, face: -1 },
      { id: 'winston2', name: '太鼓のウィンストン', actor: 'drummer', x: 2250, face: -1 },
      { id: 'ras', name: 'コーヒー摘みのラス', actor: 'cowboy', x: 2850, face: -1 },
      { id: 'marcia', name: '姉さんのマーシャ', actor: 'festival', x: 3800, face: -1 }
    ],
    places: [{ id: 'falls', name: '滝へ下る道', x: 3400, verb: '歩く' }],
    weather: { clear: 5, drizzle: 3, squall: 1 },
    animals: [['hen', 1300], ['dog_brown', 2600], ['crow', 4100]],
    talk: {
      desmond(S) {
        const f = S.f;
        if (S.back && f.jm_done) return [['npc', 'normal', '姉ちゃん、花かんむりをかぶって歌った！ ……ハチドリの木の道で来たって言ったら、笑ってた。']];
        if (S.back) return [['npc', 'normal', '……姉ちゃんの歌、もう終わったかな。']];
        if (f.jm_done) return [['npc', 'normal', 'ハチドリの木の道？ ……姉ちゃんの道だ！ 走っていく！']];
        if (f.jm_des) return [['npc', 'normal', '花かんむり、しおれちゃう前に、届けたいの。……滝までの道、ぼく、まだ知らないの。']];
        f.jm_des = true;
        return [['me', '', '（男の子が、花かんむりを両手で持って、山のほうを見上げている）'], ['npc', 'normal', '旅の人。姉ちゃんが、お昼に滝の祭りで歌うの。この花かんむり、姉ちゃんが忘れていったの。'], ['npc', 'normal', '滝への道を聞いたら、みんな、ちがう道を教えるの。……どれが本当なの？'], ['npc', 'normal', '旅の人、たしかめてきて。……ぼく、あとから、いちばんいい道で行く。']];
      },
      pearl(S) {
        const f = S.f;
        if (S.back && f.jm_done) return [['npc', 'normal', 'マンゴー林の道、通らなかったのかい。……まあ、ハチドリの道も、悪くないさ。']];
        if (S.back) return [['npc', 'normal', '夕方のマンゴーは、甘いよ。ひとつ、どうだい。']];
        f.jm_p = true;
        return [['npc', 'normal', '滝へ？ マンゴー林をぬけて行きな。いちばん、いいにおいがする道さ。'], ['npc', 'normal', '……ちょっと遠回りだけどね。わたしは、あの道でしか行かないよ。']];
      },
      winston2(S) {
        const f = S.f;
        if (S.back && f.jm_done) return [['npc', 'normal', '石段の道は、帰りに通りな。……太鼓の音が、山にはねかえって、二度聞こえるから。']];
        if (S.back) return [['npc', 'normal', 'お昼の祭り、太鼓は、いつもどおりたたいたよ。']];
        f.jm_w = true;
        return [['npc', 'normal', '滝？ 古い石段をまっすぐ下りな。いちばん早い。……ひざには、こたえるがね。'], ['npc', 'normal', 'わしは、あそこで太鼓の練習をするんだ。音が、谷にきれいにひびく。']];
      },
      ras(S) {
        const f = S.f;
        if (S.back && f.jm_done) return [['npc', 'normal', 'ハチドリの木の道？ ……あれは、マーシャが小さいころ、いつも通ってた道だ。']];
        if (S.back) return [['npc', 'normal', '……摘んだ豆、乾かさなきゃな。']];
        f.jm_r = true;
        return [['npc', 'normal', '滝なら、コーヒー畑の中の小道さ。日かげで、すずしい。'], ['npc', 'normal', '……マーシャは、小さいころ、ハチドリの木の道ばっかり通ってたけどな。花がいっぱいの。'], ['npc', 'normal', 'あの赤い花の木は、あの子が生まれた年に、わしが植えたんだ。……あの子は、知らんがね。']];
      },
      falls(S) {
        const f = S.f;
        if (S.back && f.jm_done) return [['me', '', '（夕方の滝の道。ハチドリが一羽、花から花へ、行ったり来たりしている）']];
        if (S.back) return [['me', '', '（滝の音が、だんだん遠くなる）']];
        if (!(f.jm_p && f.jm_w && f.jm_r)) return [['me', '', '（滝の音が聞こえる。……どの道で下りればいいのだろう）']];
        f.jm_walk = true;
        return [['me', '', '（マンゴーのにおいの道、石段の道、コーヒー畑の小道。……どれも、同じ滝に出る）'], ['me', '', '（教わった道を歩くと、教えてくれた人の好きなものが、ひとつずつ見えた）'], ['me', '', '（四つ目の道。赤い花の木に、ハチドリが群れている。……ラスさんの言っていた、マーシャの道だ）']];
      },
      marcia(S) {
        const f = S.f;
        if (S.back && f.jm_done) return [['npc', 'normal', '花かんむり、デズが、ハチドリの道で持ってきてくれた。……わたしの道、覚えててくれたんだ。']];
        if (S.back) return [['npc', 'normal', '歌は終わったけど、花かんむりは、なかったな。']];
        if (f.jm_done) return [['npc', 'normal', 'デズに伝えて。……ハチドリの道で来てね、って。']];
        if (!f.jm_walk) return [['me', '', '（滝の前で、女の人が、発声練習をしている）'], ['npc', 'normal', 'ら、ら、ら。……あ、ごめんなさい。お昼の本番前なの。']];
        f.jm_done = true;
        return [['me', '', '（滝の前で、女の人が、発声練習をしている）'], ['me', '', 'デズモンドくんが、花かんむりを届けに来ます。……どの道で来るのがいいでしょう。'], ['npc', 'normal', '……ハチドリの木の道。小さいころ、毎日あの道で来たの。花の名前を、ひとつずつ覚えながら。'], ['npc', 'normal', 'みんなが、ちがう道を教えたでしょう？ ……この村じゃ、道を聞くと、その人の好きな景色を教わるのよ。'], ['insight', '', '道を聞くと、教えてくれた人の好きな景色が、ひとつずつ見えた。']];
      }
    }
  });

// ---------------------------------------------------------------- 103 毎日ひとつずつの積み重ね（石は、ある日、壁になる）
  C.push({
    id: 'azerba', shape: '毎日ひとつずつの積み重ね', name: 'アゼルバイナ', sub: '風の丘の村', time: 'noon', screens: 5, far: 'highland', timeBack: 'dusk', map: [40.4, 49.9],
    hill: '#7a6a4a', ground: ['#b0a070', '#908050', '#c0b080'], tint: 'rgba(255,230,190,.05)', bscale: 1.0,
    props: [['rock2', 500, 100], ['rock', 1500, 60], ['stone_wall_low', 2950, 90], ['rock_moss', 3300, 110], ['tree_dead', 4300, 280]],
    buildings: [['house_small', 800, 0.85], ['stone_bridge', 1900, 0.85], ['house_large', 3900, 0.85]],
    npcs: [
      { id: 'elchin', name: 'エルチン', actor: 'boy_cap', x: 950, face: 1 },
      { id: 'leyla', name: '羊飼いのレイラ', actor: 'scarfwoman', x: 2100, face: -1 },
      { id: 'tofig', name: '石運びのトフィグじいさん', actor: 'na_elder', x: 3500, face: -1 }
    ],
    places: [{ id: 'wall', name: '丘の上の低い石垣', x: 2950, verb: '見る' }, { id: 'az_walk', name: '石を運ぶ坂道', x: 1500, verb: '登る' }],
    weather: { wind: 6, clear: 3 },
    animals: [['sheep', 1300], ['sheep', 1380], ['crow', 4100]],
    talk: {
      elchin(S) {
        const f = S.f;
        if (S.back && f.az_done) return [['npc', 'normal', '最後の石、ぼくとトフィグじいさんで、ふたりで運んだ。……重かった。でも、笑っちゃうくらい、うれしかった。']];
        if (S.back) return [['npc', 'normal', '……風がつよい。丘の上で、あのじいさん、まだ石を運んでる。']];
        if (f.az_done) return [['npc', 'normal', '……あの石垣、ぼくらのためだったの？ ……笑ってたの、ぼくだよ。いちばん、笑ってた。']];
        if (f.az_el) return [['npc', 'normal', '毎日、石を一個だけ。二十年だって。……なにを作ってるのか、だれも知らないの。']];
        f.az_el = true;
        return [['me', '', '（男の子が、風に帽子を押さえながら、丘の上をにらんでいる）'], ['npc', 'normal', '旅の人。あの丘の上のじいさん、毎日、石をひとつだけ、かついで登るんだ。二十年も。'], ['npc', 'normal', 'ぼくら、「石じいさん」ってからかってるの。……なにを作ってるのか、聞いても答えないし。'], ['npc', 'normal', 'でもね、きょうは、いつもより長く、丘の上にいるの。……なにか、あったのかな。']];
      },
      az_walk(S) {
        if (S.back) return [['me', '', '（坂を下りる。手ぶらの足は、こんなに軽い）']];
        return [['me', '', '（丘への坂道。……石をひとつ抱えて登ったら、この坂は、どんなに長いだろう）'], ['me', '', '（道のまん中だけ、土がかたく踏み固められている。二十年ぶんの、一本道だ）']];
      },
      leyla(S) {
        const f = S.f;
        if (S.back && f.az_done) return [['npc', 'normal', '丘の上で、子どもたちの声がする。……風の中で、あんなに笑えるなんてね。']];
        if (S.back) return [['npc', 'normal', '夕方は、丘の風が、いちばん強い。羊も、丘には上がらない。']];
        return [['npc', 'normal', '羊飼いのレイラ。……あの丘はね、風が強すぎて、子どもが遊べないの。凧も、すぐ飛ばされる。'], ['npc', 'normal', 'わたしの息子も、小さいころ、丘で遊びたがった。……でも、風で転んで、それきり。'], ['npc', 'normal', 'トフィグじいさんは、それを見てた。……次の日から、石を運びはじめたのよ。'], ['npc', 'normal', '息子は、いまは町で暮らしてる。……孫が遊びに来たら、あの丘で凧をあげさせたいって、ずっと思ってたの。']];
      },
      wall(S) {
        const f = S.f;
        if (S.back && f.az_done) return [['me', '', '（石垣のかげで、子どもたちが凧をあげている。凧糸だけが、風の中へ伸びていく）']];
        if (S.back) return [['me', '', '（夕日の石垣。風が、石のすき間を、ひゅうひゅう鳴らしている）']];
        f.az_wall = true;
        return [['me', '', '（丘の上を、ぐるりと囲む、低い石垣。……あと一か所だけ、石がひとつぶん、すき間がある）'], ['me', '', '（石垣の内側に入ると、ふっと風がやんだ。……ここだけ、草が、まっすぐ立っている）']];
      },
      tofig(S) {
        const f = S.f;
        if (S.back && f.az_done) return [['npc', 'normal', '二十年かけて、ちょうど、子どもひとりぶんの重さを運んだ気がするよ。']];
        if (S.back) return [['npc', 'normal', '……最後のひとつは、どうも、持ち上がらん。腰が、もう言うことをきかん。']];
        if (f.az_done) return [['npc', 'normal', '最後の石は、エルチンと運ぶ。……からかわれた分、たっぷり重いのを選んでやる。']];
        if (!f.az_wall) return [['me', '', '（おじいさんが、大きな石の横に座りこんで、腰をさすっている）'], ['npc', 'normal', '……旅の人か。丘の上を、見てきたかね。']];
        f.az_done = true;
        return [['me', '', '（おじいさんが、大きな石の横に座りこんで、腰をさすっている）'], ['me', '', '石垣の中は、風がやんでいました。……あと、ひとつぶん、すき間がありました。'], ['npc', 'normal', '……あれが、最後のひとつだ。だが、きょうは、どうしても持ち上がらん。'], ['npc', 'normal', 'エルチンを呼んできてくれ。……あいつらの遊び場だ。最後の石くらい、運ばせてやる。'], ['insight', '', '毎日ひとつずつ運ばれた石は、ある日、子どもの遊び場を守る壁になっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 104 においと音でかいた地図（歩く足でしか読めない）
  C.push({
    id: 'lietuva', pace: 'pass', shape: 'においと音でかいた地図', name: 'リトアニナ', sub: '琥珀の浜の町', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [55.7, 21.1],
    hill: '#5a6a5a', ground: ['#d0c8a8', '#b0a888', '#e0d8b8'], tint: 'rgba(230,240,250,.05)', bscale: 1.0,
    props: [['pine', 400, 300], ['signboard', 1300, 100], ['pine', 2400, 300], ['reeds', 3300, 90], ['sand_dune', 3850, 170]],
    buildings: [['uk_terrace', 800, 0.9], ['bakery', 1500, 0.9], ['gr_chapel', 2600, 0.85]],
    npcs: [
      { id: 'ugne', name: 'ウグネ', actor: 'aodai', x: 950, face: 1 },
      { id: 'jonas', name: 'パン屋のヨナス', actor: 'baker_girl', x: 1900, face: -1 },
      { id: 'bellman', name: '鐘つきのアンタナス', actor: 'sweeper', x: 3000, face: -1 }
    ],
    places: [{ id: 'dune', name: '砂丘のてっぺん', x: 3800, verb: '登る' }],
    weather: { clear: 4, wind: 4, fog: 2 },
    animals: [['crow', 1200], ['cat_black', 2200], ['dog_spot', 3500]],
    talk: {
      ugne(S) {
        const f = S.f;
        if (S.back && f.lt_done) return [['npc', 'normal', 'びんの中の琥珀、ひとつは、わたしの。……「あなたの秘密の場所にもしてね」って、手紙が入ってた。']];
        if (S.back) return [['npc', 'normal', '……地図の場所、やっぱり見つからなかった。']];
        if (f.lt_done) return [['npc', 'normal', '砂丘のてっぺん？ ……あそこ、のぼったことなかった。走っていく！']];
        if (f.lt_ug) return [['npc', 'normal', '地図に、絵がひとつもないの。「におい」と「音」しか、書いてないの。']];
        f.lt_ug = true;
        return [['me', '', '（女の子が、一枚の紙を、くしゃくしゃになるほど見つめている）'], ['npc', 'normal', '旅の人。引っ越した友だちのルタが、手紙をくれたの。「わたしの秘密の場所を、あなたにあげる」って。'], ['npc', 'normal', 'でも、地図が、へんなの。「焼きたてのにおいの角を右」「鐘がふたつ聞こえるところで、まっすぐ」……'], ['npc', 'normal', 'あしたから、その場所の近くに、新しい家がたつんだって。……きょうしか、行けないの。']];
      },
      jonas(S) {
        const f = S.f;
        if (S.back && f.lt_done) return [['npc', 'normal', 'ルタの秘密の場所、見つかったのか。……あの子、毎朝、焼きたての角で、鼻をくんくんさせてたっけ。']];
        if (S.back) return [['npc', 'normal', '夕方のパンは、においが、町じゅうに広がらない。……朝のパンの勝ちだな。']];
        f.lt_jo = true;
        return [['npc', 'normal', '焼きたてのにおいの角？ ……ここだよ。朝の七時、この角だけ、においがぐるっと回るんだ。'], ['npc', 'normal', 'ルタは、毎朝、ここで立ち止まって、においをかいでから、右へ走っていった。……どこへ行くのか、聞いたことはないけどね。'], ['npc', 'normal', 'あの子が引っ越してから、七時のパンが、ひとつ余るんだ。……くせで、焼いちまう。']];
      },
      bellman(S) {
        const f = S.f;
        if (S.back && f.lt_done) return [['npc', 'normal', '夕方の鐘を鳴らしたよ。……今夜は、教会の鐘と、ぴったり重なった。']];
        if (S.back) return [['npc', 'normal', '……夕方の鐘の時間だ。']];
        f.lt_be = true;
        return [['npc', 'normal', '鐘がふたつ聞こえるところ？ ……八時に、わしの鐘と、むこうの漁港の鐘が、少しずれて鳴る。'], ['npc', 'normal', 'ふたつとも聞こえるのは、この道を、砂丘のほうへ歩いたところだけだ。……耳で探してごらん。'], ['npc', 'normal', 'ずれを直そうとしたら、あの子に止められた。「ずれてるのが、好き」ってな。……だから、直さずにおいた。']];
      },
      dune(S) {
        const f = S.f;
        if (S.back && f.lt_done) return [['me', '', '（夕日の砂丘のてっぺん。ふたり分の足あとが、まだ残っている）']];
        if (S.back) return [['me', '', '（砂丘のてっぺん。海と町の両方が、夕日に染まっている）']];
        if (!(f.lt_jo && f.lt_be)) return [['me', '', '（砂丘が見える。……でも、地図のどこにあたるのか、まだわからない）']];
        f.lt_done = true;
        return [['me', '', '（焼きたての角を右。ふたつの鐘が聞こえる道を、まっすぐ。……足がしずむ砂丘を、てっぺんまで）'], ['me', '', '（てっぺんで、ふり返る。ウグネの家と、ルタのいた家が、ならんで見えた）'], ['me', '', '（砂の中に、小さなびんが埋めてある。中に、琥珀がふたつと、たたんだ手紙）'], ['insight', '', 'においと音でかいた地図は、歩く足でしか、読めなかった。']];
      }
    }
  });

// ---------------------------------------------------------------- 105 自分の木だけ見つからない（いちばん遠くの木は、いちばん先に水を飲む）
  C.push({
    id: 'pakista', shape: '自分の木だけ見つからない', name: 'パキスタナ', sub: 'アンズの谷の村', time: 'morning', screens: 5, far: 'snow_peaks_noon', farBack: 'twilight', timeBack: 'dusk', map: [36.3, 74.6],
    hill: '#6a6250', ground: ['#b8a888', '#988868', '#c8b898'], tint: 'rgba(250,240,220,.05)', bscale: 1.0,
    props: [['tree_green', 400, 260], ['tree_green', 1350, 250], ['stone_wall_low', 2100, 80], ['rock2', 3000, 100], ['river_steps', 3500, 70], ['tree_old_roots', 4050, 300]],
    buildings: [['pk_mountain', 700, 0.9], ['pk_mountain', 1800, 0.85], ['sheep_pen', 2600, 0.8]],
    npcs: [
      { id: 'zainab', name: 'ザイナブ', actor: 'braidgirl', x: 950, face: 1 },
      { id: 'fatimapk', name: 'アンズ干しのファティマ', actor: 'levant_woman', x: 1950, face: -1 },
      { id: 'karimpk', name: '水路番のカリムじいさん', actor: 'turban', x: 2950, face: -1 }
    ],
    places: [{ id: 'head', name: '水路のはじまり', x: 4000, verb: '見る' }],
    weather: { clear: 7, wind: 3 },
    animals: [['sheep', 2500], ['yak', 3300], ['crow', 1500]],
    talk: {
      zainab(S) {
        const f = S.f;
        if (S.back && f.pk_done) return [['npc', 'joy', 'わたしの木、見てきた。村でいちばん高いところで、いちばん先に、水を飲んでた。'], ['npc', 'joy', '弟に言ってやったの。「あんたの木の水は、わたしの木の前を通ってきたんだよ」って。']];
        if (S.back) return [['npc', 'normal', '……わたしの木、やっぱり、ないのかな。']];
        if (f.pk_done) return [['npc', 'joy', 'わたしの木が、水路のはじまりに？ ……見に行ってくる！']];
        if (f.pk_za) return [['npc', 'normal', '果樹園の木は、ぜんぶ数えたの。三回も。']];
        f.pk_za = true;
        return [['me', '', '（女の子が、果樹園の木を、ひとつずつ指さして数えている）'], ['npc', 'normal', 'この村では、子どもが生まれると、アンズの木を一本植えるの。名前を彫った板をつけて。'], ['npc', 'normal', '弟のも、いとこのも、ある。……わたしの木だけ、どこにもないの。'], ['npc', 'normal', 'きょう、弟の木に、はじめて花が咲いたの。みんなでお祝い。……わたし、笑えなかった。']];
      },
      fatimapk(S) {
        const f = S.f;
        if (S.back && f.pk_done) return [['npc', 'normal', 'ザイナブの木が、水路のはじまりに？ ……あの年、枯れなかった木が、一本だけあったのね。'], ['npc', 'normal', 'あした、娘をつれて、見に行ってみる。……あの木のとなりに、娘の木を植えなおそうかね。']];
        if (S.back) return [['npc', 'normal', '干したアンズ、ひとつどうぞ。……帰りの道は、長いからね。']];
        if (f.pk_done) return [['npc', 'normal', 'ザイナブが走っていったよ。……あんなに急ぐあの子、はじめて見た。']];
        if (f.pk_fa) return [['npc', 'normal', '日照りの年のことは、水路番のじいさんが、いちばんよく知ってるよ。']];
        f.pk_fa = true;
        return [['npc', 'normal', 'アンズを干してるの。この村の木は、ぜんぶ、毎年この目で見てきたからね。'], ['npc', 'normal', 'ザイナブの木？ ……果樹園では見たことがないね。あの子の生まれた年は、ひどい日照りでね。'], ['npc', 'normal', '水が果樹園までとどかなくて、植えた苗が、みんな枯れた。……わたしの娘の木も、あの年に。'], ['npc', 'normal', 'だから、あの年のことは、村のだれも話したがらないの。']];
      },
      karimpk(S) {
        const f = S.f;
        if (S.back && f.pk_done) return [['npc', 'normal', '落ち葉、どけてくれたか。……今朝より、水の音が大きい。'], ['npc', 'normal', 'そうか、あの木か。……わしが上れたころ、毎年、あの木の根元だけ、ぬれていたっけ。'], ['npc', 'normal', '決めた。あしたから、ザイナブに水路番を教える。……あの木まで上れる足が、もう一本いるからな。']];
        if (S.back) return [['npc', 'normal', '日が落ちると、谷には、水の音だけが残る。']];
        if (f.pk_done) return [['npc', 'normal', '水の音が変わった。……はじまりの落ち葉、どけてくれたんだな。']];
        if (f.pk_ka) return [['npc', 'normal', '水路のはじまりは、この道を、東へ上ったところだ。落ち葉を、たのんだぞ。']];
        f.pk_ka = true;
        return [['npc', 'normal', 'わしは水路番だ。氷河の水を、この細い水路で、村まで引いてくる。'], ['npc', 'normal', 'ザイナブの生まれた年？ ……あの子のじいさんが、苗を一本だけかかえて、水路を上っていったよ。'], ['npc', 'normal', 'どこに植えたかは、知らん。わしは膝が悪くて、もう、はじまりまで上れんのだ。'], ['npc', 'normal', '上るなら、たのむ。はじまりの落ち葉をどけてくれ。……つまると、春の水が村に来ない。']];
      },
      head(S) {
        const f = S.f;
        if (S.back && f.pk_done) return [['me', '', '（夕方の水路。アンズの木の根元が、まだ、しっとりぬれている）']];
        if (S.back) return [['me', '', '（水路のはじまり。氷河の水が、冷たい音をたてている）']];
        if (f.pk_done) return [['me', '', '（ザイナブの木。つぼみがひとつ、ふくらんでいる）']];
        if (!(f.pk_za && f.pk_ka)) return [['me', '', '（岩のあいだから、細い水路が始まっている。そばに、一本の古いアンズの木）']];
        f.pk_done = true;
        return [['me', '', '（たまった落ち葉をどけると、水がいきおいよく流れはじめた）'], ['me', '', '（そばのアンズの木。幹に、小さな板。「ザイナブ」と彫ってある）'], ['me', '', '（水路のいちばん上。村のどの木よりも先に、この木が水を飲む）'], ['insight', '', 'いちばん遠くに植えた木は、いちばん先に水を飲む木だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 106 絵のない家の絵かき（町じゅうの絵のすみに、その子がいた）
  C.push({
    id: 'colombina', pace: 'dense', shape: '絵のない家の絵かき', name: 'コロンビナ', sub: '腰壁の絵の町', time: 'morning', screens: 5, far: 'valley', farBack: 'twilight', timeBack: 'dusk', map: [6.2, -75.2],
    hill: '#4a6a48', ground: ['#c0a890', '#a08870', '#d0b8a0'], tint: 'rgba(255,240,230,.05)', bscale: 1.0,
    props: [['palm', 350, 300], ['wall_flowers', 1350, 110], ['wall_painting', 1720, 56, null, 4], ['bush_berry', 2400, 80], ['wall_painting', 2850, 56, null, 4], ['palm', 4300, 300], ['easel', 1150, 130, (f, back) => back && f.co_done]],
    buildings: [['white_plinth_house', 720, 0.62], ['it_townhouse', 1650, 0.9], ['mx_house', 2800, 0.9], ['it_townhouse', 3700, 0.85]],
    npcs: [
      { id: 'valen', name: 'ヴァレンティナ', actor: 'schoolgirl', x: 900, face: 1 },
      { id: 'andres', name: 'ペンキ屋のアンドレス', actor: 'painter', x: 1250, face: -1 },
      { id: 'gilberto', name: 'パン屋のヒルベルト', actor: 'chef', x: 1950, face: -1 },
      { id: 'carmenco', name: 'カルメンばあちゃん', actor: 'granny_apron', x: 2700, face: 1 }
    ],
    places: [{ id: 'panel', name: '腰壁の絵', x: 2950, verb: '見る' }],
    weather: { clear: 7, wind: 2 },
    animals: [['dog_brown', 1500], ['rooster', 2300], ['donkey', 3600]],
    talk: {
      valen(S) {
        const f = S.f;
        if (S.back && f.co_done) return [['npc', 'normal', '数えてきた。十二枚。町じゅうの腰壁に、わたしがいたよ。パン屋さんでは、つまみ食いしてた。'], ['npc', 'normal', '宿題、決めた。うちの腰壁には、この町を、ぜんぶ描くの。']];
        if (S.back) return [['npc', 'normal', '……白いまま、宿題を出すしかないかな。']];
        if (f.co_done) return [['npc', 'normal', 'わたしが、町じゅうの絵の中に？ ……数えてくる！']];
        if (f.co_va) return [['npc', 'normal', 'ほかの家の絵、見てきて。……うちに描けるもの、あるかもしれない。']];
        f.co_va = true;
        return [['me', '', '（一軒だけ、腰の高さの壁がまっ白だ。女の子が、その前にしゃがんでいる）'], ['npc', 'normal', 'この町の家は、腰壁に、その家の絵があるの。パン屋はパン、農家はコーヒーの実。'], ['npc', 'normal', 'うちだけ、まっ白。……あしたの宿題、「わたしの家の腰壁」を描くんだって。'], ['npc', 'normal', 'パパはペンキ屋なのに、「うちには描くものがない」って。……ほんとに、ないのかな。']];
      },
      andres(S) {
        const f = S.f;
        if (S.back && f.co_done && f.co_an) return [['npc', 'joy', 'あの子が町をぜんぶ描くなら、ペンキが足りないな。……分けてやらなきゃ。']];
        if (S.back && f.co_done) { f.co_an = true; return [['npc', 'normal', 'ヴァレンティナに、ばれたか。……描くものがないなんて、うそをついた。'], ['npc', 'normal', '自分の家に、自分の子を描くのは、てれくさくてな。……人の家になら、描けたんだ。']]; }
        if (S.back) return [['npc', 'normal', '娘の宿題か。……うちの壁には、描くものがないんだ。']];
        if (f.co_done) return [['npc', 'normal', 'すみっこを見たって顔だな。……ばれるのは、時間の問題か。']];
        if (f.co_an0) return [['npc', 'normal', 'すまんな、いまは手がはなせない。……すみっこは、筆の先でしか描けないんだ。']];
        f.co_an0 = true;
        return [['me', '', '（ペンキだらけの男の人が、よその家の腰壁に、細い筆で何かを描きこんでいる）'], ['npc', 'normal', 'ペンキ屋のアンドレスだ。……娘の宿題？ うちの壁には、描くものがないんだ。'], ['npc', 'normal', 'いまは、この家の絵の、すみっこを描きたしてるところでね。……のぞきこむのは、なしだぞ。']];
      },
      gilberto(S) {
        const f = S.f;
        if (S.back && f.co_done) return [['npc', 'normal', 'すみっこの女の子？ ……つまみ食いしてるのが、ヴァレンティナか！ 三年も気づかなかった。'], ['npc', 'normal', '息子に教えたら、笑ってたよ。「毎朝うちのパンを買いに来る子だ」ってな。']];
        if (S.back) return [['npc', 'normal', '夕方のパンは、もう売り切れだ。……あしたの朝、またおいで。']];
        if (f.co_done) return [['npc', 'normal', 'うちの絵のすみっこ？ ……あとで、眼鏡をかけて見てみるよ。']];
        if (f.co_gi) return [['npc', 'normal', 'ほかの家の絵も、ほとんど、アンドレスが描いたんじゃないか。']];
        f.co_gi = true;
        return [['npc', 'normal', 'うちの腰壁か？ パン焼きがまの絵さ。描いてくれたのは、ペンキ屋のアンドレスだ。'], ['npc', 'normal', 'あいつ、三晩うちに通って、パンの話を聞いていった。……すみっこだけは、何度も塗りなおしてな。'], ['npc', 'normal', '息子は、パン屋をつがないと言ってる。……でも、この絵の前では、いつも立ち止まるんだ。']];
      },
      carmenco(S) {
        const f = S.f;
        if (S.back && f.co_done) return [['npc', 'normal', 'すみに、女の子が？ ……ほんとだ。夫のかごに、コーヒーの実をひとつ入れてる。'], ['npc', 'normal', '夫は、子どもをほしがってたの。……アンドレスにそう話したのを、いま思い出した。']];
        if (S.back) return [['npc', 'normal', '夕方は、絵の色が、いちばんやさしくなるのよ。']];
        if (f.co_done) return [['npc', 'normal', 'なにか見つけたの？ ……顔が、にこにこしてるわよ。']];
        if (f.co_ca) return [['npc', 'normal', 'わたしの絵、よく見ていってね。……すみずみまで、あの人の筆だから。']];
        f.co_ca = true;
        return [['npc', 'normal', 'わたしの腰壁は、コーヒーをつむ夫の絵。……夫が死んで、顔が思い出せなくなってたの。'], ['npc', 'normal', 'アンドレスが、ひと晩じゅう話を聞いてくれてね。描きあがったら、ちゃんと夫の顔だった。'], ['npc', 'normal', 'あの人の家の壁だけ白いのは、知ってる。……人の家ばかり描いて、自分の家は、あと回し。']];
      },
      panel(S) {
        const f = S.f;
        if (S.back && f.co_done) return [['me', '', '（夕日の腰壁。すみの女の子が、オレンジ色にそまっている）']];
        if (S.back) return [['me', '', '（夕方の腰壁の絵。描かれた人の顔が、やさしく見える）']];
        if (f.co_done) return [['me', '', '（女の子の三つ編みは、一本ずつ、ていねいに描いてある）']];
        if (!(f.co_va && f.co_gi && f.co_ca)) return [['me', '', '（コーヒーをつむ人の絵。きれいだ。……でも、何を探せばいいのか、まだわからない）']];
        f.co_done = true;
        return [['me', '', '（コーヒーをつむ男の人の絵。顔をよせて、すみずみまで見る）'], ['me', '', '（かごのそばに、小さな女の子。三つ編みで、コーヒーの実をひとつ持っている）'], ['me', '', '（パン屋の絵のすみにも、同じ子がいた。パンを、つまみ食いしていた）'], ['insight', '', '絵のない家の子は、町じゅうの絵の中にいた。']];
      }
    }
  });

// ---------------------------------------------------------------- 107 雪の上の大きな足あと（こわい足あとは、先に歩いてくれた道）
  C.push({
    id: 'quebeca', shape: '雪の上の大きな足あと', name: 'ケベッカ', sub: '雪の森の町', time: 'morning', screens: 5, far: 'snow', farBack: 'misty_pines_dawn', timeBack: 'dusk', map: [47.5, -70.5],
    hill: '#8a9aaa', ground: ['#e8eef4', '#c8d4e0', '#f4f8fc'], tint: 'rgba(220,235,255,.06)', bscale: 1.0,
    props: [['pine_snow', 400, 300], ['tree_snow', 1400, 260], ['pine_snow', 2400, 290], ['tree_snow', 3300, 250], ['busstop_snowshoes', 3870, 170], ['pine_snow', 4400, 300]],
    buildings: [['nordic_red', 750, 0.9], ['lumber_hut', 1650, 0.9], ['house_small', 2700, 0.85]],
    npcs: [
      { id: 'chloe', name: 'クロエ', actor: 'snowkid', x: 950, face: 1 },
      { id: 'chloepapa', name: 'クロエのパパ', actor: 'hunter', x: 1250, face: -1, when: (f, back) => back },
      { id: 'martine', name: 'メープル小屋のマルティーヌ', actor: 'granny_nordic', x: 1900, face: -1 },
      { id: 'luc', name: 'わな猟師のリュック', actor: 'parka', x: 2950, face: -1 }
    ],
    places: [{ id: 'busstop', name: 'バス停の木', x: 3950, verb: '見る' }],
    weather: { clear: 6, snow: 3, wind: 1 },
    animals: [['crow', 1300], ['dog_husky', 2300], ['owl', 3400]],
    talk: {
      chloe(S) {
        const f = S.f;
        if (S.back && f.ca_done) return [['npc', 'normal', '鈴をつけるの、やめた。……かわりに、あしたの夜は、わたしがパパの帰り道を踏んでおくの。'], ['npc', 'normal', '足が小さいから、パパの足あとの、半分しか踏めないけどね。']];
        if (S.back) return [['npc', 'normal', '鈴、つけてみる。……ほんとに来たら、どうしよう。']];
        if (f.ca_done) return [['npc', 'normal', 'バス停で終わってた？ ……わたしが毎朝、バスを待つところだ。']];
        if (f.ca_ch) return [['npc', 'normal', '足あと、どこまで続いてるか、見てきて。わたし、雪靴をはくと、遅いから。']];
        f.ca_ch = true;
        return [['me', '', '（家の前の雪に、ものすごく大きな足あとが、東へ一列に続いている）'], ['npc', 'normal', '見て、雪男の足あと！ 毎朝、うちの前から、どこかへ歩いていくの。'], ['npc', 'normal', 'パパは製材所で、夜のお仕事。わたしが起きると、もう寝てて、「雪男が守ってるんだ」って笑うだけ。'], ['npc', 'normal', '今夜、玄関に鈴をつけて、つかまえるの。……でも、ほんとに来たら、こわいな。']];
      },
      chloepapa(S) {
        const f = S.f;
        if (f.ca_done && f.ca_pa) return [['npc', 'normal', 'あしたの夜は、あの子が道を踏んでくれるらしい。……寝坊できないな。']];
        if (f.ca_done) { f.ca_pa = true; return [['npc', 'normal', 'ばれたか。……雪男のほうが、かっこいいと思ったんだがな。'], ['npc', 'normal', '夜勤明けに、ひと往復。眠いけど、あの子がバスまで転ばずに歩けるなら、安いもんさ。']]; }
        return [['npc', 'normal', '雪男？ ……ああ、いるよ。あの子を、守ってるんだ。']];
      },
      martine(S) {
        const f = S.f;
        if (S.back && f.ca_done) return [['npc', 'normal', 'あの足あと、クロエのパパだったの？ ……夜勤明けの人に、毎朝、道を作らせてたのね、わたしたち。'], ['npc', 'normal', 'あした、シロップを一本、バス停に置いておくわ。……名前は、書かないでおく。']];
        if (S.back) return [['npc', 'normal', '夜の雪にシロップをたらすと、すぐ固まるの。……ひとつどうぞ。']];
        if (f.ca_done) return [['npc', 'normal', 'バス停まで？ ……あら、じゃあ、町じゅうの子が、あの道を歩いてるのね。']];
        if (f.ca_ma) return [['npc', 'normal', '足あとの人に会えたら、シロップをあげてね。']];
        f.ca_ma = true;
        return [['npc', 'normal', 'メープル小屋へようこそ。雪にシロップをたらして、棒で巻いて食べるのよ。'], ['npc', 'normal', 'クロエの言う足あと？ ……毎朝、まだ暗いうちに、うちの窓の前を通っていくわ。'], ['npc', 'normal', '足音がね、ひと晩じゅう働いてきた人みたいに、重いの。……雪男にも、夜勤があるのかしら。'], ['npc', 'normal', 'お礼をしたいのに、だれだかわからない。あの道のおかげで、わたしも、すべらずにパンを買いに行けるのに。']];
      },
      luc(S) {
        const f = S.f;
        if (S.back && f.ca_done) return [['npc', 'normal', 'クロエの親父さんか。……かんじきは返さんでいい。あしたから、わしも、道の半分を踏もう。']];
        if (S.back) return [['npc', 'normal', '夕方の雪は、足あとが青く見える。']];
        if (f.ca_done) return [['npc', 'normal', 'わしのかんじきと、ぴったり重なったか。……つまり、あれは人の足、網の靴だ。']];
        if (f.ca_lu) return [['npc', 'normal', 'かんじきは、つま先を上げて歩くんだ。……足あとの終わりまで、行ってみな。']];
        f.ca_lu = true;
        return [['npc', 'normal', 'あの足あとか。熊にしちゃ、まっすぐすぎる。ヘラジカにしちゃ、平べったい。'], ['npc', 'normal', 'わしも年で、足が重くなった。……あの道があるから、まだ、わなを見回れるんだ。'], ['npc', 'normal', 'ほれ、わしの古いかんじきを貸そう。はいて歩いてみな。……雪が、教えてくれるさ。']];
      },
      busstop(S) {
        const f = S.f;
        if (S.back && f.ca_done) return [['me', '', '（夕方のバス停。大きな足あとのとなりに、小さな足あとがならんでいる）']];
        if (S.back) return [['me', '', '（夕方のバス停。木に、かんじきがひと組、かかったままだ）']];
        if (f.ca_done) return [['me', '', '（かんじきの網に、雪がうっすら積もっている）']];
        if (!(f.ca_ch && f.ca_lu)) return [['me', '', '（バス停の看板。そばの木に、なにかがぶら下がっている）']];
        f.ca_done = true;
        return [['me', '', '（借りたかんじきで歩くと、大きな足あとに、ぴたりと重なった。雪男じゃない。網の靴だ）'], ['me', '', '（足あとは、バス停の看板の前で、ぴたりと終わっている）'], ['me', '', '（そばの木に、大きなかんじきがひと組。内側に、製材所の焼き印がおしてある）'], ['me', '', '（足あとの終わりは、子どもたちが、まだ暗いうちからバスを待つ場所だった）'], ['insight', '', 'こわい足あとは、だれかが先に歩いてくれた道だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 108 ありがとうと言うと、もう回ってこない（マテ茶の輪のことば）
  C.push({
    id: 'uruguana', shape: 'ありがとうと言うと、もう回ってこない', name: 'ウルグアナ', sub: 'マテ茶の広場の町', time: 'morning', screens: 5, far: 'harbor_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-34.5, -57.8],
    hill: '#6a7a6a', ground: ['#c8b8a0', '#a89880', '#d8c8b0'], tint: 'rgba(255,245,230,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 280], ['stool', 1300, 40], ['mate_bench', 2260, 75], ['tree_olive', 3100, 290], ['lighthouse', 4300, 320]],
    buildings: [['es_white', 700, 0.9], ['med_white', 1600, 0.9], ['es_gate', 2800, 0.85], ['it_townhouse', 3600, 0.85]],
    npcs: [
      { id: 'tomas', name: 'トマス', actor: 'backpacker', x: 950, face: 1, leaveWhen: f => f.uy_done, leaveDir: 1 },
      { id: 'tomas2', name: 'トマス', actor: 'backpacker', x: 2120, face: 1, when: f => f.uy_done },
      { id: 'elsa', name: 'マテを入れるエルサ', actor: 'latin_granny', x: 1890, face: 1 },
      { id: 'julio', name: '牧童のフリオじいさん', actor: 'cowboy', x: 2570, face: -1 }
    ],
    places: [{ id: 'ronda', name: 'マテの輪', x: 2340, verb: '座る' }],
    weather: { clear: 7, wind: 2 },
    animals: [['dog_brown', 1500], ['horse', 3300], ['crow', 2900]],
    talk: {
      tomas(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……あしたの船で、帰ろうかな。']];
        if (f.uy_to) return [['npc', 'normal', 'あの輪に、もう一度入る勇気がないんだ。……きみ、どうだったか、教えて。']];
        f.uy_to = true;
        return [['me', '', '（若い男の人が、広場のすみで、ひとりで海を見ている）'], ['npc', 'normal', 'ぼくはトマス。遠い国から、この町の港へ働きに来た。広場のマテ茶の輪に、一度だけ入ったんだ。'], ['npc', 'normal', '器が回ってきて、ちゃんと「ありがとう」って言った。……なのに、それきり、二度と回ってこない。'], ['npc', 'normal', '嫌われたのかな。……あしたで見習いの期間が終わる。この町に残るか、決めなきゃいけないんだ。']];
      },
      tomas2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'きょうは最後まで「ありがとう」を言わなかった。十二回、回ってきたよ。おなかが、たぷたぷだ。'], ['npc', 'normal', '夕方、エルサさんが、ぼくに入れる番をくれた。……この町に、残ることにした。']];
        if (f.uy_t2) return [['npc', 'normal', 'また回ってきた。……「ありがとう」が、のどまで出かかるのを、がまんしてる。']];
        f.uy_t2 = true;
        return [['me', '', '（トマスが、走ってきて、輪のはしに、そっと腰をおろした）'], ['npc', 'normal', '「ありがとう」が、「もう、じゅうぶん」？ ……ぼく、ひと月も、ことわってたのか！'], ['me', '', '（エルサさんが、だまって器を差し出す。トマスは、口をぎゅっと結んで、受け取った）']];
      },
      elsa(S) {
        const f = S.f;
        if (S.back && f.uy_done) return [['npc', 'normal', 'トマスに、入れる番をあげたの。お湯は、ちょっと熱すぎたけどね。'], ['npc', 'normal', 'ひと月ぶんを取り返すみたいに、飲むのよ。……あんなに笑う子だったのね。']];
        if (S.back) return [['npc', 'normal', '夕方のマテは、少しだけ、ぬるめに入れるの。']];
        if (f.uy_done) return [['npc', 'normal', 'えっ、あの子、もういらないつもりじゃなかったの？ ……ひと月も、待たせてたのね。']];
        if (f.uy_el) return [['npc', 'normal', 'お湯は熱すぎると、葉が焦げるの。……わたしの入れ方、変かしら。']];
        f.uy_el = true;
        return [['npc', 'normal', 'マテを入れるのは、わたしの役。ひとりが飲んだら、お湯をつぎたして、次の人へ。'], ['npc', 'normal', 'トマス？ 礼儀正しい子よ。一杯飲んだら、ちゃんと「ありがとう」って言うんだから。'], ['npc', 'normal', '……でも、だんだん輪に来なくなった。わたしのお湯の入れ方が、まずかったのかしらね。']];
      },
      julio(S) {
        const f = S.f;
        if (S.back && f.uy_done) return [['npc', 'normal', 'あの若いのが、やっと、たぷたぷだ。……わしが最初に、教えてやればよかった。'], ['npc', 'normal', 'あいつ、帰りぎわに「ありがとう」と言いおった。……それで、いいんだ。']];
        if (S.back) return [['npc', 'normal', '日が沈むと、輪は、ひとつずつほどけていく。']];
        if (f.uy_done) return [['npc', 'normal', 'わかったか。……あの若いのにも、教えてやりな。わしは、口が重くてな。']];
        if (f.uy_ju) return [['npc', 'normal', '輪は、そこだ。……座ったら、しゃべりすぎるなよ。']];
        f.uy_ju = true;
        return [['npc', 'normal', 'この輪じゃあ、「ありがとう」は大事なことばだ。言うときを、まちがえなきゃな。'], ['npc', 'normal', 'わしも若いころ、町に出てきて、この輪に座った。……最初の日は、喉がかわいたまま帰ったよ。'], ['npc', 'normal', '座ってみな。口では教えん。……自分の喉で覚えたことは、忘れんからな。']];
      },
      ronda(S) {
        const f = S.f;
        if (S.back && f.uy_done) return [['me', '', '（夕方の輪。トマスが、エルサさんの横で、お湯をそそいでいる）']];
        if (S.back) return [['me', '', '（夕方の広場。器を回す手が、ひとつ、またひとつ減っていく）']];
        if (f.uy_done) return [['me', '', '（器が、もう一度回ってきた。……まだ、だまっておく）']];
        if (!(f.uy_to && f.uy_el && f.uy_ju)) return [['me', '', '（広場のベンチに、人の輪。マテ茶の器が、手から手へ回っている）']];
        f.uy_done = true;
        return [['me', '', '（輪に座ると、器が回ってきた。苦くて、あたたかい）'], ['me', '', '（返すとき、「ありがとう」と言いかけて、フリオじいさんの顔を見て、だまった）'], ['me', '', '（器は、また回ってきた。三回、四回。……となりの人が「ありがとう」と言った）'], ['me', '', '（その人には、もう器が回らなかった。満足そうに、立ちあがっていく）'], ['insight', '', 'ありがとうは、「もう、じゅうぶん」の合図だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 109 飛ばない飛びこみ手（橋の下で、四十年待っていた人）
  C.push({
    id: 'bosna', pace: 'dense', shape: '飛ばない飛びこみ手', name: 'ボスニナ', sub: '石の橋の町', time: 'morning', screens: 5, far: 'valley', farBack: 'twilight', timeBack: 'dusk', map: [43.3, 17.8],
    hill: '#5a6a58', ground: ['#c0b8a8', '#a09888', '#d0c8b8'], tint: 'rgba(240,245,255,.05)', bscale: 1.0,
    props: [['tree_green', 400, 270], ['stool', 1750, 40], ['tree_olive', 2300, 260], ['river_steps', 3450, 70], ['rock_seat', 3720, 80], ['tree_green', 4400, 280]],
    buildings: [['med_white', 700, 0.9], ['mideast_white', 1500, 0.85], ['high_bridge', 2550, 0.72]],
    npcs: [
      { id: 'emir', name: 'エミル', actor: 'swimboy', x: 950, face: 1, leaveWhen: f => f.bs_done, leaveDir: 1 },
      { id: 'hasanbs', name: 'ハサンじいさん', actor: 'ca_elder', x: 1250, face: -1 },
      { id: 'senad', name: 'コーヒー屋のセナド', actor: 'teaseller', x: 1950, face: -1 },
      { id: 'mirsad', name: '飛びこみ組の頭ミルサド', actor: 'sailor_boy', x: 3000, face: -1 },
      { id: 'emir2', name: 'エミル', actor: 'swimboy', x: 3500, face: 1, when: f => f.bs_done }
    ],
    places: [{ id: 'rockbs', name: '川べりの岩', x: 3800, verb: '見る' }],
    weather: { clear: 7, wind: 2 },
    animals: [['cat_white', 1300], ['dog_brown', 2300], ['crow', 4100]],
    talk: {
      emir(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……あした、橋の上に立てるかな。']];
        if (f.bs_em) return [['npc', 'normal', '橋の上から下を見ると、川が、針みたいに細く見えるんだ。']];
        f.bs_em = true;
        return [['me', '', '（男の子が、石の橋を見上げて、手すりの高さを指で測っている）'], ['npc', 'normal', 'あしたは、橋からの飛びこみ大会。うちのじいちゃんは、「飛びこみ手ハサン」って、町いちばんの有名人なんだ。'], ['npc', 'normal', 'だから、ぼくも飛ばなきゃいけない。……泳ぐのは、だれにも負けないのに。'], ['npc', 'normal', '高いところが、こわいんだ。……じいちゃんには、ないしょだよ。']];
      },
      emir2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '下から見ると、橋って、空みたいに高いね。……でも、飛ぶ人の顔が、ちゃんと見える。'], ['npc', 'normal', 'あしたは、ぼくが拾い役をやる。じいちゃんが、となりの岩で、見ててくれるって。']];
        if (f.bs_e2) return [['npc', 'normal', '流れのはやいところは、ここと、あそこ。……じいちゃんの岩から、ぜんぶ見える。']];
        f.bs_e2 = true;
        return [['me', '', '（エミルが、走ってきて、すり減った岩に、そっと座った）'], ['npc', 'normal', 'じいちゃん、飛んでなかったの？ ……ずっと、ここで、飛んだ人を待ってたの？'], ['npc', 'normal', 'ここなら、こわくない。……ぼく、泳ぐのは、町でいちばんなんだ。']];
      },
      hasanbs(S) {
        const f = S.f;
        if (S.back && f.bs_done && f.bs_ha) return [['npc', 'normal', 'あの岩は、冷たいぞ。……毛布を、一枚持っていってやらんとな。']];
        if (S.back && f.bs_done) { f.bs_ha = true; return [['npc', 'normal', 'エミルが、わしの岩に座ったそうだな。……ばれたか。'], ['npc', 'normal', 'わしも、高いところが、こわかった。だから、下で待つことにした。……四十年な。']]; }
        if (S.back) return [['npc', 'normal', '孫が、あした飛ぶ。……わしは、いつもの場所で待っとるよ。']];
        if (f.bs_done) return [['npc', 'normal', '……わしの岩を、見てきたか。エミルが、あっちへ走っていったよ。']];
        if (f.bs_h0) return [['npc', 'normal', 'あしたは、いつもの場所で、孫を待つよ。……それが、わしの最後の大会だ。']];
        f.bs_h0 = true;
        return [['me', '', '（白いひげのおじいさんが、ベンチから、川の下流ばかり見ている）'], ['npc', 'normal', 'エミルのじいさんの、ハサンだ。あしたは、孫の晴れ舞台でな。'], ['npc', 'normal', '飛びこみのコツ？ ……さあな。わしは、橋の上のことは、よう知らんのだ。']];
      },
      senad(S) {
        const f = S.f;
        if (S.back && f.bs_done) return [['npc', 'normal', 'ハサンに、やっとコーヒーを出せたよ。三十年ぶんの、おかわりつきでな。'], ['npc', 'normal', '「礼なら、孫にしてくれ」だと。……あした、エミルにも一杯いれてやろう。']];
        if (S.back) return [['npc', 'normal', '夕方のコーヒーは、砂糖をひとつ多めにするんだ。']];
        if (f.bs_done) return [['npc', 'normal', 'ハサンの岩を見たのか。……わしも、あそこで目をさましたんだよ。']];
        if (f.bs_se) return [['npc', 'normal', 'ハサンが飛ぶところ？ ……思い返しても、やっぱり、見た覚えがない。']];
        f.bs_se = true;
        return [['npc', 'normal', '飛びこみ大会か。わしも三十年前に飛んだ。……川に落ちて、そのまま気を失った。'], ['npc', 'normal', '引き上げてくれたのが、ハサンさ。……礼を言いそびれて、それきりだ。'], ['npc', 'normal', 'ハサンが橋から飛ぶのを見たことがあるか、だって？ ……そういえば、ない。一度も。']];
      },
      mirsad(S) {
        const f = S.f;
        if (S.back && f.bs_done) return [['npc', 'normal', '拾い役が見つかった！ ……ハサンの孫なら、だれも文句は言わん。'], ['npc', 'normal', '飛ぶ連中に言っておいた。「下を見ろ。待ってるやつがいる」ってな。']];
        if (S.back) return [['npc', 'normal', '……拾い役なしじゃ、あしたは中止だな。']];
        if (f.bs_done) return [['npc', 'normal', '岩の札を見たのか。……あの名前は、飛んだ回数じゃなくて、拾った回数なんだ。']];
        if (f.bs_mi) return [['npc', 'normal', '流れのはやい日に、拾い役なしで飛ばせるわけにはいかん。']];
        f.bs_mi = true;
        return [['npc', 'normal', 'あしたの大会、困ったことになった。ハサンじいさんが、今年で拾い役をやめると言うんだ。'], ['npc', 'normal', '飛んだあと、流された者を、川で拾う役さ。……あの人なしじゃ、だれも飛ばせない。'], ['npc', 'normal', 'わしも、若いころに二度、拾われた。……あの人は、いつも、橋の真下の岩にいたよ。']];
      },
      rockbs(S) {
        const f = S.f;
        if (S.back && f.bs_done) return [['me', '', '（夕方の岩。すり減ったくぼみが、ふたつにふえている）']];
        if (S.back) return [['me', '', '（夕方の川べり。橋の影が、水の上に長くのびている）']];
        if (f.bs_done) return [['me', '', '（岩の上から見上げると、橋の上の人の顔が、よく見える）']];
        if (!(f.bs_em && f.bs_se && f.bs_mi)) return [['me', '', '（橋の真下、流れのはやいところに、平たい岩がある）']];
        f.bs_done = true;
        return [['me', '', '（橋の真下の、平たい岩。ひとりぶん、すり減ってくぼんでいる）'], ['me', '', '（岩のわきに、古い浮き輪と、木の札のたば。大会ごとに、拾った人の名前が刻んである）'], ['me', '', '（札の数は、四十年ぶん。……飛びこみ手ハサンは、ここで、飛んだ人を待っていた）'], ['insight', '', '橋の上だけが、勇気のある場所じゃなかった。']];
      }
    }
  });

// ---------------------------------------------------------------- 110 姉さんの見えない一枚（ゆずったかばんの中に、まだ縫いこまれていた）
  C.push({
    id: 'banglana', shape: 'ゆずったものの中に残っていた', name: 'バングラナ', sub: '川のほとりの村', time: 'morning', screens: 5, far: 'marsh', farBack: 'twilight', timeBack: 'dusk', map: [24.0, 90.0],
    hill: '#4a6a48', ground: ['#a89878', '#887858', '#b8a888'], tint: 'rgba(255,240,220,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['kantha_frame', 1120, 75, null, 1], ['textile_stall', 1900, 110], ['palm', 2600, 310], ['reeds', 3300, 90], ['canoe', 3950, 60], ['reeds2', 4300, 90]],
    buildings: [['thatched_farm', 750, 0.85], ['stilt_house', 1650, 0.85], ['thatched_farm', 2900, 0.8]],
    npcs: [
      { id: 'mitu', name: 'ミトゥ', actor: 'sari', x: 950, face: 1 },
      { id: 'rafiq', name: '仕立て屋のラフィク', actor: 'in_elder', x: 2050, face: -1 },
      { id: 'nodi', name: 'となりのノディ', actor: 'sa_schoolboy', x: 3750, face: -1 }
    ],
    places: [{ id: 'ghat', name: '舟の渡し場', x: 4000, verb: '待つ' }],
    weather: { clear: 5, drizzle: 3, squall: 1 },
    animals: [['duck', 1300], ['cow', 2400], ['hen', 3200]],
    talk: {
      mitu(S) {
        const f = S.f;
        if (S.back && f.bd_done) return [['npc', 'normal', '姉さんの布、真ん中に縫ったよ。表からは見えない。……でも、さわると、ちょっと固いの。'], ['npc', 'normal', '姉さんに見せたら、「わたしのかばん、まだ学校に通ってるのね」って、泣いて笑った。']];
        if (S.back) return [['npc', 'normal', '……姉さんのいないカンタを、渡すしかないのかな。']];
        if (f.bd_done) return [['npc', 'normal', 'ノディのかばんの、内側の布？ ……それなら、だれにも見えないね。']];
        if (f.bd_mi) return [['npc', 'normal', '姉さんの布がないと、姉さんのいないカンタになっちゃう。']];
        f.bd_mi = true;
        return [['me', '', '（女の子が、色とりどりの古い布を、何枚も重ねて縫っている）'], ['npc', 'normal', 'カンタっていうの。古いサリーやシャツを重ねて、刺し子で一枚の布団にするの。'], ['npc', 'normal', 'あした、姉さんがお嫁に行く。家族みんなの古い布で作って、持たせたいの。'], ['npc', 'normal', 'でも、姉さんの布だけがないの。……姉さんが縫った布かばん、だれかにあげちゃったんだって。']];
      },
      rafiq(S) {
        const f = S.f;
        if (S.back && f.bd_done) return [['npc', 'normal', 'カンタの真ん中に、かばんの切れ端か。……仕立て屋の切れ端が、嫁入り道具になるとはな。'], ['npc', 'normal', 'わしのくせも、たまには役に立つ。……あしたの婚礼、いちばん前で見るとしよう。']];
        if (S.back) return [['npc', 'normal', '夕方は、針の穴が見えにくい。……店じまいだ。']];
        if (f.bd_done) return [['npc', 'normal', 'ノディが自分でほどいたか。……あの子の手つき、わしより、ていねいだったろう。']];
        if (f.bd_ra) return [['npc', 'normal', '内側の布は、ほどけば出てくる。……ほどくかどうかは、持ってる子が決めることだ。']];
        f.bd_ra = true;
        return [['npc', 'normal', 'あの子の布かばん？ 覚えてるよ。去年、ひもを短くしてくれって、持ってきた。'], ['npc', 'normal', '自分で使うんじゃない。となりのノディに合わせてくれ、ってな。……代金は、自分の小遣いで払っていった。'], ['npc', 'normal', '切ったひもの布は、捨てずに、かばんの内側に縫いこんである。……仕立て屋のくせでな。']];
      },
      nodi(S) {
        const f = S.f;
        if (S.back && f.bd_done) return [['npc', 'normal', 'かばんの内側、自分で縫いなおしたよ。ちょっと、まがっちゃったけど。'], ['npc', 'normal', 'あしたの婚礼、このかばんをさげて行く。……姉さんに、見えるように。']];
        if (S.back) return [['npc', 'normal', '学校の舟、きょうも遅れてる。']];
        if (f.bd_done) return [['npc', 'normal', 'これで、姉さんに、お礼ができた。……ほどいたところは、自分で縫いなおすね。']];
        if (f.bd_no) return [['npc', 'normal', 'このかばん、毎朝、手でしわをのばしてから、さげるんだ。']];
        f.bd_no = true;
        return [['npc', 'normal', '……このかばん？ ミトゥの姉さんにもらったんだ。うち、かばんが買えなかったから。'], ['npc', 'normal', '姉さんがいなかったら、学校に行けてない。……なのに、お礼、なにもできてない。'], ['npc', 'normal', 'あした、お嫁に行っちゃうんだって。……ぼく、舟で学校だから、見送れないんだ。']];
      },
      ghat(S) {
        const f = S.f;
        if (S.back && f.bd_done) return [['me', '', '（夕方の渡し場。学校帰りの舟から、ノディがかばんをふっている）']];
        if (S.back) return [['me', '', '（夕方の渡し場。川の水が、オレンジ色に光っている）']];
        if (f.bd_done) return [['me', '', '（学校の舟が、川の向こうから、ゆっくり近づいてくる）']];
        if (!(f.bd_mi && f.bd_ra && f.bd_no)) return [['me', '', '（川べりの渡し場。子どもたちが、学校の舟を待っている）']];
        f.bd_done = true;
        return [['me', '', '（ノディに、仕立て屋の話をした。ノディが、かばんを、そっと裏返す）'], ['me', '', '（内側に、細い布が縫いこんである。姉さんが刺した花の模様が、半分だけ残っている）'], ['me', '', '（ノディは、糸を歯で切って、ひと目ずつほどき、それを差し出した）'], ['insight', '', 'ゆずったかばんの中に、姉さんは、まだ縫いこまれていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 111 ミツバチに知らせる（ハチは、とっくにあの子の話を聞いていた）
  C.push({
    id: 'slovena', shape: 'ミツバチに知らせる', name: 'スロヴェナ', sub: 'ミツバチの丘の村', time: 'morning', screens: 5, far: 'mountains', farBack: 'twilight', timeBack: 'dusk', map: [46.3, 14.1],
    hill: '#5a7a50', ground: ['#a8b888', '#889868', '#b8c898'], tint: 'rgba(250,250,230,.05)', bscale: 1.0,
    props: [['tree_green', 400, 270], ['wall_flowers', 1500, 100], ['haystack', 2500, 120], ['nofence', 3550, 70], ['bee_house', 3780, 150], ['tree_green', 4300, 280]],
    buildings: [['house_large', 750, 0.85], ['inn', 1750, 0.85], ['stable', 2800, 0.8]],
    npcs: [
      { id: 'luka', name: 'ルカ', actor: 'boy_frog', x: 950, face: 1 },
      { id: 'janez', name: '養蜂家のヤネスじいさん', actor: 'beekeeper', x: 1250, face: -1 },
      { id: 'marijasl', name: 'となりのマリヤ', actor: 'granny_broom', x: 2050, face: -1 },
      { id: 'tone', name: '粉屋のトーネ', actor: 'mustache', x: 3000, face: -1 }
    ],
    places: [{ id: 'hives', name: '巣箱の丘', x: 3950, verb: '近づく' }],
    weather: { clear: 7, wind: 2 },
    animals: [['cow', 2300], ['hen', 1400], ['cat_calico', 3300]],
    talk: {
      luka(S) {
        const f = S.f;
        if (S.back && f.svn_done) return [['npc', 'normal', 'ハチに、じいさんのことを話したよ。……毎朝の声が、あしたから、ぼくの声になるって。'], ['npc', 'normal', '一匹、ぼくの肩にとまって、しばらく動かなかった。……返事だと、思うことにした。']];
        if (S.back) return [['npc', 'normal', '……あした、ハチに、何て言おう。']];
        if (f.svn_done) return [['npc', 'normal', 'ハチが、ぼくのことを、もう知ってた？ ……行ってくる！']];
        if (f.svn_lu) return [['npc', 'normal', 'じいさんは、毎朝、巣箱のところで、何かしゃべってる。……何を話してるんだろう。']];
        f.svn_lu = true;
        return [['me', '', '（男の子が、丘の上の巣箱を、柵ごしに、じっと見ている）'], ['npc', 'normal', 'ヤネスじいさんが、あした町の娘さんのところへ引っ越すんだ。巣箱は、ぼくがもらうことになった。'], ['npc', 'normal', 'この村じゃ、飼い主が変わったら、ハチに知らせなきゃいけない。知らせないと、ハチが出ていっちゃう。'], ['npc', 'normal', '何て言えばいいのか、わからない。……ハチは、ぼくのことなんか、知らないのに。']];
      },
      janez(S) {
        const f = S.f;
        if (S.back && f.svn_done && f.svn_ja) return [['npc', 'normal', '町には、ハチがおらん。……娘の家の窓に、花でも置くか。']];
        if (S.back && f.svn_done) { f.svn_ja = true; return [['npc', 'normal', 'ハチに、さよならは言えなかった。……五十年、毎朝しゃべってきたのにな。'], ['npc', 'normal', '坊主が、かわりに言ってくれたそうだ。「じいさんは、ときどき話しに来る」とな。……そういうことにしておこう。']]; }
        if (S.back) return [['npc', 'normal', '……ハチには、まだ、何も言っとらん。']];
        if (f.svn_done) return [['npc', 'normal', '……見ておったのか。だれにも、言うなよ。']];
        if (f.svn_jz) return [['npc', 'normal', '道具は、ぜんぶ坊主にやる。……煙を出す道具だけは、すこし、くせがあるがな。']];
        f.svn_jz = true;
        return [['me', '', '（おじいさんが、養蜂の道具を、ひとつずつ木箱につめている）'], ['npc', 'normal', 'ヤネスだ。あした、町へ行く。……巣箱は、ルカにやる。'], ['npc', 'normal', 'ハチに知らせろ？ ……それは、あの坊主の仕事だ。わしは、何も言わん。']];
      },
      marijasl(S) {
        const f = S.f;
        if (S.back && f.svn_done) return [['npc', 'normal', 'ルカがハチに話してるのが、垣根ごしに聞こえたわ。……声が、ヤネスより、ずっと大きいの。'], ['npc', 'normal', 'あしたから、わたしの孫の話も、ルカにハチへ伝えてもらおう。']];
        if (S.back) return [['npc', 'normal', '夕方は、ハチも巣に帰って、静かになるのよ。']];
        if (f.svn_done) return [['npc', 'normal', 'あら、聞いちゃったのね。……あの人、てれ屋だから、言わないでおいてあげて。'], ['npc', 'normal', 'ルカに、うちの垣根の穴を教えてくるわ。……あそこからなら、ヤネスの声が、いちばんよく聞こえるの。']];
        if (f.svn_ma) return [['npc', 'normal', 'このごろの毎朝の話は、同じ話ばかり。……「柵の向こうの坊主」の話よ。']];
        f.svn_ma = true;
        return [['npc', 'normal', 'ヤネスはね、毎朝、ハチに村のことを話して聞かせるの。だれが生まれた、だれが嫁いだって。'], ['npc', 'normal', 'うちの孫が生まれたことも、わたしより先に、ハチが知ってたのよ。……垣根ごしに、聞こえちゃうの。'], ['npc', 'normal', 'あの人が町へ行ったら、だれがハチに村の話をするのかしら。……ちょっと、さびしいの。']];
      },
      tone(S) {
        const f = S.f;
        if (S.back && f.svn_done) return [['npc', 'normal', '坊主が、ハチに知らせたって？ ……よし、祭りの巻きパン、坊主の分を、いちばん大きく焼こう。']];
        if (S.back) return [['npc', 'normal', '粉をひく音は、夕方になると、よく響く。']];
        if (f.svn_done) return [['npc', 'normal', 'ヤネスがハチに、坊主の話を？ ……なんだ、引きつぎは、とっくに済んでたのか。']];
        if (f.svn_to) return [['npc', 'normal', '別れのあいさつが言えない男が、ハチにだけは、毎朝しゃべってる。……おかしなもんだ。']];
        f.svn_to = true;
        return [['npc', 'normal', '秋の祭りの、くるみの巻きパン。あれには、ヤネスのはちみつがなきゃ、だめなんだ。'], ['npc', 'normal', 'ハチが出ていったら、祭りの味が変わっちまう。……あの坊主、ちゃんと知らせられるのか？'], ['npc', 'normal', 'じいさんに、きちんと言ってやれと頼んだんだ。でも、「言えん」の一点張りでな。']];
      },
      hives(S) {
        const f = S.f;
        if (S.back && f.svn_done) return [['me', '', '（夕方の巣箱。ルカが、巣箱に、小さな声で話しかけている）']];
        if (S.back) return [['me', '', '（夕方の巣箱。羽音が、少しずつ静かになっていく）']];
        if (f.svn_done) return [['me', '', '（ハチが一匹、こちらのまわりを、くるりと回って、巣へ帰っていった）']];
        if (!(f.svn_lu && f.svn_ma && f.svn_to)) return [['me', '', '（丘の上に、色とりどりの巣箱がならんでいる。羽音が、低く響いている）']];
        f.svn_done = true;
        return [['me', '', '（巣箱の前で、ヤネスじいさんが、小さな声で話している）'], ['me', '', '（「……それから、柵の向こうの坊主だ。おまえたちを見るとき、あいつは息を止める」）'], ['me', '', '（「いい養蜂家になる。……毎朝この話をしたから、もう覚えたな」）'], ['me', '', '（ふり返ったじいさんは、こちらに気づくと、顔を赤くして、丘を下りていった）'], ['insight', '', 'ミツバチは、ずっと前から、あの子の話を聞かされていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 112 もう半分の模様（欠けて見えた模様は、もう一枚と合わさる形）
  C.push({
    id: 'kirgina', pace: 'dense', shape: 'もう半分の模様', name: 'キルギナ', sub: 'フェルトの谷の村', time: 'morning', screens: 5, far: 'highland', farBack: 'twilight', timeBack: 'dusk', map: [42.5, 75.5],
    hill: '#6a7a58', ground: ['#a8a878', '#888858', '#b8b888'], tint: 'rgba(250,245,230,.05)', bscale: 1.0,
    props: [['rock2', 400, 100], ['textile_stall', 1400, 110, (f, back) => !(back && f.kg_done)], ['shyrdak_pair', 1400, 130, (f, back) => back && f.kg_done], ['rock', 2300, 60], ['haystack', 3100, 110], ['rock_moss', 4400, 100]],
    buildings: [['yurt', 750, 0.85], ['yurt_smoke', 1750, 0.85], ['sheep_pen', 2700, 0.8], ['yurt', 3800, 0.8]],
    npcs: [
      { id: 'aigerim', name: 'アイゲリム', actor: 'kg_girl', x: 950, face: 1 },
      { id: 'nurai', name: 'ヌライ', actor: 'ukr_girl', x: 1200, face: -1, when: (f, back) => back && f.kg_done },
      { id: 'gulnara', name: 'フェルト縫いのグルナラばあちゃん', actor: 'herbgranny', x: 2000, face: -1 },
      { id: 'bakyt', name: '馬飼いのバキト', actor: 'falconer', x: 3050, face: -1 }
    ],
    places: [{ id: 'nuraiyurt', name: '谷の奥のユルト', x: 3950, verb: '訪ねる' }],
    weather: { clear: 7, wind: 3 },
    animals: [['horse_bay', 2500], ['sheep', 2850], ['yak', 3500]],
    talk: {
      aigerim(S) {
        const f = S.f;
        if (S.back && f.kg_done) return [['me', '', '（アイゲリムとヌライが、二枚の敷物を、角と角を合わせて、ならべている）'], ['npc', 'normal', 'ふたつ、ならべてみたの。わたしの模様のすきまに、ヌライの模様が、ぴったり入った。'], ['npc', 'normal', '夏に帰ってきたら、また、ならべようって。……けんかのことは、ふたりとも、言わなかった。']];
        if (S.back) return [['npc', 'normal', '……ヌライに会わないまま、行くのかな。']];
        if (f.kg_done) return [['npc', 'normal', 'もう半分が、ヌライの家に？ ……待ってる。ここで、待ってる。']];
        if (f.kg_ai) return [['npc', 'normal', '模様のぬけたところ、ばあちゃんは「もう半分がある」って言うの。']];
        f.kg_ai = true;
        return [['me', '', '（女の子が、大きなフェルトの敷物を、くるくる丸めている）'], ['npc', 'normal', 'これはシルダック。わたしが生まれたとき、ばあちゃんたちが作ったの。あしたから町の寮に持っていくの。'], ['npc', 'normal', 'ふしぎな模様でしょ。角の形が、なにかが、ぬけたみたいなの。'], ['npc', 'normal', 'きのう、ヌライとけんかしたの。「町に行くなら、もう友だちじゃない」って。……あやまれないまま、行くことになりそう。']];
      },
      nurai(S) {
        const f = S.f;
        if (f.kg_nu) return [['npc', 'normal', '夏までに、わたしも、自分でシルダックを縫えるようになる。……そしたら、また、二枚作ろう。']];
        f.kg_nu = true;
        return [['npc', 'normal', 'アイゲリムの模様、わたしのより、ちょっとだけ、ゆがんでた。……母さんたち、しゃべりながら縫ったんだね。'], ['npc', 'normal', 'けんかのこと？ ……シルダックが、ぴったりだったから、もういいの。']];
      },
      gulnara(S) {
        const f = S.f;
        if (S.back && f.kg_done) return [['npc', 'normal', 'ふたりが、ならんで座ってたって？ ……あの日、母親たちも、ああして縫ってたのよ。'], ['npc', 'normal', 'あしたから、ヌライに針を教えようかね。……あの子、手が器用なの。']];
        if (S.back) return [['npc', 'normal', '日が暮れると、フェルトの色が見えにくくなる。']];
        if (f.kg_done) return [['npc', 'normal', 'ヌライの家？ ……ああ、そうだった。あの週、生まれたのは、ふたりだったのよ。']];
        if (f.kg_gu) return [['npc', 'normal', '二枚は、もとは一枚。……どっちが欠けても、模様にならないの。']];
        f.kg_gu = true;
        return [['npc', 'normal', 'シルダックはね、二色のフェルトを重ねて、いっしょに切りぬくの。それから、入れかえて縫う。'], ['npc', 'normal', 'だから、いつも二枚できる。色があべこべの二枚がね。……一枚は、よその家にあげるのよ。'], ['npc', 'normal', 'アイゲリムのを、どこにあげたか？ ……あの週は、いろいろあってね。思い出せないの。'], ['npc', 'normal', 'あの子が町へ行ったら、わたしの針仕事を、横で見る子がいなくなるねえ。']];
      },
      bakyt(S) {
        const f = S.f;
        if (S.back && f.kg_done) return [['npc', 'normal', '町の娘に、手紙を書くことにした。……十年ぶんだから、長くなるな。']];
        if (S.back) return [['npc', 'normal', '谷の風は、夜になると、向きを変える。']];
        if (f.kg_done) return [['npc', 'normal', 'ヌライの家で、見たか。……わしが運んだ包みの中身は、それだったのか。']];
        if (f.kg_ba) return [['npc', 'normal', '谷の奥の家は、この道を、まっすぐだ。']];
        f.kg_ba = true;
        return [['npc', 'normal', '馬飼いのバキトだ。あの年の春のことなら、覚えとるよ。'], ['npc', 'normal', '同じ週に、女の子がふたり生まれた。わしは、フェルトの包みを、馬で谷の奥の家まで運んだ。'], ['npc', 'normal', 'わしの娘も、町へ出て、もう十年。……出ていく前に、ちゃんと話しておけば、よかった。']];
      },
      nuraiyurt(S) {
        const f = S.f;
        if (S.back && f.kg_done) return [['me', '', '（夕方のユルト。戸口の前に、フェルトのくずが、少しだけ落ちている）']];
        if (S.back) return [['me', '', '（夕方のユルト。煙突から、細い煙が上っている）']];
        if (f.kg_done) return [['me', '', '（ヌライが、敷物をかかえて、谷を下りていった）']];
        if (!(f.kg_ai && f.kg_gu && f.kg_ba)) return [['me', '', '（谷の奥のユルト。戸口が、ぴたりと閉まっている）']];
        f.kg_done = true;
        return [['me', '', '（戸口から、女の子が顔を出した。ヌライだ。目が、まっ赤になっている）'], ['me', '', '（ユルトの中に、シルダックが一枚。アイゲリムのと同じ形。……色だけが、あべこべだ）'], ['me', '', '（ヌライは、敷物の角をじっと見て、だまって、丸めはじめた）'], ['insight', '', '欠けて見えた模様は、もう一枚と合わさる形だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 113 ひと筆の砂絵（一本の線は、行って帰って絵になる）
  C.push({
    id: 'vanuana', shape: 'ひと筆で描く道', name: 'ヴァヌアナ', sub: '砂絵の島', time: 'morning', screens: 5, far: 'beach_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [-15.4, 167.7],
    hill: '#4a7a58', ground: ['#e0d0a8', '#c0b088', '#f0e0b8'], tint: 'rgba(255,250,230,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['sand_drawing', 1080, 55, null, 1], ['tree_green', 1450, 260], ['palm', 2400, 320], ['rock', 3300, 60], ['canoe', 3750, 60], ['palm', 4400, 300]],
    buildings: [['thatched_farm', 750, 0.85], ['stilt_house', 1750, 0.8], ['thatched_farm', 2800, 0.8]],
    npcs: [
      { id: 'mele', name: 'メレ', actor: 'tribekid', x: 950, face: 1 },
      { id: 'kalo', name: '村の長カロ', actor: 'islander', x: 2050, face: -1 },
      { id: 'tevita', name: '漁師のテヴィタじいさん', actor: 'island_fisher', x: 3100, face: -1 }
    ],
    places: [{ id: 'shore', name: '浜の端', x: 4000, verb: 'ふり返る' }],
    weather: { clear: 6, wind: 3, squall: 1 },
    animals: [['hen', 1300], ['dog_brown', 2300], ['turtle', 3900]],
    talk: {
      mele(S) {
        const f = S.f;
        if (S.back && f.va_done) return [['npc', 'normal', '浜からずっと、あなたの足あとをたどってきたの。……行きと帰りの線が、ちゃんと、ここでつながった！'], ['npc', 'normal', 'あした、お客さんの前で描くね。……指は、もう、はなれないと思う。']];
        if (S.back) return [['npc', 'normal', '……また、線が、どこへも行けなくなっちゃった。']];
        if (f.va_done) return [['npc', 'normal', '浜まで行って、帰ってくる線？ ……あなたが戻ってくるの、ここで待ってる。']];
        if (f.va_me) return [['npc', 'normal', 'ばあちゃんは「足で覚えな」しか言わないの。……足で、どうやって絵を描くの？']];
        f.va_me = true;
        return [['me', '', '（女の子が、砂の上に指を立てたまま、じっと動かない）'], ['npc', 'normal', 'これは砂絵。指を一度も砂からはなさずに、一本の線で描くの。'], ['npc', 'normal', 'あしたの祭りで、お客さんに「道の砂絵」を描くことになったの。……でも、いつも途中で、線がどこへも行けなくなる。'], ['npc', 'normal', 'ばあちゃんに聞いても、「足で覚えな」って言うだけ。']];
      },
      kalo(S) {
        const f = S.f;
        if (S.back && f.va_done) return [['npc', 'normal', 'メレが、浜から足あとをたどって帰ってきた。……わしの祖母も、ああして覚えたそうだ。'], ['npc', 'normal', 'あしたの客には、言葉はいらん。……あの子の線が、あいさつだ。'], ['npc', 'normal', '今夜、わしも浜の端まで歩いてみる。……長が描けんままじゃ、恥ずかしいからな。']];
        if (S.back) return [['npc', 'normal', '夕方は、浜の線が、潮に消されていく時間だ。']];
        if (f.va_done) return [['npc', 'normal', '道の砂絵は、往復の形か。……そうだ。行ったきりの線は、絵にならん。']];
        if (f.va_ka) return [['npc', 'normal', 'となりの島の客は、あしたの朝に着く。……それまでに、描けるといいが。']];
        f.va_ka = true;
        return [['npc', 'normal', 'この島々には、言葉のちがう村がいくつもある。砂絵は、言葉のかわりの手紙なんだ。'], ['npc', 'normal', '「道の砂絵」は、村から浜までの道を描いたものさ。昔の人は、歩いた道を、そのまま砂に写した。'], ['npc', 'normal', 'あしたは、言葉の通じない客が来る。……砂絵がなけりゃ、あいさつもできん。'], ['npc', 'normal', '……白状すると、わしも描けん。長なのに、指が覚えとらんのだ。だから、メレにたのんだ。']];
      },
      tevita(S) {
        const f = S.f;
        if (S.back && f.va_done) return [['npc', 'normal', '浜に、足あとが二本、ならんでたな。……あれを、メレがたどったか。'], ['npc', 'normal', 'あしたは、客の舟を迎えに行く。帰りの道は、もう、まちがえんよ。']];
        if (S.back) return [['npc', 'normal', '潮が満ちてきた。……浜の絵は、みんな海へ帰る。']];
        if (f.va_done) return [['npc', 'normal', '浜の端まで行ったか。……さあ、同じ道を、となりに並べて戻ってみな。']];
        if (f.va_te) return [['npc', 'normal', '絵を、指で覚えるな。足で覚えろ。……ばあさんたちは、そう言ってた。']];
        f.va_te = true;
        return [['npc', 'normal', 'ばあさんたちの砂絵は、子どものころ、浜で見た。……潮が来ると、すぐ消えちまう。'], ['npc', 'normal', 'だから、絵を足で覚えた。浜まで歩いて、同じ道を戻る。……それで、線がひとつになる。'], ['npc', 'normal', 'わしは年で、浜の端まで歩けんようになった。……若いのが、代わりに歩いてくれるとありがたいんだが。']];
      },
      shore(S) {
        const f = S.f;
        if (S.back && f.va_done) return [['me', '', '（夕方の浜。行きの足あとのとなりに、帰りの足あとが、ならんでいる）']];
        if (S.back) return [['me', '', '（夕方の浜。足あとが、波に消されていく）']];
        if (f.va_done) return [['me', '', '（浜の端。ここで、線は折り返す）']];
        if (!(f.va_me && f.va_ka && f.va_te)) return [['me', '', '（浜の端。白い砂の上に、波の線だけが引かれている）']];
        f.va_done = true;
        return [['me', '', '（浜の端まで来て、ふり返る。砂の上に、自分の足あとが、村から一本、続いている）'], ['me', '', '（この足あとのとなりを、戻りながら踏んでいけば……）'], ['me', '', '（行きの線と帰りの線が、村で、ひとつに閉じる。……道の砂絵は、往復の形だった）'], ['insight', '', '一本の線は、行って帰ってきて、やっと絵になる。']];
      }
    }
  });

// ---------------------------------------------------------------- 114 遠回りして帰ってきた豆（カカオの村の子が、はじめてチョコレートを食べる）
  C.push({
    id: 'ivorina', shape: '遠回りして帰ってきた豆', name: 'アイヴォリナ', sub: 'カカオの森の村', time: 'morning', screens: 5, far: 'rainforest_noon', farBack: 'twilight', timeBack: 'dusk', map: [6.8, -5.3],
    hill: '#3a6a40', ground: ['#a88060', '#886040', '#b89070'], tint: 'rgba(255,240,220,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['big_forest_tree', 1450, 330], ['rice_basket', 2250, 60], ['ship_crates', 3050, 80], ['cacao_tree', 3800, 260], ['palm', 4400, 300]],
    buildings: [['thatched_farm', 750, 0.85], ['adobe', 1750, 0.85], ['stable', 2750, 0.8]],
    npcs: [
      { id: 'kouassi', name: 'クワシ', actor: 'drummer', x: 950, face: 1 },
      { id: 'koffi', name: 'クワシの兄コフィ', actor: 'swimboy2', x: 1250, face: -1 },
      { id: 'akissi', name: '市場通いのアキシ', actor: 'market_woman', x: 2000, face: -1 },
      { id: 'yao', name: '組合のはかり番ヤオ', actor: 'na_elder', x: 3100, face: -1 }
    ],
    places: [{ id: 'cacao', name: 'カカオの木', x: 3950, verb: '見る' }],
    weather: { clear: 5, drizzle: 3, squall: 1 },
    animals: [['hen', 1300], ['chicks', 1400], ['dog_brown', 2600]],
    talk: {
      kouassi(S) {
        const f = S.f;
        if (S.back && f.iv_done) return [['npc', 'normal', 'はじめて食べた。……苦くて、甘くて、ちょっとだけ、干し棚のにおいがした。'], ['npc', 'normal', 'カエルの絵、これからも描く。……いつか、もっと遠くの子が、見つけるかもしれないから。']];
        if (S.back) return [['npc', 'normal', '……あの豆、どこまで行ったんだろう。']];
        if (f.iv_done) return [['npc', 'normal', 'ぼくのカエルが、写真に？ ……アキシおばさんのところへ、走ってくる！']];
        if (f.iv_ko) return [['npc', 'normal', 'カエルの絵は、ぼくだけのしるし。……だれにも言ってないよ。']];
        f.iv_ko = true;
        return [['me', '', '（男の子が、割ったカカオの実から、白い豆をかき出している）'], ['npc', 'normal', 'カカオの豆を干すのが、ぼくの仕事。……でも、チョコレートって、食べたことがないんだ。'], ['npc', 'normal', 'この豆が遠くで何になるのか、だれも知らない。だから袋のすみに、こっそりカエルの絵を描いて出すんだ。'], ['npc', 'normal', '兄ちゃんは、カカオなんかやめて、町で働けって言う。……ぼく、この木が好きなのに。']];
      },
      koffi(S) {
        const f = S.f;
        if (S.back && f.iv_done) return [['npc', 'normal', 'クワシに、ひとかけ、もらった。……町で売ってるのより、うまい気がした。'], ['npc', 'normal', 'カカオをやめろって言ったのは、取り消さない。……でも、町で働いたら、あいつの豆のチョコを、買って帰ってやる。']];
        if (S.back) return [['npc', 'normal', 'あしたから、町の工場だ。……弟の木は、あいつにまかせる。']];
        if (f.iv_done) return [['npc', 'normal', 'カエル？ ……あいつ、まだ描いてたのか。おれが教えたんだ、あの描き方。']];
        if (f.iv_kf) return [['npc', 'normal', '弟は、この木が好きなんだ。……おれも、昔はそうだった。']];
        f.iv_kf = true;
        return [['npc', 'normal', 'クワシの兄の、コフィだ。あしたから、町の工場で働く。'], ['npc', 'normal', '豆をいくら干しても、それが何になるのか、だれも知らない。……カカオじゃ、先が見えないんだよ。']];
      },
      akissi(S) {
        const f = S.f;
        if (S.back && f.iv_done) return [['npc', 'normal', 'クワシに、いちばん大きいかけらをあげたのよ。……だって、あの子の豆だもの。'], ['npc', 'normal', '来週も、町で一枚買ってくる。……今度は、兄ちゃんのぶんもね。']];
        if (S.back) return [['npc', 'normal', '町の市場は、遠いのよ。……でも、帰り道は、いつも少し早く感じるの。']];
        if (f.iv_done) return [['npc', 'normal', 'あのカエル、クワシの？ ……じゃあ、このチョコレート、あの子のところへ帰ってきたのね。']];
        if (f.iv_ak) return [['npc', 'normal', '包み紙の写真のこと？ ……組合のヤオに見せてあるの。']];
        f.iv_ak = true;
        return [['npc', 'normal', 'わたしは毎週、町の市場まで、果物を売りに行くの。'], ['npc', 'normal', '町の店で、チョコレートを一枚買ってきたのよ。高かったわ。……村の子に、ひとかけずつと思ってね。'], ['npc', 'normal', 'でも、包み紙の裏に、写真があってね。……どこかで見た袋なの。組合のヤオに、見てもらってる。']];
      },
      yao(S) {
        const f = S.f;
        if (S.back && f.iv_done) return [['npc', 'normal', '組合の帳面に、カエルの絵を描いておいた。……これからは、あれが、この村の豆のしるしだ。']];
        if (S.back) return [['npc', 'normal', '日が落ちると、はかりの針が見えん。……きょうは、おしまいだ。']];
        if (f.iv_done) return [['npc', 'normal', 'あのカエル、クワシか。……三十年はかってきた豆が、はじめて顔を見せた気がするよ。']];
        if (f.iv_ya) return [['npc', 'normal', '袋のすみのカエル……どこかで、見た気がするんだがなあ。']];
        f.iv_ya = true;
        return [['npc', 'normal', 'わしは、カカオの組合で、袋の重さをはかって三十年。……自分のはかった豆が何になったか、見たことはない。'], ['npc', 'normal', 'アキシの包み紙、見てくれ。裏の写真に、この組合の袋が写ってる。どこの豆か、わかるようにだとさ。'], ['npc', 'normal', '袋のすみに、カエルのいたずら書きがある。……だれのしわざか、わしには見当がつかん。']];
      },
      cacao(S) {
        const f = S.f;
        if (S.back && f.iv_done) return [['me', '', '（夕方のカカオの木。干し棚の木箱に、新しいカエルの絵がふえている）']];
        if (S.back) return [['me', '', '（夕方のカカオの木。実が、幹にじかに、ぶら下がっている）']];
        if (f.iv_done) return [['me', '', '（カカオの実が、幹にじかに、いくつもなっている）']];
        if (!(f.iv_ko && f.iv_ak && f.iv_ya)) return [['me', '', '（森の中のカカオの木。そばに、豆を干す棚がある）']];
        f.iv_done = true;
        return [['me', '', '（カカオの木の下の干し棚。そばの木箱に、子どもの描いたカエルの絵）'], ['me', '', '（包み紙の写真の袋にあったカエルと、同じカエルだ）'], ['me', '', '（この木の豆は、海をわたってチョコレートになり、町の店に並んで、またこの村へ帰ってきた）'], ['insight', '', '遠くへ行った豆は、形を変えて、帰ってきた。']];
      }
    }
  });

// ---------------------------------------------------------------- 115 聖人さまが疲れる場所（毎年、みんなで決めていた）
  C.push({
    id: 'sicilina', shape: '聖人さまが疲れる場所', name: 'シチリナ', sub: '坂の祭りの町', time: 'morning', screens: 5, far: 'vineyard_morning', farBack: 'twilight', timeBack: 'dusk', map: [37.2, 14.5],
    hill: '#7a7a58', ground: ['#c8b898', '#a89878', '#d8c8a8'], tint: 'rgba(255,245,225,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 270], ['wall_flowers', 1350, 100], ['stone_well', 2300, 90], ['saint_float', 3230, 150], ['tree_olive', 3700, 280], ['castle_flag', 4300, 200]],
    buildings: [['it_townhouse', 750, 0.85], ['med_white', 1650, 0.85], ['bakery', 2850, 0.9], ['it_tuscan', 3850, 0.8]],
    npcs: [
      { id: 'ninosc', name: 'ニーノ', actor: 'boy_cap', x: 950, face: 1 },
      { id: 'salvo', name: '担ぎ手の頭サルヴァトーレ', actor: 'smith', x: 2000, face: -1 },
      { id: 'concetta', name: 'パン屋のコンチェッタばあさん', actor: 'granny_apron', x: 2750, face: 1 }
    ],
    places: [{ id: 'saint', name: '坂の練習', x: 3150, verb: '担ぐ' }],
    weather: { clear: 8, wind: 2 },
    animals: [['cat_orange', 1300], ['dog_brown', 2350], ['donkey', 3600]],
    talk: {
      ninosc(S) {
        const f = S.f;
        if (S.back && f.sc_done) return [['npc', 'normal', 'わかった！ 聖人さまは、パンじゃなくて、ばあちゃんに会いたかったんだ。'], ['npc', 'normal', '……でも、ぼくも、「聖人さまが疲れた」ってことにしておく。来年、ぼくが頭になっても、ね。']];
        if (S.back) return [['npc', 'normal', '……やっぱり、重いから止まるんだと思うけどなあ。']];
        if (f.sc_done) return [['npc', 'normal', '止まる場所は、決まってた？ ……ずるい！ ぼくにも、教えてくれればいいのに。']];
        if (f.sc_ni) return [['npc', 'normal', '担ぎ手が、ひとり足りないの。……旅の人、背は足りてるよね？']];
        f.sc_ni = true;
        return [['me', '', '（男の子が、坂の上の教会を見上げて、肩をぐるぐる回している）'], ['npc', 'normal', 'あしたの祭りで、聖人さまの像を、坂の上の教会まで担いでいくの。ぼく、今年から見習い！'], ['npc', 'normal', '像は、毎年、パン屋の前で、ぴたっと止まる。おじさんたちは「聖人さまがパンを食べたがってる」って言うんだ。'], ['npc', 'normal', 'ぼくは、ただ重いからだと思う。……それより、担ぎ手がひとり足りないの。旅の人、練習に入ってくれない？']];
      },
      salvo(S) {
        const f = S.f;
        if (S.back && f.sc_done) return [['npc', 'normal', '練習の飛び入り、助かったよ。……あしたも、パン屋の前で、きっかり三分だ。'], ['npc', 'normal', 'わしの親父の代から、ずっとそうだ。……ばあさんには、ないしょだぞ。']];
        if (S.back) return [['npc', 'normal', '……あしたは、ひとり足りないまま、担ぐしかないか。']];
        if (f.sc_done) return [['npc', 'normal', '見たな。……聖人さまは、毎年、ちょうどあそこで、お疲れになるのさ。']];
        if (f.sc_sa) return [['npc', 'normal', '練習は、パン屋の先の坂でやる。……肩に、布を一枚あてておけ。']];
        f.sc_sa = true;
        return [['npc', 'normal', 'わしが担ぎ手の頭だ。ピーノが足をくじいて、ひとり足りん。……あんた、肩を貸してくれるか。'], ['npc', 'normal', 'パン屋の前で止まる理由？ 聖人さまに聞いてくれ。……ただ、止まるのは、きっかり三分だ。'], ['npc', 'normal', 'ひとり足りないまま担いだら、坂の途中で、像がかたむく。……三分どころか、祭りが止まっちまう。']];
      },
      concetta(S) {
        const f = S.f;
        if (S.back && f.sc_done) return [['npc', 'normal', '練習で、聖人さまが、うちの前でお疲れになったんですって？ ……ありがたいこと。'], ['npc', 'normal', '……ほんとはね、知ってるのよ。五十年前、最初に「止まれ」って言ったのは、うちの夫だもの。'], ['npc', 'normal', 'だから、わたしも、知らないふりをしてるの。……おたがいさまね。あしたは、いちばん大きなパンを焼くわ。']];
        if (S.back) return [['npc', 'normal', '夕方は、あしたのパン種を、ねかせておく時間なの。']];
        if (f.sc_done) return [['npc', 'normal', 'あら、聖人さま、きょうもお疲れ？ ……パン、もうひとつ持っていって。']];
        if (f.sc_co) return [['npc', 'normal', '聖人さまは、毎年、ちょうど、うちの前で、疲れてくださるのよ。']];
        f.sc_co = true;
        return [['npc', 'normal', 'いらっしゃい。わたしはもう、足が悪くてね。坂の上の教会まで、のぼれないの。'], ['npc', 'normal', 'でも、ありがたいことに、聖人さまのほうから、毎年、うちの前まで来てくださるのよ。'], ['npc', 'normal', 'ちょうど、うちの前でお疲れになるの。……ふしぎよねえ。五十年、一度も外れたことがないの。']];
      },
      saint(S) {
        const f = S.f;
        if (S.back && f.sc_done) return [['me', '', '（夕方の坂。担ぎ台が、パン屋の壁に立てかけてある。台の上に、パンくずがひとつ）']];
        if (S.back) return [['me', '', '（夕方の坂。教会の鐘が、坂の下まで響いてくる）']];
        if (f.sc_done) return [['me', '', '（坂の石だたみに、担ぎ手の足あとがならんでいる。パン屋の前だけ、足あとが深い）']];
        if (!(f.sc_ni && f.sc_sa && f.sc_co)) return [['me', '', '（急な坂。担ぎ手たちが、木の台をかついで、練習している）']];
        f.sc_done = true;
        return [['me', '', '（担ぎ台の、空いた場所に肩を入れる。……重い。坂を、一歩ずつのぼる）'], ['me', '', '（パン屋の前に来ると、頭のサルヴァトーレが、小声で「止まれ」と言った）'], ['me', '', '（店の奥から、ばあさんが出てきて、台に焼きたてのパンを供えた。……担ぎ手は、だれも息を切らしていない）'], ['insight', '', '聖人さまが疲れる場所は、毎年、みんなで決めていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 116 こわいものに顔をつける（形にすると、運べる大きさになる）
  C.push({
    id: 'balina', shape: 'こわいものに顔をつける', name: 'バリナ', sub: '鬼の人形の村', time: 'morning', screens: 5, far: 'rice_terraces_morning', farBack: 'twilight', timeBack: 'dusk', map: [-8.5, 115.3],
    hill: '#4a7a48', ground: ['#b8a888', '#988868', '#c8b898'], tint: 'rgba(255,245,230,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['stone_lantern', 1350, 90], ['temple_gold', 2350, 220], ['palm', 3200, 300], ['ogoh_father', 3800, 190, null, 1], ['ogoh_glasses', 4100, 165, null, 1], ['ogoh_night', 1150, 120, (f, back) => f.bl_done], ['tree_old_roots', 4450, 300]],
    buildings: [['thatched_farm', 750, 0.85], ['stilt_house', 1700, 0.8], ['thatched_farm', 3350, 0.8]],
    npcs: [
      { id: 'wayan', name: 'ワヤン', actor: 'boy_kite', x: 950, face: 1 },
      { id: 'nyoman', name: 'お供えを編むニョマンばあちゃん', actor: 'aodai', x: 2000, face: -1 },
      { id: 'ketut', name: '青年団のクトゥット', actor: 'islandboy', x: 3050, face: -1 }
    ],
    places: [{ id: 'bale', name: '集会所のオゴオゴ', x: 3950, verb: '見る' }],
    weather: { clear: 6, drizzle: 3, squall: 1 },
    animals: [['rooster', 1300], ['dog_brown', 2600], ['duck', 3400]],
    talk: {
      wayan(S) {
        const f = S.f;
        if (S.back && f.bl_done) return [['npc', 'normal', '燃やしたよ！ ぼくの鬼は、目が星で、口がなかった。……夜の顔にしたの。'], ['npc', 'normal', 'あした、暗くても、空を見る。……あの顔が、上にいるから。']];
        if (S.back) return [['npc', 'normal', '……顔のない鬼じゃ、行列に出られないよ。']];
        if (f.bl_done) return [['npc', 'normal', 'こわいものに、知ってる顔を？ ……ぼくのこわいのは、夜だ。夜の顔なら、描ける！']];
        if (f.bl_wa) return [['npc', 'normal', 'こわいものって、どんな顔をしてるんだろう。']];
        f.bl_wa = true;
        return [['me', '', '（男の子が、竹で組んだ大きな人形の前で、筆を持ったまま固まっている）'], ['npc', 'normal', 'これはオゴオゴ。こわい鬼の人形を作って、今夜、村じゅうをねり歩いて、最後に燃やすの。'], ['npc', 'normal', 'みんな、自分のこわいものを、鬼にするんだ。……ぼくのだけ、まだ顔がないの。'], ['npc', 'normal', 'あしたは、島じゅうで灯りを消して、一日だまってる日。……まっ暗なのが、こわいんだ。']];
      },
      nyoman(S) {
        const f = S.f;
        if (S.back && f.bl_done) return [['npc', 'normal', 'あの子の鬼の目、わたしの花だったのよ。燃えるとき、いちばん明るかった。'], ['npc', 'normal', 'あした、あの子が手を引いて、庭に出てくれるって。……星の数を、かわりに数えてくれるそうよ。']];
        if (S.back) return [['npc', 'normal', '日が暮れると、お供えの線香の煙が、まっすぐ上るの。']];
        if (f.bl_done) return [['npc', 'normal', '夜の顔？ ……あの子らしいわね。'], ['npc', 'normal', 'お供えの黄色い花を、あの子に分けてくる。……鬼の目には、あの花が、いちばん光るのよ。']];
        if (f.bl_ny) return [['npc', 'normal', 'お供えの花は、あしたの分まで、きょうのうちに編んでおくの。']];
        f.bl_ny = true;
        return [['npc', 'normal', 'わたしは、毎朝、ヤシの葉で、小さなお供えを編むの。'], ['npc', 'normal', 'あしたの静かな日？ ……子どものころ、まっ暗な空を見上げて、星の数にびっくりしたものよ。'], ['npc', 'normal', 'こわいものはね、見ないから、こわいの。……見てみると、案外、知ってる顔をしてるものよ。'], ['npc', 'normal', 'ただ、今年は目がかすんで、星が見えるかしらね。']];
      },
      ketut(S) {
        const f = S.f;
        if (S.back && f.bl_done) return [['npc', 'normal', '親父の鬼を燃やしたら、親父が、いちばん大きな声で歌ってたよ。'], ['npc', 'normal', 'あした、だまってる日に、親父のとなりに座ってみる。……しゃべらなきゃ、けんかにならん。']];
        if (S.back) return [['npc', 'normal', '行列は、日が落ちたら始まる。……火の用意だ。']];
        if (f.bl_done) return [['npc', 'normal', 'ワヤンの鬼に、顔ができそうか。……夜そのものを鬼にするとは、やるな。']];
        if (f.bl_ke) return [['npc', 'normal', '鬼の顔は、作ってるうちに、だんだん、こわくなくなる。……ふしぎなもんだ。']];
        f.bl_ke = true;
        return [['npc', 'normal', 'おれは村の青年団。いちばん大きいオゴオゴを作ってる。'], ['npc', 'normal', 'おれのこわいもの？ ……口うるさい親父さ。ほら、このひげ、そっくりだろ。'], ['npc', 'normal', 'なのに今朝、親父がこれを見て笑ったんだ。「おれは、こんなに男前じゃない」ってな。……こわいもんが笑うと、作りにくい。']];
      },
      bale(S) {
        const f = S.f;
        if (S.back && f.bl_done) return [['me', '', '（夕方の集会所。オゴオゴが、ひとつずつ担ぎ出されていく。いちばん小さいのは、星の目の鬼だ）']];
        if (S.back) return [['me', '', '（夕方の集会所。たいまつに、火がともりはじめた）']];
        if (f.bl_done) return [['me', '', '（親父のひげの鬼が、どこか、うれしそうに見える）']];
        if (!(f.bl_wa && f.bl_ny && f.bl_ke)) return [['me', '', '（集会所に、大きな鬼の人形がならんでいる。どれも、きばをむいている）']];
        f.bl_done = true;
        return [['me', '', '（集会所に、村じゅうのオゴオゴがならんでいる。どれも、きばをむいた、こわい顔）'], ['me', '', '（近くで見ると、親父のひげ、先生のめがね、雷の模様。……みんな、知ってる顔をしている）'], ['me', '', '（大きな鬼も、竹の骨でできていて、四人いれば、担いで運べる）'], ['insight', '', 'こわいものは、形にすると、運べる大きさになる。']];
      }
    }
  });

// ---------------------------------------------------------------- 117 やかんの笛で走る犬（犬が待っていたのは、いつものお茶の時間）
  C.push({
    id: 'wales', shape: 'やかんの笛で走る犬', name: 'ウェールナ', sub: '羊の谷の村', time: 'morning', screens: 5, far: 'autumn_morning', farBack: 'twilight', timeBack: 'dusk', map: [52.9, -3.9],
    hill: '#5a7a50', ground: ['#98a878', '#788858', '#a8b888'], tint: 'rgba(240,250,240,.05)', bscale: 1.0,
    props: [['tree_green', 400, 270], ['stone_wall_low', 1350, 80], ['haystack', 2400, 120], ['stone_wall_low', 3500, 80], ['nofence', 3900, 70], ['collie_lie', 4120, 45, (f, back) => back || !f.wl_done], ['collie_run', 4150, 55, (f, back) => !back && f.wl_done]],
    buildings: [['uk_terrace', 750, 0.85], ['thatched_farm', 1750, 0.85], ['sheep_pen', 2800, 0.8]],
    npcs: [
      { id: 'rhys', name: '見習い羊飼いのリース', actor: 'ranchhand', x: 950, face: 1 },
      { id: 'megan', name: 'グウィンの奥さんメーガン', actor: 'granny_nordic', x: 2000, face: -1 },
      { id: 'dafydd', name: '大会の審判ダヴィッド', actor: 'cowboy', x: 3050, face: -1 }
    ],
    places: [{ id: 'gate', name: '丘の門', x: 4000, verb: '待つ' }],
    weather: { clear: 5, wind: 3, drizzle: 2 },
    animals: [['sheep', 2600], ['sheep', 3300], ['crow', 1500]],
    talk: {
      rhys(S) {
        const f = S.f;
        if (S.back && f.wl_done) return [['npc', 'normal', 'ほんとに走った。やかんが鳴ったら、モットが、羊を一頭残らず集めてきた。'], ['npc', 'normal', 'あしたの大会、やかんを持っていく。……ぼくの口笛の練習は、そのあとでいいや。']];
        if (S.back) return [['npc', 'normal', '……あしたは、棄権かな。']];
        if (f.wl_done) return [['npc', 'normal', 'やかん？ モットが、やかんの音で走るの？ ……そんなばかな。見てくる！']];
        if (f.wl_rh) return [['npc', 'normal', 'ピーッ……フーッ。……やっぱり、出ない。']];
        f.wl_rh = true;
        return [['me', '', '（若い男の人が、指を口にくわえて、何度も吹いている。……音が、出ない）'], ['npc', 'normal', 'ぼくはリース。グウィンじいさんの牧羊犬、モットをあずかったんだ。あしたは、牧羊犬の大会。'], ['npc', 'normal', 'じいさんは、口笛ひとつで、モットに羊を集めさせた。……ぼくは、口笛が吹けない。'], ['npc', 'normal', 'じいさんが町の施設に入ってから、モットは、丘の門の前で寝てばかり。ぼくの声なんか、聞きもしない。']];
      },
      megan(S) {
        const f = S.f;
        if (S.back && f.wl_done) return [['npc', 'normal', 'あしたは、やかんを二つ用意するわ。ひとつは大会に、ひとつは、わたしのお茶に。'], ['npc', 'normal', '大会のあと、モットを連れて、あの人に会いに行くの。……やかんも、持ってね。']];
        if (S.back) return [['npc', 'normal', 'ひとりのお茶は、ぬるくなるのが早いの。']];
        if (f.wl_done) return [['npc', 'normal', 'モットが、やかんで？ ……そうね、あの人の口笛、やかんにそっくりだったもの。']];
        if (f.wl_me) return [['npc', 'normal', 'やかんが鳴ったら、いらっしゃい。……あら、もうすぐ四時ね。']];
        f.wl_me = true;
        return [['npc', 'normal', 'グウィンの家内の、メーガンよ。お茶でもどう？ やかんを、火にかけてくるわね。'], ['npc', 'normal', 'あの人は毎日四時に、紅茶をいれながら、窓から口笛を吹いて、モットを呼んでたの。'], ['npc', 'normal', 'あの人が施設に入ってからも、四時になると、やかんを火にかけちゃうの。……飲む人も、いないのにね。']];
      },
      dafydd(S) {
        const f = S.f;
        if (S.back && f.wl_done) return [['npc', 'normal', 'やかんの持ちこみ、正式に認めた。……規則を書いたのは、おれだからな。'], ['npc', 'normal', 'グウィンにも知らせてやろう。あいつ、施設のベッドで、腹をかかえて笑うぞ。']];
        if (S.back) return [['npc', 'normal', '夕方の谷は、羊の声が、よく響く。']];
        if (f.wl_done) return [['npc', 'normal', 'やかん？ ……規則には、笛は「音さえ出りゃ、何でもいい」と書いてある。ははは！']];
        if (f.wl_da) return [['npc', 'normal', '笛の規則？ ……音さえ出りゃ、何でもいいことになってる。']];
        f.wl_da = true;
        return [['npc', 'normal', 'おれは、あしたの大会の審判だ。グウィンとは五十年、勝ったり負けたりの仲でな。……今年は、張り合う相手がおらん。'], ['npc', 'normal', 'グウィンの口笛は、ちょっと変わっててな。高くて、だんだん大きくなる。ピー、ピーッ、ピーーッてな。'], ['npc', 'normal', 'リースが棄権したら、大会がつまらん。……審判は公平でなきゃいかんが、それくらいは言ってもいいだろう。']];
      },
      gate(S) {
        const f = S.f;
        if (S.back && f.wl_done) return [['me', '', '（夕方の丘の門。モットが、羊の囲いの前で、満足そうに寝そべっている）']];
        if (S.back) return [['me', '', '（夕方の丘。門の前で、白黒の犬が、谷の下をじっと見ている）']];
        if (f.wl_done) return [['me', '', '（羊は、みんな門の中。モットは、谷の下の家のほうを、まだ見ている）']];
        if (!(f.wl_rh && f.wl_me && f.wl_da)) return [['me', '', '（丘の門の前で、白黒の犬が、あごを前足にのせて寝そべっている）']];
        f.wl_done = true;
        return [['me', '', '（四時。谷の下の家から、やかんの音。ピー、ピーッ、ピーーッ）'], ['me', '', '（犬が、はね起きた。風のように丘をかけて、羊を一頭残らず、門の中へ集めていく）'], ['me', '', '（集め終えると、犬は、谷の下の家の窓を見上げて、しっぽをふった）'], ['insight', '', '犬が待っていたのは、口笛じゃなく、いつものお茶の時間だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 118 まだ咲いていない場所（乾いた砂漠に、帰り道だけ花が咲く）
  C.push({
    id: 'atacama', pace: 'dense', shape: 'まだ咲いていない場所', name: 'アタカマナ', sub: '乾いた砂の村', time: 'morning', screens: 5, far: 'red_rocks_noon', farBack: 'flower', timeBack: 'dusk', map: [-22.9, -68.2],
    weatherBack: { drizzle: 6, clear: 2 },
    hill: '#9a7a58', ground: ['#d0a878', '#b08858', '#e0b888'], tint: 'rgba(255,240,220,.05)', bscale: 1.0,
    props: [['cactus', 400, 180], ['rock2', 1350, 100], ['cactus', 2300, 160], ['rock', 3300, 60], ['cairn_built', 3900, 110], ['cactus', 4400, 170], ['observatory', 2250, 200], ['desert_bloom1', 3350, 45, (f, back) => back && f.at_done], ['desert_bloom2', 3750, 45, (f, back) => back && f.at_done], ['desert_bloom3', 4150, 45, (f, back) => back && f.at_done], ['desert_bloom2', 2700, 40, (f, back) => back && f.at_done], ['desert_bloom1', 1300, 40, (f, back) => back && f.at_done]],
    buildings: [['adobe', 750, 0.85], ['adobe', 1750, 0.8], ['adobe', 2850, 0.8]],
    npcs: [
      { id: 'antu', name: 'アントゥ', actor: 'cholita', x: 950, face: 1 },
      { id: 'luisat', name: '天文台のルイス', actor: 'researcher', x: 2000, face: -1 },
      { id: 'mamani', name: 'リャマ飼いのママニじいさん', actor: 'andean_man', x: 3050, face: -1 }
    ],
    places: [{ id: 'riverbed', name: '涸れ川の底', x: 3950, verb: '見る' }],
    weather: { clear: 9, wind: 1 },
    animals: [['llama', 2600], ['llama', 3300], ['crow', 1500]],
    talk: {
      antu(S) {
        const f = S.f;
        if (S.back && f.at_done) return [['npc', 'normal', '咲いた！ ……雨のあと、砂のあいだから、紫の花が、いっせいに。'], ['npc', 'normal', 'ルイスさんが、雨の来る時間を教えてくれたから、家で待ってたの。……おじいちゃん、泣いてた。'], ['npc', 'normal', '町の学校へ、この花の写真を持っていくの。']];
        if (S.back) return [['npc', 'normal', '雨だ……。でも、咲くのは、ずっと先なんでしょ。']];
        if (f.at_done) return [['npc', 'normal', '種が、ころりと？ ……ほんとに、砂の下で待ってたんだ。']];
        if (f.at_an) return [['npc', 'normal', 'ここの砂、ずっと見てても、なんにも生えてこないよ。']];
        f.at_an = true;
        return [['me', '', '（女の子が、乾いた砂を、手のひらから、さらさらこぼしている）'], ['npc', 'normal', 'ここは、世界でいちばん雨が降らないところなんだって。'], ['npc', 'normal', 'おじいちゃんは、「何年かに一度、砂漠いちめんに花が咲く」って言う。……わたし、一度も見たことない。'], ['npc', 'normal', 'あさってから、町の学校の寮に入るの。……花なんて、きっと、おじいちゃんのつくり話よ。']];
      },
      luisat(S) {
        const f = S.f;
        if (S.back && f.at_done) return [['npc', 'normal', '観測は、雨で中止だ。……十年ぶりに、空を見ないで、地面を見ているよ。'], ['npc', 'normal', '星の種類は、ぜんぶ言える。でも、この花の名前は、知らなかった。……アントゥに、教わったよ。']];
        if (S.back) return [['npc', 'normal', '雨雲だ。……観測は、中止だな。']];
        if (f.at_done) return [['npc', 'normal', '天気図だと、雨雲は夕方、ちょうどこの谷を通る。……観測にはこまるが、あの子には、間に合うな。'], ['npc', 'normal', 'アントゥに、夕方は家にいろと伝えておくよ。……星より、こっちのほうが、めずらしいからね。']];
        if (f.at_lu) return [['npc', 'normal', '天気図を見るかい？ ……今夜、十年ぶりに、雲が来るかもしれない。']];
        f.at_lu = true;
        return [['npc', 'normal', '天文台のルイスだ。ここは空が乾いているから、星が、世界でいちばんよく見える。'], ['npc', 'normal', 'ところが、天気図を見たら、今夜、十年ぶりに雨雲が来そうなんだ。……観測が、だいなしだよ。'], ['npc', 'normal', '村の人は、雨だ雨だと、よろこんでる。……星を見る仕事で、雲をよろこべないのは、ちょっと、さびしいね。']];
      },
      mamani(S) {
        const f = S.f;
        if (S.back && f.at_done) return [['npc', 'normal', '……咲いたな。わしも、子どものころに一度、見たきりだ。'], ['npc', 'normal', '旅の人が歩いたところだけ、砂の殻が割れて、雨がしみた。……だから、足あとに沿って咲いたんだ。'], ['npc', 'normal', 'アントゥに、つくり話じゃなかったと、言わんですんだ。……花が、かわりに言ってくれた。']];
        if (S.back) return [['npc', 'normal', '雨のにおいだ。……砂が、息をしはじめた。']];
        if (f.at_done) return [['npc', 'normal', '種を見たか。……わしは、花より先に、あれを見せてやりたかったんだ。']];
        if (f.at_ma) return [['npc', 'normal', '涸れ川の底を、指でかいてみな。……砂は、うそをつかん。']];
        f.at_ma = true;
        return [['npc', 'normal', 'リャマ飼いのママニだ。……アントゥは、わしの話を、つくり話だと思っとる。'], ['npc', 'normal', 'この砂の下には、種が眠っとる。十年でも、二十年でも、雨を待ってな。'], ['npc', 'normal', 'あの子が町へ行く前に、ひと目、見せてやりたかった。……だが、雨は、人の都合では降らん。']];
      },
      riverbed(S) {
        const f = S.f;
        if (S.back && f.at_done) return [['me', '', '（雨上がりの涸れ川。紫の花が、行きに歩いた足あとに沿って、点々と咲いている）']];
        if (S.back) return [['me', '', '（夕方の雨が、乾いた川底に、しみこんでいく）']];
        if (f.at_done) return [['me', '', '（種を、もとの砂の中へ、そっと戻した）']];
        if (!(f.at_an && f.at_lu && f.at_ma)) return [['me', '', '（ひびわれた川の底。草一本、生えていない）']];
        f.at_done = true;
        return [['me', '', '（ひびわれた川の底。歩くと、殻のようにかたい砂の表面が、足の下でくずれる）'], ['me', '', '（指で、砂を少しかいてみる）'], ['me', '', '（小さな、かたい種が、ころりと出てきた。ひとつ、またひとつ。……砂の中は、種だらけだ）'], ['me', '', '（山のむこうから、湿った風。遠くで、雲が、ゆっくり近づいてくる）'], ['insight', '', 'なにもない場所は、まだ咲いていない場所だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 119 砂は魚がつくる（島の大工は、水の中にいた）
  C.push({
    id: 'maldiva', shape: '砂は魚がつくる', name: 'モルディナ', sub: '白い砂の島', time: 'noon', screens: 5, far: 'sea_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [4.2, 73.5],
    hill: '#5a8a68', ground: ['#f0e8d0', '#d8d0b8', '#fff8e0'], tint: 'rgba(240,255,255,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['stool', 1350, 40], ['palm', 2300, 320], ['ship_boat', 3150, 90], ['pier', 3900, 80], ['palm', 4450, 300]],
    buildings: [['sea_twostory', 750, 0.85], ['sea_shop', 1750, 0.85], ['sea_stilt', 2750, 0.8]],
    npcs: [
      { id: 'aminath', name: 'アミナト', actor: 'hijab', x: 950, face: 1 },
      { id: 'musa', name: '浜のムーサじいさん', actor: 'in_elder', x: 2000, face: -1 },
      { id: 'alimd', name: '漁師のアリ', actor: 'fisherboy', x: 3050, face: -1 }
    ],
    places: [{ id: 'jetty', name: '桟橋の先', x: 3950, verb: 'のぞく' }],
    weather: { clear: 8, wind: 2 },
    animals: [['crow', 1300], ['cat_white', 2400], ['turtle', 4200]],
    talk: {
      aminath(S) {
        const f = S.f;
        if (S.back && f.md_done) return [['npc', 'normal', 'ほんとだった！ 魚がガリッてかじって、白い砂を、ふわって出したの。……笑っちゃった。'], ['npc', 'normal', 'アリおじさんが、錨をおろす場所を、砂の上にかえてくれたの。……島の大工さんの家を、こわさないように。']];
        if (S.back) return [['npc', 'normal', '……杭の印、またひとつ、下にずらさなきゃ。']];
        if (f.md_done) return [['npc', 'normal', '魚が、砂を？ ……おしりから？ 見てくる！']];
        if (f.md_am) return [['npc', 'normal', '杭の印、来年は、どこになるんだろう。']];
        f.md_am = true;
        return [['me', '', '（女の子が、浜の杭に、自分の背の高さで印をつけている）'], ['npc', 'normal', '去年は、この杭のところまで、砂浜があったの。……いまは、波が来てる。'], ['npc', 'normal', '島が、だんだん小さくなってる。うちの家、浜のすぐそばなの。'], ['npc', 'normal', 'ムーサじいちゃんは、「砂は、魚がつくる」って言うの。……そんなわけないよね。']];
      },
      musa(S) {
        const f = S.f;
        if (S.back && f.md_done) return [['npc', 'normal', 'アミナトに手を引かれて、桟橋の先まで行ったよ。……二十年ぶりに、大工の顔を見た。'], ['npc', 'normal', 'アミナトが、魚の話を、学校でするそうだ。……七十年分の話を、あの子は、ひと晩で覚えおった。']];
        if (S.back) return [['npc', 'normal', '夕方の浜は、砂が、いちばん白く見える。']];
        if (f.md_done) return [['npc', 'normal', '聞こえたか、ガリッという音。……あれが、島の大工の音だ。'], ['npc', 'normal', 'よし、わしも、杖をついて桟橋まで行ってみるか。……泳げんでも、のぞくことはできる。']];
        if (f.md_mu) return [['npc', 'normal', '桟橋の先から、水の中をのぞいてみな。……耳をすませてな。']];
        f.md_mu = true;
        return [['npc', 'normal', 'わしは、この島で七十年、砂を見てきた。……この白い砂、どこから来ると思う？'], ['npc', 'normal', '魚さ。くちばしみたいな歯の魚が、サンゴをかじって、細かい砂にして出す。島は、魚がつくったんだ。'], ['npc', 'normal', 'だが近ごろは、その魚の住むサンゴが、錨でこわれる。……わしは、もう泳げん。孫に、見せてやれんのだ。']];
      },
      alimd(S) {
        const f = S.f;
        if (S.back && f.md_done) return [['npc', 'normal', '錨をおろす場所を、砂地に変えた。……餌のとれ方は、ちょっと悪いけどな。'], ['npc', 'normal', '魚が砂を出すとこ、おれも、はじめてちゃんと見た。……島の大工に、悪いことしたよ。']];
        if (S.back) return [['npc', 'normal', '夕方は、錨を上げて、帰る時間だ。']];
        if (f.md_done) return [['npc', 'normal', '魚が、ほんとに砂を……？ じゃあ、おれの錨は、島の大工の家を、こわしてたのか。']];
        if (f.md_al) return [['npc', 'normal', '錨は、毎朝、同じ岩場におろす。……そのほうが、楽だからな。']];
        f.md_al = true;
        return [['npc', 'normal', 'おれは漁師のアリ。毎朝、あの岩場に錨をおろして、カツオ釣りの餌をとる。'], ['npc', 'normal', '魚が砂をつくる？ ……ムーサじいさんの話は、半分は、ほら話さ。'], ['npc', 'normal', 'でも、岩場のサンゴが、年々白くくずれていくのは、ほんとだ。……おれの錨のせいだって言うやつもいる。']];
      },
      jetty(S) {
        const f = S.f;
        if (S.back && f.md_done) return [['me', '', '（夕方の桟橋。砂地に、新しい錨のあと。サンゴのまわりで、魚が、まだかじっている）']];
        if (S.back) return [['me', '', '（夕方の桟橋。水の中で、なにかが、ガリッと鳴った）']];
        if (f.md_done) return [['me', '', '（ガリッ。……また、ふわっ）']];
        if (!(f.md_am && f.md_mu && f.md_al)) return [['me', '', '（桟橋の先。すきとおった水の下に、サンゴが見える）']];
        f.md_done = true;
        return [['me', '', '（桟橋の先から、すきとおった水の中をのぞく。サンゴのあいだを、青と緑の魚が泳いでいる）'], ['me', '', '（ガリッ、ガリッ。魚が、サンゴをかじる音が、水の中から聞こえてくる）'], ['me', '', '（……と、魚のおしりから、白い砂が、ふわっと出た。思わず、笑ってしまう）'], ['insight', '', '島の砂は、魚が少しずつ、つくり足していた。']];
      }
    }
  });

// ---------------------------------------------------------------- 120 まだ見えない太陽（暗い季節の終わりは、空の色から先に来る）
  C.push({
    id: 'alaskana', shape: 'まだ見えない太陽', name: 'アラスカナ', sub: '長い夜の町', time: 'night', screens: 5, far: 'aurora_night', farBack: 'drift_ice_morning', timeBack: 'morning', map: [71.3, -156.8],
    hill: '#5a6a7a', ground: ['#e0e8f0', '#c0ccd8', '#f0f4f8'], tint: 'rgba(200,220,255,.06)', bscale: 1.0,
    props: [['pine_snow', 400, 280], ['iso_cabin_snow', 1300, 160], ['signboard', 1900, 100], ['igloo_shell', 3200, 90], ['pine_snow', 4450, 290]],
    buildings: [['nordic_red', 750, 0.85], ['lumber_hut', 1650, 0.85], ['house_small', 2700, 0.8]],
    npcs: [
      { id: 'nanuq', name: 'ナヌク', actor: 'eskimo', x: 950, face: 1, leaveWhen: f => f.ak_parka, leaveDir: 1 },
      { id: 'ray', name: '夜の店のレイ', actor: 'grocer', x: 1850, face: -1 },
      { id: 'aana', name: 'アーナばあちゃん', actor: 'ru_granny', x: 2850, face: -1 },
      { id: 'nanuq2', name: 'ナヌク', actor: 'eskimo', x: 3750, face: 1, when: f => f.ak_parka }
    ],
    places: [{ id: 'bluff', name: '南の浜', x: 4050, verb: '待つ' }],
    weather: { clear: 6, snow: 3, wind: 1 },
    animals: [['dog_husky', 1450], ['dog_husky', 3350]],
    talk: {
      nanuq(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……妹、太陽、見られなかった。']];
        if (f.ak_na) return [['npc', 'normal', 'ばあちゃん、まだ縫ってるかなあ。']];
        f.ak_na = true;
        return [['me', '', '（男の子が、まっ暗な空の南のほうを、何度も見ている）'], ['npc', 'normal', 'もうすぐ、六十五日ぶりに、太陽が少しだけ出るんだ。'], ['npc', 'normal', '妹は、暗い季節に生まれたから、まだ一度も太陽を見たことがない。……最初の太陽を、ぼくが見せてやるんだ。'], ['npc', 'normal', 'でも、母さんが「毛皮の上着ができるまで、外はだめ」って。……ばあちゃんの上着、まだできてないんだ。']];
      },
      nanuq2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'のぼった！ 妹が、目を細めて、手をのばしたんだ。……つかめると思ったのかな。'], ['npc', 'normal', '来年は、妹が、ぼくをここへ連れてくるって。……まだ、しゃべれないけどね。']];
        if (f.ak_done) return [['npc', 'normal', '空、どんどん桃色になってく。……妹、目を、まんまるにしてる。']];
        if (f.ak_n2) return [['npc', 'normal', '妹、毛皮の中で、もぞもぞしてる。……もうすぐだよ。']];
        f.ak_n2 = true;
        return [['me', '', '（ナヌクが、毛皮にくるんだ赤ちゃんを抱いて、浜まで走ってきた）'], ['npc', 'normal', '上着、できた！ ……ありがとう。ばあちゃんが、旅の人が糸を運んでくれたって。'], ['npc', 'normal', '空の南のほう、見て。……まだ太陽はないのに、色が、ちょっとだけ変わってる。']];
      },
      ray(S) {
        const f = S.f;
        if (S.back && f.ak_done) return [['npc', 'normal', 'どうだった、赤ん坊の顔は。……目を細めて、手をのばした？ ははは、サングラスより、いい顔だ。']];
        if (S.back) return [['npc', 'normal', '……太陽、きょうは、雲のむこうだったか。']];
        if (f.ak_done) return [['npc', 'normal', '浜の空が、明るくなってきたって？ ……サングラス、ひとつ、ナヌクにやってくれ。']];
        if (f.ak_parka) return [['npc', 'normal', 'ばあさんの上着、できたか。……なら、浜は、ひとり多いな。']];
        if (f.ak_ra) return [['npc', 'normal', 'サングラスは、ほんとに売れるんだ。毎年な。']];
        f.ak_ra = true;
        return [['npc', 'normal', 'よう、旅の人。夜の店へようこそ。……サングラスはいかが？ 六十五日ぶりの太陽は、まぶしいぞ。'], ['npc', 'normal', 'アーナばあさんの家へ行くなら、この太い糸を持っていってくれ。……ばあさん、寒さで買いに来られなかったんだ。'], ['npc', 'normal', '代金はいらん。そのかわり、赤ん坊が太陽を見た顔を、あとで教えてくれ。……おれは、店番で行けないんだ。']];
      },
      aana(S) {
        const f = S.f;
        if (S.back && f.ak_done) return [['npc', 'normal', 'ナヌクから聞いたわ。赤ちゃんが、太陽に手をのばしたって。……わたしの母さんも、同じことを言ってた。']];
        if (S.back) return [['npc', 'normal', '……上着、間に合わなかったわね。']];
        if (f.ak_done) return [['npc', 'normal', '空の色が変わってきた？ ……なら、もうすぐね。わたしは、窓から見ることにするわ。']];
        if (f.ak_parka) return [['npc', 'normal', '小さな上着ね。……わたしも、これと同じ型の上着で、最初の太陽を見たのよ。']];
        if (f.ak_ra) {
          f.ak_parka = true;
          return [['npc', 'normal', 'まあ、レイの糸！ ……ちょっと、待っててね。'], ['me', '', '（おばあさんの指が、すばやく動く。最後のひと針。……毛皮の小さな上着が、できあがった）'], ['npc', 'normal', 'ナヌクに、とどけてやって。……いいえ、あの子のほうが、もう走ってきてるわ。']];
        }
        if (f.ak_aa) return [['npc', 'normal', '店のレイに、太い糸があるはずなんだけどね。']];
        f.ak_aa = true;
        return [['npc', 'normal', '上着は、あと少し。……でも、太い糸が切れちゃってね。この寒さじゃ、店まで歩くのが、こたえるのよ。'], ['npc', 'normal', 'あの子の母さんも、その母さんも、最初の太陽は、この型の上着で迎えたの。']];
      },
      bluff(S) {
        const f = S.f;
        if (S.back && f.ak_done) return [['me', '', '（朝の浜。町じゅうの人が、南を向いて、だまって立っている）'], ['me', '', '（地平線のふちが、金色にふくらむ。……太陽の、てっぺんだけが、顔を出した）'], ['me', '', '（浜じゅうから、声があがった。だれかが、雪の上で、ぴょんぴょん跳ねている）'], ['me', '', '（ほんの数分で、太陽はまた沈んでいく。……でも、あしたは、もう少し長くいるはずだ）']];
        if (S.back) return [['me', '', '（朝の浜。地平線に、太陽が、ほんの少しだけ顔を出している）']];
        if (f.ak_done) return [['me', '', '（南の空のふちが、さっきより、少し明るい）']];
        if (!f.ak_parka) return [['me', '', '（まっ暗な浜。南の空は、まだ、夜と同じ色だ）']];
        f.ak_done = true;
        return [['me', '', '（ナヌクと、毛皮にくるまれた妹と、浜で南を見る）'], ['me', '', '（空のふちが、ほんの少しだけ白く、それから、うすい桃色に変わっていく）'], ['me', '', '（太陽は、まだ見えない。……でも、光は、もう、ここまで来ている）'], ['insight', '', 'まだ見えない太陽は、空の色で、先に来ていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 121 だれも全部は覚えていない歌（輪の中で、みんなに分けて覚えられていた）
  C.push({
    id: 'feroa', shape: 'だれも全部は覚えていない歌', name: 'フェロナ', sub: '草屋根の島', time: 'morning', screens: 5, far: 'cliffs_morning', farBack: 'sea_night', timeBack: 'night', map: [62.0, -6.8],
    hill: '#5a7a58', ground: ['#98a880', '#788860', '#a8b890'], tint: 'rgba(230,240,250,.06)', bscale: 1.0,
    props: [['rock2', 400, 100], ['stone_wall_low', 1350, 80], ['rock_moss', 2400, 110], ['stone_wall_low', 3300, 80], ['rock2', 4450, 100]],
    buildings: [['turf_house', 700, 0.55], ['house_small', 1750, 0.85], ['turf_house', 2750, 0.5], ['turf_house', 3750, 0.62]],
    npcs: [
      { id: 'rakul', name: 'ラクル', actor: 'ukr_girl', x: 950, face: 1 },
      { id: 'hansfr', name: '歌の先頭ハンスじいさん', actor: 'oldsmith', x: 2000, face: -1 },
      { id: 'jogvan', name: '漁師のヨーグヴァン', actor: 'sailor_boy', x: 3050, face: -1 }
    ],
    places: [{ id: 'ring', name: '集会所の輪', x: 4050, verb: '加わる' }],
    weather: { clear: 4, wind: 3, fog: 3 },
    animals: [['sheep', 1500], ['sheep', 2600], ['crow', 3600]],
    talk: {
      rakul(S) {
        const f = S.f;
        if (S.back && f.fr_done) return [['npc', 'normal', '先頭で歌ってたら、わからないところで、だれかが、ちゃんと続きを歌ってくれたの。'], ['npc', 'normal', 'ヨーグヴァンさんは、くしゃみの番だけ、村でいちばん大きな声だった。……ふふ。']];
        if (S.back) return [['npc', 'normal', '……二百番、まだ半分も覚えてない。']];
        if (f.fr_done) return [['npc', 'normal', 'わたしが、ぜんぶ覚えなくていいの？ ……出だしだけ、まちがえなければ？']];
        if (f.fr_ra) return [['npc', 'normal', '……百十二番、トロルがくしゃみをして……その次、なんだっけ。']];
        f.fr_ra = true;
        return [['me', '', '（女の子が、紙の束を胸にかかえて、ぶつぶつ何かをとなえている）'], ['npc', 'normal', '今夜は、村の輪踊り。みんなで手をつないで、長い長い歌を歌いながら、足をふんで回るの。'], ['npc', 'normal', '歌の先頭のハンスじいさんが、のどをこわしちゃった。……代わりに、わたしが先頭をやることになったの。'], ['npc', 'normal', '歌は、二百番まであるの。……ひと晩で、ぜんぶ覚えるなんて、むり！']];
      },
      hansfr(S) {
        const f = S.f;
        if (S.back && f.fr_done) return [['npc', 'normal', '（ささやき声）……ラクルの出だし、わしより、よかったよ……。'], ['npc', 'normal', '（ささやき声）輪のはしで、足だけふんだ。……声が出なくても、輪は、ちゃんと、わしを回してくれた。']];
        if (S.back) return [['npc', 'normal', '（ささやき声）……今夜は、静かな夜になりそうだ……。']];
        if (f.fr_done) return [['npc', 'normal', '（ささやき声）……ばれたか。先頭は、覚える役じゃない。出だしを、まちがえない役だ……。']];
        if (f.fr_ha) return [['npc', 'normal', '（ささやき声）……覚えとらんでも、歌は、止まらんのだ……。']];
        f.fr_ha = true;
        return [['npc', 'normal', '（ささやき声）ハンスだ……。声が、これしか出ん……。'], ['npc', 'normal', '（ささやき声）二百番を、ぜんぶ覚えとるかって？ ……わしも、覚えとらんよ。五十年、一度もな……。'], ['npc', 'normal', '（ささやき声）今夜は、杖をついて、輪のはしに入る……。歌えなくても、足は、ふめる……。']];
      },
      jogvan(S) {
        const f = S.f;
        if (S.back && f.fr_done) return [['npc', 'normal', '百十二番、今年も、村でいちばん大きな声で歌ったぞ。……くしゃみは、ちょっと、やりすぎたかな。']];
        if (S.back) return [['npc', 'normal', '先頭がいなきゃ、輪は回らん。……今年は、やめだな。']];
        if (f.fr_done) return [['npc', 'normal', '輪に入ったか！ ……どうだった、おれのくしゃみの番。']];
        if (f.fr_jo) return [['npc', 'normal', '練習は、集会所でやってる。……百十二番まで、たどりつけばいいがな。']];
        f.fr_jo = true;
        return [['npc', 'normal', 'おれは漁師のヨーグヴァン。歌？ ……おれが覚えてるのは、百十二番だけだ。'], ['npc', 'normal', 'トロルがくしゃみをして、岩が海に落ちる番さ。そこだけは、だれにも負けん。'], ['npc', 'normal', 'ただ、今年は先頭が新米だ。出だしで、ばらばらになったら、おれの番まで、たどりつけんかもしれん。']];
      },
      ring(S) {
        const f = S.f;
        if (S.back && f.fr_done) return [['me', '', '（夜の集会所。輪が、まだ回っている。窓から、足をふむ音と歌声が、こぼれてくる）']];
        if (S.back) return [['me', '', '（夜の集会所。窓は暗く、風の音だけがしている）']];
        if (f.fr_done) return [['me', '', '（輪の練習は、まだ続いている。……いまは、百五十番あたりらしい）']];
        if (!(f.fr_ra && f.fr_ha && f.fr_jo)) return [['me', '', '（草屋根の集会所。中から、足をふむ音が聞こえる）']];
        f.fr_done = true;
        return [['me', '', '（集会所で、輪踊りの練習。手をつながれて、輪に引きこまれる）'], ['me', '', '（ラクルが、ふるえる声で一番を歌う。……三番で、つまった）'], ['me', '', '（すると、輪のどこかから、パン屋のおばさんの声。嵐の番になると、こぶしをにぎって歌う）'], ['me', '', '（王さまの番では、先生が背すじをのばす。羊の番では、羊飼いの子が、メエと鳴きまねを入れる）'], ['me', '', '（百十二番。ヨーグヴァンが、とつぜん、ものすごい声で、くしゃみの歌を歌った）'], ['insight', '', '長い歌は、輪の中で、みんなに分けて覚えられていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 122 森をわたることば（太鼓は、歌えばまちがえない）
  C.push({
    id: 'kameruna', shape: '森をわたることば', name: 'カメルナ', sub: '太鼓の森の村', time: 'morning', screens: 5, far: 'rainforest_noon', farBack: 'twilight', timeBack: 'dusk', map: [3.9, 11.5],
    hill: '#3a6a40', ground: ['#a07850', '#805830', '#b08860'], tint: 'rgba(255,240,220,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['big_forest_tree', 1400, 330], ['rice_basket', 2250, 60], ['big_forest_tree', 3500, 340], ['slit_drum', 3920, 70], ['palm', 4450, 300]],
    buildings: [['thatched_farm', 750, 0.85], ['adobe', 1750, 0.85], ['thatched_farm', 2800, 0.8]],
    npcs: [
      { id: 'mbarga', name: '太鼓たたきのンバルガじいさん', actor: 'na_elder', x: 950, face: 1 },
      { id: 'ateba', name: '市場のアテバおばさん', actor: 'market_woman', x: 2000, face: -1 },
      { id: 'ngono', name: 'ンゴノ', actor: 'tribekid', x: 3500, face: 1 }
    ],
    places: [{ id: 'drumcl', name: '森の空き地の太鼓', x: 3950, verb: 'たたく' }],
    weather: { clear: 5, drizzle: 3, squall: 1 },
    animals: [['hen', 1300], ['dog_brown', 2500], ['crow', 3200]],
    talk: {
      mbarga(S) {
        const f = S.f;
        if (S.back && f.cm_done) return [['npc', 'normal', '返事の太鼓、聞いたか。「名前は？」と聞いてきおった。……ンゴノが、名前をつける役になったよ。'], ['npc', 'normal', 'この手が治っても、太鼓は、ンゴノにたたかせよう。……わしは、聞く役がいい。']];
        if (S.back) return [['npc', 'normal', '……森のむこうは、まだ、静かだ。']];
        if (f.cm_done) return [['npc', 'normal', '森のむこうから、返事が来たか！ ……わしの耳は、まだ、ちゃんと聞こえとる。']];
        if (f.cm_mb) return [['npc', 'normal', '太鼓のことばはな、音の高い低いで話すんだ。……わしらのことばと、同じにな。']];
        f.cm_mb = true;
        return [['me', '', '（おじいさんが、包帯を巻いた右手を、ひざの上で見つめている）'], ['npc', 'normal', 'わしは、村の太鼓たたきのンバルガ。森の空き地の太鼓で、森のむこうの村と、話をする。'], ['npc', 'normal', '今朝、娘に赤ん坊が生まれた。森のむこうのばあさんに知らせたいが、この手じゃ、たたけん。'], ['npc', 'normal', '孫のンゴノが、空き地で練習しとる。……このばちを、持っていってやってくれ。わしのは、よく鳴るんだ。']];
      },
      ateba(S) {
        const f = S.f;
        if (S.back && f.cm_done) return [['npc', 'normal', '母さんの村の太鼓、「名前は？」って、三回も聞いてきたのよ。……せっかちなの、昔から。'], ['npc', 'normal', 'わたしも、はじめて太鼓をたたいたの。「名前は、あした」って。……ひとつ、音をはずしたけどね。'], ['npc', 'normal', 'あしたは市場で、みんなに言いふらさなきゃ。……太鼓より、わたしの口のほうが、はやいからね。']];
        if (S.back) return [['npc', 'normal', '市場は、もう、店じまいよ。']];
        if (f.cm_done) return [['npc', 'normal', '森のむこうから、返事が？ ……母さんの村の太鼓だわ。'], ['npc', 'normal', '店はあとまわし。わたしも、空き地へ行く。……母さんに、返事を返さなきゃ。']];
        if (f.cm_at) return [['npc', 'normal', 'ター、タ、ターン。……覚えた？']];
        f.cm_at = true;
        return [['npc', 'normal', 'ンゴノの太鼓？ 聞こえてたわよ。……「ヤギが、ふとった」って言ってたわね。'], ['npc', 'normal', '「赤ちゃんが生まれた」と「ヤギがふとった」は、太鼓だと、高い低いがひとつちがうだけなの。'], ['npc', 'normal', 'ほら、こう歌うの。ター、タ、ターン。……太鼓は、歌えば、まちがえないのよ。'], ['npc', 'normal', '森のむこうのばあさんは、わたしの母さんでもあるの。……早く知らせたいのは、わたしも同じ。']];
      },
      ngono(S) {
        const f = S.f;
        if (S.back && f.cm_done) return [['npc', 'normal', '名前、わたしが決めていいって。……森のむこうまで、太鼓で送ったよ。'], ['npc', 'normal', 'じいちゃんのばちは重いけど、いい音がするの。……ばあちゃんにも、わたしの音だって、わかったかな。']];
        if (S.back) return [['npc', 'normal', '……ドン、ドドン。森は、静かなまま。']];
        if (f.cm_done) return [['npc', 'normal', '返事が来た！ ……「名前は？」だって。どうしよう、まだ決まってない！']];
        if (f.cm_ng) return [['npc', 'normal', 'ドン、ドドン。……なんで、返事が来ないの。']];
        f.cm_ng = true;
        return [['me', '', '（女の子が、大きな木の太鼓を、細い棒でたたいている。……ドン、ドドン。森は、しんとしている）'], ['npc', 'normal', '森のむこうのばあちゃんに、「赤ちゃんが生まれた」って伝えたいの。……でも、返事が来ない。'], ['npc', 'normal', 'じいちゃんの手が治るまで、待てないの。……だって、ばあちゃん、きっと、ずっと待ってる。']];
      },
      drumcl(S) {
        const f = S.f;
        if (S.back && f.cm_done) return [['me', '', '（夕方の空き地。太鼓の皮が、まだ、かすかにふるえている）']];
        if (S.back) return [['me', '', '（夕方の空き地。大きな木の太鼓が、ひとつ、置かれている）']];
        if (f.cm_done) return [['me', '', '（森の奥から、また太鼓。……「名前は？」と、くり返しているらしい）']];
        if (!(f.cm_mb && f.cm_at && f.cm_ng)) return [['me', '', '（森の空き地に、大きな木の太鼓。たたく人を、待っているようだ）']];
        f.cm_done = true;
        return [['me', '', '（ンゴノに、ンバルガじいさんのばちを渡す。ずしりと重い）'], ['me', '', '（「ター、タ、ターン」と、アテバおばさんの歌を、ふたりで口ずさむ）'], ['me', '', '（ンゴノが、歌のとおりに太鼓をたたく。……ドーン、ド、ドーーン）'], ['me', '', '（しばらくして、森のずっと奥から、小さな太鼓の音が、返ってきた）'], ['insight', '', 'ことばは、口から出なくても、森をわたっていく。']];
      }
    }
  });

// ---------------------------------------------------------------- 123 灰のふる島（毎日の灰は、いつか畑の土になる）
  C.push({
    id: 'sakurajima', shape: '灰のふる島', name: 'サクラジマ', sub: '灰のふる島', time: 'morning', screens: 5, far: 'volcano', farBack: 'twilight', timeBack: 'dusk', map: [31.6, 130.7],
    hill: '#6a6258', ground: ['#8a8278', '#6a6258', '#9a9288'], tint: 'rgba(230,225,220,.08)', bscale: 1.0,
    props: [['tree_green', 400, 260], ['rice_basket', 1350, 60], ['ash_bags', 2200, 70], ['tree_green', 3300, 250], ['daikon_big', 3870, 55, (f, back) => f.sk_done]],
    buildings: [['machiya', 750, 0.85], ['nagaya', 1750, 0.8], ['thatched_farm', 2800, 0.8]],
    npcs: [
      { id: 'miosk', name: 'ミオ', actor: 'okappa', x: 950, face: 1 },
      { id: 'yoshie', name: '灰袋のヨシエさん', actor: 'kasuri', x: 2000, face: -1 },
      { id: 'shigeru', name: '大根畑のシゲルじいさん', actor: 'oldman', x: 3050, face: -1 }
    ],
    places: [{ id: 'daikon', name: '大根畑', x: 3950, verb: '引く' }],
    weather: { clear: 6, fog: 3, wind: 1 },
    animals: [['crow', 1300], ['cat_calico', 2400], ['hen', 3400]],
    talk: {
      miosk(S) {
        const f = S.f;
        if (S.back && f.sk_done) return [['npc', 'normal', 'じいちゃんの大根、見た！ わたしより、ちょっと重かったんだって。……ほんとかな。'], ['npc', 'normal', '作文、「この島は、灰がふるところが好き」って書く。……ちょっとだけ、うそだけどね。']];
        if (S.back) return [['npc', 'normal', '……作文、まだ、一行も書けてない。']];
        if (f.sk_done) return [['npc', 'normal', '灰の土で、あんなに大きな大根が？ ……作文、書けるかも！']];
        if (f.sk_mi) return [['npc', 'normal', 'はいても、はいても、きりがないの。……ほうきのほうが、先にすりへっちゃう。']];
        f.sk_mi = true;
        return [['me', '', '（女の子が、ほうきで、家の前の灰をはいている。はいたそばから、また、うっすらとふってくる）'], ['npc', 'normal', 'この島は、毎日、火山の灰がふるの。洗濯物も、外に干せない。……わたし、こんな島、きらい。'], ['npc', 'normal', 'あしたの作文、「島の好きなところ」なんだって。……書くこと、ひとつもないよ。']];
      },
      yoshie(S) {
        const f = S.f;
        if (S.back && f.sk_done) return [['npc', 'normal', 'ミオちゃんが、黄色い袋を、ふたつも出しに来たよ。……「畑の土になるなら」ってね。'], ['npc', 'normal', 'これで、あたしの四年連続は、あぶないねえ。……ははは、うれしいこった。']];
        if (S.back) return [['npc', 'normal', '夕方の灰は、日にすけて、ちょっとだけ、きれいなんだよ。']];
        if (f.sk_done) return [['npc', 'normal', 'シゲルさんの大根、抜けたかい！ ……その土の半分は、あたしが集めた灰だよ。']];
        if (f.sk_yo) return [['npc', 'normal', '黄色い袋は、町の決まった場所に出すんだよ。……行き先？ シゲルさんの畑のほうさ。']];
        f.sk_yo = true;
        return [['npc', 'normal', 'この黄色い袋に、はいた灰を入れて、決まった場所に出すんだよ。'], ['npc', 'normal', '今年いちばん灰を集めた家は、町から表彰されるの。……あたし、三年連続さ。えっへん。'], ['npc', 'normal', 'あたしが灰を集めるのは、表彰がほしいからじゃないよ。……いや、ちょっとは、ほしいけどね。']];
      },
      shigeru(S) {
        const f = S.f;
        if (S.back && f.sk_done) return [['npc', 'normal', 'ミオが、大根をかかえて、写真をとりに来おった。……顔より、大根のほうが大きく写っとった。'], ['npc', 'normal', 'わしも子どものころは、灰がきらいだった。……きらいなまんまで、ええんじゃ。土は、文句を言わん。']];
        if (S.back) return [['npc', 'normal', '……大根は、抜くのを、あしたにするか。']];
        if (f.sk_done) return [['npc', 'normal', 'しりもちは、大根の重さのしるしじゃ。……あとで、ミオにも見せてやろう。']];
        if (f.sk_sh) return [['npc', 'normal', '大根は、ひとりじゃ抜けん。……孫は灰がきらいで、畑に来んのでな。旅の人、手を貸してくれ。']];
        f.sk_sh = true;
        return [['npc', 'normal', 'わしの大根は、灰の土で育つ。……ほれ、まだ抜いとらん。ひとりじゃ、抜けんのじゃ。'], ['npc', 'normal', 'この島の土は、昔ふった灰でできとる。ふわふわで、大根が、どこまでも、まっすぐのびる。'], ['npc', 'normal', 'ミオは、灰がきらいだそうだな。……あしたの作文、なにを書くんだか。']];
      },
      daikon(S) {
        const f = S.f;
        if (S.back && f.sk_done) return [['me', '', '（夕方の大根畑。大きな穴のあとに、灰が、うっすらと積もりはじめている）']];
        if (S.back) return [['me', '', '（夕方の大根畑。灰をかぶった葉が、風にゆれている）']];
        if (f.sk_done) return [['me', '', '（大根の抜けたあと。ふかふかの黒い土に、手を入れると、あたたかい）']];
        if (!(f.sk_mi && f.sk_yo && f.sk_sh)) return [['me', '', '（灰をかぶった大根の葉が、ずらりとならんでいる）']];
        f.sk_done = true;
        return [['me', '', '（シゲルじいさんと、大根の葉をつかむ。せーの）'], ['me', '', '（抜けない。……もう一度、せーの。ふたりで、しりもちをついた）'], ['me', '', '（土から出てきたのは、子どもの胴ほどもある、まっ白な大根。灰の土が、ぱらぱらとこぼれる）'], ['insight', '', '毎日ふる灰は、いつか、畑の土になる。']];
      }
    }
  });

// ---------------------------------------------------------------- 124 ひみつのキノコの場所（村じゅうのひみつは、同じ切り株だった）
  C.push({
    id: 'slovakina', shape: 'ひみつのキノコの場所', name: 'スロヴァキナ', sub: 'キノコの森の村', time: 'morning', screens: 5, far: 'misty_pines_dawn', farBack: 'twilight', timeBack: 'dusk', map: [48.9, 19.5],
    hill: '#4a6a48', ground: ['#8a9a70', '#6a7a50', '#9aaa80'], tint: 'rgba(235,245,235,.06)', bscale: 1.0,
    props: [['pine', 400, 300], ['stump', 1400, 50], ['pine', 2300, 310], ['tree_old_roots', 3300, 300], ['stump2', 3950, 60], ['porcini_basket', 3820, 55], ['pine', 4450, 300]],
    buildings: [['house_large', 750, 0.85], ['bakery', 1750, 0.85], ['lumber_hut', 2800, 0.8]],
    npcs: [
      { id: 'tomascz', name: 'トマーシュ', actor: 'boy_cap', x: 950, face: 1 },
      { id: 'jurajsk', name: 'トマーシュのじいちゃん', actor: 'beekeeper', x: 1250, face: -1 },
      { id: 'hanacz', name: 'パン屋のハナさん', actor: 'granny_broom', x: 2000, face: -1 },
      { id: 'pavel', name: '森番のパヴェル', actor: 'hunter', x: 3050, face: -1 }
    ],
    places: [{ id: 'clearing', name: '霧の切り株', x: 3950, verb: 'のぞく' }],
    weather: { clear: 4, fog: 5, drizzle: 1 },
    animals: [['crow', 1300], ['owl', 3400], ['dog_brown', 2400]],
    talk: {
      tomascz(S) {
        const f = S.f;
        if (S.back && f.cz_done) return [['npc', 'normal', 'みんなで、同じ切り株のまわりで、キノコとってた。……だれも、目を合わせないの。'], ['npc', 'normal', 'じいちゃんが、ぼくのかごに、いちばん大きいのを入れてくれた。……「ひみつだぞ」って。']];
        if (S.back) return [['npc', 'normal', '……大会、かごが空っぽのまま出るのかな。']];
        if (f.cz_done) return [['npc', 'normal', 'みんな、同じ場所に？ ……じいちゃんも？ ふふふ、見てくる！']];
        if (f.cz_to) return [['npc', 'normal', 'じいちゃんの足あと、森の入り口で、いつも消えちゃうんだ。']];
        f.cz_to = true;
        return [['me', '', '（男の子が、空のかごを持って、森の入り口を、うろうろしている）'], ['npc', 'normal', 'あしたは、学校のキノコとり大会。じいちゃんは毎朝、まだ暗いうちに、かごいっぱいとってくるんだ。'], ['npc', 'normal', 'でも、場所は、ぜったい教えてくれない。「キノコの場所は、墓まで持っていくもんだ」って。'], ['npc', 'normal', 'この村の人は、みんなそう。……ひみつの場所が、ひとりにひとつ、あるんだって。']];
      },
      jurajsk(S) {
        const f = S.f;
        if (S.back && f.cz_done && f.cz_ji) return [['npc', 'normal', 'あしたの朝は、トマーシュも連れていく。……もちろん、だまって、別々の木のかげにな。']];
        if (S.back && f.cz_done) { f.cz_ji = true; return [['npc', 'normal', 'ばれたか。……わしは、五十年前から知っとったよ。あの切り株には、村じゅうが来るって。'], ['npc', 'normal', 'ひみつってのはな、みんなで守るから、楽しいんだ。……トマーシュにも、そう言っておいた。']]; }
        if (S.back) return [['npc', 'normal', '……キノコの場所は、墓まで持っていくもんだ。']];
        if (f.cz_done) return [['npc', 'normal', '……切り株を見たな。わしの顔も、見たな。……見なかったことにしてくれ。']];
        if (f.cz_j0) return [['npc', 'normal', 'ほんとに、とれんかったんだ。……そのにおいは、気のせいだ。']];
        f.cz_j0 = true;
        return [['me', '', '（おじいさんが、かごを背中にかくして、知らん顔で口笛をふいている）'], ['npc', 'normal', 'キノコ？ さあな、きょうは、とれんかった。……かご？ 背中に、かごなんかないぞ。'], ['me', '', '（背中から、キノコのいいにおいがする）']];
      },
      hanacz(S) {
        const f = S.f;
        if (S.back && f.cz_done) return [['npc', 'normal', '夫ったら、村じゅうに「おまえにだけ」って教えてたのね。……まったく、あの人らしい。'], ['npc', 'normal', 'あしたも、あの切り株へ行くわ。……今度は、みんなに、おはようって言ってみようかしら。']];
        if (S.back) return [['npc', 'normal', 'パンは、夕方には売り切れよ。']];
        if (f.cz_done) return [['npc', 'normal', 'えっ、みんな、あの切り株に？ ……あの人、わたしにだけ教えたって言ってたのに！']];
        if (f.cz_ha) return [['npc', 'normal', '北の沼は、カエルしかいないわよ。……あら、言っちゃった。']];
        f.cz_ha = true;
        return [['npc', 'normal', 'パン屋のハナよ。キノコの場所？ ……旅の人だから、特別に教えてあげる。北の沼のほうよ。'], ['npc', 'normal', '……って、みんなに言ってるの。ほんとは、ちがうけどね。うふふ。'], ['npc', 'normal', 'わたしの場所は、亡くなった夫が「おまえにだけ」って教えてくれたの。……行くと、夫に会える気がするのよ。']];
      },
      pavel(S) {
        const f = S.f;
        if (S.back && f.cz_done) return [['npc', 'normal', 'あしたの朝、あの切り株のそばに、ベンチを置いてやろうと思う。……もちろん、ひみつでな。']];
        if (S.back) return [['npc', 'normal', '夕方の森は、キノコが、いちばん静かになる時間だ。']];
        if (f.cz_done) return [['npc', 'normal', 'せきばらいの正体は、村じゅうの年寄りか！ ……ははは、こわがって損した。']];
        if (f.cz_pa) return [['npc', 'normal', '切り株のあたりは、朝の霧が、いちばん濃いんだ。']];
        f.cz_pa = true;
        return [['npc', 'normal', '森番のパヴェルだ。この森のことなら、木の一本まで知ってる。……キノコの場所以外はな。'], ['npc', 'normal', '毎朝、村の連中が、まだ暗いうちに、ばらばらに森へ入る。……足あとは、みんな奥の大きな切り株のあたりで消える。'], ['npc', 'normal', '森番として、ひとつ困ってる。……毎朝あの切り株で、だれかが、せきばらいするんだ。こわくて、近よれん。']];
      },
      clearing(S) {
        const f = S.f;
        if (S.back && f.cz_done) return [['me', '', '（夕方の切り株。まわりの落ち葉が、いくつもの足でふまれて、まるい道になっている）']];
        if (S.back) return [['me', '', '（夕方の森の奥。大きな切り株が、霧の中にうかんでいる）']];
        if (f.cz_done) return [['me', '', '（切り株のかげで、また、だれかがせきばらいをした）']];
        if (!(f.cz_to && f.cz_ha && f.cz_pa)) return [['me', '', '（霧の森の奥に、大きな切り株がある）']];
        f.cz_done = true;
        return [['me', '', '（霧の森の奥。大きな切り株のまわりで、かさかさと音がする）'], ['me', '', '（木のかげに、トマーシュのじいちゃん。べつの木のかげに、パン屋のハナさん。そのむこうに、郵便屋さん……）'], ['me', '', '（みんな、ほかの人に気づかないふりをして、だまってキノコをとっている。だれかが、せきばらいをした）'], ['insight', '', '村じゅうの「ひみつの場所」は、同じ森の、同じ切り株だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 125 何もしない日（だれかのとなりに、座る日）
  C.push({
    id: 'tongana', shape: '何もしない日', name: 'トンガナ', sub: '日曜の島', time: 'noon', screens: 5, far: 'beach_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [-21.1, -175.2],
    hill: '#4a7a58', ground: ['#d8c8a0', '#b8a880', '#e8d8b0'], tint: 'rgba(255,250,235,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['big_tree2', 1150, 300], ['palm', 2350, 320], ['stool', 3500, 40], ['mat_family', 3950, 80, (f, back) => back && f.tg_done, 1], ['palm', 4450, 300]],
    buildings: [['thatched_farm', 700, 0.8], ['stilt_house', 1750, 0.8], ['thatched_farm', 2800, 0.8], ['sea_shop', 3750, 0.8]],
    npcs: [
      { id: 'sionetg', name: 'シオネ', actor: 'islandboy', x: 950, face: 1 },
      { id: 'viliami', name: '漁師のヴィリアミ', actor: 'island_fisher', x: 2050, face: 1 },
      { id: 'losa', name: '教会帰りのロサおばさん', actor: 'latin_granny', x: 3100, face: -1 }
    ],
    places: [{ id: 'yards', name: '日曜の庭', x: 4050, verb: '座る' }],
    weather: { clear: 8, wind: 2 },
    animals: [['hen', 1450], ['dog_brown', 2600], ['crow', 3400]],
    talk: {
      sionetg(S) {
        const f = S.f;
        if (S.back && f.tg_done) return [['npc', 'normal', 'ばあちゃんのとなりに、ずっと座ってた。……なんにも話さなかったのに、ぜんぜん、ひまじゃなかった。'], ['npc', 'normal', '夕方、父さんから電話。「日曜は、なにしてた？」って。……「座ってた」って言ったら、笑ってた。']];
        if (S.back) return [['npc', 'normal', '……日曜、早く終わればいいのに。']];
        if (f.tg_done) return [['npc', 'normal', 'みんな、なんにもしないで、座ってた？ ……ぼくも、ばあちゃんのとなりに座ってこようかな。']];
        if (f.tg_si) return [['npc', 'normal', '……ひま。ひまで、しにそう。']];
        f.tg_si = true;
        return [['me', '', '（男の子が、凧を持ったまま、木の下で寝ころんでいる）'], ['npc', 'normal', 'きょうは日曜日。この島じゃ、日曜は、なんにもしちゃいけないんだ。泳ぐのも、凧あげも、だめ。'], ['npc', 'normal', '父さんは、遠くの国へ、果物つみの出かせぎに行ってる。……父さんのいない日曜は、はじめて。'], ['npc', 'normal', 'なんにもしない日なんて、なんのためにあるんだろ。']];
      },
      viliami(S) {
        const f = S.f;
        if (S.back && f.tg_done) return [['npc', 'normal', 'となりの家で、豚の丸焼きを、三回おかわりした。……日曜も、悪くないな。']];
        if (S.back) return [['npc', 'normal', '日曜の夕方の海は、魚まで、休んでるようだ。']];
        if (f.tg_done) return [['npc', 'normal', '座って、食べて、昼寝か。……わしも、となりの家に行ってみるか。ひとりで海を見とるよりは、ましだ。']];
        if (f.tg_vi) return [['npc', 'normal', '……あ、また、はねた。いや、見てない。日曜だからな。']];
        f.tg_vi = true;
        return [['npc', 'normal', 'わしは漁師のヴィリアミ。日曜は、漁はお休みだ。……休みだぞ。'], ['me', '', '（そう言いながら、海を、じーっと見ている）'], ['npc', 'normal', '……いま、あそこで、大きいのがはねた。見たか？ いや、見てないよな。日曜だからな。'], ['npc', 'normal', 'ほんとは、手持ちぶさたで、こまってるんだ。……女房が死んでから、日曜の過ごし方が、よう、わからん。']];
      },
      losa(S) {
        const f = S.f;
        if (S.back && f.tg_done) return [['npc', 'normal', 'シオネが、ルペばあちゃんのとなりに、ずっと座ってたって。……いちばん、ちゃんとした日曜ね。'], ['npc', 'normal', 'ヴィリアミも、となりで豚を三回おかわりしたって。……来週は、うちに呼んであげなきゃ。']];
        if (S.back) return [['npc', 'normal', '夕方の歌は、いちばん、やさしい声で歌うのよ。']];
        if (f.tg_done) return [['npc', 'normal', 'あら、もう四軒目で食べてきたの？ ……じゃあ、うちのは、デザートだけね。']];
        if (f.tg_lo) return [['npc', 'normal', 'もっと食べなさい。……日曜のお皿は、空にしちゃいけないの。']];
        f.tg_lo = true;
        return [['npc', 'normal', '教会の帰りよ。……あなた、旅の人？ お昼、まだでしょ。うちで食べていきなさい。'], ['npc', 'normal', 'うちのかまどは、ゆうべから、豚一頭ぶん。……息子たちが遠くの国へ行ってから、食べきれないのよ。'], ['npc', 'normal', 'シオネのとこは、今年、お父さんがいないの。……あの子、ひとりで、木の下にいたでしょう。']];
      },
      yards(S) {
        const f = S.f;
        if (S.back && f.tg_done) return [['me', '', '（夕方の庭。ござの上で、おばあさんと男の子が、ならんで座っている）']];
        if (S.back) return [['me', '', '（夕方の庭。ござが、たたまれずに、しかれたままだ）']];
        if (f.tg_done) return [['me', '', '（おなかが、いっぱいで、もう一歩も動けない。……動かなくていい日らしい）']];
        if (!(f.tg_si && f.tg_vi && f.tg_lo)) return [['me', '', '（家々の庭に、ござがしかれている。歌声が、どこからか聞こえる）']];
        f.tg_done = true;
        return [['me', '', '（どの家の庭にも、ござがしかれ、家族が、ただ座っている）'], ['me', '', '（通りかかるたびに、「食べていけ」と手まねき。……四軒目で、おなかが、もう入らない）'], ['me', '', '（だれも、なにもしていない。それなのに、どの庭にも、話し声と笑い声がある）'], ['insight', '', '何もしない日は、だれかのとなりに、座る日だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 126 灯りを消す夜（暗くしたほうが、見える道もある）
  C.push({
    id: 'costarina', shape: '灯りを消す夜', name: 'コスタリナ', sub: '海がめの浜の村', time: 'dusk', screens: 5, far: 'sea_dusk', farBack: 'sea_night', timeBack: 'night', map: [10.5, -85.7],
    hill: '#3a6a48', ground: ['#c8b890', '#a89870', '#d8c8a0'], tint: 'rgba(255,235,220,.06)', bscale: 1.0,
    props: [['palm', 400, 310], ['signboard', 1950, 100], ['palm', 2400, 320], ['rock', 3400, 60], ['nest_fence', 3930, 60], ['hatchling1', 4120, 26, (f, back) => back && f.cr_done, 1], ['hatchling3', 4230, 26, (f, back) => back && f.cr_done, 1], ['hatchling5', 4330, 26, (f, back) => back && f.cr_done, 1], ['hatchling2', 4060, 26, (f, back) => back && f.cr_done, 1], ['hatchling4', 4400, 26, (f, back) => back && f.cr_done, 1], ['palm', 4550, 300]],
    buildings: [['sea_twostory', 750, 0.85], ['sea_shop', 1800, 0.85], ['sea_stilt', 2850, 0.8]],
    npcs: [
      { id: 'diego', name: 'ディエゴ', actor: 'swimboy2', x: 950, face: 1 },
      { id: 'lupe', name: '食堂のルペおばさん', actor: 'granny_apron', x: 2050, face: -1 },
      { id: 'andrea', name: '浜の見張りアンドレア', actor: 'researcher', x: 3150, face: -1 }
    ],
    places: [{ id: 'nest', name: '浜の巣', x: 4000, verb: '待つ' }],
    weather: { clear: 8, wind: 2 },
    animals: [['crow', 1500], ['dog_brown', 2500]],
    talk: {
      diego(S) {
        const f = S.f;
        if (S.back && f.cr_done) return [['npc', 'normal', '灯りを消したら、浜が、白く光ってた。……ちっちゃいカメが、ぞろぞろ、海へ走ってった。'], ['npc', 'normal', 'そのあと、父さんの舟が帰ってきた。「今夜は、波の白い線が、よく見えた」って。']];
        if (S.back) return [['npc', 'normal', '……電球、つけたままにしちゃった。']];
        if (f.cr_done) return [['npc', 'normal', '暗いほうが、海の道が見える……？ わかった。母さんに言って、消してくる。']];
        if (f.cr_di) return [['npc', 'normal', '電球、消す？ ……消さない？']];
        f.cr_di = true;
        return [['me', '', '（男の子が、家の軒先の電球を、じっと見上げている）'], ['npc', 'normal', '今夜は、浜でウミガメの赤ちゃんが生まれるんだ。赤ちゃんは、いちばん明るいほうへ歩く。……ほんとは、月の光る海へ。'], ['npc', 'normal', 'だから今夜は、村じゅう、灯りを消す日。でも……父さんの舟が、まだ帰ってないんだ。'], ['npc', 'normal', '母さんは、いつも、この灯りをつけて待ってる。……消したら、父さん、帰り道がわからなくなっちゃう。']];
      },
      lupe(S) {
        const f = S.f;
        if (S.back && f.cr_done) return [['npc', 'normal', '看板を消したら、店の屋根の上に、星が山ほど出てたの。……看板より、ずっとにぎやかね。']];
        if (S.back) return [['npc', 'normal', '夜は、店じまい。……看板も、ね。']];
        if (f.cr_done) return [['npc', 'normal', 'ディエゴの家の電球も、消すって？ ……じゃあ、うちも、負けてられないわね。ぱちん。']];
        if (f.cr_lu) return [['npc', 'normal', '看板を消すと、店が、ちょっと、さびしいのよ。']];
        f.cr_lu = true;
        return [['npc', 'normal', 'うちの店、光る看板が自慢なのに、今夜は消せって言うのよ。……まったく。'], ['npc', 'normal', 'カメの赤ちゃんは、看板を月だと思って、店に入ってきちゃうんですって。……来ても、ごはんは出せないわよ。'], ['npc', 'normal', 'でもね、去年、ほんとに一匹、うちの戸口まで来たの。……朝には、乾いて、動かなくなってた。だから、今年は消すわ。']];
      },
      andrea(S) {
        const f = S.f;
        if (S.back && f.cr_done) return [['npc', 'normal', '今夜は、懐中電灯を一度もつけなかった。……九十八匹、海へ行ったわ。'], ['npc', 'normal', '最後に、漁師さんの舟が、暗い浜に、まっすぐ帰ってきたの。……カメと同じ道を、反対からね。']];
        if (S.back) return [['npc', 'normal', '……どこかの灯りが、まだ、ついてる。']];
        if (f.cr_done) return [['npc', 'normal', '灯りが消えていくわ。……月の道が、はっきりしてきた。']];
        if (f.cr_an) return [['npc', 'normal', '巣の砂が、少し、へこんできたわ。……もうすぐよ。']];
        f.cr_an = true;
        return [['npc', 'normal', 'わたしは、浜の見張り役。今夜、この浜の巣から、百匹くらい生まれる予定よ。'], ['npc', 'normal', '子どものころ、懐中電灯で赤ちゃんを照らして、陸へ迷わせたことがあるの。……それで、見張り役になった。'], ['npc', 'normal', 'ひとつでも灯りが残ってたらと思うと、こわくてね。……今夜は、ひと晩じゅう、ここにいるつもり。']];
      },
      nest(S) {
        const f = S.f;
        if (S.back && f.cr_done) return [['me', '', '（夜の浜。小さなウミガメが、月の光る海へ、ぞろぞろと走っていく）'], ['me', '', '（沖から、舟の音。……白い波の線をたどって、まっすぐ近づいてくる）']];
        if (S.back) return [['me', '', '（夜の浜。小さなウミガメが、何匹か、村の灯りのほうへ、まよい歩いている）']];
        if (f.cr_done) return [['me', '', '（巣の砂が、ふつふつと動いている）']];
        if (!(f.cr_di && f.cr_lu && f.cr_an)) return [['me', '', '（夕方の浜。砂に、小さな囲いがしてある）']];
        f.cr_done = true;
        return [['me', '', '（夕方の浜。囲いの中の砂が、ふつふつと動いている）'], ['me', '', '（ふり返ると、村の灯りが、ひとつ、またひとつ、消えていく）'], ['me', '', '（暗くなるほど、海の上の月の道と、波の白い泡が、くっきりと浮かびあがった）'], ['insight', '', '暗くしたほうが、見える道もある。']];
      }
    }
  });

// ---------------------------------------------------------------- 127 ティッシュで取っておく席（いちばん座るひまのない人のための席）
  C.push({
    id: 'singapora', shape: 'ティッシュで取っておく席', name: 'シンガポーナ', sub: '屋台村の町', time: 'noon', screens: 5, far: 'harbor_morning', farBack: 'city_lights_night', timeBack: 'dusk', map: [1.3, 103.8],
    hill: '#5a6a68', ground: ['#c0b8a8', '#a09888', '#d0c8b8'], tint: 'rgba(255,250,240,.04)', bscale: 1.0,
    props: [['palm', 400, 300], ['tea_table', 1300, 60], ['stool', 1420, 40], ['tea_table', 2350, 60], ['stool2', 2470, 40], ['hawker_table', 3950, 70, null, 1], ['palm', 4450, 300]],
    buildings: [['city_building', 700, 0.8], ['sea_shop', 1750, 0.85], ['cn_house', 2800, 0.8], ['sea_stall', 3550, 0.85]],
    npcs: [
      { id: 'weiling', name: 'ウェイリン', actor: 'girl', x: 950, face: 1 },
      { id: 'lim', name: 'チキンライスのリムおじさん', actor: 'chef', x: 2000, face: -1 },
      { id: 'siti', name: 'おそうじのシティさん', actor: 'levant_woman', x: 3050, face: -1 }
    ],
    places: [{ id: 'chope', name: '取っておかれた席', x: 4000, verb: 'のぞく' }],
    weather: { clear: 6, squall: 3, drizzle: 1 },
    animals: [['crow', 1600], ['cat_orange', 2700], ['crow', 3700]],
    talk: {
      weiling(S) {
        const f = S.f;
        if (S.back && f.sg_done) return [['npc', 'normal', 'お昼すぎ、あの席で、シティさんたちがごはん食べてた。……みんな、すっごく、おいしそうだった。'], ['npc', 'normal', 'わたしも、あしたから、ティッシュを一個、持ってくる。……取っておく席は、自分のぶんじゃないけどね。']];
        if (S.back) return [['npc', 'normal', '……ティッシュ、どけちゃった。おじさんに、すごい顔でにらまれた。']];
        if (f.sg_done) return [['npc', 'normal', 'あの席、おそうじの人たちの？ ……ふーん。じゃあ、どけなくて、よかった。']];
        if (f.sg_we) return [['npc', 'normal', 'ティッシュ、きょうも置いてある。……だれのなの？']];
        f.sg_we = true;
        return [['me', '', '（女の子が、腕を組んで、ひとつのテーブルを、にらんでいる）'], ['npc', 'normal', 'ここは屋台村。席は、ティッシュをひとつ置いておけば、取っておけるの。この町の決まりみたいなもの。'], ['npc', 'normal', 'でも、すみのテーブルだけ、毎日ティッシュが置いてあって、だれも座らないの。……お昼の、いちばんこむ時間なのに。'], ['npc', 'normal', 'うちは家族五人で、いつも立って食べるの。……あのティッシュ、どけちゃおうかな。']];
      },
      lim(S) {
        const f = S.f;
        if (S.back && f.sg_done) return [['npc', 'normal', 'わしも若いころ、ここで皿洗いをしとった。……三時に座れる席なんか、どこにもなかった。'], ['npc', 'normal', 'ウェイリンが、あした、ティッシュを持ってくるそうだ。……三十年ぶんの、あとつぎができた。']];
        if (S.back) return [['npc', 'normal', '店じまいだ。……ティッシュは、あしたの朝、また置く。']];
        if (f.sg_done) return [['npc', 'normal', 'ばれたか。……シティたちは、朝から晩まで、ここをきれいにしとる。座るひまも、ないんだ。']];
        if (f.sg_li) return [['npc', 'normal', 'チキンライス、もう一杯どうだ。……席？ 立って食べな。']];
        f.sg_li = true;
        return [['npc', 'normal', 'チキンライス、三十年。……あのテーブルのティッシュ？ わしが、毎朝、置いとる。'], ['npc', 'normal', 'だれのためかって？ ……言わんよ。言ったら、ありがたみが、なくなる。'], ['npc', 'normal', 'わしの店も、あと何年やれるか。……あのティッシュだけは、だれかに、続けてほしいんだがな。']];
      },
      siti(S) {
        const f = S.f;
        if (S.back && f.sg_done) return [['npc', 'normal', 'リムさんにお礼を言ったら、「チキンの骨、こぼすなよ」だって。……照れてたわね。']];
        if (S.back) return [['npc', 'normal', '三時の席、きょうは、ちょっと、おそくなりそう。']];
        if (f.sg_done) return [['npc', 'normal', 'リムさんだったの？ ……あの人、わたしの顔を見ると、いつも、むすっとしてるのに。']];
        if (f.sg_si) return [['npc', 'normal', 'ハトは、お皿より、すばやいのよ。']];
        f.sg_si = true;
        return [['npc', 'normal', 'おそうじのシティよ。お昼は、いちばんいそがしいの。……お皿と、こぼれたスープと、ハトと。'], ['npc', 'normal', 'わたしたちは、お客さんがいなくなる三時まで、食べられないの。そのころには、足が、くたくた。'], ['npc', 'normal', 'でもね、三時に行くと、すみのテーブルだけ空いてるの。……だれが取っておいてくれるのか、知りたくて、もう五年。']];
      },
      chope(S) {
        const f = S.f;
        if (S.back && f.sg_done) return [['me', '', '（夕方のすみの席。テーブルの上に、ティッシュの袋が、ふたつ置いてある）']];
        if (S.back) return [['me', '', '（夕方のすみの席。ティッシュの袋が、ひとつ置いてある）']];
        if (f.sg_done) return [['me', '', '（すみの席で、おそうじの人たちが、笑いながら、ごはんを食べている）']];
        if (!(f.sg_we && f.sg_li && f.sg_si)) return [['me', '', '（すみのテーブルに、黄色いティッシュの袋が、ひとつ置いてある）']];
        f.sg_done = true;
        return [['me', '', '（すみのテーブル。黄色いティッシュの袋が、ひとつ置いてある）'], ['me', '', '（お昼のいちばんこむ時間。立って食べる人がいても、だれも、この席には座らない）'], ['me', '', '（三時。おそうじの人たちが、トレーを持って、やっと、この席に腰をおろした）'], ['insight', '', '取っておかれた席は、いちばん座るひまのない人のための席だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 128 ゾウのいない島のトゲ（扉の金具は、家族をかぞえていた）
  C.push({
    id: 'zanzibana', shape: 'ゾウのいない島のトゲ', name: 'ザンジバナ', sub: '彫り扉の島', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-6.2, 39.2],
    hill: '#5a7a68', ground: ['#d0c0a0', '#b0a080', '#e0d0b0'], tint: 'rgba(255,245,230,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['textile_stall', 2250, 110], ['palm', 3100, 320], ['zanzibar_door', 3960, 140, null, 1], ['palm', 4450, 300]],
    buildings: [['mideast_white', 750, 0.8], ['sea_tall', 1700, 0.85], ['mideast_white', 2800, 0.8], ['sea_tall', 3750, 0.85]],
    npcs: [
      { id: 'bakari', name: '扉彫りのバカリ', actor: 'teaseller', x: 1000, face: 1 },
      { id: 'mwanaisha', name: 'スパイス売りのムワナイシャ', actor: 'sari', x: 2050, face: -1 },
      { id: 'juma', name: 'ジュマ', actor: 'drummer', x: 3550, face: 1 }
    ],
    places: [{ id: 'zbdoor', name: 'ジュマの家の扉', x: 3950, verb: '見る' }],
    weather: { clear: 7, wind: 2, drizzle: 1 },
    animals: [['cat_white', 1500], ['crow', 2600], ['hen', 3300]],
    talk: {
      bakari(S) {
        const f = S.f;
        if (S.back && f.zb_done) return [['npc', 'normal', '新しい家で扉をつけるのは、わしの仕事だ。……ついでに、穴を、もうひとつ、あけておこう。'], ['npc', 'normal', 'ジュマが、扉の彫り方を見たいと言いおった。……弟子になるには、まだ、背が足りんがな。']];
        if (S.back) return [['npc', 'normal', '夕方は、木くずが、潮風で飛ぶんだ。']];
        if (f.zb_done) return [['npc', 'normal', '子どもが生まれるたびに、一本？ ……それで、金具の古さが、ばらばらだったのか。']];
        if (f.zb_ba) return [['npc', 'normal', '扉は、家の顔だ。……顔を、はずかしがるもんじゃない。']];
        f.zb_ba = true;
        return [['npc', 'normal', '扉彫りのバカリだ。……金具のトゲは、遠い国で、ゾウに扉を破られんようにつけたのが、はじまりだそうだ。'], ['npc', 'normal', 'ジュマの家の扉は、わしの師匠が彫った。……だが、トゲは、師匠が打ったんじゃない。だれが打ったのか、ずっと、ふしぎでな。'], ['npc', 'normal', '弟子は、みんな町の工場へ行った。……扉を彫れるのは、もう、わしひとりだ。']];
      },
      mwanaisha(S) {
        const f = S.f;
        if (S.back && f.zb_done) return [['npc', 'normal', '引っ越しの日に、クローブをひと袋あげるの。……新しい家の、最初のにおいにしてって。']];
        if (S.back) return [['npc', 'normal', '市場は、夕方、においがいちばん濃くなるの。']];
        if (f.zb_done) return [['npc', 'normal', 'トン、トンの音は、トゲだったのね。……あたし、四十年、気づかなかった。'], ['npc', 'normal', '店はちょっと閉めて、扉を見てくる。……あの音の正体、この目で見ておかなきゃ。']];
        if (f.zb_mw) return [['npc', 'normal', 'クローブは、においが強いの。……思い出も、ね。']];
        f.zb_mw = true;
        return [['npc', 'normal', 'スパイスはいかが。クローブ、シナモン、カルダモン。……ジュマのおばあちゃんとは、むかしからの友だちよ。'], ['npc', 'normal', 'あの家は、ふしぎな家でね。赤ちゃんが生まれた日には、きまって、トン、トンって、金づちの音がするの。'], ['npc', 'normal', 'あの家が引っ越したら、あの音も、もう、ここでは聞けないのね。……ちょっと、さびしいわ。']];
      },
      juma(S) {
        const f = S.f;
        if (S.back && f.zb_done) return [['npc', 'normal', '数えたよ。四十二本。いちばん下の、ぴかぴかのが、ぼく。……となりに、まだ穴があいてた。'], ['npc', 'normal', '来月、妹が生まれるんだ。……新しい家で、あの穴にトゲを打つの。ぼくが打っていいって。']];
        if (S.back) return [['npc', 'normal', '……扉なんか、置いていけばいいのに。']];
        if (f.zb_done) return [['npc', 'normal', 'いちばん新しいトゲが、ぼく？ ……数えてみる！']];
        if (f.zb_ju) return [['npc', 'normal', 'トゲ、ぜんぶで、いくつあるんだろ。……数えたこと、ない。']];
        f.zb_ju = true;
        return [['me', '', '（男の子が、大きな木の扉の前で、こまった顔をしている）'], ['npc', 'normal', 'あした、新しい家に引っ越すんだ。父さんは、この古い扉を、はずして持っていくって。'], ['npc', 'normal', '扉じゅうに、とがった金具。友だちは「ゾウよけのトゲ」って笑うんだ。……この島に、ゾウなんかいないのに。'], ['npc', 'normal', '新しい家くらい、ふつうの扉がいいよ。……はずかしい。']];
      },
      zbdoor(S) {
        const f = S.f;
        if (S.back && f.zb_done) return [['me', '', '（夕方の扉。はずす前の扉に、ジュマが、そっと手をあてている）']];
        if (S.back) return [['me', '', '（夕方の扉。とがった金具が、夕日に光っている）']];
        if (f.zb_done) return [['me', '', '（ぴかぴかの金具のとなりに、小さな穴がひとつ、あいている）']];
        if (!(f.zb_ba && f.zb_mw && f.zb_ju)) return [['me', '', '（大きな彫り扉。とがった真ちゅうの金具が、びっしり打ってある）']];
        f.zb_done = true;
        return [['me', '', '（大きな彫り扉。とがった真ちゅうの金具が、びっしり打ってある）'], ['me', '', '（よく見ると、金具の色が、一本ずつちがう。黒ずんだもの、くすんだもの。……いちばん下の一本だけ、ぴかぴかだ）'], ['me', '', '（ぴかぴかの金具の横に、小さく彫ってある。……「ジュマ」）'], ['insight', '', 'ゾウのいない島で、トゲは、家族をかぞえていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 129 カエルの声がしない家（住める葉を置けば、むこうから来る）
  C.push({
    id: 'puertorica', shape: 'カエルの声がしない家', name: 'プエルトリカ', sub: 'カエルの歌う島', time: 'dusk', screens: 5, far: 'rainforest_noon', farBack: 'sea_night', timeBack: 'night', map: [18.2, -66.5],
    hill: '#3a6a48', ground: ['#a89878', '#887858', '#b8a888'], tint: 'rgba(255,235,215,.06)', bscale: 1.0,
    props: [['palm', 400, 310], ['bush_berry', 1450, 80], ['tree_green', 2350, 270], ['bush_berry', 3600, 80], ['bromeliad_pot', 3280, 45, null, 1], ['bromeliad_pot', 1080, 40, (f, back) => back && f.pr_done, 1], ['bromeliad_pot', 700, 38, (f, back) => back && f.pr_done, 1], ['palm', 4450, 300]],
    buildings: [['white_plinth_house', 750, 0.6], ['mx_house', 1800, 0.85], ['sea_shop', 2850, 0.85]],
    npcs: [
      { id: 'javi', name: 'ハビ', actor: 'boy_kite', x: 950, face: 1 },
      { id: 'tito', name: 'ティトじいさん', actor: 'cowboy', x: 1250, face: -1 },
      { id: 'nerida', name: 'となりのネリダおばさん', actor: 'ranchwife', x: 2050, face: -1 },
      { id: 'rolando', name: '植木屋のロランド', actor: 'florist', x: 3100, face: -1 }
    ],
    places: [{ id: 'grove', name: 'しげみの葉', x: 3950, verb: 'のぞく' }],
    weather: { clear: 6, drizzle: 3, squall: 1 },
    animals: [['hen', 1600], ['cat_orange', 2600], ['crow', 3400]],
    talk: {
      javi(S) {
        const f = S.f;
        if (S.back && f.pr_done) return [['npc', 'normal', 'じいちゃんの家の窓の下に、あの葉っぱの鉢を、みっつ置いたの。'], ['npc', 'normal', '夜、コキーって、一回だけ鳴いた。……じいちゃん、それきり、いびきかいて寝ちゃった。']];
        if (S.back) return [['npc', 'normal', '……缶の中、からっぽ。']];
        if (f.pr_done) return [['npc', 'normal', 'つかまえなくていいの？ 葉っぱを置けば、むこうから来る？ ……やってみる！']];
        if (f.pr_ja) return [['npc', 'normal', 'コキー、どこにいるの。……鳴いてるのに、見えないんだよ。']];
        f.pr_ja = true;
        return [['me', '', '（男の子が、空き缶を持って、しげみの前にしゃがみこんでいる）'], ['npc', 'normal', 'じいちゃんが、遠い国の大きな町から、四十年ぶりに帰ってきたんだ。でも、夜、ねむれないんだって。'], ['npc', 'normal', '「コキーが鳴かない」って。この島の小さなカエル。夜になると、コキー、コキーって、うるさいくらい鳴くんだ。'], ['npc', 'normal', 'じいちゃんの家のまわりは、コンクリートばっかり。だから、つかまえて連れてくの！ ……でも、すぐ逃げちゃう。']];
      },
      tito(S) {
        const f = S.f;
        if (S.back && f.pr_done) return [['npc', 'normal', 'ゆうべ、一回だけ、コキーと鳴いた。……それで、十分だった。'], ['npc', 'normal', '待ってりゃ、来るもんだな。……わしが、この島に帰ってきたのと、同じだ。']];
        if (S.back) return [['npc', 'normal', '……静かすぎるんだ、この家は。']];
        if (f.pr_done) return [['npc', 'normal', '葉っぱの鉢を置いて、待つのか。……待つのは得意だ。四十年、待ったからな。']];
        if (f.pr_ti) return [['npc', 'normal', '……静かすぎるんだ、この家は。']];
        f.pr_ti = true;
        return [['npc', 'normal', 'ティトだ。……遠い町では、夜じゅう、車の音だった。'], ['npc', 'normal', '眠れないのは、車の音がないからじゃない。コキーの声がないからだ。……子どものころは、あれが子守歌だった。']];
      },
      nerida(S) {
        const f = S.f;
        if (S.back && f.pr_done) return [['npc', 'normal', 'ゆうべは、一匹ぶん、静かだったわ。……あら、ちょっと、さびしいかも。']];
        if (S.back) return [['npc', 'normal', '今夜も、大合唱ね。……耳せん、耳せん。']];
        if (f.pr_done) return [['npc', 'normal', '葉っぱで引っ越し大作戦？ ……うちの庭の鉢、ひとつ持っていきなさい。カエルつきでね。']];
        if (f.pr_ne) return [['npc', 'normal', '耳せん、ひとつ、いる？']];
        f.pr_ne = true;
        return [['npc', 'normal', 'コキーがうるさくて、眠れない？ ……あら、ちがうの。鳴かなくて、眠れないの？ ぜいたくね。'], ['npc', 'normal', 'うちの庭なんか、夜じゅう大合唱よ。わたしは、耳せんをして寝てるわ。'], ['npc', 'normal', 'ティトさんの家に、何匹か引っ越してくれたら、うちは静かになるのにねえ。……おたがいさまよ。']];
      },
      rolando(S) {
        const f = S.f;
        if (S.back && f.pr_done) return [['npc', 'normal', 'ハビが、鉢を三つ買っていった。……小づかい、ぜんぶはたいてな。半分にまけてやったよ。'], ['npc', 'normal', '今夜は、ティトの家の窓の下で、いっしょに聞くことにした。……四十年ぶんの話も、あるしな。']];
        if (S.back) return [['npc', 'normal', '夜は、店じまい。……カエルの仕事の時間だ。']];
        if (f.pr_done) return [['npc', 'normal', '見ただろう、葉のつけねの水たまり。……あれが、あいつらの家さ。']];
        if (f.pr_ro) return [['npc', 'normal', '植木屋は、待つ商売だ。売れるまで、育つまで、来るまで。']];
        f.pr_ro = true;
        return [['npc', 'normal', 'うちは植木屋。……コキーを探してる？ なら、カエルじゃなくて、葉っぱを探しな。'], ['npc', 'normal', 'つかまえて連れてっても、カエルは、もとの家に帰っちまう。……あいつらにも、帰り道があるんだ。'], ['npc', 'normal', 'しげみの葉を、のぞいてみな。……昼間は、そこで寝てる。'], ['npc', 'normal', 'ティトとは、子どものころ、いっしょにカエルをつかまえて、逃げられた仲だ。……あいつ、まだ、こりてないのか。']];
      },
      grove(S) {
        const f = S.f;
        if (S.back && f.pr_done) return [['me', '', '（夜のしげみ。コキー、コキー。……遠くの、ティトじいさんの家のほうからも、一匹ぶんの声がした）']];
        if (S.back) return [['me', '', '（夜のしげみ。あちこちの葉のつけねから、コキー、コキー）']];
        if (f.pr_done) return [['me', '', '（葉のつけねの小さなカエルが、こちらを見て、すまして座っている）']];
        if (!(f.pr_ja && f.pr_ne && f.pr_ro)) return [['me', '', '（夕方のしげみ。ギザギザの葉が、何重にも重なっている）']];
        f.pr_done = true;
        return [['me', '', '（夕方のしげみ。ギザギザの葉のつけねに、水がたまっている）'], ['me', '', '（のぞきこむと、水の中に、親指の先ほどの小さなカエル。……目が合った）'], ['me', '', '（日がしずむ。あちこちの葉のつけねから、いっせいに声がした。コキー、コキー）'], ['insight', '', 'カエルは、つかまえるものじゃない。住める葉を置けば、むこうから来る。']];
      }
    }
  });

// ---------------------------------------------------------------- 130 山の帽子（帽子のかたちは、ここから見た山のかたち）
  C.push({
    id: 'lesotona', shape: '山の帽子', name: 'レソトナ', sub: '山の帽子の国', time: 'morning', screens: 5, far: 'mountains', farBack: 'twilight', timeBack: 'dusk', map: [-29.5, 28.2],
    hill: '#6a7a58', ground: ['#a89878', '#887858', '#b8a888'], tint: 'rgba(250,245,230,.05)', bscale: 1.0,
    props: [['rock2', 400, 100], ['haystack', 1400, 110], ['rock_moss', 2400, 110], ['rock', 3300, 60], ['qiloane', 4200, 260], ['rock2', 3950, 70], ['basotho_hat', 1120, 30, null, 1]],
    buildings: [['rondavel', 720, 0.55], ['rondavel', 1700, 0.5], ['sheep_pen', 2800, 0.8]],
    npcs: [
      { id: 'thabols', name: 'タボ', actor: 'tribekid', x: 950, face: 1 },
      { id: 'palesa', name: '帽子編みのパレサ', actor: 'market_woman', x: 2000, face: -1 },
      { id: 'litsepo', name: '羊飼いのリツェポ', actor: 'herdboy', x: 3050, face: -1 }
    ],
    places: [{ id: 'viewstone', name: '道のはずれの石', x: 3950, verb: 'のぼる' }],
    weather: { clear: 7, wind: 3 },
    animals: [['sheep', 2600], ['sheep', 3400], ['horse_bay', 1500]],
    talk: {
      thabols(S) {
        const f = S.f;
        if (S.back && f.ls_done) return [['npc', 'normal', '道のはずれから見た山の形で、編みなおしたよ。……てっぺんの飾り、山の上の岩とおんなじにした。'], ['npc', 'normal', 'じいちゃんが、かぶったまま、昼寝しちゃった。……こんどは、座布団にしないでね。']];
        if (S.back) return [['npc', 'normal', '……やっぱり、形が、へんだよ。']];
        if (f.ls_done) return [['npc', 'normal', 'あの山を、あの石の上から見るの？ ……見てくる！']];
        if (f.ls_th) return [['npc', 'normal', 'とんがりすぎ？ ……まるすぎ？']];
        f.ls_th = true;
        return [['me', '', '（男の子が、草で編んだとんがり帽子を、ひっくり返したり、かぶったりしている）'], ['npc', 'normal', 'この国の帽子、知ってる？ てっぺんに、ちょこんと飾りがついた、山みたいな形。'], ['npc', 'normal', 'じいちゃんの誕生日に、新しいのを編んでるんだ。じいちゃんのは、座布団にしちゃって、ぺしゃんこだから。'], ['npc', 'normal', 'でも、どう編んでも、形がへんなの。……ほんとの形って、どんなだっけ。']];
      },
      palesa(S) {
        const f = S.f;
        if (S.back && f.ls_done) return [['npc', 'normal', 'タボの帽子、見たわ。……わたしのより、山に似てた。くやしいけど。'], ['npc', 'normal', 'あしたから、わたしも、道のはずれまで歩いてから編むわ。……母さんと、同じにね。']];
        if (S.back) return [['npc', 'normal', '夕方の草は、色がきれいなのよ。']];
        if (f.ls_done) return [['npc', 'normal', '母さんの散歩は、山を見に行ってたのね。……四十年、ただの散歩だと思ってた。']];
        if (f.ls_pa) return [['npc', 'normal', '草は、ぬらすと、やわらかくなるの。……人の頭と同じ。']];
        f.ls_pa = true;
        return [['npc', 'normal', '帽子編みのパレサよ。形のこと？ ……わたしは、手が覚えてるだけ。わけは、考えたこともないわ。'], ['npc', 'normal', 'でもね、うちの母さんは、編む前に、かならず、道のはずれまで歩いていったの。……散歩だと思ってたけど。'], ['npc', 'normal', '近ごろは、町の店で、外国の帽子ばかり売れるの。……この形をわかって買う人が、へったのよ。']];
      },
      litsepo(S) {
        const f = S.f;
        if (S.back && f.ls_done) return [['npc', 'normal', 'タボのじいちゃんが、あの石の上まで、杖ついて歩いてきたよ。……山と帽子を、見くらべてた。'], ['npc', 'normal', 'タボが、ぼくに字を教えてくれるって。山の名前から書くんだ。……かわりに、山の見え方を、ぜんぶ教えてやる。']];
        if (S.back) return [['npc', 'normal', '日が暮れると、山は、ただの黒い影になる。']];
        if (f.ls_done) return [['npc', 'normal', '見た？ ……あそこからだけ、山が、帽子になるんだ。']];
        if (f.ls_li) return [['npc', 'normal', '石の上は、すべるから、気をつけて。']];
        f.ls_li = true;
        return [['npc', 'normal', '羊飼いのリツェポ。毛布にくるまって、一日じゅう、山の上にいる。'], ['npc', 'normal', '山の形？ ……あの山は、見る場所で、ぜんぜん形がちがうよ。こっちからは、ぺったんこ。'], ['npc', 'normal', 'でも、道のはずれの石の上から見ると……あ、言っちゃだめだ。自分で見に行かせろって、言われてるんだった。']];
      },
      viewstone(S) {
        const f = S.f;
        if (S.back && f.ls_done) return [['me', '', '（夕方の石の上。山の影が、帽子の形のまま、村までのびている）']];
        if (S.back) return [['me', '', '（夕方の石の上。山が、夕日にそまっている）']];
        if (f.ls_done) return [['me', '', '（山のてっぺんの岩が、帽子の飾りに見える）']];
        if (!(f.ls_th && f.ls_pa && f.ls_li)) return [['me', '', '（道のはずれに、平たい石。上にのぼれそうだ）']];
        f.ls_done = true;
        return [['me', '', '（道のはずれの、平たい石にのぼる）'], ['me', '', '（正面に、とんがった山。てっぺんに、ちょこんと岩がのっている）'], ['me', '', '（……タボの帽子と、同じ形だ。いや、帽子のほうが、この山と同じ形なんだ）'], ['insight', '', '帽子のかたちは、この場所から見た山のかたちだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 131 消えない火（こわい火は、夜の砂漠の灯台だった）
  C.push({
    id: 'turkmena', shape: '消えない火', name: 'トルクメナ', sub: '燃える穴の砂漠', time: 'dusk', screens: 5, far: 'desert', farBack: 'oasis_night', timeBack: 'night', map: [40.3, 58.4],
    hill: '#9a7a58', ground: ['#d0b088', '#b09068', '#e0c098'], tint: 'rgba(255,230,200,.07)', bscale: 1.0,
    props: [['rock2', 400, 90], ['cairn_built', 1450, 100], ['rock', 2450, 60], ['rock2', 3350, 90], ['fire_crater', 3980, 75, null, 1], ['rock', 4450, 60]],
    buildings: [['yurt', 750, 0.8], ['yurt_smoke', 1700, 0.75], ['sheep_pen', 2700, 0.75]],
    npcs: [
      { id: 'ayna', name: 'アイナ', actor: 'kg_girl', x: 950, face: 1 },
      { id: 'myrat', name: '羊飼いのムラトじいさん', actor: 'falconer', x: 2000, face: -1 },
      { id: 'mikhail', name: '迷った旅人ミハイル', actor: 'backpacker', x: 3050, face: -1 }
    ],
    places: [{ id: 'crater', name: '燃える穴のふち', x: 3950, verb: '見る' }],
    weather: { clear: 8, wind: 2 },
    animals: [['sheep', 2550], ['camel', 3400], ['crow', 1500]],
    talk: {
      ayna(S) {
        const f = S.f;
        if (S.back && f.tk_done) return [['npc', 'normal', '夜、あの火のほうを見たの。……赤い光の下に、ちゃんと、道が見えた。'], ['npc', 'normal', 'あした、羊と、あの火のそばを通る。……こわいけど、迷わないって、わかったから。']];
        if (S.back) return [['npc', 'normal', '……今夜も、あっちを見ないで寝る。']];
        if (f.tk_done) return [['npc', 'normal', '迷った人が、あの火を目じるしに？ ……ちょっとだけ、見てみる。']];
        if (f.tk_ay) return [['npc', 'normal', '……あっちは、見ない。見ないもん。']];
        f.tk_ay = true;
        return [['me', '', '（女の子が、テントのかげから、地平線のほうを、こわごわ見ている）'], ['npc', 'normal', 'あっちに大きな穴があって、ずっと火が燃えてるの。おじいちゃんが子どものころから、一度も消えたことがないんだって。'], ['npc', 'normal', '夜になると、空まで赤くなるの。みんな「地獄の門」って呼んでる。……わたし、あっちを見ないで寝るの。'], ['npc', 'normal', 'あしたから、羊を連れて、あの穴のそばを通らなきゃいけない。……水場への道が、ほかにないんだって。']];
      },
      myrat(S) {
        const f = S.f;
        if (S.back && f.tk_done) return [['npc', 'normal', 'アイナが、あの火を見たか。……わしの目のかわりに、あの火が、羊の道を照らしてくれる。']];
        if (S.back) return [['npc', 'normal', '夜の砂漠は、寒い。……火のそばだけが、あたたかい。']];
        if (f.tk_done) return [['npc', 'normal', 'あの若いのに会ったか。……毎年ひとりか、ふたり、ああやって、火を目指して歩いてくる。'], ['npc', 'normal', '今夜は、アイナと、テントの外に出てみる。……わしの目でも、あの赤い光くらいは、見えるからな。']];
        if (f.tk_my) return [['npc', 'normal', '火は、夕方より、夜のほうが、よく見える。']];
        f.tk_my = true;
        return [['npc', 'normal', '羊飼いのムラトだ。……あの火か。わしが子どものころ、地面に穴があいて、火がついた。それきり燃えとる。'], ['npc', 'normal', 'こわいか？ ……わしも、最初は、こわかった。悪いことの前ぶれだと、みんな言った。'], ['npc', 'normal', 'わしは、もう目が悪い。……あしたの羊の道は、アイナにまかせるしかないんだ。']];
      },
      mikhail(S) {
        const f = S.f;
        if (S.back && f.tk_done) return [['npc', 'normal', 'アイナちゃんに、コンパスの代わりの話をしたよ。……「火を背にして、まっすぐ」ってね。']];
        if (S.back) return [['npc', 'normal', '夜は、あの火が、いちばんたのもしい。']];
        if (f.tk_done) return [['npc', 'normal', 'きみも、あの火を見たかい。……あれをこわいと思えるのは、迷っていない人だけだよ。']];
        if (f.tk_mi) return [['npc', 'normal', 'コンパスを、なくしたんだ。……あの火があれば、いらないけどね。']];
        f.tk_mi = true;
        return [['npc', 'normal', '……み、水を。……ありがとう。ぼくは、砂漠を歩いて横断している旅の者だ。'], ['npc', 'normal', 'きのう、道をまちがえて、真っ暗な砂漠で、一晩じゅう迷った。……水も、コンパスも、なくしてね。'], ['npc', 'normal', 'そうしたら、ずっと遠くに、赤い光がぼうっと見えたんだ。……それを目指して、歩いてきた。']];
      },
      crater(S) {
        const f = S.f;
        if (S.back && f.tk_done) return [['me', '', '（夜の穴のふち。赤い光が、砂漠のずっと先まで、道を照らしている）']];
        if (S.back) return [['me', '', '（夜の穴のふち。ごうごうと、火が燃えている）']];
        if (f.tk_done) return [['me', '', '（火の熱で、顔が、ほてる）']];
        if (!(f.tk_ay && f.tk_my && f.tk_mi)) return [['me', '', '（夕方の砂漠。地平線のむこうが、ほんのり赤い）']];
        f.tk_done = true;
        return [['me', '', '（砂の上に、ぽっかり大きな穴。底で、火が、ごうごうと燃えている）'], ['me', '', '（日がしずむ。ふり返ると、来た道の砂に、火の明かりがとどいて、足あとが、くっきり浮かんでいる）'], ['me', '', '（遠くの砂丘のむこうからも、この赤い光は、見えるはずだ）'], ['insight', '', 'こわい火は、夜の砂漠の、灯台だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 132 指ひとつぶんの国（小さい国も、足で歩けば大きい）
  C.push({
    id: 'luxemba', shape: '指ひとつぶんの国', name: 'ルクセンナ', sub: '小さな国の町', time: 'morning', screens: 5, far: 'valley', farBack: 'twilight', timeBack: 'dusk', map: [49.6, 6.1],
    hill: '#5a7a58', ground: ['#a8b088', '#889068', '#b8c098'], tint: 'rgba(245,250,240,.05)', bscale: 1.0,
    props: [['tree_green', 400, 270], ['signboard', 1350, 100], ['tree_green', 2400, 280], ['stone_wall_low', 3300, 80], ['border_stone', 3960, 50, null, 1], ['tree_green', 4450, 270]],
    buildings: [['house_large', 750, 0.85], ['bakery', 1750, 0.85], ['uk_tudor', 2800, 0.8]],
    npcs: [
      { id: 'leaLu', name: 'レア', actor: 'braidgirl', x: 950, face: 1 },
      { id: 'annalu', name: 'パン屋のアンナ', actor: 'granny_nordic', x: 2000, face: -1 },
      { id: 'marclu', name: '郵便屋のマルク', actor: 'postman', x: 3050, face: -1 }
    ],
    places: [{ id: 'border', name: '国境の石', x: 3950, verb: 'またぐ' }],
    weather: { clear: 6, drizzle: 2, fog: 2 },
    animals: [['cat_white', 1500], ['dog_brown', 2600], ['crow', 3500]],
    talk: {
      leaLu(S) {
        const f = S.f;
        if (S.back && f.lu_done) return [['npc', 'normal', '国の三分の一まで歩いたよ。足のうら、まめだらけ。'], ['npc', 'normal', '小さい国って、歩くと、ぜんぜん小さくないね。……あの男の子に、そう言ってやる。']];
        if (S.back) return [['npc', 'normal', '……地図、ちょっと、まちがってたかも。']];
        if (f.lu_done) return [['npc', 'normal', '国境まで、まだ、そんなに？ ……で、でも、もうちょっと歩く。']];
        if (f.lu_le) return [['npc', 'normal', '地図の上なら、指ひとつぶんなのに。']];
        f.lu_le = true;
        return [['me', '', '（女の子が、手描きの地図とパンの袋をかかえて、張りきっている）'], ['npc', 'normal', 'この国は、すっごく小さいの。地図で見ると、親指くらい。だから、きょう、はしからはしまで、歩いてわたるの！'], ['npc', 'normal', 'お昼までに半分、夕方には、むこうの国境に着く予定。……かんたんでしょ？'], ['npc', 'normal', 'クラスの男の子に、「小さい国のやつは、小さい」って言われたの。……歩いて、見返してやるんだ。']];
      },
      annalu(S) {
        const f = S.f;
        if (S.back && f.lu_done) return [['npc', 'normal', '息子に、夕ごはんのパンを持たせて、レアちゃんを迎えに行かせたの。……道ばたで、座りこんでたって。'], ['npc', 'normal', '足をひきずって帰ってきて、パンを、三個も食べてたわ。']];
        if (S.back) return [['npc', 'normal', '夕方は、パンの棚が、からっぽ。']];
        if (f.lu_done) return [['npc', 'normal', '国境の石まで行ったの？ ……息子が、毎朝またいでる石ね。']];
        if (f.lu_an) return [['npc', 'normal', 'パン、もう一個、持っていく？ ……レアちゃんの、夕ごはん用に。']];
        f.lu_an = true;
        return [['npc', 'normal', 'パン屋のアンナよ。うちの息子は、毎朝、となりの国の家から、パンを焼きに来るの。'], ['npc', 'normal', '国境を、一日に二回またぐのよ。……行きと、帰りでね。'], ['npc', 'normal', 'レアちゃん、パンを持っていった？ ……あの子、お昼のぶんしか、持っていってないわよ。']];
      },
      marclu(S) {
        const f = S.f;
        if (S.back && f.lu_done) return [['npc', 'normal', 'レアが、来月、わしの最後の配達についてくるそうだ。……国のはしまで、ふたりでな。']];
        if (S.back) return [['npc', 'normal', '夕方の配達は、窓の灯りで、家がわかる。']];
        if (f.lu_done) return [['npc', 'normal', '国境の石を見たか。……あれは、国のはしでもあるし、となりの国のはじまりでもある。']];
        if (f.lu_ma) return [['npc', 'normal', '小さい国ほど、道は、くねくねしとるんだ。']];
        f.lu_ma = true;
        return [['npc', 'normal', '郵便屋のマルクだ。この国を、歩いて配達して、四十年。……足した道は、国を二百回は横断した勘定だ。'], ['npc', 'normal', 'あの子、一日でわたるって？ ……はっはっは。わしの足でも、二日はかかる。'], ['npc', 'normal', 'わしも来月で引退だ。……最後の配達の日に、国のはしまで、歩いてみようと思っとる。']];
      },
      border(S) {
        const f = S.f;
        if (S.back && f.lu_done) return [['me', '', '（夕方の国境の石。こっちとあっちに、ひとつずつ、小さな足あとがある）']];
        if (S.back) return [['me', '', '（夕方の国境の石。むこうの国の窓に、灯りがともりはじめた）']];
        if (f.lu_done) return [['me', '', '（石のむこうの道も、こっちの道と、同じ色をしている）']];
        if (!(f.lu_le && f.lu_an && f.lu_ma)) return [['me', '', '（道のわきに、小さな石の柱がある）']];
        f.lu_done = true;
        return [['me', '', '（道のわきに、小さな石の柱。こっち側とあっち側で、彫ってある国の名前がちがう）'], ['me', '', '（片足をあっち、片足をこっちに置いてみる。……ひとりで、ふたつの国に立っている）'], ['me', '', '（ふり返ると、来た道は、もう、ずっと遠い。……指ひとつぶんの国は、足では、まだまだ大きい）'], ['insight', '', '小さい国も、足で歩けば、ちゃんと大きい。']];
      }
    }
  });

// ---------------------------------------------------------------- 133 ゴリラのあいさつ（低いうなり声は、こわくないよのしるし）
  C.push({
    id: 'rwandana', shape: 'ゴリラのあいさつ', name: 'ルワンダナ', sub: '霧の山の森', time: 'morning', screens: 5, far: 'rainforest_noon', farBack: 'misty_pines_dawn', timeBack: 'dusk', map: [-1.5, 29.6],
    hill: '#3a6a48', ground: ['#7a8a58', '#5a6a38', '#8a9a68'], tint: 'rgba(235,245,235,.06)', bscale: 1.0,
    props: [['big_forest_tree', 400, 330], ['tree_green', 1450, 270], ['bush_berry', 2350, 80], ['big_forest_tree', 3300, 340], ['gorilla_bush', 4120, 115, null, 1], ['tree_green', 4500, 280]],
    buildings: [['thatched_farm', 750, 0.8], ['adobe', 1800, 0.8], ['thatched_farm', 2800, 0.75]],
    npcs: [
      { id: 'aline', name: 'アリン', actor: 'farmgirl', x: 950, face: 1, leaveWhen: f => f.rw_done, leaveDir: 1 },
      { id: 'aline2', name: 'アリン', actor: 'farmgirl', x: 3700, face: 1, when: f => f.rw_done },
      { id: 'gahiji', name: 'アリンのじいちゃん', actor: 'na_elder', x: 1250, face: -1 },
      { id: 'mukami', name: '畑のムカミさん', actor: 'hijab', x: 2600, face: -1 }
    ],
    places: [{ id: 'forestedge', name: '霧の森のはずれ', x: 3950, verb: '耳をすます' }],
    weather: { clear: 3, fog: 5, drizzle: 2 },
    animals: [['hen', 1600], ['crow', 2300], ['owl', 3500]],
    talk: {
      aline(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……ンーン。やっぱり、いびきみたい。']];
        if (f.rw_al) return [['npc', 'normal', 'ンーン……ちがう。もっと低く？']];
        f.rw_al = true;
        return [['me', '', '（女の子が、口をとじたまま、のどの奥で、ンーン、ンーンと、うなっている）'], ['npc', 'normal', 'これ、ゴリラのあいさつ。父さんは、森でゴリラを見守る仕事をしてるの。'], ['npc', 'normal', 'あした、はじめて森へ連れていってもらえるの。……でも、このあいさつが、うまくできないとだめなんだって。'], ['npc', 'normal', '弟に聞かせたら、「じいちゃんのいびき」って笑うの。……ほんとのゴリラは、どんな声なんだろ。']];
      },
      aline2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'じいちゃんの昼寝のいびき、ちゃんと聞いてみた。……ンーン、ンーン。ゴリラより、上手だった。'], ['npc', 'normal', 'あしたは、森のもっと奥で、あいさつしてみる。……こわくないよ、って。']];
        if (f.rw_a2) return [['npc', 'normal', '低く、ゆっくり、おなかから。……じいちゃんのいびきと、同じだ。']];
        f.rw_a2 = true;
        return [['me', '', '（アリンが、走ってきた。しげみのほうを向いて、そっと、のどを鳴らす。……ンーン）'], ['me', '', '（しげみの奥から、ンーン。……大きな背中は、こちらを見もしないで、草を食べつづけている）'], ['npc', 'normal', '……返事した！ いま、ンーンって、返事したよね？ ……こわくない、って言われた！']];
      },
      gahiji(S) {
        const f = S.f;
        if (S.back && f.rw_done) return [['npc', 'normal', 'アリンが、わしの昼寝のそばで、耳をすましとった。……はずかしいから、寝たふりを続けたよ。']];
        if (S.back) return [['npc', 'normal', '……ンーン。……ん？ 寝とらんぞ。']];
        if (f.rw_done) return [['npc', 'normal', '森で、聞いてきたか。……そうだ。あれは、「ここにいるよ、こわくないよ」の声だ。']];
        if (f.rw_ga) return [['npc', 'normal', '……ンーン、ンーン。……ん？ 寝とらんぞ。']];
        f.rw_ga = true;
        return [['me', '', '（おじいさんが、木のかげで、昼寝している。……ンーン、ンーン、と、いびき）'], ['npc', 'normal', 'ん？ ……わしは、寝とらんぞ。森の見守りを四十年やった耳で、鳥の声を聞いとっただけだ。'], ['npc', 'normal', 'ゴリラのあいさつ？ ……わしは、ゴリラから教わった。人に教わったんじゃない。……森のはずれで、耳をすましてみな。']];
      },
      mukami(S) {
        const f = S.f;
        if (S.back && f.rw_done) return [['npc', 'normal', '畑のはしの草、今年は、少し多めに残しておくわ。……アリンが、あした、森であいさつするんでしょう。']];
        if (S.back) return [['npc', 'normal', '夕方の霧は、森と畑のさかいを、わからなくするの。']];
        if (f.rw_done) return [['npc', 'normal', 'あの声を、聞いたのね。……わたしも、あれで、ゴリラがこわくなくなったの。']];
        if (f.rw_mu) return [['npc', 'normal', 'となりに住んでるようなものだから。……ゴリラも、わたしも。']];
        f.rw_mu = true;
        return [['npc', 'normal', 'ゴリラが、うちのじゃがいも畑に来たことがあるの。……こわかったけど、むこうも、こわがってた。'], ['npc', 'normal', 'それからは、畑のはしに、ゴリラの好きな草を、少し残しておくことにしたの。……取られる前に、あげちゃうのよ。']];
      },
      forestedge(S) {
        const f = S.f;
        if (S.back && f.rw_done) return [['me', '', '（夕方の森のはずれ。しげみの奥から、ンーン、と低い声。……おやすみ、と言っているみたいだ）']];
        if (S.back) return [['me', '', '（夕方の森のはずれ。霧が、木のあいだを流れていく）']];
        if (f.rw_done) return [['me', '', '（しげみの奥で、大きな背中が、ゆっくり草を食べている）']];
        if (!(f.rw_al && f.rw_ga && f.rw_mu)) return [['me', '', '（霧の森のはずれ。しげみが、ときどき、がさりとゆれる）']];
        f.rw_done = true;
        return [['me', '', '（霧の森のはずれ。しげみの奥で、大きな黒い背中が、ゆっくり動いた）'], ['me', '', '（しげみのむこうから、ンーン、ンーン。……低い、おだやかな声）'], ['me', '', '（そばにいた見守りの人が、同じ声で答える。ンーン。大きな背中が、また草を食べはじめた）'], ['insight', '', '低いうなり声は、「こわくないよ」のあいさつだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 134 ひいじいちゃんより年上のカメ（カメは、何代もの家族を見ていた）
  C.push({
    id: 'seychella', shape: 'ひいじいちゃんより年上のカメ', name: 'セイシェルナ', sub: '大きなカメの島', time: 'morning', screens: 5, far: 'beach_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [-4.6, 55.5],
    hill: '#4a7a58', ground: ['#d8c8a0', '#b8a880', '#e8d8b0'], tint: 'rgba(255,250,235,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['bush_berry', 1450, 80], ['palm', 2400, 320], ['rock2', 3300, 90], ['tree_old_roots', 3900, 320], ['initial_trunk', 4080, 110, null, 1], ['giant_tortoise', 3720, 70, null, 1], ['palm', 4500, 300]],
    buildings: [['sea_twostory', 750, 0.85], ['sea_shop', 1800, 0.85], ['thatched_farm', 2800, 0.8]],
    npcs: [
      { id: 'noa', name: 'ノア', actor: 'islandboy', x: 950, face: 1 },
      { id: 'jacques', name: 'ノアのじいちゃん', actor: 'island_fisher', x: 1250, face: -1 },
      { id: 'mariz', name: '市場通いのマリーズ', actor: 'latin_granny', x: 2600, face: -1 }
    ],
    places: [{ id: 'takamaka', name: '大きな木の下', x: 3950, verb: '見る' }],
    weather: { clear: 7, wind: 2, squall: 1 },
    animals: [['hen', 1600], ['crow', 2300]],
    talk: {
      noa(S) {
        const f = S.f;
        if (S.back && f.sy_done) return [['npc', 'normal', 'グランの木に、ぼくの名前の頭文字を、じいちゃんの下に彫ったよ。'], ['npc', 'normal', 'えさをあげたら、グランが、ちょっとだけ、こっちを見た。……百年分のうちの、ちょっとだけ。']];
        if (S.back) return [['npc', 'normal', '……グランは、ぼくのこと、知らないんだ。']];
        if (f.sy_done) return [['npc', 'normal', '木のみきに、家族の名前が？ ……ぼくの名前も、そのうち、そこに？']];
        if (f.sy_no) return [['npc', 'normal', 'グラン、グラーン。……やっぱり、知らんぷり。']];
        f.sy_no = true;
        return [['me', '', '（男の子が、ヤシの葉のたばをかかえて、ためいきをついている）'], ['npc', 'normal', 'うちの裏に、大きなリクガメがいるの。名前はグラン。……ぼくの、ひいひいじいちゃんより、年上なんだって。'], ['npc', 'normal', 'きょうから、毎朝のえさやりが、ぼくの仕事。……でも、グランは、のろいし、こっちを見もしない。'], ['npc', 'normal', 'じいちゃんが呼ぶと、ゆっくり歩いてくるのに。……ぼくが呼んでも、知らんぷり。']];
      },
      jacques(S) {
        const f = S.f;
        if (S.back && f.sy_done) return [['npc', 'normal', 'ノアが、グランの木に名前を彫ったそうだ。……わしの名前の、すぐ下にな。'], ['npc', 'normal', 'わしの父さんも、わしが彫ったとき、こんな顔をしとったんだろうな。']];
        if (S.back) return [['npc', 'normal', '夕方、グランは、ゆっくり、木の下にもどっていく。']];
        if (f.sy_done) return [['npc', 'normal', '木の名前を見たか。……グランは、あの名前の数だけ、えさをくれる手を、見てきたんだ。']];
        if (f.sy_ja) return [['npc', 'normal', 'グランは、百年、同じ木の下で、昼寝しとる。']];
        f.sy_ja = true;
        return [['npc', 'normal', 'わしがグランの世話をして、六十年。……わしの前は、わしの父さん。その前は、じいさんだ。'], ['npc', 'normal', 'グランは、のろいんじゃない。……わしらのほうが、せっかちなだけだ。'], ['npc', 'normal', 'わしの膝も、もう、えさの坂がきつくてな。……ノアに、まかせることにしたんだ。']];
      },
      mariz(S) {
        const f = S.f;
        if (S.back && f.sy_done) return [['npc', 'normal', 'ノアが、グランにあいさつしてたわ。……わたしより、ずっと大きな声で。'], ['npc', 'normal', 'あしたから、わたしも、声に出して、あいさつしてみようかしら。……六十年ぶんの、おはようをね。']];
        if (S.back) return [['npc', 'normal', '夕方の島は、カメも、人も、ゆっくりになるの。']];
        if (f.sy_done) return [['npc', 'normal', '木の名前のいちばん上？ ……読めないくらい、古いでしょう。わたしの母さんでも、読めなかったわ。']];
        if (f.sy_ma) return [['npc', 'normal', 'グランは、雨の日も、晴れの日も、同じ顔。']];
        f.sy_ma = true;
        return [['npc', 'normal', 'グランのこと？ ……わたしが子どものころから、あそこにいたわ。'], ['npc', 'normal', 'わたしの母さんも、子どものころ、グランの背中に乗せてもらった写真があるのよ。……いまじゃ、とんでもない話ね。'], ['npc', 'normal', 'わたしは毎朝、心の中でグランにあいさつしてから、市場へ行くの。……むこうは、気づいてないでしょうけど。']];
      },
      takamaka(S) {
        const f = S.f;
        if (S.back && f.sy_done) return [['me', '', '（夕方の大きな木の下。いちばん下に、彫ったばかりの、小さな頭文字がふえている）']];
        if (S.back) return [['me', '', '（夕方の大きな木の下。大きなカメが、目をとじている）']];
        if (f.sy_done) return [['me', '', '（ノアが走ってきて、グランの前にしゃがんだ。「グラン」。……大きな首が、ゆっくり、こっちを向いた）']];
        if (!(f.sy_no && f.sy_ja && f.sy_ma)) return [['me', '', '（大きな木の下に、岩みたいな、大きな甲羅がある）']];
        f.sy_done = true;
        return [['me', '', '（大きな木の下で、巨大なリクガメが、のんびり草をはんでいる）'], ['me', '', '（木のみきに、ナイフで彫った頭文字が、上から下まで、ずらりとならんでいる）'], ['me', '', '（いちばん上は、もう、ほとんど読めない。いちばん下は、まだ新しい。……どれも、グランの世話をした人の名前だ）'], ['insight', '', 'カメは、何代もの家族が、通りすぎていくのを見ていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 135 布でけんか（口で言えないことは、布が言う）
  C.push({
    id: 'lamuna', pace: 'dense', shape: '布でけんか', name: 'ラムナ', sub: 'ロバの島', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-2.3, 40.9],
    hill: '#5a7a68', ground: ['#d8c8a8', '#b8a888', '#e8d8b8'], tint: 'rgba(255,248,235,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['textile_stall', 1450, 110], ['palm', 2400, 320], ['textile_stall', 3800, 110], ['palm', 4500, 300]],
    buildings: [['mideast_white', 750, 0.8], ['mideast_white', 1750, 0.8], ['sea_tall', 2850, 0.8]],
    npcs: [
      { id: 'zawadi', name: 'ザワディ', actor: 'sari', x: 950, face: 1 },
      { id: 'zmama', name: 'ザワディの母さん', actor: 'aodai', x: 1300, face: 1, when: (f, back) => back && f.lm_done },
      { id: 'fatuma', name: 'となりのファトゥマおばさん', actor: 'levant_woman', x: 2050, face: -1 },
      { id: 'omari', name: 'ロバの布売りオマリ', actor: 'turban', x: 3100, face: -1 }
    ],
    places: [{ id: 'kangabox', name: 'ロバの背の布', x: 3950, verb: '読む' }],
    weather: { clear: 7, wind: 2, drizzle: 1 },
    animals: [['donkey', 3600], ['donkey', 1300], ['cat_white', 2500]],
    talk: {
      zawadi(S) {
        const f = S.f;
        if (S.back && f.lm_done) return [['npc', 'normal', '母さんに、新しい布をあげたの。「先にゆるした人が、いちばん強い」って書いてあるやつ。'], ['npc', 'normal', '母さん、それを巻いて、おばさんの家の前を、三回も行ったり来たり。……おばさん、笑って、戸をあけたよ。']];
        if (S.back) return [['npc', 'normal', '……あさっての誕生日、どっちか、来ないかも。']];
        if (f.lm_done) return [['npc', 'normal', '布で、仲直りもできるの？ ……母さんに、持っていく！']];
        if (f.lm_za) return [['npc', 'normal', '……きょうの布、なんて書いてあるか、見るのがこわい。']];
        f.lm_za = true;
        return [['me', '', '（女の子が、となりあう二軒の家を見くらべて、ためいきをついている）'], ['npc', 'normal', 'この島の女の人は、ことばが書いてある布を巻くの。……母さんと、となりのおばさんが、十日も口をきいてないの。'], ['npc', 'normal', 'そのかわり、布でけんか。母さんのは「かくれても、においでわかる」。おばさんのは「口の大きい人は、耳が小さい」。'], ['npc', 'normal', 'あさっては、わたしの誕生日。……ふたりとも、来てほしいのに。']];
      },
      zmama(S) {
        const f = S.f;
        if (f.lm_zm) return [['npc', 'normal', '……あの人、笑ってたわ。笑うと、昔と同じ顔なのよね。']];
        f.lm_zm = true;
        return [['me', '', '（女の人が、新しい布を巻いて、となりの家の前を、行ったり来たりしている）'], ['npc', 'normal', 'こ、これは、ただの散歩よ。……三回目だけど。'], ['npc', 'normal', '布を読んだら、わかるでしょ。……先に、ゆるしたのは、わたしなんだから。']];
      },
      fatuma(S) {
        const f = S.f;
        if (S.back && f.lm_done) return [['npc', 'normal', '……あの人、あの布を巻いて、三回も通るんだもの。笑っちゃったわ。'], ['npc', 'normal', 'あさってのザワディの誕生日は、ふたりで、おなじ鍋でごはんを炊くの。']];
        if (S.back) return [['npc', 'normal', '……きょうの布は、「ひとりでも、鍋はにえる」よ。']];
        if (f.lm_done) return [['npc', 'normal', '仲直りの布？ ……先に巻いたほうの、負けよ。……負けても、いいけど。']];
        if (f.lm_fa) return [['npc', 'normal', 'わたしの布、読んだ？ ……読まなくていいわよ。']];
        f.lm_fa = true;
        return [['npc', 'normal', 'となりの、ファトゥマよ。……あの家の人？ 知らないわね。'], ['npc', 'normal', '口をきかないのは、けんかじゃないの。布が、ちゃんと、しゃべってるもの。きょうのは「待つ人の鍋は、焦げない」。'], ['npc', 'normal', 'ほんとはね、なんでけんかしたか、もう、よく覚えてないの。……でも、先に布を変えるのは、くやしいのよ。']];
      },
      omari(S) {
        const f = S.f;
        if (S.back && f.lm_done) return [['npc', 'normal', '布、売れたぞ。……ついでに、わしも、女房に一枚、渡してきた。ロバに背中をおされてな。']];
        if (S.back) return [['npc', 'normal', '夕方は、ロバも、家に帰りたがる。']];
        if (f.lm_done) return [['npc', 'normal', 'その布か。……十年、いちばん下にしまっといたやつだ。やっと、出番が来たな。']];
        if (f.lm_om) return [['npc', 'normal', 'ロバのほうが、わしより、道をよく知っとる。']];
        f.lm_om = true;
        return [['npc', 'normal', 'ロバで島じゅうに布を売り歩く、オマリだ。この島には、車が一台もない。ロバが、いちばんの働き者さ。'], ['npc', 'normal', '布のことばはな、言いにくいことを言うためにある。……「ごめん」の布は、よく売れる。'], ['npc', 'normal', 'だが、買った人は、たいてい、たんすにしまったままさ。……わしも、女房に一枚、渡しそびれとる。']];
      },
      kangabox(S) {
        const f = S.f;
        if (S.back && f.lm_done) return [['me', '', '（夕方のロバの背。いちばん下の布の場所が、ぽっかり空いている）']];
        if (S.back) return [['me', '', '（夕方のロバの背。布の山が、すこし低くなっている）']];
        if (f.lm_done) return [['me', '', '（ロバが、鼻を鳴らして、布の山をゆらした）']];
        if (!(f.lm_za && f.lm_fa && f.lm_om)) return [['me', '', '（ロバの背中に、色とりどりの布が、山のように積んである）']];
        f.lm_done = true;
        return [['me', '', '（ロバの背中に、色とりどりの布が、山のように積んである）'], ['me', '', '（一枚ずつ、ことばが書いてある。「急ぐ人の鍋は、焦げる」「海は、ゆっくり満ちる」……）'], ['me', '', '（いちばん下に、たたみじわのついた一枚。「先にゆるした人が、いちばん強い」）'], ['insight', '', '口で言えないことは、布が、かわりに言ってくれる。']];
      }
    }
  });

// ---------------------------------------------------------------- 136 もうない目印（なくなった木は、道案内の中にまだ立っていた）
  C.push({
    id: 'nicaragua', shape: 'もうない目印', name: 'ニカラグナ', sub: '番地のない町', time: 'morning', screens: 5, far: 'lake_reeds_morning', farBack: 'twilight', timeBack: 'dusk', map: [12.1, -86.3],
    hill: '#5a7a58', ground: ['#c8b898', '#a89878', '#d8c8a8'], tint: 'rgba(255,245,230,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['wall_flowers', 1400, 100], ['tree_green', 2400, 270], ['stump', 3950, 55], ['palm', 4500, 300]],
    buildings: [['mx_house', 750, 0.85], ['white_plinth_house', 1700, 0.6], ['mx_church', 2800, 0.75]],
    npcs: [
      { id: 'moises', name: 'パン配りのモイセス', actor: 'boy_cap', x: 950, face: 1 },
      { id: 'marta', name: '果物売りのマルタ', actor: 'granny_apron', x: 2050, face: -1 },
      { id: 'ramonni', name: 'ラモンじいさん', actor: 'mustache', x: 3100, face: -1 }
    ],
    places: [{ id: 'ceiba', name: '広場の切り株', x: 3950, verb: '見る' }],
    weather: { clear: 6, drizzle: 3, squall: 1 },
    animals: [['dog_brown', 1600], ['rooster', 2500], ['crow', 3500]],
    talk: {
      moises(S) {
        const f = S.f;
        if (S.back && f.ni_done) return [['npc', 'normal', 'パン、とどけたよ！ ……おばあさんが、「セイバの木の下で、昔、おじいさんと会ったの」って。'], ['npc', 'normal', 'ぼく、この町の地図をつくることにした。……もうない目印も、ぜんぶ書くんだ。']];
        if (S.back) return [['npc', 'normal', '……パン、冷めちゃった。']];
        if (f.ni_done) return [['npc', 'normal', '切り株から、湖のほうへ二ブロック？ ……走ってくる！']];
        if (f.ni_mo) return [['npc', 'normal', '「あった」ところ、って、なに。……ないのに。']];
        f.ni_mo = true;
        return [['me', '', '（男の子が、パンのかごと紙きれを持って、首をかしげている）'], ['npc', 'normal', 'この町には、番地がないんだ。道を聞くと、みんな、目印で教えてくれる。'], ['npc', 'normal', '注文の紙に「大きなセイバの木があったところから、湖のほうへ二ブロック」って。……セイバの木なんて、どこにもないよ！'], ['npc', 'normal', 'ぼく、先月、この町に引っ越してきたばかり。……配達、はじめてなのに。']];
      },
      marta(S) {
        const f = S.f;
        if (S.back && f.ni_done) return [['npc', 'normal', '夫と、切り株を見てきたの。……芽のまわりで、四十年ぶりに、待ち合わせしたわ。']];
        if (S.back) return [['npc', 'normal', '夕方の果物は、ちょっと、まけてあげる。']];
        if (f.ni_done) return [['npc', 'normal', '切り株に、新しい芽が？ ……あら、知らなかった。夫に、見せに行かなきゃ。']];
        if (f.ni_ma) return [['npc', 'normal', 'マンゴー、ひとつどうぞ。……道に迷ったら、まず、食べなさい。']];
        f.ni_ma = true;
        return [['npc', 'normal', 'わたしは、果物売りのマルタ。……セイバの木？ もちろん、覚えてるわよ。'], ['npc', 'normal', 'あの木の下で雨やどりして、いまの夫に会ったの。……木は、なくなったけど、夫は、まだいるわ。'], ['npc', 'normal', '若い子は、もう木を知らないのね。……「なにもないところから二ブロック」じゃ、迷うわよねえ。']];
      },
      ramonni(S) {
        const f = S.f;
        if (S.back && f.ni_done) return [['npc', 'normal', 'モイセスが、地図をつくるそうだ。……なくなった目印は、わしが、ぜんぶ口で教えてやる。'], ['npc', 'normal', '映画館、鐘、わしの店。……四十年ぶんの町を、あの坊主の紙に、もう一度、建ててやるんだ。']];
        if (S.back) return [['npc', 'normal', '夕方は、湖から、風が来る。']];
        if (f.ni_done) return [['npc', 'normal', 'セイバの切り株を見たか。……あの木の下で、町じゅうの人が、待ち合わせをしたもんだ。'], ['npc', 'normal', 'よし、あした、坊主の配達について歩くか。……「あったところ」の案内役が、いるだろう。']];
        if (f.ni_ra) return [['npc', 'normal', '道は、目で見るより、覚えとるほうが、たしかだ。']];
        f.ni_ra = true;
        return [['npc', 'normal', 'ラモンだ。……この町はな、昔の大きな地震で、目印が、ずいぶん、なくなった。'], ['npc', 'normal', 'それでも、みんな、なくなった目印で道を言う。映画館があったところ、教会の鐘があったところ……。'], ['npc', 'normal', 'わしの店も、地震でなくなった。……それでも、いまだに「ラモンの店があったところ」で、通じるんだ。']];
      },
      ceiba(S) {
        const f = S.f;
        if (S.back && f.ni_done) return [['me', '', '（夕方の切り株。若い芽のそばに、老夫婦がならんで座っている）']];
        if (S.back) return [['me', '', '（夕方の広場。大きな切り株に、夕日があたっている）']];
        if (f.ni_done) return [['me', '', '（切り株の若い芽が、風にゆれている）']];
        if (!(f.ni_mo && f.ni_ma && f.ni_ra)) return [['me', '', '（広場のまん中に、大きな切り株がある）']];
        f.ni_done = true;
        return [['me', '', '（広場のまん中に、大きな切り株。まわりの石だたみが、まるく、すりへっている）'], ['me', '', '（切り株のわきから、小さな若い芽が、のびている）'], ['me', '', '（ここから、湖のほうへ二ブロック。……もうない木を目印に、町の人は、まだ道を歩いている）'], ['insight', '', 'なくなった目印は、町の人の道案内の中で、まだ立っていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 137 ぬけた板（道は、家の数だけの手で、毎年つなぎなおされていた）
  C.push({
    id: 'bruneina', shape: 'ぬけた板', name: 'ブルネイナ', sub: '水の上の村', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [4.9, 114.9],
    hill: '#4a6a68', ground: ['#a08868', '#806848', '#b09878'], tint: 'rgba(240,250,255,.05)', bscale: 1.0,
    props: [['pier', 400, 80], ['pier', 1400, 80], ['pier', 2400, 80], ['pier', 3400, 80], ['pier', 4400, 80]],
    buildings: [['sea_stilt', 750, 0.85], ['stilt_house', 1750, 0.8], ['sea_stilt', 2800, 0.8], ['stilt_house', 3650, 0.75]],
    npcs: [
      { id: 'nurul', name: 'ヌルル', actor: 'girl', x: 950, face: 1 },
      { id: 'rosli', name: '大工のロスリじいさん', actor: 'oldsmith', x: 2000, face: -1 },
      { id: 'farida', name: 'となりのファリダさん', actor: 'kasuri', x: 3050, face: -1 },
      { id: 'halima', name: '空き家のハリマさん', actor: 'ru_granny', x: 3700, face: 1, when: (f, back) => back && f.bn_done }
    ],
    places: [{ id: 'gap', name: 'ぬけた板', x: 3950, verb: 'はめる' }],
    weather: { clear: 6, squall: 3, drizzle: 1 },
    animals: [['cat_white', 1500], ['crow', 2600]],
    talk: {
      nurul(S) {
        const f = S.f;
        if (S.back && f.bn_done) return [['npc', 'normal', '板、新しくなってた！ 跳ばずに、歩いて通れたよ。'], ['npc', 'normal', '空き家のおばあさんが、町から、ようすを見に来てたの。……新しい板の上で、泣いてた。']];
        if (S.back) return [['npc', 'normal', '……あした、また、跳ばなきゃ。']];
        if (f.bn_done) return [['npc', 'normal', '板が、はまったの？ ……旅の人が？ ほんと？']];
        if (f.bn_nu) return [['npc', 'normal', 'ぬけた板のすきまから、魚が見えるの。……見ないようにしてる。']];
        f.bn_nu = true;
        return [['me', '', '（女の子が、板の道のとちゅうで、立ちどまっている）'], ['npc', 'normal', 'この村は、ぜんぶ水の上。家と家は、板の道でつながってるの。学校も、モスクも、ぜんぶ。'], ['npc', 'normal', 'でも、ずっとむこうで、一枚、板がぬけてるの。下は海。……毎朝、そこを飛びこえるのが、こわいの。'], ['npc', 'normal', 'あの板の前の家は、空き家なの。……だれも、直さない。']];
      },
      rosli(S) {
        const f = S.f;
        if (S.back && f.bn_done) return [['npc', 'normal', 'わしの板が、やっと、はまったか。……三年、かべに立てかけたままだったからな。'], ['npc', 'normal', '来年からは、ヌルルが、あの家の前の板を見ると言っとる。……きまりを、ひとつ、つけたしだ。']];
        if (S.back) return [['npc', 'normal', '夕方は、板が、ちょっとだけ、きしむ。']];
        if (f.bn_done) return [['npc', 'normal', '運んでくれたか。……よその人が運べば、だれの家の分でもない。うまいこと、考えたもんだ。']];
        if (f.bn_ro) return [['npc', 'normal', 'その板は、あの家の前の寸法に、切ってある。……持っていくか？']];
        f.bn_ro = true;
        return [['npc', 'normal', '大工のロスリだ。この村の板の道は、家の前の分を、その家の人が直すきまりだ。……だから、何百年も続いとる。'], ['npc', 'normal', 'あの空き家の前だけは、だれも手を出さん。よその家の分をいじるのは、失礼だからな。'], ['npc', 'normal', 'じつは、一枚、切ってとってある。……あんた、旅の人だな。村の者でない人が運ぶなら、失礼にはならんかもしれん。']];
      },
      farida(S) {
        const f = S.f;
        if (S.back && f.bn_done) return [['npc', 'normal', 'ハリマさんに、電話したの。……「すぐ見に行く」って、ほんとに来ちゃったわ。']];
        if (S.back) return [['npc', 'normal', '夕方の海は、板の道の下まで、満ちてくるの。']];
        if (f.bn_done) return [['npc', 'normal', 'あの板が、はまったの？ ……ハリマさんに、知らせなきゃ。']];
        if (f.bn_fa) return [['npc', 'normal', '直してあげたいけど……よその家の前は、ね。きまりだから。……だから、見張るだけ。']];
        f.bn_fa = true;
        return [['npc', 'normal', 'となりのファリダよ。あの空き家のハリマさんは、町の娘さんのところへ行ったの。'], ['npc', 'normal', '出ていくとき、「家の前の板だけが、心のこり」って言ってたわ。……五十年、毎年、自分で直してた人なのよ。'], ['npc', 'normal', 'わたし、毎朝、あの穴のそばで、子どもたちが跳ぶのを見てるの。……落ちたら、すぐ引っぱれるように。']];
      },
      halima(S) {
        const f = S.f;
        if (f.bn_ha) return [['npc', 'normal', '……この道は、あなたの帰り道にも、なったのね。']];
        f.bn_ha = true;
        return [['npc', 'normal', 'ハリマよ。……町から、ようすを見に来たの。そしたら、板が、新しくなってた。'], ['npc', 'normal', 'だれが直してくれたの？ ……旅の人？ そう。……この道は、あなたの帰り道にも、なったのね。']];
      },
      gap(S) {
        const f = S.f;
        if (S.back && f.bn_done) return [['me', '', '（夕方の板の道。新しい板だけ、少し色が明るい）']];
        if (S.back) return [['me', '', '（夕方の板の道。ぬけた穴の下で、波が鳴っている）']];
        if (f.bn_done) return [['me', '', '（新しい板の上で、そっと足ぶみしてみる。……ゆれない）']];
        if (!(f.bn_nu && f.bn_ro && f.bn_fa)) return [['me', '', '（板の道に、ぽっかり、一枚ぶんの穴。下で、波がちゃぷちゃぷ鳴っている）']];
        f.bn_done = true;
        return [['me', '', '（板の道に、ぽっかり、一枚ぶんの穴。下で、波がちゃぷちゃぷ鳴っている）'], ['me', '', '（ロスリじいさんの板を、穴にはめる。……ぴたりと、おさまった）'], ['me', '', '（家ごとに、少しずつ色のちがう板。この道は、家の数だけの手で、毎年、つなぎなおされている）'], ['insight', '', '道は、家の数だけの手で、毎年つなぎなおされていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 138 川のはじまり（川は、遠い町までつづく一本の道）
  C.push({
    id: 'ugandana', shape: '川のはじまり', name: 'ウガンダナ', sub: 'ナイルのはじまり', time: 'morning', screens: 5, far: 'lake_reeds_morning', farBack: 'twilight', timeBack: 'dusk', map: [0.4, 33.2],
    hill: '#3a6a48', ground: ['#8a8058', '#6a6038', '#9a9068'], tint: 'rgba(245,250,235,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['tree_green', 1450, 270], ['reeds', 2400, 90], ['tree_green', 3300, 280], ['reeds2', 3900, 90], ['palm', 4500, 300]],
    buildings: [['thatched_farm', 750, 0.8], ['adobe', 1750, 0.8], ['thatched_farm', 2800, 0.75]],
    npcs: [
      { id: 'okello', name: 'オケロ', actor: 'drummer', x: 950, face: 1 },
      { id: 'akello', name: 'オケロの母さん', actor: 'market_woman', x: 2000, face: -1 },
      { id: 'kato', name: '漁師のカトー', actor: 'fisherboy', x: 3050, face: -1 }
    ],
    places: [{ id: 'nilesrc', name: '川のはじまり', x: 3950, verb: '見る' }],
    weather: { clear: 6, drizzle: 3, squall: 1 },
    animals: [['hen', 1600], ['crow', 2500], ['duck', 3600]],
    talk: {
      okello(S) {
        const f = S.f;
        if (S.back && f.ug_done) return [['npc', 'normal', '手紙、流したよ。最初の一行は、「この水、ぼくのところから来たよ」にした。'], ['npc', 'normal', '兄ちゃんが、川を見たら、きっと、わかる。……とどかなくても、わかる。']];
        if (S.back) return [['npc', 'normal', '……ボトル、まだ、流せない。']];
        if (f.ug_done) return [['npc', 'normal', '川が、ひとつの道……？ じゃあ、兄ちゃんも、この道の、むこうのはしにいるんだね。']];
        if (f.ug_ok) return [['npc', 'normal', '手紙、何回書きなおしても、最初の一行が、決まらないんだ。']];
        f.ug_ok = true;
        return [['me', '', '（男の子が、川べりで、ペットボトルに手紙をつめている）'], ['npc', 'normal', 'このへんは、大きな川のはじまり。この水は、ずっとずっと流れて、砂漠の国まで行くんだって。'], ['npc', 'normal', '兄ちゃんは、その砂漠の国の町で働いてる。もう二年、帰ってこない。……電話は、高いから、めったにできない。'], ['npc', 'normal', 'だから、手紙を、川に流すの。……でも、ほんとに、とどくのかな。']];
      },
      akello(S) {
        const f = S.f;
        if (S.back && f.ug_done) return [['npc', 'normal', 'わたしも、オケロの手紙に、ひとこと書いたの。……「水は、元気？」って。おかしいでしょ。'], ['npc', 'normal', '兄さんの持っていったびんの水と、同じ水だものね。……元気かって、聞きたくなったの。']];
        if (S.back) return [['npc', 'normal', '夕方の川は、空と同じ色になるの。']];
        if (f.ug_done) return [['npc', 'normal', '川を見てきたのね。……わたしも、オケロの手紙に、ひとこと書かせてもらおうかしら。']];
        if (f.ug_ak) return [['npc', 'normal', '手紙は、苦手なのよ。……言いたいことは、あるんだけどね。']];
        f.ug_ak = true;
        return [['npc', 'normal', 'オケロの母です。……あの子、毎晩、手紙を書きなおしてるの。'], ['npc', 'normal', '兄さんは、出ていくとき、この川の水を、小さなびんにつめて持っていったのよ。……「ふるさとの水」って。'], ['npc', 'normal', 'わたしも、言いたいことがあるの。でも、手紙は、苦手でね。']];
      },
      kato(S) {
        const f = S.f;
        if (S.back && f.ug_done) return [['npc', 'normal', 'オケロのボトル、下流のほうへ、ちゃんと流れていった。……今度は、網を上げておいたよ。']];
        if (S.back) return [['npc', 'normal', '夕方の川は、魚より、空がよく映る。']];
        if (f.ug_done) return [['npc', 'normal', '川のはじまりを見たか。……ボトルはとどかなくても、川は、まちがいなく、とどく。'], ['npc', 'normal', 'よし、きょうは網を上げて、岸で釣りでもするか。……ボトルの通り道を、あけといてやる。']];
        if (f.ug_ka) return [['npc', 'normal', '去年の子のボトルは、三日後、わしの網にかかった。……読まずに、また流してやったよ。']];
        f.ug_ka = true;
        return [['npc', 'normal', 'この川で漁をして、三十年。……手紙を流す子は、毎年、何人かいる。'], ['npc', 'normal', '去年の子のボトルは、三日後、わしの網にかかった。……読まずに、また流してやったよ。'], ['npc', 'normal', 'わしの娘も、下流の町に嫁いだ。……毎朝、この水を見ると、娘の町を通っていくんだと思う。']];
      },
      nilesrc(S) {
        const f = S.f;
        if (S.back && f.ug_done) return [['me', '', '（夕方の川のはじまり。ペットボトルが、ひとつ、ゆっくり、北へ流れていく）']];
        if (S.back) return [['me', '', '（夕方の川のはじまり。水が、北へむかって、うねっている）']];
        if (f.ug_done) return [['me', '', '（水の音が、どこまでも、北へつづいていく）']];
        if (!(f.ug_ok && f.ug_ak && f.ug_ka)) return [['me', '', '（大きな湖から、川が流れ出している）']];
        f.ug_done = true;
        const L = [['me', '', '（湖から、川が流れ出すところ。水が、ゆっくり、北へむかってうねっている）'], ['me', '', '（この水は、いくつもの国をこえて、砂漠のまん中を通り、海まで流れていく）']];
        if (f.dawn) L.push(['me', '', '（……あの砂の神殿の国で、夜明けに見た川も、この水だったのかもしれない）']);
        L.push(['me', '', '（兄さんのびんの水も、ここで汲んだ水。……川は、ふたりのあいだに、とぎれずにつづいている）'], ['insight', '', '川は、遠い町まで、とぎれずにつづく一本の道だった。']);
        return L;
      }
    }
  });

// ---------------------------------------------------------------- 139 雨にけずれた壁（壁の下に、何十年ぶんの手が重なっていた）
  C.push({
    id: 'burkina', shape: '雨にけずれた壁', name: 'ブルキナ', sub: '絵の家の村', time: 'morning', screens: 5, far: 'savanna_morning', farBack: 'twilight', timeBack: 'dusk', map: [11.1, -1.1],
    hill: '#8a7a58', ground: ['#b89868', '#987848', '#c8a878'], tint: 'rgba(255,240,215,.06)', bscale: 1.0,
    props: [['tree_dead', 400, 260], ['rice_basket', 1400, 60], ['tree_green', 2400, 260], ['rock', 3300, 60], ['tree_dead', 4500, 260]],
    buildings: [['tiebele_house', 700, 0.42], ['tiebele_house', 1700, 0.38], ['tiebele_house', 2750, 0.4], ['tiebele_house', 3780, 0.45]],
    npcs: [
      { id: 'awabf', name: 'アワ', actor: 'braidgirl', x: 950, face: 1 },
      { id: 'poko', name: 'ポコばあちゃん', actor: 'herbgranny', x: 2000, face: -1 },
      { id: 'rasane', name: 'いとこのラサネ', actor: 'tribekid', x: 3050, face: -1 }
    ],
    places: [{ id: 'paintwall', name: '雨にけずれた壁', x: 3950, verb: '見る' }],
    weather: { clear: 5, drizzle: 3, squall: 2 },
    animals: [['hen', 1600], ['cow', 2500], ['crow', 3500]],
    talk: {
      awabf(S) {
        const f = S.f;
        if (S.back && f.bf_done) return [['npc', 'normal', 'みんなで描きなおしたよ。わたしも、ギザギザを、ひとつだけ描いた。……ちょっと、まがったけど。'], ['npc', 'normal', 'ばあちゃん、「来年の雨が、そのまがったところも、なじませてくれる」って笑ってた。']];
        if (S.back) return [['npc', 'normal', '……壁、ぬりつぶされちゃうのかな。']];
        if (f.bf_done) return [['npc', 'normal', '壁の下に、何十年ぶんの模様が？ ……ばあちゃんの母さんのも？']];
        if (f.bf_aw) return [['npc', 'normal', '……消えないでほしいのに。']];
        f.bf_aw = true;
        return [['me', '', '（女の子が、雨の跡がのこる土の壁を、指でなぞっている）'], ['npc', 'normal', 'うちの壁の模様は、ばあちゃんが描いたの。黒と白と赤の、ギザギザの模様。'], ['npc', 'normal', 'でも、雨の季節が来ると、少しずつ流れて消えちゃうの。……ばあちゃん、もう手がふるえて、描けないのに。'], ['npc', 'normal', 'あしたから、村の女の人たちで、壁を描きなおすんだって。……ばあちゃんの模様が、上から塗られちゃう。']];
      },
      poko(S) {
        const f = S.f;
        if (S.back && f.bf_done) return [['npc', 'normal', 'アワの描いたギザギザ、まがってたよ。……わたしの最初のも、そうだった。壁の下に、まだ残ってるはずさ。']];
        if (S.back) return [['npc', 'normal', '……今年の雨は、長いね。']];
        if (f.bf_done) return [['npc', 'normal', '壁の下を見たかい。……雨は、消すだけじゃない。ときどき、昔を見せてくれる。']];
        if (f.bf_po) return [['npc', 'normal', '模様はね、壁に描くより先に、手に描くんだよ。']];
        f.bf_po = true;
        return [['npc', 'normal', 'ポコだよ。……手が、もう言うことをきかなくてね。今年は、壁を描けない。'], ['npc', 'normal', '雨が流すのは、しかたない。そのかわり、乾いた季節に、また描く。この村の女は、みんなそうやってきた。'], ['npc', 'normal', 'アワは、わたしの模様が消えるのを、こわがってる。……わたしがこわいのは、あの子が描かなくなることさ。']];
      },
      rasane(S) {
        const f = S.f;
        if (S.back && f.bf_done) return [['npc', 'normal', '今年は、去年より大きい三角を描いたの。……来年、消えたら、また描く。']];
        if (S.back) return [['npc', 'normal', '土、こねすぎて、手がかたまった。']];
        if (f.bf_done) return [['npc', 'normal', 'わたしの三角が消えたあとに、昔の模様が？ ……消えるのも、悪くないね。']];
        if (f.bf_ra) return [['npc', 'normal', 'くさくないってば。……ちょっとしか。']];
        f.bf_ra = true;
        return [['npc', 'normal', 'いとこのラサネ。壁の土をこねる係なの。……くさくないよ。ちょっとしか。'], ['npc', 'normal', '去年、はじめて描かせてもらったの。いちばん下の段の、三角だけ。'], ['npc', 'normal', 'でも、雨で、わたしの三角が、いちばん先に消えちゃった。……へただったから、かな。']];
      },
      paintwall(S) {
        const f = S.f;
        if (S.back && f.bf_done) return [['me', '', '（夕方の壁。描きたての模様の中に、まがったギザギザが、ひとつ）']];
        if (S.back) return [['me', '', '（夕方の壁。雨の筋が、模様を、ななめに横切っている）']];
        if (f.bf_done) return [['me', '', '（はがれた下の、いちばん古い線を、指でそっとなぞる）']];
        if (!(f.bf_aw && f.bf_po && f.bf_ra)) return [['me', '', '（雨で流れた土の壁。模様が、ところどころ、はがれている）']];
        f.bf_done = true;
        return [['me', '', '（雨で流れた土の壁。模様が、ところどころ、はがれている）'], ['me', '', '（はがれたところの下から、ちがう色の模様がのぞいている。その下にも、また、べつの模様）'], ['me', '', '（ばあちゃんのギザギザ。その下に、だれかの丸。いちばん下に、まがった線。……何十年ぶんの手が、重なっている）'], ['insight', '', '雨がけずった壁の下に、何十年ぶんの手が重なっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 140 湖の真珠（にせものと言われた真珠は、この湖にしかない光）
  C.push({
    id: 'ohrida', shape: '湖の真珠', name: 'オフリダ', sub: '湖の真珠の町', time: 'morning', screens: 5, far: 'lake_reeds_morning', farBack: 'twilight', timeBack: 'dusk', map: [41.1, 20.8],
    hill: '#5a7a68', ground: ['#b8b0a0', '#989080', '#c8c0b0'], tint: 'rgba(240,248,255,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 270], ['wall_flowers', 1400, 100], ['tree_olive', 2400, 280], ['ship_rope', 3500, 50], ['scale_bucket', 3870, 60, null, 1], ['pier', 4100, 80]],
    buildings: [['med_white', 750, 0.85], ['it_townhouse', 1750, 0.85], ['mx_church', 2800, 0.7]],
    npcs: [
      { id: 'anaoh', name: 'アナ', actor: 'ukr_girl', x: 950, face: 1 },
      { id: 'kiril', name: '真珠屋のキリルじいさん', actor: 'beekeeper', x: 2050, face: -1 },
      { id: 'petre', name: '湖の漁師ペトレ', actor: 'sailor_boy', x: 3100, face: -1 }
    ],
    places: [{ id: 'scales', name: '干してある小魚', x: 3900, verb: '見る' }],
    weather: { clear: 5, fog: 4, drizzle: 1 },
    animals: [['duck', 1500], ['cat_white', 2600], ['crow', 3700]],
    talk: {
      anaoh(S) {
        const f = S.f;
        if (S.back && f.oh_done) return [['npc', 'normal', 'クラスの子に、言ってやったの。「うちの真珠は、この湖の魚の光でできてる。ほかのどこにも、ないよ」って。'], ['npc', 'normal', 'じいちゃんが、わたしのぶんの真珠を、ひとつくれたの。……世界で、ここにしかない光。']];
        if (S.back) return [['npc', 'normal', '……首かざり、しまっておこう。']];
        if (f.oh_done) return [['npc', 'normal', '湖の魚のうろこ？ ……それって、この湖にしか、ないの？']];
        if (f.oh_an) return [['npc', 'normal', '真珠って、貝の中で、できるんだよね。……ふつうは。']];
        f.oh_an = true;
        return [['me', '', '（女の子が、湖のほとりで、首かざりを、ぎゅっとにぎっている）'], ['npc', 'normal', 'うちは、真珠屋さん。じいちゃんが、ひとつずつ、真珠をつくってるの。'], ['npc', 'normal', 'でも、学校で言われたの。「この湖に真珠の貝なんかいない。おまえんちのは、にせものだ」って。'], ['npc', 'normal', '……じいちゃんに、聞けないの。ほんとに、にせものだったら、どうしよう。']];
      },
      kiril(S) {
        const f = S.f;
        if (S.back && f.oh_done) return [['npc', 'normal', 'アナに、つくり方を、ひとつだけ見せた。……うろこを、ていねいに洗うところだけな。'], ['npc', 'normal', 'あの子、「にせものじゃなくて、ここにしかない、だね」と言った。……五十年、その言い方を、思いつかんかった。']];
        if (S.back) return [['npc', 'normal', '……湖の霧が、こい夜だ。']];
        if (f.oh_done) return [['npc', 'normal', '……漁師のやつ、しゃべったな。まあいい。アナには、わしから、話してやるさ。']];
        if (f.oh_ki) return [['npc', 'normal', 'ひみつは、ひみつだ。……湖に聞いてみな。']];
        f.oh_ki = true;
        return [['npc', 'normal', 'キリルだ。真珠をつくって、五十年。……つくり方は、言えん。うちの家だけのひみつだ。'], ['npc', 'normal', 'にせもの、と言われたか。……わしも、子どものころ、言われたよ。'], ['npc', 'normal', 'アナに、継いでくれとは、言えん。……にせものと言われる仕事を、すすめられるか。']];
      },
      petre(S) {
        const f = S.f;
        if (S.back && f.oh_done) return [['npc', 'normal', 'アナに、あやまっといた。……五十年前の、わしのぶんまでな。'], ['npc', 'normal', 'あの子に「この魚を、とりすぎないで」と言われたよ。……言われんでも、わかっとる。この湖にしか、おらんのだ。']];
        if (S.back) return [['npc', 'normal', '夕方の湖は、魚が、浅いところへ来る。']];
        if (f.oh_done) return [['npc', 'normal', 'うろこを見たか。……ほら、銀色だろう。じいさんの真珠と、同じ色だ。']];
        if (f.oh_pe) return [['npc', 'normal', 'わしは、なにも言っとらんぞ。……魚の話しか、しとらん。']];
        f.oh_pe = true;
        return [['npc', 'normal', 'この湖の漁師、ペトレだ。……キリルじいさんのとこへは、毎朝、小さな魚を届けとる。'], ['npc', 'normal', '真珠のために、魚？ ……あ、いや、なんでもない。わしは、なにも言っとらん。'], ['npc', 'normal', 'キリルとは、子どものころからのけんか友だちだ。……あいつの真珠を、にせもの、と最初に言ったのは、わしなんだ。']];
      },
      scales(S) {
        const f = S.f;
        if (S.back && f.oh_done) return [['me', '', '（夕方の岸。銀色のうろこが、夕日を受けて、桃色に光っている）']];
        if (S.back) return [['me', '', '（夕方の岸。干した小魚が、風にゆれている）']];
        if (f.oh_done) return [['me', '', '（おけの底の光を、もう一度のぞく。……ゆらゆらと、湖の色がうつっている）']];
        if (!(f.oh_an && f.oh_ki && f.oh_pe)) return [['me', '', '（岸に、小さな魚がならべて干してある）']];
        f.oh_done = true;
        return [['me', '', '（岸に、小さな魚がならべて干してある。銀色のうろこが、日にきらきら光っている）'], ['me', '', '（そばのおけの中に、うろこだけを集めた水。……底が、真珠と同じ色に光っている）'], ['me', '', '（貝の中じゃない。この湖の魚の光を、ひとつぶずつ、玉にまとめていたんだ）'], ['insight', '', 'にせものと言われた真珠は、この湖にしかない光だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 141 知らないことばの呼び名（わからなかった呼び名は、いちばんやさしいことば）
  C.push({
    id: 'paraguana', shape: '知らないことばの呼び名', name: 'パラグアナ', sub: 'ふたつのことばの村', time: 'morning', screens: 5, far: 'savanna_morning', farBack: 'twilight', timeBack: 'dusk', map: [-26.0, -57.0],
    hill: '#5a7a48', ground: ['#b09070', '#907050', '#c0a080'], tint: 'rgba(255,245,225,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['tree_green', 1400, 270], ['stool', 2350, 40], ['tree_green', 3350, 280], ['palm', 4500, 300]],
    buildings: [['white_plinth_house', 750, 0.6], ['mx_house', 1750, 0.85], ['adobe', 2800, 0.75]],
    npcs: [
      { id: 'tadeo', name: 'タデオ', actor: 'boy_kite', x: 950, face: 1 },
      { id: 'kura', name: 'タデオのおばあちゃん', actor: 'cholita', x: 1250, face: -1 },
      { id: 'erna', name: 'となりのエルナ', actor: 'ranchwife', x: 2050, face: -1 },
      { id: 'anselmo', name: 'ハープ弾きのアンセルモ', actor: 'cowboy', x: 3100, face: -1 }
    ],
    places: [{ id: 'harpsong', name: '木かげのハープ', x: 3950, verb: '聞く' }],
    weather: { clear: 7, wind: 2, drizzle: 1 },
    animals: [['rooster', 1600], ['cow', 2600], ['crow', 3500]],
    talk: {
      tadeo(S) {
        const f = S.f;
        if (S.back && f.py_done) return [['npc', 'normal', 'ばあちゃんを、あのことばで呼び返してみたの。……ばあちゃん、泣いて笑った。'], ['npc', 'normal', 'ぼくが学校のことばをひとつ教えて、ばあちゃんが、むかしのことばをひとつ教える。……毎日、ひとつずつ。']];
        if (S.back) return [['npc', 'normal', '……また、知らないことばで呼ばれた。']];
        if (f.py_done) return [['npc', 'normal', 'あのことばの意味……ほんと？ ばあちゃん、毎日、ぼくを、そんなふうに？']];
        if (f.py_ta) return [['npc', 'normal', 'あのことば、なんて意味なんだろ。……聞くの、こわい。']];
        f.py_ta = true;
        return [['me', '', '（男の子が、ハンモックのそばで、口をとがらせている）'], ['npc', 'normal', 'ばあちゃんが、いっしょに住みに来たの。でも、ばあちゃんは、むかしからのこの土地のことばしか話さないの。'], ['npc', 'normal', 'ぼくは、学校のことばしか、わからない。……ばあちゃん、毎日、ぼくを、知らないことばで呼ぶの。'], ['npc', 'normal', 'きっと「のろま」とか「ちび」とか、そういう意味なんだ。……だって、呼ぶたび、ちょっと笑うんだもん。']];
      },
      kura(S) {
        const f = S.f;
        if (S.back && f.py_done) return [['me', '', '（おばあさんが、知らないことばで、なにか言って笑った。……さっきより、ずっと大きな声で）']];
        if (S.back) return [['me', '', '（おばあさんが、ハンモックで、歌のようなものを、口ずさんでいる）']];
        if (f.py_done) return [['me', '', '（おばあさんが、タデオのほうを見て、知らないことばを、ひとつ、やさしくつぶやいた）']];
        if (f.py_ku) return [['me', '', '（おばあさんが、また器を差し出した。……おなかが、もう、たぷたぷだ）']];
        f.py_ku = true;
        return [['me', '', '（おばあさんが、木の器に冷たいお茶をつくって、だまって差し出した）'], ['me', '', '（ことばはわからない。でも、器を、ぐいっと、こちらにおしつけてくる。……飲め、ということらしい）'], ['me', '', '（男の子のほうを指さして、知らないことばで、なにか言っている。名前だけ、聞きとれた。……タデオ）']];
      },
      erna(S) {
        const f = S.f;
        if (S.back && f.py_done) return [['npc', 'normal', 'タデオが、むかしのことばで、おばあちゃんを呼んでたわ。……発音は、ひどかったけどね。']];
        if (S.back) return [['npc', 'normal', '夕方は、ふたつのことばが、いちばん、まざる時間なの。']];
        if (f.py_done) return [['npc', 'normal', 'わかった？ ……おばあちゃん、毎日、あの子を、そう呼んでたのよ。']];
        if (f.py_er) return [['npc', 'normal', '意味は、言わないわ。……呼ばれた子が、自分で知るほうがいいもの。']];
        f.py_er = true;
        return [['npc', 'normal', 'となりのエルナよ。この村じゃ、ふたつのことばを、まぜて話すの。わたしは、どっちも、半分ずつ。'], ['npc', 'normal', 'あの呼び名？ 意味は、わかるわ。……でも、おばあちゃんに、口止めされてるの。「歌で、知ってほしい」って。'], ['npc', 'normal', 'わたしもね、母さんの呼び名の意味を、聞かないまま、母さんと別れたの。……いまは、ちょっと、くやしいのよ。']];
      },
      anselmo(S) {
        const f = S.f;
        if (S.back && f.py_done) return [['npc', 'normal', 'タデオが、子守歌を習いに来るそうだ。……わしの孫も、つれてくるとさ。']];
        if (S.back) return [['npc', 'normal', '夕方のハープは、弦が、すこし、ゆるむんだ。']];
        if (f.py_done) return [['npc', 'normal', 'あのことばは、子守歌の一行さ。……あの子のばあちゃん、歌のかわりに、毎日、呼んでたんだな。']];
        if (f.py_an) return [['npc', 'normal', '意味は、あとだ。……まず、耳で聞きな。']];
        f.py_an = true;
        return [['npc', 'normal', 'わしはハープ弾きのアンセルモ。……この土地の古い歌は、ほとんど、むかしのことばで歌うんだ。'], ['npc', 'normal', '意味が知りたい？ ……わしが弾くから、まず、耳で聞きな。意味は、そのあとだ。'], ['npc', 'normal', 'わしの孫は、もう、この歌を歌わん。……学校のことばの歌しか、知らんのだ。']];
      },
      harpsong(S) {
        const f = S.f;
        if (S.back && f.py_done) return [['me', '', '（夕方の木かげ。ハープのそばに、小さなすわりあとが、ふたつ）']];
        if (S.back) return [['me', '', '（夕方の木かげ。ハープに、布がかけてある）']];
        if (f.py_done) return [['me', '', '（ハープの音が、もう一度、あの一行をくり返した）']];
        if (!(f.py_ta && f.py_er && f.py_an)) return [['me', '', '（木かげに、小さなハープが立てかけてある）']];
        f.py_done = true;
        return [['me', '', '（木かげで、アンセルモじいさんが、小さなハープを弾きはじめた）'], ['me', '', '（むかしのことばの子守歌。くり返しの中に、ひとつ、聞きおぼえのあることば。……おばあさんが、タデオを呼ぶことばだ）'], ['me', '', '（じいさんが手を止めて言った。「その一行はな、『わたしの小さな、明るい光』って意味だ」）'], ['insight', '', 'わからなかった呼び名は、いちばんやさしいことばだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 142 天窓の光の時計（お日さまの四角が、家の中の時計）
  C.push({
    id: 'pamira', shape: '天窓の光の時計', name: 'パミーラ', sub: '天窓の家の谷', time: 'morning', screens: 5, far: 'snow_peaks_noon', farBack: 'twilight', timeBack: 'dusk', map: [37.5, 71.5],
    hill: '#7a7a68', ground: ['#a8a088', '#888068', '#b8b098'], tint: 'rgba(245,245,235,.05)', bscale: 1.0,
    props: [['rock2', 400, 100], ['stone_wall_low', 1400, 80], ['tree_dead', 2400, 250], ['rock_moss', 3300, 110], ['rock2', 4500, 100]],
    buildings: [['elder_house', 750, 0.8], ['elder_house', 1750, 0.75], ['sheep_pen', 2800, 0.8], ['elder_house', 3800, 0.8]],
    npcs: [
      { id: 'farrukh', name: 'フッルフ', actor: 'sa_schoolboy', x: 950, face: 1 },
      { id: 'gulbegim', name: 'グルベギムばあちゃん', actor: 'granny_nordic', x: 2050, face: -1 },
      { id: 'davlat', name: 'ヤク飼いのダヴラト', actor: 'falconer', x: 3100, face: -1 }
    ],
    places: [{ id: 'skylight', name: '天窓の家', x: 3950, verb: '見上げる' }],
    weather: { clear: 7, wind: 3 },
    animals: [['yak', 2600], ['yak', 3350], ['crow', 1500]],
    talk: {
      farrukh(S) {
        const f = S.f;
        if (S.back && f.tj_done) return [['npc', 'normal', '腕時計を、ばあちゃんの光に合わせたら、ぴったりになったの。……おじさんの町とは、時間がちがうんだって。'], ['npc', 'normal', 'ばあちゃん、「光の時計は、くもりの日はお休み」だって。……だから、くもりの日は、ぼくの時計の出番。']];
        if (S.back) return [['npc', 'normal', '……ばあちゃんの時計、どこにあるんだろう。']];
        if (f.tj_done) return [['npc', 'normal', '天窓の光が、時計？ ……ぼくの時計、ばあちゃんの光に、合わせてみる！']];
        if (f.tj_fa) return [['npc', 'normal', 'この時計、こわれてるのかなあ。……ちゃんと、動いてるのに。']];
        f.tj_fa = true;
        return [['me', '', '（男の子が、手首の新しい腕時計を、何度も、日にかざしている）'], ['npc', 'normal', '見て！ 遠い町で働いてるおじさんが、送ってくれたの。この谷で腕時計を持ってるのは、ぼくだけ！'], ['npc', 'normal', 'でも、ばあちゃんは、時計を見ないの。……なのに、いつも、ぼくより先に、時間がわかるの。ずるい。'], ['npc', 'normal', 'きのうも、ぼくの時計だと、まだ早いのに、「乳しぼりの時間だよ」って。……ほんとに、ヤクが鳴きだしたの。']];
      },
      gulbegim(S) {
        const f = S.f;
        if (S.back && f.tj_done) return [['npc', 'normal', 'あの子が、腕時計を、わたしの光に合わせたって。……町の時計より、こっちが正しいってさ。ふふ。']];
        if (S.back) return [['npc', 'normal', '……日がしずむと、家の光の時計も、おしまい。']];
        if (f.tj_done) return [['npc', 'normal', '見てきたかい。……天窓の光は、わたしの母さんの、そのまた母さんの時計さ。']];
        if (f.tj_gu) return [['npc', 'normal', '光が、二本目の柱にかかったら、パンを焼くんだよ。']];
        f.tj_gu = true;
        return [['npc', 'normal', 'グルベギムだよ。……時計？ そんなもの、なくても、わかるさ。'], ['npc', 'normal', 'ほら、もうすぐ、パンを焼く時間だよ。……なんでわかるかって？ 谷のいちばん奥の家に入って、見上げてごらん。'], ['npc', 'normal', '息子は、遠い町の時計で暮らしてる。……あっちは、ここと、時間がちがうんだって。おかしな話だね。']];
      },
      davlat(S) {
        const f = S.f;
        if (S.back && f.tj_done) return [['npc', 'normal', 'フッルフの腕時計を光に合わせたら、ヤクの鳴くのと、ぴったりだ。……三つの時計が、そろったな。']];
        if (S.back) return [['npc', 'normal', 'ヤクは、夕方にも、ちゃんと鳴く。']];
        if (f.tj_done) return [['npc', 'normal', '天窓を見たか。……あの家の光は、谷でいちばん正確だ。']];
        if (f.tj_da) return [['npc', 'normal', 'ヤクは腹時計、ばあさんは光時計。……この谷は、時計だらけだ。']];
        f.tj_da = true;
        return [['npc', 'normal', 'ヤク飼いのダヴラトだ。……時間？ ヤクに聞け。乳しぼりの時間になると、ちゃんと鳴く。'], ['npc', 'normal', 'わしの腕時計は、こわれて十年、動いとらん。死んだ親父のだ。……それでも毎朝、はめとる。'], ['npc', 'normal', '針は、毎朝、ばあさんの家の光を見て、指で合わせるんだ。……親父も、そうしとった。']];
      },
      skylight(S) {
        const f = S.f;
        if (S.back && f.tj_done) return [['me', '', '（夕方の天窓の家。四角い光が、いちばん奥の柱を、のぼりきるところだ）']];
        if (S.back) return [['me', '', '（夕方の天窓の家。四角い光が、うすれていく）']];
        if (f.tj_done) return [['me', '', '（四角い光が、さっきより、ほんの少し、となりの柱に近づいた）']];
        if (!(f.tj_fa && f.tj_gu && f.tj_da)) return [['me', '', '（谷のいちばん奥に、平たい屋根の石の家がある）']];
        f.tj_done = true;
        return [['me', '', '（家の中に入って、見上げる。天井のまん中に、四角い天窓）'], ['me', '', '（天窓から、四角い光が、床に落ちている。……光は、柱から柱へ、少しずつ動いていく）'], ['me', '', '（柱には、小さな刻み目。「パン」「ヤク」「おいのり」……光が刻み目に来るたびに、家の一日が進む）'], ['insight', '', '天窓の四角い光が、家の中の時計だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 143 こわい人の庭の春（村でいちばん早い春は、こわい人の庭に咲いていた）
  C.push({
    id: 'moldova', shape: 'こわい人の庭の春', name: 'モルドヴナ', sub: '赤と白のひもの村', time: 'morning', screens: 5, far: 'vineyard_morning', farBack: 'twilight', timeBack: 'dusk', map: [47.0, 28.8],
    hill: '#6a7a58', ground: ['#a8a080', '#888060', '#b8b090'], tint: 'rgba(245,245,240,.06)', bscale: 1.0,
    props: [['tree_dead', 400, 250], ['tree_dead', 1400, 240], ['stone_well', 2400, 90], ['tree_dead', 3300, 250], ['nofence', 3700, 70], ['martisor_tree', 4050, 250]],
    buildings: [['house_small', 750, 0.85], ['house_large', 1750, 0.8], ['house_small', 2800, 0.8], ['elder_house', 4250, 0.75]],
    npcs: [
      { id: 'irinamo', name: 'イリナ', actor: 'farmgirl', x: 950, face: 1 },
      { id: 'dorin', name: 'ドリン', actor: 'boy_cap', x: 2000, face: -1 },
      { id: 'veramo', name: 'ヴェラばあちゃん', actor: 'granny_broom', x: 3050, face: -1 },
      { id: 'ionmo', name: 'イオンじいさん', actor: 'ca_elder', x: 3600, face: 1, when: (f, back) => back && f.mo_done }
    ],
    places: [{ id: 'iongarden', name: '柵ごしの木', x: 3950, verb: '見る' }],
    weather: { clear: 5, wind: 3, fog: 2 },
    animals: [['hen', 1600], ['crow', 2600], ['cat_white', 3400]],
    talk: {
      irinamo(S) {
        const f = S.f;
        if (S.back && f.mo_done) return [['npc', 'normal', 'イオンじいさんの木に、ひもを結んできたよ。……じいさん、窓から、知らんぷりしてた。'], ['npc', 'normal', '願いごと？ ……ないしょ。でも、「じいさんの木が、来年もいちばんに咲きますように」も、ちょっとだけ。']];
        if (S.back) return [['npc', 'normal', '……ひも、まだ、手首のまま。']];
        if (f.mo_done) return [['npc', 'normal', 'みんな、あの木に結んでたの？ ……イオンじいさん、知ってたの？']];
        if (f.mo_ir) return [['npc', 'normal', 'イオンじいさん、こわいんだよ。……にらむんだもん。']];
        f.mo_ir = true;
        return [['me', '', '（女の子が、手首の赤と白のひもをいじりながら、木を一本ずつ見上げている）'], ['npc', 'normal', '春のはじめに、赤と白のひもを手首に結ぶの。はじめて花の咲いた木を見たら、その枝に結んで、願いごとをするの。'], ['npc', 'normal', 'でも、今年は寒くて、どの木も、まだつぼみ。……もう、春のひと月が終わっちゃう。'], ['npc', 'normal', 'ほんとは一本だけ、咲いてる木があるの。……こわいイオンじいさんの庭の中。']];
      },
      dorin(S) {
        const f = S.f;
        if (S.back && f.mo_done) return [['npc', 'normal', 'イリナも結んだって？ ……これで、クラスで結んでないやつ、いなくなった。']];
        if (S.back) return [['npc', 'normal', '……イリナ、まだ、結べないのかな。']];
        if (f.mo_done) return [['npc', 'normal', 'ほらね、みんな、やってるでしょ。……イオンじいさんには、ないしょだよ。']];
        if (f.mo_do) return [['npc', 'normal', '柵の低いところなんか、知らないってば。']];
        f.mo_do = true;
        return [['npc', 'normal', 'ドリンだよ。ぼく？ もう結んだよ。……どこにかって？ ひみつ。'], ['npc', 'normal', 'イオンじいさんの庭なんか、入ってないよ。ほんとだよ。……柵の、低いところなんか、知らないし。'], ['npc', 'normal', 'ぼくの去年の願いごとは、かなったんだ。……だから、今年も、あそこにしたの。あ。']];
      },
      veramo(S) {
        const f = S.f;
        if (S.back && f.mo_done) return [['npc', 'normal', 'イオンが、柵の戸を、あけっぱなしにしてたよ。……わたしも、ひざをかばいながら、結んできた。']];
        if (S.back) return [['npc', 'normal', '夕方は、つぼみが、また、かたくなる。']];
        if (f.mo_done) return [['npc', 'normal', 'ひもでいっぱいの木を見たのかい。……イオンのやつ、毎年、あれを窓から見てるんだね。']];
        if (f.mo_ve) return [['npc', 'normal', 'わたしも結びに行きたいけど、あの柵は、ひざにこたえる。']];
        f.mo_ve = true;
        return [['npc', 'normal', 'ヴェラだよ。イオンの奥さんとは、娘のころからの友だちでね。……あの庭の木は、イオンが、あの人のために植えたアンズさ。'], ['npc', 'normal', '奥さんは、春の最初の花が、なにより好きでね。だから日だまりの壁ぎわに植えた。……村でいちばん早く咲くように。'], ['npc', 'normal', '毎年、あの人とふたりで、あの木の花を見たもんさ。……いまは、イオンとも、もう何年も、口をきいとらん。']];
      },
      ionmo(S) {
        const f = S.f;
        if (f.mo_io) return [['npc', 'normal', '女房の木が、ひもで重そうだ。……あいつが見たら、きっと、笑う。']];
        f.mo_io = true;
        return [['npc', 'normal', 'イオンだ。……柵の戸か。あけておいた。ひざの悪いのが、ひとり、おったからな。'], ['npc', 'normal', '女房の木が、ひもで重そうだ。……あいつが見たら、きっと、笑う。']];
      },
      iongarden(S) {
        const f = S.f;
        if (S.back && f.mo_done) return [['me', '', '（夕方の柵ごしの木。柵の戸が、あけっぱなしになっている）']];
        if (S.back) return [['me', '', '（夕方の柵ごしの木。白い花が、夕日にそまっている）']];
        if (f.mo_done) return [['me', '', '（赤と白のひもが、風に、ひらひらゆれている）']];
        if (!(f.mo_ir && f.mo_do && f.mo_ve)) return [['me', '', '（低い柵のむこうに、一本だけ、白い花の咲いた木がある）']];
        f.mo_done = true;
        return [['me', '', '（低い柵のむこう、日だまりの壁ぎわに、一本だけ、白い花の咲いた木）'], ['me', '', '（枝という枝に、赤と白のひもが、何十本も結んである。……風に、ひらひらゆれている）'], ['me', '', '（窓のむこうで、こわい顔のおじいさんが、こちらに気づいて、そっと、カーテンを閉めた）'], ['insight', '', 'こわい人の庭に、村でいちばん早い春が咲いていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 144 山のむこうに、また山（だから、ひとつずつ、こえていく）
  C.push({
    id: 'haitina', shape: '山のむこうに、また山', name: 'ハイチナ', sub: '山また山の道', time: 'morning', screens: 5, far: 'mountains', farBack: 'twilight', timeBack: 'dusk', map: [18.5, -72.3],
    hill: '#4a6a48', ground: ['#a89068', '#887048', '#b8a078'], tint: 'rgba(255,245,225,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['tree_green', 1400, 270], ['stool', 2150, 40], ['rock2', 2500, 100], ['tree_green', 3300, 270], ['textile_stall', 4150, 110], ['mango_basket', 1090, 34, (f, back) => !f.ht_done, 1], ['mango_basket', 3880, 34, (f, back) => f.ht_done, 1]],
    buildings: [['thatched_farm', 750, 0.8], ['sea_shop', 2000, 0.75], ['mx_house', 4400, 0.8]],
    npcs: [
      { id: 'lovely', name: 'ラヴリー', actor: 'girl', x: 950, face: 1, leaveWhen: f => f.ht_done, leaveDir: 1 },
      { id: 'joseph', name: '峠のコーヒー屋ジョゼフ', actor: 'na_elder', x: 2050, face: -1 },
      { id: 'jeanht', name: 'ヤギ飼いのジャン', actor: 'swimboy2', x: 3100, face: -1 },
      { id: 'lovely2', name: 'ラヴリー', actor: 'girl', x: 3800, face: 1, when: f => f.ht_done }
    ],
    places: [{ id: 'pass', name: '坂のてっぺん', x: 3950, verb: 'のぞく' }],
    weather: { clear: 6, wind: 2, drizzle: 2 },
    animals: [['sheep', 3300], ['donkey', 1600], ['crow', 2700]],
    talk: {
      lovely(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '……かご、重くなってきた。']];
        if (f.ht_lo) return [['npc', 'normal', 'あの山をこえたら……ほんとに？']];
        f.ht_lo = true;
        return [['me', '', '（女の子が、大きなかごを頭にのせて、坂の上で、立ちどまっている）'], ['npc', 'normal', 'おばさんが、市場にマンゴーのかごを、わすれていったの。とどけに行くとちゅう。……ひとりで行くのは、はじめて。'], ['npc', 'normal', '「あの山をこえたら、市場だよ」って言われたの。こえたの。……そしたら、また山だった。'], ['npc', 'normal', 'もう三つ目。……ほんとに、この先に、市場なんてあるのかな。']];
      },
      lovely2(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'かご、とどけたよ。おばさん、「よく、こえてきたね」って。'], ['npc', 'normal', '帰りの山、行きより、ひとつ少なく感じたの。……数えたら、同じだったけど。']];
        if (f.ht_l2) return [['npc', 'normal', 'ふもとの屋根、ほんとに市場だよね。……もう、山、ないよね？']];
        f.ht_l2 = true;
        return [['me', '', '（ラヴリーが、かごを頭にのせて、坂をのぼってきた）'], ['npc', 'normal', '見えた！ 市場の屋根！ ……むこうに、また山もあるけど。'], ['npc', 'normal', 'いいの。あの山は、こんどにする。……きょうは、ここまで、こえてきたから。']];
      },
      joseph(S) {
        const f = S.f;
        if (S.back && f.ht_done) return [['npc', 'normal', 'かごの子、帰りにも、ここで一休みしていったよ。……行きより、ずっと、いい顔だった。']];
        if (S.back) return [['npc', 'normal', '夕方のコーヒーは、山の数だけ、苦くなる。']];
        if (f.ht_done) return [['npc', 'normal', '見えたか、市場。……山のむこうに、また山。だが、そのあいだに、ちゃんと、ふもとがある。']];
        if (f.ht_jo) return [['npc', 'normal', 'コーヒー、もう一杯どうだ。……次の山のぶんだ。']];
        f.ht_jo = true;
        return [['npc', 'normal', '峠のコーヒー屋、ジョゼフだ。……この国にはな、「山のむこうに、また山」ってことわざがある。'], ['npc', 'normal', 'わしは若いころ、この峠のむこうを見てやろうと出かけた。……山が多すぎて、くたびれて、ここに店を出した。'], ['npc', 'normal', 'それから四十年。……峠のこっちも、むこうも、わしの店の客になった。悪くない。']];
      },
      jeanht(S) {
        const f = S.f;
        if (S.back && f.ht_done) return [['npc', 'normal', 'あの子、かごをとどけたって？ ……ぼくも、あしたは、山をひとつ、多くこえてみる。']];
        if (S.back) return [['npc', 'normal', 'ヤギは、山の数なんか、気にしないんだ。']];
        if (f.ht_done) return [['npc', 'normal', 'てっぺんから、見えたでしょ。……ぼくは、数えないで、のぼるんだ。']];
        if (f.ht_je) return [['npc', 'normal', '数えると、足が重くなるんだよ。ほんとだよ。']];
        f.ht_je = true;
        return [['npc', 'normal', 'ヤギ飼いのジャン。……市場？ この坂をのぼりきったら、見えるよ。たぶん。'], ['npc', 'normal', 'ぼくは毎日、ヤギを追って、山をみっつこえる。……数えるのは、やめたんだ。数えると、足が重くなるから。'], ['npc', 'normal', 'いつか、山のいちばんはしまで、行ってみたいんだ。……海が見えるんだって。']];
      },
      pass(S) {
        const f = S.f;
        if (S.back && f.ht_done) return [['me', '', '（夕方の坂のてっぺん。来た道の山が、夕日に、いくつも重なって光っている）']];
        if (S.back) return [['me', '', '（夕方の坂のてっぺん。山の影が、長くのびている）']];
        if (f.ht_done) return [['me', '', '（ふもとの市場から、にぎやかな声が、のぼってくる）']];
        if (!(f.ht_lo && f.ht_jo && f.ht_je)) return [['me', '', '（坂のてっぺん。むこうは、まだ見えない）']];
        f.ht_done = true;
        return [['me', '', '（坂をのぼりきって、ふり返る。来た道に、山が、いくつも重なっている）'], ['me', '', '（前を見る。……また、山。でも、そのふもとに、色とりどりの屋根。市場だ）'], ['me', '', '（山のむこうには、また山。……それでも、ここまで、ひとつずつ、こえてきた）'], ['insight', '', '前には、また山。でも、うしろにも、こえてきた山がならんでいた。']];
      }
    }
  });

// ---------------------------------------------------------------- 145 海女の口笛（海からの口笛は、生きてもどったしるし）
  C.push({
    id: 'jejuna', shape: '海女の口笛', name: 'チェジュナ', sub: '海女の島', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [33.4, 126.5],
    hill: '#4a5a58', ground: ['#5a5a58', '#3a3a38', '#6a6a68'], tint: 'rgba(235,245,250,.05)', bscale: 1.0,
    props: [['rock2', 400, 100], ['stone_wall_low', 1350, 80], ['rock', 2350, 60], ['stone_wall_low', 3200, 80], ['rock2', 3700, 90], ['rock', 4450, 60]],
    buildings: [['elder_house', 750, 0.8], ['house_small', 1750, 0.8], ['sea_shop', 2800, 0.8]],
    npcs: [
      { id: 'subin', name: 'スビン', actor: 'okappa', x: 950, face: 1 },
      { id: 'myongja', name: '海女のミョンジャ', actor: 'kasuri', x: 2000, face: -1 },
      { id: 'donghyun', name: 'おかゆ屋のトンヒョン', actor: 'mustache', x: 3050, face: -1 }
    ],
    places: [{ id: 'haenyeo', name: '黒い岩の浜', x: 3950, verb: '待つ' }],
    weather: { clear: 5, wind: 4, drizzle: 1 },
    animals: [['crow', 1500], ['cat_white', 2500]],
    talk: {
      subin(S) {
        const f = S.f;
        if (S.back && f.jj_done) return [['npc', 'normal', 'ばあちゃんがあがってきたとき、わたしも、ヒューッて、まねしてみたの。……ばあちゃん、笑ってた。'], ['npc', 'normal', 'あの音は、かなしい音じゃなかった。……「ただいま」の音だった。']];
        if (S.back) return [['npc', 'normal', '……ヒューッ。やっぱり、かなしい音。']];
        if (f.jj_done) return [['npc', 'normal', 'あの音は、息の音？ ……生きて、もどったしるし？']];
        if (f.jj_su) return [['npc', 'normal', 'ヒューッ……。また、聞こえた。']];
        f.jj_su = true;
        return [['me', '', '（女の子が、黒い岩の浜で、海のほうへ耳をすましている）'], ['npc', 'normal', 'ばあちゃんは、海女なの。八十歳。息を止めて海にもぐって、貝やウニをとるの。'], ['npc', 'normal', '海からあがるとき、ばあちゃんたち、ヒューッて、口笛みたいな音を出すの。……すごく、かなしい音なの。'], ['npc', 'normal', '泣いてるのかな。……もう、もぐるの、やめてほしい。']];
      },
      myongja(S) {
        const f = S.f;
        if (S.back && f.jj_done) return [['npc', 'normal', 'スビンが、浜で、口笛のまねしてたわ。……ばあちゃん、きょうは、いつもより一回多く、もぐってた。']];
        if (S.back) return [['npc', 'normal', '夕方の海は、波が高くなる。']];
        if (f.jj_done) return [['npc', 'normal', '聞いたのね、あの音。……あれがなきゃ、海女は、つづけられない。']];
        if (f.jj_my) return [['npc', 'normal', '海女は、ひとりでは、もぐらないの。']];
        f.jj_my = true;
        return [['npc', 'normal', '海女のミョンジャ。……この村じゃ、六十は、まだ若手よ。'], ['npc', 'normal', 'わたしの娘は、海女にならないって。……町の仕事のほうが、息が苦しくないんだってさ。'], ['npc', 'normal', '若いころ、わたし、海で気をうしないかけたの。……そのとき、ばあちゃんの口笛で、目がさめたのよ。']];
      },
      donghyun(S) {
        const f = S.f;
        if (S.back && f.jj_done) return [['npc', 'normal', 'スビンに、おかゆを、ただで食わせてやった。……ばあちゃんの貝のぶんだ。']];
        if (S.back) return [['npc', 'normal', '夕方は、おかゆが、いちばんよく売れる。']];
        if (f.jj_done) return [['npc', 'normal', '数えたか。……口笛の数と、あがってきた頭の数。いっしょだったろう。']];
        if (f.jj_do) return [['npc', 'normal', 'おかゆ、どうだい。……ばあちゃんたちの、きょうの海の味だ。']];
        f.jj_do = true;
        return [['npc', 'normal', 'おかゆ屋のトンヒョンだ。あの口笛か。……わしも子どものころ、幽霊の声かと思って、こわかった。'], ['npc', 'normal', 'でもな、あの音がしないと、浜の者は、みんな海を見る。……だれかが、あがってこない、ってことだからな。'], ['npc', 'normal', 'わしの母ちゃんも、海女だった。……わしは泳げんから、毎日、浜で、口笛を数えとったよ。']];
      },
      haenyeo(S) {
        const f = S.f;
        if (S.back && f.jj_done) return [['me', '', '（夕方の浜。海女たちが、岩の上で、ぬれた髪をしぼりながら、笑っている）']];
        if (S.back) return [['me', '', '（夕方の浜。オレンジ色の浮きが、ひとつずつ、岸へ引きあげられていく）']];
        if (f.jj_done) return [['me', '', '（遠くで、また、ヒューッ。……浜の人が、ひとり、うなずいた）']];
        if (!(f.jj_su && f.jj_my && f.jj_do)) return [['me', '', '（黒い岩の浜。波の間に、オレンジ色の浮きが、いくつも浮いている）']];
        f.jj_done = true;
        return [['me', '', '（黒い岩の浜。波の間に、オレンジ色の浮きが、いくつも浮いている）'], ['me', '', '（ひとつの浮きのそばで、頭が、ぷかりと出た。……ヒューッ）'], ['me', '', '（またひとつ。ヒューッ。……浜で待つ人たちが、そのたびに、ほっと肩の力をぬく）'], ['insight', '', '海からの口笛は、生きてもどった、しるしだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 146 百歳の村（長生きのひみつは、坂をのぼって会いに行くこと）
  C.push({
    id: 'sardina', shape: '百歳の村', name: 'サルディナ', sub: '百歳の村', time: 'morning', screens: 5, far: 'vineyard_morning', farBack: 'twilight', timeBack: 'dusk', map: [40.0, 9.3],
    hill: '#7a7a58', ground: ['#c0b090', '#a09070', '#d0c0a0'], tint: 'rgba(255,245,225,.05)', bscale: 1.0,
    props: [['tree_olive', 400, 270], ['stone_well', 1400, 90], ['tree_olive', 2400, 280], ['stone_wall_low', 3300, 80], ['tree_olive', 4450, 270]],
    buildings: [['it_tuscan', 750, 0.8], ['med_white', 1750, 0.8], ['it_townhouse', 2800, 0.8], ['elder_house', 3850, 0.75]],
    npcs: [
      { id: 'giulia', name: 'ジュリア', actor: 'schoolgirl', x: 950, face: 1 },
      { id: 'tonino', name: 'トニーノじいさん（百一歳）', actor: 'oldman', x: 2000, face: -1 },
      { id: 'mariasd', name: 'マリアおばあさん（百二歳）', actor: 'ru_granny', x: 3780, face: 1, when: f => f.sd_done },
      { id: 'peppe', name: '羊飼いのペッペ（百歳）', actor: 'island_fisher', x: 3050, face: -1 }
    ],
    places: [{ id: 'mariahouse', name: '坂の上の家', x: 3950, verb: '訪ねる' }],
    weather: { clear: 8, wind: 2 },
    animals: [['sheep', 2600], ['sheep', 3350], ['donkey', 1600]],
    talk: {
      giulia(S) {
        const f = S.f;
        if (S.back && f.sd_done) return [['npc', 'normal', '宿題、書けたよ。「長生きのひみつは、毎日、坂をのぼって、だれかに会いに行くこと」。'], ['npc', 'normal', 'ひいおばあちゃんに見せたら、「まちがい。ほんとのひみつは、ワインを一杯」だって。……書きなおすべき？']];
        if (S.back) return [['npc', 'normal', '……宿題、白紙のまま。']];
        if (f.sd_done) return [['npc', 'normal', '毎日、坂をのぼって、だれかに会いに行く……それが、ひみつ？']];
        if (f.sd_gi) return [['npc', 'normal', 'ひみつ……ひみつ……。']];
        f.sd_gi = true;
        return [['me', '', '（女の子が、ノートとえんぴつを持って、坂の上の家々を見上げている）'], ['npc', 'normal', 'この村には、百歳をこえた人が、七人もいるの。学校の宿題で、長生きのひみつを、聞いてまわってるの。'], ['npc', 'normal', 'ひいおばあちゃんは、百二歳。……でも、聞いても、「ひみつなんかないよ」しか言わないの。'], ['npc', 'normal', '宿題、あしたまでなの。……ひみつ、ひとつも見つかってない。']];
      },
      tonino(S) {
        const f = S.f;
        if (S.back && f.sd_done) return [['npc', 'normal', 'ジュリアのノートに「ワイン一杯」と書いてあった。……あとで、「坂」とも書いといてやった。']];
        if (S.back) return [['npc', 'normal', '夕方の坂は、のぼるより、くだるほうが、ひざにくる。']];
        if (f.sd_done) return [['npc', 'normal', 'わしが毎朝、坂をのぼる理由？ ……マリアに、パンの文句を言われるためさ。']];
        if (f.sd_to) return [['npc', 'normal', 'ワインは一杯。……二杯目は、あしたのぶんだ。']];
        f.sd_to = true;
        return [['npc', 'normal', 'トニーノ、百一歳だ。……長生きのひみつ？ 毎晩、ワインを一杯。二杯じゃない。一杯だ。'], ['npc', 'normal', 'それと、他人の悪口を言わんことだ。……言うと、聞いたやつのほうが長生きするからな。'], ['npc', 'normal', 'わしは毎朝、坂の上のマリアのところへ、パンを持っていく。……百二歳のくせに、まだ、うまく焼けんのだ。']];
      },
      mariasd(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', 'ジュリアの宿題、見たよ。……坂は、まちがいじゃない。でも、ワインも書いときな。'], ['npc', 'normal', 'あしたも、だれか、のぼってくるよ。……返事を、考えとかなきゃね。']];
        if (f.sd_ma) return [['npc', 'normal', '文句を言われるうちは、まだ、死ねないよ。……返事を考えなきゃいけないからね。']];
        f.sd_ma = true;
        return [['me', '', '（小さなおばあさんが、戸口まで出てきた）'], ['npc', 'normal', 'マリアだよ、百二歳。……ひみつ？ ないよ、そんなもの。'], ['npc', 'normal', 'ただね、毎日だれかが、坂をのぼってくる。パンがまずいとか、羊がどうとか、文句を言いにね。'], ['npc', 'normal', '文句を言われるうちは、まだ、死ねないよ。……返事を考えなきゃいけないからね。']];
      },
      peppe(S) {
        const f = S.f;
        if (S.back && f.sd_done) return [['npc', 'normal', 'きょうの口げんかの相手は、トニーノだった。……マリアの家の前でな。百年、飽きんよ。']];
        if (S.back) return [['npc', 'normal', '羊は、夕方になると、勝手に坂をくだっていく。']];
        if (f.sd_done) return [['npc', 'normal', 'マリアの家で、かちあったって？ ……ふん、わざとじゃない。たまたまだ。毎日な。']];
        if (f.sd_pe) return [['npc', 'normal', 'きょうの口げんかの相手は、まだ決まっとらん。……あんたにするか。']];
        f.sd_pe = true;
        return [['npc', 'normal', 'ペッペ、百歳。羊飼いだ。……ひみつ？ 毎日、羊と、山をひとつ、のぼりおりする。'], ['npc', 'normal', 'それと、毎日、だれかと、口げんかする。……きょうの相手は、まだ決まっとらん。あんたにするか。'], ['npc', 'normal', 'トニーノのやつ、毎朝、マリアの家へ行く。……わしは昼に行く。あいつと、かちあわんようにな。']];
      },
      mariahouse(S) {
        const f = S.f;
        if (S.back && f.sd_done) return [['me', '', '（夕方の坂の上の家。戸口に、杖が三本、立てかけてある）']];
        if (S.back) return [['me', '', '（夕方の坂の上の家。窓から、パンのにおいがする）']];
        if (f.sd_done) return [['me', '', '（家の中から、また、笑い声と、口げんかの声）']];
        if (!(f.sd_gi && f.sd_to && f.sd_pe)) return [['me', '', '（坂のいちばん上に、小さな家がある）']];
        f.sd_done = true;
        return [['me', '', '（坂のいちばん上の、小さな家。戸があいていて、中から、笑い声がする）'], ['me', '', '（百二歳のマリアおばあさんのまわりに、トニーノじいさんと、羊飼いのペッペ。……パンの文句と、羊の話と、昔の悪口）'], ['me', '', '（ふり返ると、村の坂道は、どれも、この家に向かってのびている。……毎日、だれかがのぼってくる坂だ）'], ['insight', '', '長生きのひみつは、毎日、坂をのぼって、だれかに会いに行くことだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 147 クジラの見張り小屋（追った目は、いま見守る目になっていた）
  C.push({
    id: 'azorena', pace: 'dense', shape: 'クジラの見張り小屋', name: 'アソレナ', sub: 'クジラの見張りの島', time: 'morning', screens: 5, far: 'cliffs_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [38.5, -28.4],
    hill: '#4a6a58', ground: ['#7a8a68', '#5a6a48', '#8a9a78'], tint: 'rgba(235,245,250,.05)', bscale: 1.0,
    props: [['stone_wall_low', 400, 80], ['tree_green', 1400, 260], ['stone_wall_low', 2300, 80], ['rock_moss', 3300, 100], ['rock2', 4450, 100]],
    buildings: [['med_white', 750, 0.85], ['sea_twostory', 1750, 0.8], ['sea_shop', 2800, 0.8], ['elder_house', 3950, 0.6]],
    npcs: [
      { id: 'luish', name: 'ルイシュ', actor: 'swimboy', x: 950, face: 1 },
      { id: 'isabel', name: '骨彫りのイザベル', actor: 'granny_apron', x: 2000, face: -1 },
      { id: 'joaoao', name: '見物の舟の船長ジョアン', actor: 'sailor_boy', x: 3050, face: -1 },
      { id: 'manuelao', name: '見張りのマヌエルじいさん', actor: 'oldsmith', x: 3750, face: 1, when: (f, back) => back && f.ao_done }
    ],
    places: [{ id: 'vigia', name: '丘の上の見張り小屋', x: 3950, verb: 'のぼる' }],
    weather: { clear: 6, wind: 3, fog: 1 },
    animals: [['cow', 1500], ['crow', 2500], ['cat_white', 3400]],
    talk: {
      luish(S) {
        const f = S.f;
        if (S.back && f.ao_done) return [['npc', 'normal', 'じいちゃん、無線で、ぼくのつけた名前を使ったの。「三時の方角、ギザギザしっぽ」って。'], ['npc', 'normal', 'じいちゃん、見張り、やめないって。……ぼくのノートに、名前を書きたしに来なきゃいけないから。']];
        if (S.back) return [['npc', 'normal', '……じいちゃん、また小屋だ。']];
        if (f.ao_done) return [['npc', 'normal', 'じいちゃん、クジラを見守ってたの？ ……じゃあ、ぼく、尾びれをノートに描く。一頭ずつ、名前をつけるんだ。']];
        if (f.ao_lu) return [['npc', 'normal', 'じいちゃんの双眼鏡、すっごく重いんだよ。']];
        f.ao_lu = true;
        return [['me', '', '（男の子が、海を見わたせる石垣の上で、つま先立ちしている）'], ['npc', 'normal', 'じいちゃんは、むかし、クジラとりの見張り役だったんだ。丘の小屋からクジラを見つけて、のろしで舟を呼んだの。'], ['npc', 'normal', '母さんは、もう見張りをやめろって。坂が急だし、じいちゃん、八十だから。……きょうで、おしまいなんだって。'], ['npc', 'normal', 'じいちゃん、ほんとは、またクジラを追いかけたいのかな。……だから、毎朝、むすっとしてるのかな。']];
      },
      isabel(S) {
        const f = S.f;
        if (S.back && f.ao_done) return [['npc', 'normal', 'ルイシュが、ノートの尾びれを、骨に彫ってほしいって。……名前つきの、生きてるクジラね。'], ['npc', 'normal', 'クジラに名前をつけるなんて、父さんの時代には、考えられなかった。……いい時代になったのね。']];
        if (S.back) return [['npc', 'normal', '夕方の海は、クジラの背中みたいな色ね。']];
        if (f.ao_done) return [['npc', 'normal', '見張り小屋で、あの人を見た？ ……どなってたでしょ。']];
        if (f.ao_is) return [['npc', 'normal', 'わたしが彫るのは、生きてるクジラだけ。']];
        f.ao_is = true;
        return [['npc', 'normal', 'イザベルよ。クジラの骨に、絵を彫る仕事をしてるの。……むかしの、クジラとりの男たちの芸よ。'], ['npc', 'normal', 'マヌエルじいさんは、クジラとりの最後の見張り役。……のろしを上げたのは、もう四十年前。'], ['npc', 'normal', 'わたしの父さんは、クジラとりの舟で、帰ってこなかった。……だから、わたし、生きてるクジラの絵しか彫らないの。']];
      },
      joaoao(S) {
        const f = S.f;
        if (S.back && f.ao_done) return [['npc', 'normal', 'きょうの無線は「ギザギザしっぽ、近づきすぎるなよ、ばか者」だった。……名前つきの「ばか者」は、はじめてだ。']];
        if (S.back) return [['npc', 'normal', '夕方は、舟を港にもどす時間だ。']];
        if (f.ao_done) return [['npc', 'normal', 'じいさんの無線、聞いたか。……「ばか者」までが、決まり文句だ。']];
        if (f.ao_jo) return [['npc', 'normal', 'じいさんの無線がないと、おれは、クジラを一頭も見つけられん。']];
        f.ao_jo = true;
        return [['npc', 'normal', 'ジョアン、クジラ見物の舟の船長だ。……マヌエルじいさんの無線がないと、おれは、クジラを一頭も見つけられん。'], ['npc', 'normal', 'じいさんは毎朝、丘の小屋から無線で、クジラのいる方角を言う。……そのあと、かならず、どなるんだ。'], ['npc', 'normal', 'じいさんが見張りをやめたら、おれの商売は、おしまいだ。……クジラも、うるさい舟に、追いかけまわされる。']];
      },
      manuelao(S) {
        const f = S.f;
        if (f.ao_ma) return [['npc', 'normal', 'あの坊主のノートが、いっぱいになるまでは、坂をのぼるさ。']];
        f.ao_ma = true;
        return [['npc', 'normal', 'マヌエルだ。……ギザギザしっぽ、か。四十年、クジラに名前をつけようなんて、思いもせんかった。'], ['npc', 'normal', 'わしの目は、クジラを見つける目だった。……あの坊主の目は、クジラを見わける目だ。'], ['npc', 'normal', 'あの坊主のノートが、いっぱいになるまでは、坂をのぼるさ。']];
      },
      vigia(S) {
        const f = S.f;
        if (S.back && f.ao_done) return [['me', '', '（夕方の見張り小屋。窓辺に、古い双眼鏡と、尾びれの絵を描きはじめたノートが、ならべて置いてある）']];
        if (S.back) return [['me', '', '（夕方の見張り小屋。海が、オレンジ色に光っている）']];
        if (f.ao_done) return [['me', '', '（遠くで、また、クジラが潮をふいた）']];
        if (!(f.ao_lu && f.ao_is && f.ao_jo)) return [['me', '', '（丘の上に、小さな石の小屋がある。海のほうに、窓がひとつ）']];
        f.ao_done = true;
        return [['me', '', '（丘の上の、小さな石の見張り小屋。中で、おじいさんが、古い双眼鏡をのぞいている）'], ['me', '', '（「……三時の方角、一頭。親子だ。……近づきすぎるなよ、ばか者」。おじいさんが、無線にどなった）'], ['me', '', '（双眼鏡をのぞかせてもらう。遠くで、クジラが、しゅーっと潮をふいた）'], ['insight', '', 'クジラを追った見張りの目は、いま、クジラを見守る目になっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 148 地面にとどかない滝（高すぎる滝は、とちゅうで雨になる）
  C.push({
    id: 'venezuena', shape: '地面にとどかない滝', name: 'ベネズエナ', sub: '天までの滝の村', time: 'morning', screens: 5, far: 'karst_morning', farBack: 'rainforest_noon', timeBack: 'dusk', map: [5.9, -62.5],
    weatherBack: { drizzle: 7, clear: 1 },
    hill: '#3a6a48', ground: ['#8a7a58', '#6a5a38', '#9a8a68'], tint: 'rgba(240,250,245,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['big_forest_tree', 1400, 320], ['tree_green', 2400, 270], ['rock2', 3300, 90], ['rock_moss', 4100, 110], ['palm', 4550, 300]],
    buildings: [['thatched_farm', 750, 0.8], ['thatched_farm', 1750, 0.75], ['thatched_farm', 2800, 0.75]],
    npcs: [
      { id: 'yarek', name: 'ヤレク', actor: 'drummer', x: 950, face: 1 },
      { id: 'maribel', name: '村のマリベルばあちゃん', actor: 'cholita', x: 2000, face: -1 },
      { id: 'kenvz', name: '写真をとりに来たケン', actor: 'backpacker', x: 3050, face: -1 }
    ],
    places: [{ id: 'mistfall', name: '滝のしぶきの下', x: 3900, verb: '見上げる' }],
    weather: { clear: 6, drizzle: 3, fog: 1 },
    animals: [['crow', 1500], ['dog_brown', 2500], ['duck', 3500]],
    talk: {
      yarek(S) {
        const f = S.f;
        if (S.back && f.vz_done) return [['npc', 'normal', 'びん、いっぱいになったよ。……空から、ふってきた、滝の水。'], ['npc', 'normal', '妹に言うんだ。「この雨、世界でいちばん高い滝から来たんだよ」って。']];
        if (S.back) return [['npc', 'normal', '……びん、からっぽのまま。']];
        if (f.vz_done) return [['npc', 'normal', '滝が、下までとどかない……？ じゃあ、どこへ行っちゃうの？']];
        if (f.vz_ya) return [['npc', 'normal', 'びん、まだ、からっぽ。']];
        f.vz_ya = true;
        return [['me', '', '（男の子が、空のびんを持って、遠くの崖を見上げている）'], ['npc', 'normal', 'あの崖から落ちてる滝、世界でいちばん高いんだって。……妹に、あの滝の水を、びんにつめて持ってかえるって約束したの。'], ['npc', 'normal', '妹は、足が悪くて、ここまで来られないの。……せめて、水だけでも。'], ['npc', 'normal', 'でも、滝つぼまで、行っても行っても、たどりつかないの。']];
      },
      maribel(S) {
        const f = S.f;
        if (S.back && f.vz_done) return [['npc', 'normal', 'ヤレクのびんの水、なめさせてもらったよ。……やっぱり、あの滝の味だ。']];
        if (S.back) return [['npc', 'normal', 'この雨のにおい、わかるかい。……あの山のにおいさ。']];
        if (f.vz_done) return [['npc', 'normal', 'たしかめてきたかい。……毎日会ってるって、言っただろう。']];
        if (f.vz_ma) return [['npc', 'normal', '自分の顔で、たしかめておいで。']];
        f.vz_ma = true;
        return [['npc', 'normal', 'わたしらの村では、あの山を、むかしから、台の山と呼んでる。……てっぺんが、テーブルみたいに平らだろう。'], ['npc', 'normal', '滝つぼ？ ……あの滝は、高すぎてね。……それ以上は、自分の顔で、たしかめておいで。'], ['npc', 'normal', 'わたしの足も、もう、崖のそばまでは行けない。……でも、あの滝には、毎日、会ってるよ。']];
      },
      kenvz(S) {
        const f = S.f;
        if (S.back && f.vz_done) return [['npc', 'normal', 'ぬれたレンズの写真が、いちばんよかった。……滝が、ほとんど写ってないのにね。']];
        if (S.back) return [['npc', 'normal', 'かさを持ってきて、よかった。……晴れの国だと思ってたのに。']];
        if (f.vz_done) return [['npc', 'normal', 'そうか、写すのは滝じゃなくて、ふってくる霧のほうか。……ぬれたレンズのまま、とってみるよ。']];
        if (f.vz_ke) return [['npc', 'normal', 'レンズをふいても、ふいても、すぐ、くもるんだ。']];
        f.vz_ke = true;
        return [['npc', 'normal', 'ぼくはケン。滝の写真をとりに来た。……でも、近づけば近づくほど、カメラが、ぬれてだめなんだ。'], ['npc', 'normal', '崖の下に行くと、晴れてるのに、ずっと霧がふってる。……かさのいる、晴れだよ。'], ['npc', 'normal', 'いい写真がとれないと、雑誌に、のせてもらえない。……もう、三日目なんだ。']];
      },
      mistfall(S) {
        const f = S.f;
        if (S.back && f.vz_done) return [['me', '', '（夕方の崖の下。細かい雨が、森の葉っぱを、ぱらぱらと鳴らしている）']];
        if (S.back) return [['me', '', '（夕方の崖の下。霧が、森の上を流れていく）']];
        if (f.vz_done) return [['me', '', '（見上げる。水は、まだ、とちゅうで白くほどけている）']];
        if (!(f.vz_ya && f.vz_ma && f.vz_ke)) return [['me', '', '（崖の下。顔に、つめたいものがかかる）']];
        f.vz_done = true;
        return [['me', '', '（崖の真下まで来た。……でも、滝つぼが、ない）'], ['me', '', '（見上げると、はるか上から落ちてくる水が、とちゅうで、白い霧にほどけている）'], ['me', '', '（霧は、風にのって、森へ、村へと流れていく。……顔に、つめたい雨がかかった）'], ['insight', '', '高すぎる滝は、とちゅうで雨になって、村にふっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 149 うわさのワニ（こわいうわさは、子どもを守るさくだった）
  C.push({
    id: 'malawina', shape: 'うわさのワニ', name: 'マラウィナ', sub: '大きな湖の村', time: 'morning', screens: 5, far: 'lake_reeds_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-13.5, 34.6],
    hill: '#4a6a48', ground: ['#c0a880', '#a08860', '#d0b890'], tint: 'rgba(255,245,230,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['tree_green', 1400, 270], ['canoe', 2400, 60], ['reeds', 3300, 90], ['rock2', 3900, 90], ['palm', 4500, 300]],
    buildings: [['thatched_farm', 750, 0.8], ['adobe', 1750, 0.8], ['thatched_farm', 2800, 0.75]],
    npcs: [
      { id: 'chikondi', name: 'チコンディ', actor: 'tribekid', x: 950, face: 1 },
      { id: 'mphatso', name: 'ムパツォばあちゃん', actor: 'herbgranny', x: 2000, face: -1 },
      { id: 'jamesmw', name: '兄のジェームズ', actor: 'fisherboy', x: 3050, face: -1 }
    ],
    places: [{ id: 'rockpoint', name: '洗たく場の岩の先', x: 3950, verb: 'のぞく' }],
    weather: { clear: 7, wind: 2, squall: 1 },
    animals: [['hen', 1600], ['duck', 2600], ['crow', 3500]],
    talk: {
      chikondi(S) {
        const f = S.f;
        if (S.back && f.mw_done) return [['npc', 'normal', 'ばあちゃんに聞いたの。……「ワニがいるって言えば、だれも近づかないでしょ」って。'], ['npc', 'normal', '兄ちゃんと、浅いほうで漁をしたよ。魚、三びき。……ワニは、ばあちゃんの胸の中にいたんだね。']];
        if (S.back) return [['npc', 'normal', '……ワニ、こわい。']];
        if (f.mw_done) return [['npc', 'normal', 'ワニじゃなくて、深い穴？ ……ばあちゃん、うそをついてたの？']];
        if (f.mw_ch) return [['npc', 'normal', 'ワニ、見た？ ……見てないなら、いないってこと？']];
        f.mw_ch = true;
        return [['me', '', '（男の子が、湖のほとりで、洗たく場のほうを、こわごわ見ている）'], ['npc', 'normal', '洗たく場の岩の先に、大きなワニがいるんだって。……ばあちゃんが、そう言ってた。'], ['npc', 'normal', 'だから、だれもあそこへ行かないの。でも兄ちゃんは、あの岩の先が、いちばん魚がとれるって。'], ['npc', 'normal', 'ぼく、あしたから、兄ちゃんと漁に出るの。……ワニがいたら、どうしよう。'], ['me', '', '（うわさは、半分だけ信じておこう。……あとの半分は、自分の目で）']];
      },
      mphatso(S) {
        const f = S.f;
        if (S.back && f.mw_done) return [['npc', 'normal', 'ワニは、わたしがつくったの。……五十年、だれも、あそこでおぼれなかったわ。'], ['npc', 'normal', 'チコンディには、ほんとのことを話した。……あの子、こんどは、自分の弟たちに、ワニの話をするんだって。']];
        if (S.back) return [['npc', 'normal', '夕方の湖は、ワニより、波がこわいのよ。']];
        if (f.mw_done) return [['npc', 'normal', '……見てきたのね。あそこは、急に深くなるの。わたしの兄さんが、子どものころ、あそこでおぼれかけたのよ。']];
        if (f.mw_mp) return [['npc', 'normal', 'わたしの目が黒いうちは、あの岩の先へは、行かせないよ。']];
        f.mw_mp = true;
        return [['npc', 'normal', 'ワニ？ ……ええ、いるわよ。大きいのが。……見たことは、ないけど。'], ['npc', 'normal', 'とにかく、あの岩の先へは、行っちゃだめ。わたしの目が黒いうちはね。'], ['npc', 'normal', 'わたしが小さいころ、あの岩の先で……いいえ、なんでもないわ。']];
      },
      jamesmw(S) {
        const f = S.f;
        if (S.back && f.mw_done) return [['npc', 'normal', '浅いほうでも、魚はとれた。……ワニには、感謝しとくよ。いないけどな。']];
        if (S.back) return [['npc', 'normal', 'あしたは、岩の先で、網を張る。……弟には、ないしょだ。']];
        if (f.mw_done) return [['npc', 'normal', '深い穴だって？ ……あしたは、弟を連れて、あそこに行くつもりだった。']];
        if (f.mw_ja) return [['npc', 'normal', '……ばあちゃんには、ないしょな。']];
        f.mw_ja = true;
        return [['npc', 'normal', 'チコンディの兄の、ジェームズ。……ワニ？ 子どもだましだよ。おれは、信じてない。'], ['npc', 'normal', 'あの岩の先は、魚がうようよいるんだ。……あしたは、弟を連れて、あそこで網を張る。'], ['npc', 'normal', '……ばあちゃんには、ないしょな。']];
      },
      rockpoint(S) {
        const f = S.f;
        if (S.back && f.mw_done) return [['me', '', '（夕方の岩の先。岩のはしに、小石が一列、ならべてある。……ここから先は行くな、のしるしだ）']];
        if (S.back) return [['me', '', '（夕方の岩の先。黒い水が、静かにゆれている）']];
        if (f.mw_done) return [['me', '', '（岩の先の水は、のぞきこむほど、黒い）']];
        if (!(f.mw_ch && f.mw_mp && f.mw_ja)) return [['me', '', '（洗たく場の岩が、湖のほうへ、つき出している）']];
        f.mw_done = true;
        return [['me', '', '（洗たく場の岩の先。半分だけ信じて、そっと、のぞいてみる）'], ['me', '', '（ワニは、いない。……そのかわり、水の色が、急に、黒いほど深くなっている）'], ['me', '', '（足もとの岩は、ぬるりとすべる。……ここで足をとられたら、子どもは、あがってこられない）'], ['insight', '', 'こわいうわさは、だれかが子どもを守るために置いた、さくだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 150 水のない木（見えないほど深く、根をのばしていた）
  C.push({
    id: 'bahrena', shape: '水のない木', name: 'バーレナ', sub: '砂漠の一本の木', time: 'morning', screens: 5, far: 'desert', farBack: 'oasis_night', timeBack: 'dusk', map: [26.0, 50.6],
    hill: '#a08058', ground: ['#d8b888', '#b89868', '#e8c898'], tint: 'rgba(255,240,215,.06)', bscale: 1.0,
    props: [['rock', 400, 60], ['cairn_built', 1400, 100], ['rock2', 2400, 90], ['rock', 3300, 60], ['big_tree1', 3950, 320]],
    buildings: [['mideast_white', 750, 0.8], ['sea_shop', 1750, 0.75]],
    npcs: [
      { id: 'yousef', name: 'ユセフ', actor: 'sa_schoolboy', x: 950, face: 1 },
      { id: 'abdullah', name: '木の案内人アブドゥッラー', actor: 'teaseller', x: 2050, face: -1 },
      { id: 'nora', name: '土の研究者ノラ', actor: 'researcher', x: 3100, face: -1 }
    ],
    places: [{ id: 'lifetree', name: '一本の木の根もと', x: 3750, verb: 'のぞく' }],
    weather: { clear: 9, wind: 1 },
    animals: [['camel', 1600], ['crow', 2600]],
    talk: {
      yousef(S) {
        const f = S.f;
        if (S.back && f.bh_done) return [['npc', 'normal', '最後の苗、ノラさんが埋めもどした穴に植えたの。土が、ずっと下まで、やわらかいから。'], ['npc', 'normal', '命の木は、魔法じゃなかった。……でも、四百年、下へのびつづけたのは、やっぱり、すごいね。']];
        if (S.back) return [['npc', 'normal', '……魔法、ほしいな。']];
        if (f.bh_done) return [['npc', 'normal', '根っこが、そんなに深く？ ……魔法じゃなかったの？']];
        if (f.bh_yo) return [['npc', 'normal', '苗、また枯れちゃった。……三本目。']];
        f.bh_yo = true;
        return [['me', '', '（男の子が、砂漠のまん中に一本だけ立つ大きな木を、見上げている）'], ['npc', 'normal', '「命の木」っていうの。まわりに、水も川も、なんにもないのに、四百年も、ここに立ってるんだって。'], ['npc', 'normal', 'みんな、魔法の木だって言う。……ぼく、宿題で自分の木を植えたいの。でも、砂漠に植えた苗は、すぐ枯れちゃう。'], ['npc', 'normal', 'あしたが、宿題の発表なの。……植える苗は、もう一本しか残ってない。魔法がないと、木は育たないのかな。'], ['me', '', '（魔法か。……半分だけ信じて、確かめてみよう）']];
      },
      abdullah(S) {
        const f = S.f;
        if (S.back && f.bh_done) return [['npc', 'normal', 'きょうからは、旅の人に、こう言う。「この木は、下を向いて生きとる」とな。……魔法より、いい話だ。']];
        if (S.back) return [['npc', 'normal', '夕方の木は、影が、砂漠のはしまでのびる。']];
        if (f.bh_done) return [['npc', 'normal', '下を向いて生きとる……そうか、根のことだったのか。四十年、上ばかり見とったな。']];
        if (f.bh_ab) return [['npc', 'normal', '旅の人には、魔法の木だと言うことにしとる。……そのほうが、よろこぶからな。']];
        f.bh_ab = true;
        return [['npc', 'normal', 'この木を案内して、四十年。……魔法か、だと？ ふふ、旅の人には、そう言うことにしとる。'], ['npc', 'normal', 'ほんとうは、わしにも、わからん。……わしの父さんは、「この木は、下を向いて生きとる」と言った。'], ['npc', 'normal', '父さんの言葉の意味は、いまだに、わからん。……年をとると、聞けなくなることが、ふえる。']];
      },
      nora(S) {
        const f = S.f;
        if (S.back && f.bh_done) return [['npc', 'normal', 'ユセフくんと、日がしずむまで掘ったの。……根の先は、見えなかった。でも、まだ下へのびてるとわかっただけで、いいの。'], ['npc', 'normal', '穴は埋めたわ。……ユセフくんが、そこに、最後の苗を植えてた。']];
        if (S.back) return [['npc', 'normal', '夕方は、穴の底が、ひんやりするの。']];
        if (f.bh_done) return [['npc', 'normal', '根の先、見えた？ ……わたしにも、まだ見えないのよ。']];
        if (f.bh_no) return [['npc', 'normal', '日がしずむまで、あと少し。……腰が、もう、限界だけど。']];
        f.bh_no = true;
        return [['npc', 'normal', '土の研究をしてる、ノラよ。この木の根を調べに来たの。'], ['npc', 'normal', '根もとを掘ってみたら、根っこが、ずっと下までのびてたの。……どこまで続いてるのか、まだ、わからない。'], ['npc', 'normal', 'きょうが調査の最後の日なの。日がしずんだら、穴を埋めて帰らなきゃ。……根の先、見つけたかったな。']];
      },
      lifetree(S) {
        const f = S.f;
        if (S.back && f.bh_done) return [['me', '', '（夕方の根もと。穴は埋めもどされて、そのうえに、小さな苗が一本、立っている）']];
        if (S.back) return [['me', '', '（夕方の根もと。木の影が、砂の上を、長くのびていく）']];
        if (f.bh_done) return [['me', '', '（穴の底の根に、そっと手をあててみる。……ひんやりしている）']];
        if (!(f.bh_yo && f.bh_ab && f.bh_no)) return [['me', '', '（大きな木の根もとに、深い穴が掘ってある）']];
        f.bh_done = true;
        return [['me', '', '（木の根もとに、研究の人が掘った深い穴。ひんやりした空気が、のぼってくる）'], ['me', '', '（のぞきこむと、太い根が、まっすぐ下へ、暗がりの奥まで、のびている）'], ['me', '', '（上では、葉が砂の風にゆれている。……下では、だれにも見えないところで、根が水をさがしつづけている）'], ['insight', '', '水のないところに立つ木は、見えないほど深く、根をのばしていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 151 同じ高さの町（同じ高さの屋根は、だれの空もふさがない）
  C.push({
    id: 'mzabna', shape: '同じ高さの町', name: 'ムザブナ', sub: '白い屋根の谷の町', time: 'morning', screens: 5, far: 'desert', farBack: 'twilight', timeBack: 'dusk', map: [32.5, 3.7],
    hill: '#a08868', ground: ['#d8c8a8', '#b8a888', '#e8d8b8'], tint: 'rgba(255,248,235,.05)', bscale: 1.0,
    props: [['palm', 400, 300], ['stone_well', 1400, 90], ['palm', 2400, 310], ['rock', 3300, 60], ['roof_hole_wall', 1130, 55, (f, back) => back && f.mz_done, 1], ['palm', 4500, 300]],
    buildings: [['mideast_white', 750, 0.8], ['mideast_white', 1700, 0.8], ['mideast_white', 2650, 0.8], ['mideast_white', 3600, 0.8]],
    npcs: [
      { id: 'yacine', name: 'ヤシン', actor: 'boy_cap', x: 950, face: 1 },
      { id: 'fatmamz', name: 'となりのファトマ', actor: 'levant_woman', x: 2000, face: -1 },
      { id: 'brahim', name: '石工のブラヒム', actor: 'ca_elder', x: 3050, face: -1 }
    ],
    places: [{ id: 'minaret', name: '礼拝の塔の上', x: 3950, verb: 'のぼる' }],
    weather: { clear: 9, wind: 1 },
    animals: [['cat_white', 1500], ['crow', 2500], ['donkey', 3400]],
    talk: {
      yacine(S) {
        const f = S.f;
        if (S.back && f.mz_done) return [['npc', 'normal', '集めたれんがで、父さんとブラヒムさんと、屋上の壁に、のぞき穴を組んだの。……となりの子と、そこから話せるんだ。'], ['npc', 'normal', '高い場所より、こっちのほうが、いいや。……誕生日の、おくりもの。']];
        if (S.back) return [['npc', 'normal', '……屋上、もう一階、ほしいな。']];
        if (f.mz_done) return [['npc', 'normal', '同じ高さだから、だれの空も、ふさがない……？ ……れんが、どうしよう。']];
        if (f.mz_ya) return [['npc', 'normal', '同じ高さなんて、つまんないよ。']];
        f.mz_ya = true;
        return [['me', '', '（男の子が、白い屋根の上から、となりの屋根をにらんでいる）'], ['npc', 'normal', 'この町の家は、ぜんぶ同じ高さなの。だれも、となりより高い家を、建てちゃいけないんだって。'], ['npc', 'normal', 'あしたは、ぼくの誕生日。屋上に、もう一階たてたいの。……父さんは、ゆるしてくれない。'], ['npc', 'normal', 'でも、れんがを、こっそり集めておいたんだ。……今夜、屋上に積むつもり。ないしょだよ。'], ['me', '', '（同じ高さの町。……どうしてだろう。半分だけ信じて、確かめてみよう）']];
      },
      fatmamz(S) {
        const f = S.f;
        if (S.back && f.mz_done) return [['npc', 'normal', 'あの子が、屋上の壁に穴をあけたって。……うちの孫と、さっそく、のぞきあってたわ。']];
        if (S.back) return [['npc', 'normal', '夕方の屋上は、町じゅうの女の、おしゃべりの場所なの。']];
        if (f.mz_done) return [['npc', 'normal', '同じ高さの意味？ ……わたしたちは、ただ、昔からの決まりを守ってきただけよ。']];
        if (f.mz_fa) return [['npc', 'normal', 'お日さまは、うちの屋上にも、まっすぐとどくのよ。いまのところはね。']];
        f.mz_fa = true;
        return [['npc', 'normal', 'となりのファトマよ。……うちの屋上では、毎朝、洗たく物を干すの。お日さまが、まっすぐとどくのよ。'], ['npc', 'normal', 'あの子の家が一階高くなったら、うちの屋上は、お昼まで日かげ。……でも、言いにくいわね。'], ['npc', 'normal', 'この町の屋上は、ぜんぶつながってるの。夕方は、女たちが、屋上づたいにおしゃべりしに来るのよ。']];
      },
      brahim(S) {
        const f = S.f;
        if (S.back && f.mz_done) return [['npc', 'normal', 'あの子と父親が、壁に穴をあけるのを手伝った。……集めたれんがで、ふちを組んでやった。いちばん、うれしい仕事だった。']];
        if (S.back) return [['npc', 'normal', '夕方の白い壁は、桃色になる。']];
        if (f.mz_done) return [['npc', 'normal', '見たか。……屋根が、ひとつの広場みたいだったろう。']];
        if (f.mz_br) return [['npc', 'normal', '塔にのぼって、見てごらん。……口で言うより、早い。']];
        f.mz_br = true;
        return [['npc', 'normal', 'わしは、この町の石工だ。……この町でいちばん高いのは、礼拝の塔だけだ。人の家は、みんな同じ高さ。'], ['npc', 'normal', 'なぜかって？ ……自分で塔にのぼって、見てごらん。'], ['npc', 'normal', 'あの子が、れんがを集めとるのは知っとる。……今夜あたり、ひとりで積む気だろう。崩れたら、けがをする。']];
      },
      minaret(S) {
        const f = S.f;
        if (S.back && f.mz_done) return [['me', '', '（夕方の塔の上。屋上と屋上のあいだを、子どもたちが行き来している）']];
        if (S.back) return [['me', '', '（夕方の塔の上。白い屋根が、桃色にそまっている）']];
        if (f.mz_done) return [['me', '', '（屋上の洗たく物が、風に、いっせいにゆれている）']];
        if (!(f.mz_ya && f.mz_fa && f.mz_br)) return [['me', '', '（町のまん中に、ひとつだけ高い、礼拝の塔がある）']];
        f.mz_done = true;
        return [['me', '', '（塔のらせん階段をのぼって、てっぺんから町を見おろす）'], ['me', '', '（白い屋根が、すきまなく、同じ高さでならんでいる。……町じゅうが、ひとつの大きな屋上みたいだ）'], ['me', '', '（どの屋上にも、日があたっている。洗たく物、ござ、遊ぶ子ども。……だれの空も、ふさがれていない）'], ['insight', '', '同じ高さの屋根は、だれの空も、ふさがないためだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 152 波に乗るカバ（半分だけ信じたら、のこりの半分もほんとうだった）
  C.push({
    id: 'gabona', shape: '波に乗るカバ', name: 'ガボナ', sub: 'カバの来る浜', time: 'morning', screens: 5, far: 'beach_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [-2.3, 9.6],
    hill: '#3a6a48', ground: ['#d8c8a0', '#b8a880', '#e8d8b0'], tint: 'rgba(255,250,235,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['big_forest_tree', 1400, 330], ['palm', 2400, 320], ['canoe', 3300, 60], ['hippo_wave', 4120, 110, (f, back) => !back && f.gb_done, 1], ['hippo_sand', 4160, 70, (f, back) => back && f.gb_done, 1], ['palm', 4550, 300]],
    buildings: [['thatched_farm', 750, 0.8], ['stilt_house', 1750, 0.75], ['thatched_farm', 2800, 0.75]],
    npcs: [
      { id: 'ndong', name: 'ンドン', actor: 'islandboy', x: 950, face: 1 },
      { id: 'mbali', name: '姉のマバリ', actor: 'farmgirl', x: 2000, face: -1 },
      { id: 'ondo', name: '漁師のオンドおじさん', actor: 'na_elder', x: 3050, face: -1 }
    ],
    places: [{ id: 'surfbeach', name: '波打ちぎわ', x: 3950, verb: '見る' }],
    weather: { clear: 6, wind: 3, squall: 1 },
    animals: [['crow', 1500], ['hen', 2600], ['turtle', 4300]],
    talk: {
      ndong(S) {
        const f = S.f;
        if (S.back && f.gb_done) return [['npc', 'normal', '姉ちゃんが、あやまってくれたの。……それから、ふたりで、夕方までカバを見てた。'], ['npc', 'normal', 'ぼく、もう、うそはつかない。……ほんとのことを信じてもらえないのは、つらいから。']];
        if (S.back) return [['npc', 'normal', '……カバ、きょうは、来ないのかな。']];
        if (f.gb_done) return [['npc', 'normal', '見た？ 見たよね！ ……ほらね！ ほらね！']];
        if (f.gb_nd) return [['npc', 'normal', 'ほんとに見たのに。……ほんとなのに。']];
        f.gb_nd = true;
        return [['me', '', '（男の子が、浜で、両手を広げて、波のまねをしている）'], ['npc', 'normal', '見たんだ！ カバが、波に乗ってたんだよ！ ざぶーんって、こう！'], ['npc', 'normal', 'でも、だれも信じてくれないの。姉ちゃんも「また、うそ」って。……ぼく、前に、ちょっとだけ、うそついたことあるから。'], ['me', '', '（カバが、波に？ ……さすがに、半分だけ信じておこう）']];
      },
      mbali(S) {
        const f = S.f;
        if (S.back && f.gb_done) return [['npc', 'normal', '弟に、あやまったわ。……カバより、あの子のほうが、うれしそうに波に乗ってた。']];
        if (S.back) return [['npc', 'normal', '……あの子、まだ浜にいるの。']];
        if (f.gb_done) return [['npc', 'normal', 'え……ほんとに？ ……あの子に、あやまらなきゃ。']];
        if (f.gb_mb) return [['npc', 'normal', 'カバは、川の生きものよ。……海にいるわけないでしょ。たぶん。']];
        f.gb_mb = true;
        return [['npc', 'normal', 'ンドンの姉の、マバリ。……カバ？ ばかね。カバは川の生きものよ。海で波に乗るわけないでしょ。'], ['npc', 'normal', 'あの子、去年、「サメを素手でつかまえた」って言ったの。……うそだったのよ。'], ['npc', 'normal', 'でも……あんなに泣いて言うのは、はじめてなの。ちょっとだけ、気になってる。']];
      },
      ondo(S) {
        const f = S.f;
        if (S.back && f.gb_done) return [['npc', 'normal', '浜のみんなに、三十年前の話をした。……だれも、わらわなかった。ンドンのおかげだ。']];
        if (S.back) return [['npc', 'normal', '夕方の波は、高くなる。……カバには、ちょうどいい。']];
        if (f.gb_done) return [['npc', 'normal', '見たか。……三十年、だまっとったのが、はずかしいな。']];
        if (f.gb_on) return [['npc', 'normal', 'わらわれるのが、こわくてな。……いい年をして。']];
        f.gb_on = true;
        return [['npc', 'normal', 'わしは漁師のオンド。……カバの話か。'], ['npc', 'normal', '……じつは、わしも、見たことがある。三十年前にな。'], ['npc', 'normal', 'でも、だれにも言わなかった。わらわれるのが、こわくてな。……ンドンは、わしより、勇気があるよ。']];
      },
      surfbeach(S) {
        const f = S.f;
        if (S.back && f.gb_done) return [['me', '', '（夕方の波打ちぎわ。砂の上に、大きな足あとが、海へ向かって続いている）']];
        if (S.back) return [['me', '', '（夕方の波打ちぎわ。波が、高くなってきた）']];
        if (f.gb_done) return [['me', '', '（沖のほうで、また、黒くて丸い背中が、波にのった）']];
        if (!(f.gb_nd && f.gb_mb && f.gb_on)) return [['me', '', '（波打ちぎわ。大きな波が、つぎつぎと、くずれていく）']];
        f.gb_done = true;
        return [['me', '', '（波打ちぎわ。大きな波が、つぎつぎと、くずれていく）'], ['me', '', '（……波の中に、黒くて大きな、丸いもの。ざぶーん。カバが、波といっしょに、浜へすべってきた）'], ['me', '', '（カバは、のそりと起きあがり、また海へ入っていく。……どう見ても、遊んでいる）'], ['insight', '', '半分だけ信じたら、のこりの半分も、ほんとうだった。']];
      }
    }
  });

// ---------------------------------------------------------------- 153 風の塔（空の高いところの風を、家の中までおろしていた）
  C.push({
    id: 'dubaina', shape: '風の塔', name: 'ドバイナ', sub: '風の塔の町', time: 'noon', screens: 5, far: 'desert', farBack: 'city_lights_night', timeBack: 'dusk', map: [25.3, 55.3],
    hill: '#a08868', ground: ['#d0c0a0', '#b0a080', '#e0d0b0'], tint: 'rgba(255,240,215,.07)', bscale: 1.0,
    props: [['palm', 400, 300], ['stool', 1400, 40], ['palm', 2400, 310], ['stone_well', 3300, 90], ['palm', 4500, 300]],
    buildings: [['glass_tower', 750, 1.3], ['glass_tower', 1750, 1.2], ['mideast_white', 2850, 0.8], ['barjeel_house', 3800, 0.75]],
    npcs: [
      { id: 'mariam', name: 'マリアム', actor: 'hijab', x: 950, face: 1 },
      { id: 'rashidae', name: '塔の管理人ラシード', actor: 'postman', x: 2000, face: -1 },
      { id: 'mooza', name: 'ムーザばあちゃん', actor: 'aodai', x: 3050, face: -1 }
    ],
    places: [{ id: 'windtower', name: '風の塔の下', x: 3950, verb: '立つ' }],
    weather: { clear: 9, wind: 1 },
    animals: [['cat_white', 1500], ['crow', 2600]],
    talk: {
      mariam(S) {
        const f = S.f;
        if (S.back && f.ae_done) return [['npc', 'normal', '今夜も、ばあちゃんの家に、とまることにしたの。……風の塔の下で昼寝したら、ぐっすり。'], ['npc', 'normal', 'ばあちゃんに、あやまった。「おかしい」って言って、ごめんって。']];
        if (S.back) return [['npc', 'normal', '……四十階まで、階段。むり。']];
        if (f.ae_done) return [['npc', 'normal', '冷房なしで、すずしい……？ ばあちゃんの家、行ってみる！']];
        if (f.ae_ma) return [['npc', 'normal', '暑い……。ガラスの塔って、温室みたい。']];
        f.ae_ma = true;
        return [['me', '', '（女の子が、ガラスの高い建物の下で、ぐったりしている）'], ['npc', 'normal', 'うちは、あのガラスの塔の四十階。……でも、きのうから停電で、冷房が止まっちゃったの。'], ['npc', 'normal', 'エレベーターも止まってる。四十階まで、階段だよ。暑くて、とけそう。'], ['npc', 'normal', 'ばあちゃんは、冷房もない、むかしの家から出ようとしないの。……おかしいよね。'], ['me', '', '（冷房のない家が、すずしい？ ……半分だけ信じて、見に行ってみよう）']];
      },
      rashidae(S) {
        const f = S.f;
        if (S.back && f.ae_done) return [['npc', 'normal', '停電は、なおった。……でも、きょうは窓をあけて、風を通してみた。住人に、好評だったよ。'], ['npc', 'normal', '新しい塔の図面に、風の通り道を描き足した。……こんどこそ、会議に出してみる。']];
        if (S.back) return [['npc', 'normal', '……停電、まだ、なおらんのか。']];
        if (f.ae_done) return [['npc', 'normal', '風の塔の下に、行ったのか。……やっぱり、そうか。図面を、もう一度、出してみるか。']];
        if (f.ae_ra) return [['npc', 'normal', '冷房がないと、ガラスの塔は、温室みたいなもんさ。']];
        f.ae_ra = true;
        return [['npc', 'normal', 'ガラスの塔の管理人、ラシードだ。……停電で、住人みんなに、おこられてる。'], ['npc', 'normal', '冷房がないと、ガラスの塔は、温室みたいなもんさ。……あの古い家のほうが、よっぽどすずしい。'], ['npc', 'normal', 'じつは、新しい塔に、古い風の塔のしくみを入れたいと、ずっと思ってる。……でも、だれも、聞いてくれない。']];
      },
      mooza(S) {
        const f = S.f;
        if (S.back && f.ae_done) return [['npc', 'normal', 'マリアムが、とまりに来たの。……息子まで、ついてきたわ。冷房が止まったからって。ふふ。'], ['npc', 'normal', '息子が、この家を、駐車場にする話は、やめるって。……風の下で、ぐっすり寝たんですって。']];
        if (S.back) return [['npc', 'normal', '夕方は、塔の風が、いちばん気持ちいいのよ。']];
        if (f.ae_done) return [['npc', 'normal', '風の下で、すずんでいったのね。……わたしの父さんも、ああやって、昼寝してたわ。']];
        if (f.ae_mo) return [['npc', 'normal', 'この家は、冷房より古い知恵で、すずしいのよ。']];
        f.ae_mo = true;
        return [['npc', 'normal', 'ムーザよ。この家は、わたしの父さんが建てたの。屋根に、四角い塔があるでしょう。'], ['npc', 'normal', '孫は、冷房のない家は、むかしの家だって言うの。……でも、この家は、冷房より古い知恵で、すずしいのよ。'], ['npc', 'normal', '息子には、毎年、ガラスの塔へ引っ越せって言われるの。……この家をこわして、駐車場にするって。']];
      },
      windtower(S) {
        const f = S.f;
        if (S.back && f.ae_done) return [['me', '', '（夕方の風の塔の下。ござの上で、三人が、ならんで昼寝している）']];
        if (S.back) return [['me', '', '（夕方の風の塔の下。風が、すうっと、おりてくる）']];
        if (f.ae_done) return [['me', '', '（塔の下で、目をとじる。……汗が、すっと引いていく）']];
        if (!(f.ae_ma && f.ae_ra && f.ae_mo)) return [['me', '', '（古い家の屋根に、四角い塔が立っている）']];
        f.ae_done = true;
        return [['me', '', '（ムーザばあちゃんの家の、まん中の部屋。天井の上に、四角い塔がのびている）'], ['me', '', '（塔の下に立つと、上から、すうっと風がおりてくる。……外より、ずっとすずしい）'], ['me', '', '（塔は、空の高いところの風をつかまえて、家の中まで、とどけている）'], ['insight', '', '風の塔は、空の高いところの風を、家の中までおろしていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 154 しずまない湖（水のこわさより先に、空が見えた）
  C.push({
    id: 'djibona', shape: 'しずまない湖', name: 'ジブチナ', sub: '塩の湖の国', time: 'morning', screens: 5, far: 'salt_lake_noon', farBack: 'twilight', timeBack: 'dusk', map: [11.6, 42.4],
    hill: '#9a8a78', ground: ['#e8e0d0', '#c8c0b0', '#f8f0e0'], tint: 'rgba(255,250,240,.06)', bscale: 1.0,
    props: [['rock2', 400, 90], ['cairn_built', 1400, 100], ['rock', 2400, 60], ['salt_blocks', 3200, 60], ['rock2', 4450, 90]],
    buildings: [['adobe', 750, 0.75], ['sea_shop', 1750, 0.75]],
    npcs: [
      { id: 'hamid', name: 'ハミド', actor: 'boy_kite', x: 950, face: 1 },
      { id: 'aminadj', name: 'となりのアミナ', actor: 'kg_girl', x: 2000, face: -1 },
      { id: 'daud', name: '塩切りのダウド', actor: 'cowboy', x: 3050, face: -1 }
    ],
    places: [{ id: 'saltlake', name: '青緑の湖', x: 3950, verb: 'うかぶ' }],
    weather: { clear: 9, wind: 1 },
    animals: [['camel', 2600], ['crow', 1600]],
    talk: {
      hamid(S) {
        const f = S.f;
        if (S.back && f.dj_done) return [['npc', 'normal', 'うかんだよ！ 手も足も、動かさないのに！ ……空を見ながら、うかんでた。'], ['npc', 'normal', '海は、こんなに、うかばないって。……でも、水がこわくなくなった。それだけで、いいや。']];
        if (S.back) return [['npc', 'normal', '……水は、しずむものだよ。']];
        if (f.dj_done) return [['npc', 'normal', 'ほんとに、しずまなかったの？ ……ぼくも、入ってみる！ きょうのうちに！']];
        if (f.dj_ha) return [['npc', 'normal', '水は、しずむものだよ。……でも、あしたには、もうこの湖はないんだ。']];
        f.dj_ha = true;
        return [['me', '', '（男の子が、白い塩の岸で、水をこわごわ見ている）'], ['npc', 'normal', 'ぼく、泳げないんだ。……あしたの朝、海の町に引っ越すの。そこの子は、みんな泳げるんだって。'], ['npc', 'normal', 'この湖は、海よりずっとしょっぱくて、しずまないって、父さんは言う。……うそだよ。水は、しずむものだよ。'], ['npc', 'normal', '……でも、確かめられるのは、きょうだけなんだ。荷物は、もうトラックの中。'], ['me', '', '（しずまない湖。……これは、自分で確かめるしかない）']];
      },
      aminadj(S) {
        const f = S.f;
        if (S.back && f.dj_done) return [['npc', 'normal', 'ハミドと、どっちが長くうかべるか、競争したの。……あしたの朝、見送りに行く。日焼けの顔で。']];
        if (S.back) return [['npc', 'normal', '……わたしも、じつは、まだ入ってないの。']];
        if (f.dj_done) return [['npc', 'normal', 'しずまないって、ほんと？ ……ハミドより先に、わたしが、うかんでやる。']];
        if (f.dj_am) return [['npc', 'normal', '……わたしが泳げないのは、ないしょよ。']];
        f.dj_am = true;
        return [['npc', 'normal', 'わたし、アミナ。ハミドのとなりの家。……ハミドって、水たまりも、よけて歩くのよ。'], ['npc', 'normal', 'あした、ハミドがいなくなったら、からかう相手がいなくなっちゃう。……べつに、さみしくないけど。'], ['npc', 'normal', 'でも、わたしも、じつは、泳げないの。……ないしょよ。']];
      },
      daud(S) {
        const f = S.f;
        if (S.back && f.dj_done) return [['npc', 'normal', 'ハミドが、わしのとなりで、うかんで昼寝しとった。……親父と、そっくりな、いびきでな。']];
        if (S.back) return [['npc', 'normal', '夕方の塩は、桃色に光る。']];
        if (f.dj_done) return [['npc', 'normal', 'うかんだか。……な、昼寝にちょうどいいだろう。']];
        if (f.dj_da) return [['npc', 'normal', '昼休みは、湖で昼寝だ。……しずまんから、安心して眠れる。']];
        f.dj_da = true;
        return [['npc', 'normal', '塩切りのダウドだ。この白い岸は、ぜんぶ塩だ。四角く切って、ラクダで山の町まで運ぶ。'], ['npc', 'normal', 'しずまない湖？ ……ほんとうさ。わしは毎日、昼休みに、うかんで昼寝しとる。'], ['npc', 'normal', 'ハミドの親父とは、子どものころ、ここでうかんで遊んだ。……あしたの朝には、あいつらも行っちまう。きょうが、最後の昼寝だ。']];
      },
      saltlake(S) {
        const f = S.f;
        if (S.back && f.dj_done) return [['me', '', '（夕方の湖。白い岸に、小さな足あとと大きな足あとが、水の中まで、ならんで続いている）']];
        if (S.back) return [['me', '', '（夕方の湖。水面が、空の色をそのままうつしている）']];
        if (f.dj_done) return [['me', '', '（体じゅうが、塩で、ざらざらする）']];
        if (!(f.dj_ha && f.dj_am && f.dj_da)) return [['me', '', '（白い塩の岸の先に、青緑の湖が広がっている）']];
        f.dj_done = true;
        return [['me', '', '（白い塩の岸から、青緑の水に、そっと入ってみる）'], ['me', '', '（……体が、勝手に、うきあがった。手も足も動かさないのに、しずまない）'], ['me', '', '（あおむけになると、空しか見えない。……水の上で、ねころんでいる）'], ['insight', '', 'しずまない湖では、水のこわさより先に、空が見えた。']];
      }
    }
  });

// ---------------------------------------------------------------- 155 砂をはく図書館（三百年前の旅人の書きこみ）
  C.push({
    id: 'shingetta', shape: '砂をはく図書館', name: 'シンゲティナ', sub: '砂の図書館の町', time: 'morning', screens: 5, far: 'mesa_noon', farBack: 'oasis_night', timeBack: 'dusk', map: [20.5, -12.4],
    hill: '#a07850', ground: ['#d8b888', '#b89868', '#e8c898'], tint: 'rgba(255,235,200,.07)', bscale: 1.0,
    props: [['sand_dune', 400, 120], ['palm', 1400, 300], ['iso_adobe', 2450, 120], ['salt_pile', 3300, 50], ['manuscript_shelf', 3960, 130, null, 1], ['stone_well', 4350, 90]],
    buildings: [['adobe', 800, 0.8], ['caravan_wall', 1850, 0.7], ['stone_library', 3700, 0.75]],
    npcs: [
      { id: 'sidi', name: 'シディ', actor: 'boyscholar', x: 950, face: 1 },
      { id: 'lallamr', name: 'ラッラ', actor: 'braidgirl', x: 2050, face: -1 },
      { id: 'mahfoud', name: '図書館守のマフムード', actor: 'sage', x: 3050, face: -1 }
    ],
    places: [{ id: 'oldbooks', name: '古い本棚', x: 3900, verb: 'ひらく' }],
    weather: { clear: 8, wind: 2 },
    animals: [['camel', 2700], ['cat_white', 1600]],
    talk: {
      sidi(S) {
        const f = S.f;
        if (S.back && f.mr_done) return [['npc', 'normal', '博物館の人には、帰ってもらった。……砂は、ぼくが毎朝はく。夜は、ラッラと一冊ずつ読む。'], ['npc', 'normal', '書きこみ、ほかにもあったよ。「この先の砂漠では、星が近い」って。……ぼくも、いつか、書きこむんだ。']];
        if (S.back) return [['npc', 'normal', '……博物館の箱、来ちゃった。じいちゃん、ずっと、だまってる。']];
        if (f.mr_done) return [['npc', 'normal', '井戸の水が甘い？ ……あんなの、毎日飲んでるよ。……え、三百年前から？']];
        if (f.mr_si) return [['npc', 'normal', 'どうせ、むかしの人の、むずかしい話だよ。……読んだこと、ないけど。']];
        f.mr_si = true;
        return [['me', '', '（男の子が、ほうきを放り出して、砂の上にすわっている）'], ['npc', 'normal', 'ぼく、シディ。じいちゃんの図書館の、砂はき係。……毎朝はいても、次の朝には、また砂がたまってる。'], ['npc', 'normal', '「こんな古い本、だれも読まない」って言ったら、じいちゃん、本を首都の博物館にあげるって決めたんだ。'], ['npc', 'normal', 'どうせ、むかしの人の、むずかしい話だよ。……読んだこと、ないけど。'], ['me', '', '（読んだことは、ない。……ひらいてみれば、わかる）']];
      },
      lallamr(S) {
        const f = S.f;
        if (S.back && f.mr_done) return [['npc', 'normal', 'シディが、わたしに「字を教えて」って。……ふつう、逆よね。']];
        if (S.back) return [['npc', 'normal', '……博物館に行ったら、もう、こっそりは読めないね。']];
        if (f.mr_done) return [['npc', 'normal', '井戸、あそこだったの！ ……毎日、前を通ってたのに。']];
        if (f.mr_la) return [['npc', 'normal', 'しーっ。……わたしが本を読んでるのは、ないしょよ。']];
        f.mr_la = true;
        return [['npc', 'normal', 'しーっ。わたし、ラッラ。……図書館に、こっそり入ってるの。'], ['npc', 'normal', 'うちでは、女の子は字なんか読まなくていいって言われる。だから、マフムードさんに、ないしょで教わったの。'], ['npc', 'normal', 'いちばん好きなのは、旅の人の書きこみ。……でも、本がなくなったら、わたし、何を読めばいいの。']];
      },
      mahfoud(S) {
        const f = S.f;
        if (S.back && f.mr_done) return [['npc', 'normal', 'シディが、本を読んで聞かせてくれる。……わしの目のかわりだ。']];
        if (S.back) return [['npc', 'normal', '箱は、来た。……あとは、ふたをするだけだ。']];
        if (f.mr_done) return [['npc', 'normal', 'その書きこみは、わしのじいさんも読んでいた。……井戸は、ずっと甘いままか。']];
        if (f.mr_ma) return [['npc', 'normal', 'ガラスの中の本は、だれもひらかない。……それが、本にとって、いいのかどうか。']];
        f.mr_ma = true;
        return [['npc', 'normal', 'わしは図書館守のマフムード。この家の本を守って、六代目だ。'], ['npc', 'normal', '本は、砂と虫に食われる。わしの目も、もう字が読めん。シディは、読まんと言う。……博物館なら、ガラスで守ってくれる。'], ['npc', 'normal', 'でも、ガラスの中の本は、だれもひらかない。……それが、本にとって、いいのかどうか。']];
      },
      oldbooks(S) {
        const f = S.f;
        if (S.back && f.mr_done) return [['me', '', '（夕方の本棚。砂がはかれて、ひらいた本が二冊ならんでいる。……余白に、まだかわかない新しい字）']];
        if (S.back) return [['me', '', '（本棚の前に、ふたのあいた木の箱が、いくつもならんでいる）']];
        if (f.mr_done) return [['me', '', '（ひらいた本のあいだから、まだ、砂がさらさら落ちてくる）']];
        if (!(f.mr_si && f.mr_la && f.mr_ma)) return [['me', '', '（土の家の奥に、古い本がぎっしりならんでいる。どれも、砂をかぶっている）']];
        f.mr_done = true;
        return [['me', '', '（古い本棚から、一冊をそっとひらく。紙のあいだから、砂がさらさら落ちる）'], ['me', '', '（余白に、小さな字の書きこみ。「町の東の井戸の水は、甘い。旅人よ、ここで休め」……三百年前の日づけ）'], ['me', '', '（外に出ると、東に、石の井戸。くんで飲んでみると……ほんとうに、少し甘い）'], ['insight', '', '三百年前の旅人の書きこみは、いまも同じ井戸の水を、甘いと言っていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 156 ならんで流れる川（混ざらないまま、ひとつになる）
  C.push({
    id: 'sudana', shape: 'ならんで流れる川', name: 'スーダナ', sub: 'ふたつの川の町', time: 'noon', screens: 5, far: 'savanna_morning', farBack: 'river_bridge_night', timeBack: 'dusk', map: [15.6, 32.5],
    hill: '#8a7858', ground: ['#c8b088', '#a89068', '#d8c098'], tint: 'rgba(255,240,210,.06)', bscale: 1.0,
    props: [['palm', 400, 300], ['twin_pots', 1250, 80], ['palm', 2350, 310], ['reeds', 3500, 80], ['felucca', 3900, 220], ['reeds2', 4400, 80]],
    buildings: [['mideast_white', 800, 0.8], ['adobe', 1850, 0.8], ['house_small', 2850, 0.8]],
    npcs: [
      { id: 'nafisa', name: 'ナフィーサ', actor: 'schoolgirl', x: 1000, face: 1 },
      { id: 'habooba', name: 'ハブーバ（花嫁のばあちゃん）', actor: 'granny_apron', x: 2050, face: -1 },
      { id: 'osman', name: '渡し守のオスマン', actor: 'old_fisher', x: 3300, face: -1 }
    ],
    places: [{ id: 'confluence', name: 'ふたつの川の出会うところ', x: 3950, verb: 'ながめる' }],
    weather: { clear: 9, wind: 1 },
    animals: [['crow', 1600], ['cow', 2650]],
    talk: {
      nafisa(S) {
        const f = S.f;
        if (S.back && f.sdn_done) return [['npc', 'normal', 'アシーダは、ふたつのなべで作って、ひとつの大皿に半分ずつもったの。'], ['npc', 'normal', '……食べてるうちに、まん中は、もう、どっちの味か、わかんなくなってた。']];
        if (S.back) return [['npc', 'normal', '……結婚式、はじまっちゃう。ばあちゃん、まだ、なべの前から動かない。']];
        if (f.sdn_done) return [['npc', 'normal', 'ほんとに？ 最後は、混ざってた？ ……ばあちゃんに、言ってくる！']];
        if (f.sdn_na) return [['npc', 'normal', 'わたし、どっちのアシーダも、好きなのに。']];
        f.sdn_na = true;
        return [['me', '', '（女の子が、ふたつの大きななべを、かわるがわる見ている）'], ['npc', 'normal', 'わたし、ナフィーサ。今夜、おばさんの結婚式なの。'], ['npc', 'normal', 'でも、ばあちゃんふたりが、お祝いのアシーダをどっちの味にするかで、けんかしてる。'], ['npc', 'normal', 'このままだと、どっちのばあちゃんも、式に来ないって。……わたし、どっちのも好きなのに。']];
      },
      habooba(S) {
        const f = S.f;
        if (S.back && f.sdn_done) return [['npc', 'normal', '向こうのばあさんのも、ひと口食べた。……塩が足りん。でもまあ、食べられる。']];
        if (S.back) return [['npc', 'normal', '……まぜるもんかね。']];
        if (f.sdn_done) return [['npc', 'normal', '……混ざったか。ずっと先で、か。……そうか。']];
        if (f.sdn_ha) return [['npc', 'normal', '白い川と青い川が混ざらんように、うちの味も、混ざらんのさ。']];
        f.sdn_ha = true;
        return [['npc', 'normal', 'わしはハブーバ。花嫁の、母方のばあさんだ。'], ['npc', 'normal', '今夜のアシーダは、うちの味で作る。向こうのばあさんの味なんか、まぜるもんかね。'], ['npc', 'normal', 'このへんじゃ、白い川と青い川は、出会っても混ざらんと言う。……うちと向こうも、同じだよ。'], ['me', '', '（川は、混ざらない？ ……舟で行けば、この目で見られる）']];
      },
      osman(S) {
        const f = S.f;
        if (S.back && f.sdn_done) return [['npc', 'normal', 'ばあさんふたりを、はじめて同じ舟に乗せた。……舟の上でも、けんかしとったがな。']];
        if (S.back) return [['npc', 'normal', '夕方の川は、どっちも、金色だ。']];
        if (f.sdn_done) return [['npc', 'normal', 'な。川だって、何十キロもかけて、ひとつになる。……急がんでいい。']];
        if (f.sdn_os) return [['npc', 'normal', '舟は、そこの岸だ。川の出会うところまで、すぐだよ。']];
        f.sdn_os = true;
        return [['npc', 'normal', '渡し守のオスマンだ。向こうのばあさんの、弟でな。'], ['npc', 'normal', '混ざらん？ ……ふたりとも、自分の目で見たことはないんだ。舟がこわいと言って、乗らん。'], ['npc', 'normal', 'わしは、姉さんとハブーバのあいだで、四十年、板ばさみだ。……旅の人、乗っていくか。']];
      },
      confluence(S) {
        const f = S.f;
        if (S.back && f.sdn_done) return [['me', '', '（夕方の川。舟の上で、ばあちゃんふたりが、川の色を指さして、何か言いあっている）']];
        if (S.back) return [['me', '', '（夕方の川。どちらの水も、金色に光っている）']];
        if (f.sdn_done) return [['me', '', '（白い川と青い川が、まだ、ならんで流れている）']];
        if (!(f.sdn_na && f.sdn_ha && f.sdn_os)) return [['me', '', '（岸の先で、ふたつの大きな川が、ぶつかっている）']];
        f.sdn_done = true;
        return [['me', '', '（オスマンの舟で、ふたつの川が出会うところへ）'], ['me', '', '（右は白っぽい茶色、左は青黒い。……ほんとうに、くっきり分かれて、ならんで流れている）'], ['me', '', '（でも、下流をずっと見ていくと、境目が少しずつゆらいで……いつのまにか、ひとつの色になっていた）'], ['insight', '', 'ふたつの川は、混ざらないまま、ならんで流れて、いつのまにか、ひとつになっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 157 月の虹（月の光でも、しぶきがあれば、虹はかかる）
  C.push({
    id: 'zambina', shape: '月の虹', name: 'ザンビナ', sub: '雷の煙の滝', time: 'dusk', screens: 5, far: 'valley', farBack: 'mystic_night', timeBack: 'night', map: [-17.9, 25.9],
    hill: '#4a6a48', ground: ['#8a9a68', '#6a7a50', '#9aaa78'], tint: 'rgba(230,240,255,.06)', bscale: 1.0,
    props: [['big_tree1', 400, 300], ['bush', 1350, 70], ['palm', 2300, 300], ['signboard', 3350, 80], ['falls_wide', 4150, 320], ['moonbow', 4190, 120, (f) => f.zm_done, 110]],
    buildings: [['rondavel', 800, 0.8], ['rondavel', 1850, 0.75]],
    npcs: [
      { id: 'mutinta', name: 'ムティンタ', actor: 'girl', x: 1000, face: 1 },
      { id: 'ambuya', name: 'ムティンタのばあちゃん', actor: 'herbgranny', x: 2050, face: -1 },
      { id: 'bandazm', name: '見張りのバンダ', actor: 'scout', x: 3150, face: -1 }
    ],
    places: [{ id: 'moonfalls', name: '夜の滝の道', x: 3900, verb: 'まつ' }],
    weather: { clear: 8, wind: 2 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      mutinta(S) {
        const f = S.f;
        if (S.back && f.zm_done) return [['npc', 'normal', 'ばあちゃんを連れて、もう一回、見に行ったの。……ばあちゃん、泣いてた。'], ['npc', 'normal', 'こんど、だれかに話すときは、言うんだ。「半分だけ信じて、確かめてみて」って。']];
        if (S.back) return [['npc', 'normal', '……満月、すぎちゃった。']];
        if (f.zm_done) return [['npc', 'normal', 'ほんとに？ 出たの？ ……ばあちゃん、起こしてくる！']];
        if (f.zm_mu) return [['npc', 'normal', '夜に虹なんて……。でも、確かめるなら、今夜しかないんだ。']];
        f.zm_mu = true;
        return [['me', '', '（女の子が、滝の音のするほうを、じっと見ている）'], ['npc', 'normal', 'わたし、ムティンタ。……ばあちゃんがね、結婚した晩、滝に月の虹がかかってたって言うの。'], ['npc', 'normal', '夜に虹なんて、出るわけないでしょ。でも、今夜は満月。水がいちばん多い季節の。……旅の人なら、どうする？'], ['me', '', '（……半分だけ信じて、確かめてみよう）']];
      },
      ambuya(S) {
        const f = S.f;
        if (S.back && f.zm_done) return [['npc', 'normal', 'じいさんと見たのと、同じ虹だった。……四十年、見まちがいじゃなかった。']];
        if (S.back) return [['npc', 'normal', '……四十年も前の話だよ。']];
        if (f.zm_done) return [['npc', 'normal', '……出たか。そうか、出たか。']];
        if (f.zm_am) return [['npc', 'normal', '見まちがいだったら、と思うと、こわくてな。']];
        f.zm_am = true;
        return [['npc', 'normal', 'ムティンタのばあちゃんだよ。……月の虹の話か。あの子は、信じんのよ。'], ['npc', 'normal', 'じいさんと、ふたりで見た。もう四十年も前だ。じいさんが死んでからは、夜の滝へは行っとらん。'], ['npc', 'normal', '……もし、あれが、わしの見まちがいだったら、と思うと、こわくてな。']];
      },
      bandazm(S) {
        const f = S.f;
        if (S.back && f.zm_done) return [['npc', 'normal', '十年目で、はじめて見た。……門にかぎをかけるのが、ちょっと、さみしくなった。']];
        if (S.back) return [['npc', 'normal', '門は、閉めた。']];
        if (f.zm_done) return [['npc', 'normal', '見たか。……門の前からでも、ちらっと見えた。']];
        if (f.zm_ba) return [['npc', 'normal', '見張りがいっしょなら、夜の道に入ってもいいことになっとる。']];
        f.zm_ba = true;
        return [['npc', 'normal', '見張りのバンダだ。夜の滝の道は、日が暮れたら閉める。きまりだ。'], ['npc', 'normal', '月の虹？ ……聞いたことはある。でも、わしは十年、毎晩、門にかぎをかけるだけだ。見たことはない。'], ['npc', 'normal', '見張りがいっしょなら、夜の道に入ってもいいことになっとる。……今夜は、わしもついていこう。']];
      },
      moonfalls(S) {
        const f = S.f;
        if (S.back && f.zm_done) return [['me', '', '（夜の滝の道。三人の足あとが、しぶきでぬれた岩の上に、まだ残っている）']];
        if (S.back) return [['me', '', '（夜の滝の道。門は、閉まっている）']];
        if (f.zm_done) return [['me', '', '（月のしぶきの中に、まだ、白い弧がうかんでいる）']];
        if (!(f.zm_mu && f.zm_am && f.zm_ba)) return [['me', '', '（滝の道の入り口。ごうごうと、しぶきが煙のようにのぼっている）']];
        f.zm_done = true;
        return [['me', '', '（日が暮れて、バンダと、滝の道で月がのぼるのを待つ）'], ['me', '', '（満月が、しぶきの向こうにのぼる。……白いしぶきの中に、うすい、うすい、白い弧がうかびあがった）'], ['me', '', '（よく見ると、ほんのかすかに、色がある。……月の虹だ）'], ['insight', '', '月の光でも、しぶきがあれば、虹はかかる。四十年前と、同じ場所に。']];
      }
    }
  });

// ---------------------------------------------------------------- 158 千年の杉（確かめられないことは、木かげで休ませてもらう）
  C.push({
    id: 'lebanona', shape: '千年の杉', name: 'レバノナ', sub: '杉の森の村', time: 'morning', screens: 5, far: 'misty_pines_dawn', farBack: 'mountains', timeBack: 'dusk', map: [34.2, 36.0],
    hill: '#3a5a48', ground: ['#7a8a68', '#5a6a50', '#8a9a78'], tint: 'rgba(230,245,235,.06)', bscale: 1.0,
    props: [['pine', 400, 280], ['stump', 1350, 50], ['pine', 2350, 300], ['stone_wall_low', 3200, 60], ['cedar_giant', 4180, 380], ['cedar_seedling', 3870, 45, (f, back) => back && f.lb_done]],
    buildings: [['med_white', 800, 0.8], ['it_tuscan', 1850, 0.75]],
    npcs: [
      { id: 'elie', name: 'エリー', actor: 'greenboy', x: 1000, face: 1 },
      { id: 'nadalb', name: '森番のナダ', actor: 'forager', x: 2050, face: -1 },
      { id: 'boutros', name: 'ブトロスじいさん', actor: 'oldman', x: 3100, face: -1 }
    ],
    places: [{ id: 'oldcedar', name: '大きな杉の下', x: 3950, verb: 'すわる' }],
    weather: { clear: 6, fog: 3, wind: 1 },
    animals: [['sheep', 1500], ['crow', 2700]],
    talk: {
      elie(S) {
        const f = S.f;
        if (S.back && f.lb_done) return [['npc', 'normal', '苗木、植えたよ。札に、名前を書いた。'], ['npc', 'normal', '千年後に、だれかが「うそだ」って言うかもね。……それで、いいや。']];
        if (S.back) return [['npc', 'normal', '……苗木、まだ持ってる。']];
        if (f.lb_done) return [['npc', 'normal', '大きい杉の下、すずしかった？ ……千年かどうかは、わかんないんだね。']];
        if (f.lb_el) return [['npc', 'normal', '千年なんて、だれが数えたのさ。']];
        f.lb_el = true;
        return [['me', '', '（男の子が、小さな苗木を、つまらなそうに持っている）'], ['npc', 'normal', 'ぼく、エリー。きょうは、学校の植樹の日なんだ。……杉って、百年たっても、まだ細いんだって。'], ['npc', 'normal', 'あそこの大きいのは、千年生きてるって言うけど……だれも、数えてないよ。'], ['npc', 'normal', 'ぼくがじいちゃんになっても、ちっちゃいままなんだ。……植えるの、やめようかな。']];
      },
      nadalb(S) {
        const f = S.f;
        if (S.back && f.lb_done) return [['npc', 'normal', '年輪を数えるのは、やめたの。……かわりに、エリーの苗木に、水をやってる。']];
        if (S.back) return [['npc', 'normal', '年輪は、まだ八百で、とまってる。']];
        if (f.lb_done) return [['npc', 'normal', 'わからないでしょう。……でも、すわると、わかる気がするのよ。']];
        if (f.lb_na) return [['npc', 'normal', '切るくらいなら、知らないままでいい。']];
        f.lb_na = true;
        return [['npc', 'normal', '森番のナダよ。……千年の杉？ 数えてみたいのは、わたしのほう。'], ['npc', 'normal', '冬の嵐で倒れた杉の年輪を、数えたの。八百まで数えたら、まん中がくさって、わからなくなった。'], ['npc', 'normal', 'あの大きいのは、切らないと数えられない。……切るくらいなら、知らないままでいい。']];
      },
      boutros(S) {
        const f = S.f;
        if (S.back && f.lb_done) return [['npc', 'normal', 'わしの植えた杉の下で、子どもらが弁当を食べとった。……七十年、待ったかいがあった。']];
        if (S.back) return [['npc', 'normal', '夕方の森は、杉のにおいが強い。']];
        if (f.lb_done) return [['npc', 'normal', '数えんでも、木は、知っとる。']];
        if (f.lb_bo) return [['npc', 'normal', '大きくなるのを見るのは、わしじゃない。……顔も知らん、だれかだ。']];
        f.lb_bo = true;
        return [['npc', 'normal', 'わしはブトロス。七十年前、子どものころに、この斜面に杉を植えた。'], ['npc', 'normal', 'ほら、あれだ。……まだ、わしの胴まわりくらいだろう。'], ['npc', 'normal', '大きくなるのを見るのは、わしじゃない。……顔も知らん、だれかだ。']];
      },
      oldcedar(S) {
        const f = S.f;
        if (S.back && f.lb_done) return [['me', '', '（夕方の大きな杉。根もとの近くに、名前の札をつけた小さな苗木が、一本ふえている）']];
        if (S.back) return [['me', '', '（夕方の大きな杉。根もとに、長い影がのびている）']];
        if (f.lb_done) return [['me', '', '（杉の根もとは、ひんやりしている）']];
        if (!(f.lb_el && f.lb_na && f.lb_bo)) return [['me', '', '（見あげるほど大きな杉が、斜面に一本、立っている）']];
        f.lb_done = true;
        return [['me', '', '（杉の幹に、手をあてる。……ふた抱えでも、まわりきらない）'], ['me', '', '（何年生きているのか、確かめる方法はない。幹の中の年輪は、だれにも見えない）'], ['me', '', '（根もとにすわると、冷たい風と、木のにおい。……数えなくても、ずっと前からここにいたのは、わかる）'], ['insight', '', '確かめられないことは、確かめずに、その木かげで休ませてもらった。']];
      }
    }
  });

// ---------------------------------------------------------------- 159 砂の上の船（つかれて休んだ影で、話されなかった海の話を聞く）
  C.push({
    id: 'aralina', shape: '砂の上の船', name: 'アラリナ', sub: '砂の上の船の町', time: 'noon', screens: 5, far: 'desert', farBack: 'steppe_night', timeBack: 'dusk', map: [43.8, 59.0],
    hill: '#9a8a68', ground: ['#c8b890', '#a89870', '#d8c8a0'], tint: 'rgba(255,245,220,.07)', bscale: 1.0,
    props: [['rusty_ship', 450, 130], ['ship_anchor', 1400, 60], ['rusty_ship', 2450, 150], ['tea_table', 3200, 60], ['rusty_ship', 4250, 210, (f, back) => !(back && f.mq_done)], ['rusty_ship_painted', 4250, 150, (f, back) => back && f.mq_done], ['tree_dead', 4700, 200]],
    buildings: [['house_small', 800, 0.75], ['adobe', 1850, 0.7]],
    npcs: [
      { id: 'daniyar', name: 'ダニヤル', actor: 'herdboy', x: 1000, face: 1 },
      { id: 'ismail', name: 'イスマイルじいさん', actor: 'in_elder', x: 2100, face: -1 },
      { id: 'gulnaramq', name: 'お茶屋のグリナラ', actor: 'scarfwoman', x: 3050, face: -1 }
    ],
    places: [{ id: 'shipshade', name: '砂の上の船の影', x: 3950, verb: 'やすむ' }],
    weather: { clear: 8, wind: 2 },
    animals: [['camel', 1600], ['crow', 2700]],
    talk: {
      daniyar(S) {
        const f = S.f;
        if (S.back && f.mq_done) return [['npc', 'normal', 'じいちゃんの話、ぜんぶ、船に描いてる。チョウザメと、波と、カモメ。'], ['npc', 'normal', '海は、帰ってこないかもしれない。……でも、ここに描いておけば、みんなが見る。']];
        if (S.back) return [['npc', 'normal', '……海、見たことないんだ。']];
        if (f.mq_done) return [['npc', 'normal', 'じいちゃん、海の話、してた！ ……チョウザメって、どのくらい大きいの？']];
        if (f.mq_da) return [['npc', 'normal', 'じいちゃん、海の話だけは、してくれない。']];
        f.mq_da = true;
        return [['me', '', '（足が重い。……ここのところ、ずっと重い）'], ['me', '', '（男の子が、さびた船の腹に、白いペンキで何か描いている）'], ['npc', 'normal', 'ぼく、ダニヤル。この船、じいちゃんが船長だったんだって。……むかし、ここは海だったの。'], ['npc', 'normal', '海はいま、百キロも向こう。ぼく、見たことない。……じいちゃんに聞くと、だまって船の中に入っちゃう。']];
      },
      ismail(S) {
        const f = S.f;
        if (S.back && f.mq_done) return [['npc', 'normal', '毎日、昼すぎに、あの子に話しとる。……話すと、海が、少し近くなる。']];
        if (S.back) return [['npc', 'normal', '夕方の砂は、波の形をしとる。']];
        if (f.mq_done) return [['npc', 'normal', '……寝とる人になら、話せると思ったんだ。あの子が聞いとったとは。']];
        if (f.mq_is) return [['npc', 'normal', '帰ってこない海の話を聞かせて、何になる。']];
        f.mq_is = true;
        return [['npc', 'normal', 'わしはイスマイル。……旅の人、ずいぶん、足を引きずっとるな。'], ['npc', 'normal', '海の話？ ……あの子には、せん。帰ってこない海の話を聞かせて、何になる。'], ['npc', 'normal', '……わしは毎日、昼すぎは、あの船の影で、じっとしとる。']];
      },
      gulnaramq(S) {
        const f = S.f;
        if (S.back && f.mq_done) return [['npc', 'normal', '船の絵を見に、お客さんが来るようになったの。……ほんの、ちょっとだけね。']];
        if (S.back) return [['npc', 'normal', '……きょうも、お客さんは、ゼロ。']];
        if (f.mq_done) return [['npc', 'normal', '顔色、もどったわね。……もう一杯、飲んでいきなさい。']];
        if (f.mq_gu) return [['npc', 'normal', 'ほら、座って。……船の影で、少し休んでいきなさい。']];
        f.mq_gu = true;
        return [['npc', 'normal', 'お茶屋のグリナラよ。……ちょっと、旅の人、顔が真っ白。ほら、水。'], ['npc', 'normal', '海がなくなってから、この町に来る人は、めったにいないの。お客さんは、一週間ぶり。'], ['npc', 'normal', 'だから、ちょっとくらい、世話を焼かせて。……船の影で、休んでいきなさい。']];
      },
      shipshade(S) {
        const f = S.f;
        if (S.back && f.mq_done) return [['me', '', '（夕方の船の腹に、白いペンキで、大きな魚と波が描かれている）']];
        if (S.back) return [['me', '', '（夕方の砂の上に、船の影が、長くのびている）']];
        if (f.mq_done) return [['me', '', '（船の影は、ひんやりしている）']];
        if (!(f.mq_da && f.mq_is && f.mq_gu)) return [['me', '', '（砂の上に、さびた船が、何そうも横たわっている）']];
        f.mq_done = true;
        return [['me', '', '（グリナラの水を持って、さびた船の影に、腰をおろす）'], ['me', '', '（目をつぶると、となりで、イスマイルじいさんの声。「このへんでは、むかし、チョウザメがとれてな」）'], ['me', '', '（眠りかけの旅人に、じいさんは海の話をつづける。……船の向こうで、ダニヤルがペンキの手をとめている）'], ['insight', '', 'つかれて休んだ船の影で、話されなかった海の話が、はじめて聞こえた。']];
      }
    }
  });

// ---------------------------------------------------------------- 160 人の波の駅（知らない手に、引っぱりあげられる）
  C.push({
    id: 'mumbaina', pace: 'pass', shape: '人の波の駅', name: 'ムンバイナ', sub: '人の波の駅', time: 'night', screens: 5, far: 'city_lights_night', farBack: 'sea_night', timeBack: 'night', map: [19.0, 72.8],
    hill: '#3a3a48', ground: ['#787068', '#585048', '#888078'], tint: 'rgba(255,220,180,.06)', bscale: 1.0,
    props: [['lantern_pole', 400, 220], ['stool', 1300, 40], ['tiffin_crate', 2250, 60], ['tea_table', 3350, 60], ['platform_canopy', 3750, 250], ['commuter_train', 4350, 170]],
    buildings: [['city_building', 750, 0.9], ['in_market', 1800, 0.8], ['glass_tower', 2800, 1.1]],
    npcs: [
      { id: 'raju', name: 'くつみがきのラジュ', actor: 'graykid', x: 1000, face: 1 },
      { id: 'ganesh', name: '弁当配りのガネーシュ', actor: 'turban', x: 2050, face: -1 },
      { id: 'meera', name: 'チャイ売りのメーラ', actor: 'sari', x: 3150, face: -1 }
    ],
    places: [{ id: 'platform', name: '夜のホーム', x: 3950, verb: 'のる' }],
    weather: { clear: 7, drizzle: 3 },
    animals: [['crow', 1500], ['dog_brown', 2600]],
    talk: {
      raju(S) {
        const f = S.f;
        if (S.back && f.mb_done) return [['npc', 'normal', 'あの夜から、毎晩、最後の電車で、だれかを引っぱりあげてる。……こんどは、ぼくが手をのばす番。']];
        if (S.back) return [['npc', 'normal', '……最後の電車、行っちゃった。']];
        if (f.mb_done) return [['npc', 'normal', '間に合った！ ……旅の人も、いっしょに引っぱってもらったね。']];
        if (f.mb_ra) return [['npc', 'normal', '急いで！ 最後の電車、もうすぐ来ちゃう。']];
        f.mb_ra = true;
        return [['me', '', '（人、人、人。……どっちへ行けばいいのか、わからない。サンダルのひもが、ぷつんと切れた）'], ['npc', 'normal', 'あ、旅の人、ひもが切れてる。貸して。ぼく、ラジュ。くつみがきだよ。'], ['npc', 'normal', '……はい、直った。お代は、いらない。'], ['npc', 'normal', 'でも、ぼく、もう行かなきゃ。最後の電車で、夜の学校に行くんだ。……今夜、乗れなかったら、また休み。']];
      },
      ganesh(S) {
        const f = S.f;
        if (S.back && f.mb_done) return [['npc', 'normal', 'やめた次の日から、駅に来て、迷子に道を教えとる。……ばあさんは、あきれとるがね。']];
        if (S.back) return [['npc', 'normal', '四十年。……長いようで、短かった。']];
        if (f.mb_done) return [['npc', 'normal', 'ばあさんの弁当、うまかったろう。']];
        if (f.mb_ga) return [['npc', 'normal', 'ひとりじゃ、多すぎる。……ほら、食べなさい。']];
        f.mb_ga = true;
        return [['npc', 'normal', 'わしはガネーシュ。弁当配りを、四十年やった。……きょうで、おしまいだ。'], ['npc', 'normal', '四十年、一つもまちがえなかった。なのに最後の日に、届け先のわからん弁当が、一つ残った。'], ['npc', 'normal', 'ふたをあけたら、うちのばあさんの字だ。「おつかれさま」。……わしあてだったよ。'], ['npc', 'normal', '旅の人、ふらふらじゃないか。半分、食べてくれ。ひとりじゃ、多すぎる。']];
      },
      meera(S) {
        const f = S.f;
        if (S.back && f.mb_done) return [['npc', 'normal', 'ラジュが、夜の学校で習ったことを、わたしに教えてくれるの。……チャイを売りながらね。']];
        if (S.back) return [['npc', 'normal', '……弟、また学校を休んだの。']];
        if (f.mb_done) return [['npc', 'normal', 'ラジュ、乗れた？ ……よかった。']];
        if (f.mb_me) return [['npc', 'normal', '最後の電車は、戸がしまらないまま走るの。……ひとりじゃ、乗れないわよ。']];
        f.mb_me = true;
        return [['npc', 'normal', 'チャイ売りのメーラよ。……旅の人、最後の電車に乗るの？'], ['npc', 'normal', 'すごい人よ。戸がしまらないまま走るの。……ひとりじゃ、乗れないわよ。'], ['npc', 'normal', 'わたしの弟も、それで夜の学校に行ってるの。ラジュっていうの。……わたしは、やめたけど。']];
      },
      platform(S) {
        const f = S.f;
        if (S.back && f.mb_done) return [['me', '', '（夜のホーム。最後の電車の入り口で、ラジュが、だれかに手をのばしている）']];
        if (S.back) return [['me', '', '（夜のホーム。最後の電車が、人をのせて出ていった）']];
        if (f.mb_done) return [['me', '', '（電車が走りだす。開いたままの戸から、夜の風が入ってくる）']];
        if (!(f.mb_ra && f.mb_ga && f.mb_me)) return [['me', '', '（夜のホーム。人の波が、つぎつぎに、電車へ吸いこまれていく）']];
        f.mb_done = true;
        return [['me', '', '（最後の電車が、すべりこんでくる。戸のない入り口に、人がぎっしりぶらさがっている）'], ['me', '', '（足がすくんだとき、中から、いくつもの手がのびてきた。……知らない手に、ぐいと引っぱりあげられる）'], ['me', '', '（となりで、ラジュも、だれかに引っぱりあげられている。「間に合った！」）'], ['insight', '', '人の波の中で、知らない手が、ぼくを電車の中へ引っぱりあげた。']];
      }
    }
  });

// ---------------------------------------------------------------- 161 高い峠の病（急いだ足より、休んだ足を通す峠）
  C.push({
    id: 'ladakia', pace: 'pass', shape: '高い峠の病', name: 'ラダキア', sub: '高い峠の村', time: 'morning', screens: 5, far: 'snow_peaks_noon', farBack: 'mountains', timeBack: 'dusk', map: [34.2, 77.6],
    hill: '#8a7a68', ground: ['#b8a890', '#988870', '#c8b8a0'], tint: 'rgba(230,240,255,.07)', bscale: 1.0,
    props: [['prayer_flags', 450, 160], ['rock2', 1400, 90], ['chorten', 2450, 130], ['prayer_flags', 3300, 160], ['apricot_tray', 3830, 40, null, 175], ['rock', 4500, 70]],
    buildings: [['ladakh_house', 800, 0.55], ['white_plinth_house', 1850, 0.6], ['ladakh_house', 3800, 0.6]],
    npcs: [
      { id: 'tashild', name: 'タシ', actor: 'backpacker', x: 1000, face: 1 },
      { id: 'dolma', name: 'ドルマ（タシの妹）', actor: 'farmgirl', x: 2100, face: -1 },
      { id: 'amala', name: 'アマ（薬草のばあちゃん）', actor: 'granny_andes', x: 3100, face: -1 }
    ],
    places: [{ id: 'rooftop', name: 'ドルマの家の屋上', x: 3950, verb: 'ねる' }],
    weather: { clear: 8, wind: 2 },
    animals: [['yak', 1600], ['crow', 2700]],
    talk: {
      tashild(S) {
        const f = S.f;
        if (S.back && f.ld_done) return [['npc', 'normal', '祭りに、町から帰ってきた。……峠では、二回、休んだよ。だれにも、ばかにされなかった。']];
        if (S.back) return [['npc', 'normal', '……峠のむこうの仕事、まにあわなかった。']];
        if (f.ld_done) return [['npc', 'normal', '旅の人と、同じにする。二日、ここで慣らしてから、のぼるよ。']];
        if (f.ld_ta) return [['npc', 'normal', 'おれは若いから、平気だって。']];
        f.ld_ta = true;
        return [['me', '', '（頭が、がんがんする。……少し歩くだけで、息が切れる）'], ['npc', 'normal', 'タシだ。……旅の人、だいじょうぶか？ 顔が青いぞ。'], ['npc', 'normal', 'おれは、きょう、峠をこえて町に行く。仕事が決まったんだ。……一日でこえれば、あしたの朝にはつく。'], ['npc', 'normal', 'ばあちゃんは「急ぐな」って言うけど、おれは若いから、平気だって。']];
      },
      dolma(S) {
        const f = S.f;
        if (S.back && f.ld_done) return [['npc', 'normal', '兄ちゃん、祭りのあいだ、ずっと、旅の人の話をしてた。「あの人、三日も寝てたんだぞ」って。……自分も、二日寝たくせに。']];
        if (S.back) return [['npc', 'normal', '……兄ちゃん、祭りに帰ってこなかった。']];
        if (f.ld_done) return [['npc', 'normal', '起きた！ ……兄ちゃん、荷物、ほどいてたよ。']];
        if (f.ld_do) return [['npc', 'normal', 'バター茶、もう一杯。……ゆっくり飲んで。']];
        f.ld_do = true;
        return [['npc', 'normal', 'ドルマよ。……旅の人、くちびるが紫。ほら、バター茶。ゆっくり飲んで。'], ['npc', 'normal', '兄ちゃん、きょう行っちゃうの。来月の祭りには、帰ってこないって。'], ['npc', 'normal', '峠で、兄ちゃんも、こうなったら……。わたし、それが、こわいの。']];
      },
      amala(S) {
        const f = S.f;
        if (S.back && f.ld_done) return [['npc', 'normal', 'タシは、町でも、休むのが上手だそうだ。……旅の人のおかげだね。']];
        if (S.back) return [['npc', 'normal', '……峠は、逃げないのにねえ。']];
        if (f.ld_done) return [['npc', 'normal', '顔に、色がもどった。……峠は、逃げないよ。']];
        if (f.ld_am) return [['npc', 'normal', '二日、寝ていきなさい。……峠は、逃げない。']];
        f.ld_am = true;
        return [['npc', 'normal', '薬草のアマだよ。……ああ、高い山の病だね。旅の人、急いでのぼってきただろう。'], ['npc', 'normal', '薬より、休むのがいちばん。二日、ドルマの家の屋上で、寝ていきなさい。峠は、逃げない。'], ['npc', 'normal', '……タシにも、同じことを言った。聞きやしない。若い者は、自分だけは平気だと思っとる。']];
      },
      rooftop(S) {
        const f = S.f;
        if (S.back && f.ld_done) return [['me', '', '（夕方の屋上。毛布が二枚、たたんで重ねてある）']];
        if (S.back) return [['me', '', '（夕方の屋上。祈りの旗が、風にはためいている）']];
        if (f.ld_done) return [['me', '', '（屋上の風が、すずしい。頭は、もう痛くない）']];
        if (!(f.ld_ta && f.ld_do && f.ld_am)) return [['me', '', '（平たい屋根の上に、干した杏と、毛布が広げてある）']];
        f.ld_done = true;
        return [['me', '', '（ドルマの家の屋上で、毛布にくるまって、横になる）'], ['me', '', '（一日目は、星を見ているうちに眠った。二日目は、ドルマが運ぶバター茶を、少しずつ飲んだ）'], ['me', '', '（三日目の朝、頭がかるい。……となりで、タシも、毛布にくるまって寝ていた）'], ['insight', '', '高い峠は、急いだ足より、休んだ足のほうを、通してくれる。']];
      }
    }
  });

// ---------------------------------------------------------------- 162 嵐の夜の店（しめない店のあかりの下に、帰れない人が集まる）
  C.push({
    id: 'hongkona', pace: 'dense', shape: '嵐の夜の店', name: 'ホンコナ', sub: '雨の坂の町', time: 'night', screens: 5, far: 'city_lights_night', farBack: 'harbor_morning', timeBack: 'morning', map: [22.3, 114.2],
    hill: '#3a3a48', ground: ['#686870', '#484850', '#787880'], tint: 'rgba(200,220,255,.07)', bscale: 1.0,
    weatherBack: { clear: 9, wind: 1 },
    props: [['lantern_pole', 400, 220], ['signboard', 1350, 90], ['stool', 2300, 40], ['lantern_pole', 3300, 220], ['tea_table', 3700, 60, null, 1], ['neon_on', 3975, 200, (f, back) => !back, 170], ['neon_off', 3975, 200, (f, back) => back && !f.hk_done, 170], ['lantern_pole', 4600, 220]],
    buildings: [['cn_tower', 750, 0.85], ['hk_tenement', 1800, 0.7], ['hk_tenement', 3850, 0.75]],
    npcs: [
      { id: 'kayan', name: '配達のカーヤン', actor: 'courier', x: 1000, face: 1 },
      { id: 'mrsleung', name: '店の梁さん', actor: 'qipao', x: 2100, face: -1 },
      { id: 'neonwai', name: 'ネオン職人の偉さん', actor: 'cn_elder', x: 3100, face: -1 }
    ],
    places: [{ id: 'teahouse', name: 'あかりの店', x: 3950, verb: 'まつ' }],
    weather: { typhoon: 6, squall: 4 },
    animals: [['cat_black', 1500], ['crow', 2700]],
    talk: {
      kayan(S) {
        const f = S.f;
        if (S.back && f.hk_done) return [['npc', 'normal', 'おばあさんに、薬、届いたよ。一晩おくれたけど、店で知りあった人と、ふたりで坂をのぼったの。']];
        if (S.back) return [['npc', 'normal', '……薬、まだ、届けられてない。']];
        if (f.hk_done) return [['npc', 'normal', '朝だ！ 坂の上に住む人が、いっしょに行ってくれるって。']];
        if (f.hk_ka) return [['npc', 'normal', 'この雨じゃ、坂は、川みたいよ。']];
        f.hk_ka = true;
        return [['me', '', '（ずぶぬれだ。宿は、どこもいっぱい。……もう、一歩も歩きたくない）'], ['npc', 'normal', '配達のカーヤン。台風で、バスも地下鉄も、とまっちゃった。'], ['npc', 'normal', '最後の配達が、坂の上のおばあさんの薬なの。……でも、この雨じゃ、坂は、川みたいよ。']];
      },
      mrsleung(S) {
        const f = S.f;
        if (S.back && f.hk_done) return [['npc', 'normal', '店は、やっぱり、しめるの。……でも、あの晩のお客さんたちが、来週、最後のお茶を飲みに来るって。']];
        if (S.back) return [['npc', 'normal', '台風は、すぎたわね。……店も、もうすぐ、おしまい。']];
        if (f.hk_done) return [['npc', 'normal', 'よく眠れた？ ……ここのいすは、かたいでしょう。']];
        if (f.hk_le) return [['npc', 'normal', '帰れない人が、ここに来るのよ。……しめられないわ。']];
        f.hk_le = true;
        return [['npc', 'normal', '梁よ。この店、来週で、しめるの。家賃が、三倍になってね。'], ['npc', 'normal', '息子は、台風の日くらい、早くしめて帰ってこいって。……でも、帰れない人が、ここに来るのよ。'], ['npc', 'normal', '旅の人も、ずぶぬれじゃない。……入りなさい。']];
      },
      neonwai(S) {
        const f = S.f;
        if (S.back && f.hk_done) return [['npc', 'normal', '看板は、はずした。……あの晩、一晩じゅう、ともっとったのを、たくさんの人が見とった。それで、いい。']];
        if (S.back) return [['npc', 'normal', '看板は、きょう、はずす。']];
        if (f.hk_done) return [['npc', 'normal', '一晩、もったな。……四十年分の、最後の一晩だ。']];
        if (f.hk_ne) return [['npc', 'normal', '風で、ガラスの管が、割れんといいが。']];
        f.hk_ne = true;
        return [['npc', 'normal', 'ネオン職人の偉だ。梁さんの店の看板は、四十年前に、わしが曲げた。'], ['npc', 'normal', '店がしまったら、あしたには、取りはずす。……最後の晩くらい、ともしておきたくてな。'], ['npc', 'normal', '風で、ガラスの管が、割れんといいが。……見はっとるんだ。']];
      },
      teahouse(S) {
        const f = S.f;
        if (S.back && f.hk_done) return [['me', '', '（朝の店。看板のはずされた壁に、四角い跡だけが、白く残っている）'], ['me', '', '（……キャセイの都の、赤い灯りの列を思い出す。あの灯りは、まだ、ともっているだろうか）']];
        if (S.back) return [['me', '', '（朝の店。シャッターが、半分だけあいている）'], ['me', '', '（……キャセイの都の、赤い灯りの列を思い出す。あの灯りは、まだ、ともっているだろうか）']];
        if (f.hk_done) return [['me', '', '（ネオンの赤いあかりが、ぬれた道にうつっている）']];
        if (!(f.hk_ka && f.hk_le && f.hk_ne)) return [['me', '', '（雨の中に、店のネオンだけが、赤くともっている）']];
        f.hk_done = true;
        return [['me', '', '（雨と風の音。シャッターを半分おろした店に、帰れない人が、ひとり、またひとり入ってくる）'], ['me', '', '（梁さんが、熱いミルクティーを、だれにでも出す。……ぼくの前にも、一杯。いすで、いつのまにか眠った）'], ['me', '', '（明けがた、雨がやむ。ネオンは、一晩じゅう消えなかった。カーヤンは、店で知りあった人と、坂をのぼっていく）'], ['insight', '', '嵐の夜、しめない店のあかりの下に、帰れない人が集まっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 163 屋根の上の帰り道（迷路の町も、上から見ればつながっている）
  C.push({
    id: 'delhina', shape: '屋根の上の帰り道', name: 'デリナ', sub: '屋根の鳩の町', time: 'dusk', screens: 5, far: 'kasbah_noon', farBack: 'city_lights_night', timeBack: 'night', map: [28.65, 77.23],
    hill: '#8a6a58', ground: ['#b89880', '#987860', '#c8a890'], tint: 'rgba(255,220,190,.07)', bscale: 1.0,
    props: [['textile_stall', 450, 130], ['stool', 1350, 40], ['lantern_pole', 2350, 220], ['signboard', 3250, 90], ['pigeon_coop', 3880, 115, null, 196], ['ladder_tall', 3955, 240, null, 1], ['pigeon_flock', 3950, 80, (f) => f.dl_done, 270], ['lantern_pole', 4500, 220]],
    buildings: [['in_haveli', 800, 0.8], ['in_market', 1850, 0.8], ['in_blue', 2850, 0.8], ['in_haveli', 3850, 0.85]],
    npcs: [
      { id: 'zoya', name: 'ゾーヤ', actor: 'flagkid', x: 1000, face: 1 },
      { id: 'hakim', name: 'スパイス屋のハキム', actor: 'grocer', x: 2100, face: -1 },
      { id: 'faiz', name: 'ファイズ（ゾーヤの兄）', actor: 'boy_student', x: 3200, face: -1 }
    ],
    places: [{ id: 'rooftopdl', name: '鳩の屋根', x: 3950, verb: 'のぼる' }],
    weather: { clear: 8, wind: 2 },
    animals: [['crow', 1500], ['cat_orange', 2600], ['cow', 3500]],
    talk: {
      zoya(S) {
        const f = S.f;
        if (S.back && f.dl_done) return [['npc', 'normal', 'わたしも、屋根にのぼったの！ ……お兄ちゃんが、はしごを押さえててくれた。'], ['npc', 'normal', '上から見たら、うちの路地、ぜんぜん、こわくなかった。']];
        if (S.back) return [['npc', 'normal', '……スルタン、まだ、帰ってこない。']];
        if (f.dl_done) return [['npc', 'normal', 'スルタン、帰ってきたの？ ……お兄ちゃん、屋根の上で、泣いてる。']];
        if (f.dl_zo) return [['npc', 'normal', '旅の人、この道、三回とおったよ。']];
        f.dl_zo = true;
        return [['me', '', '（同じ角を、また曲がった。……どっちから来たのか、もう、わからない）'], ['npc', 'normal', 'わたし、ゾーヤ。……旅の人、迷子？ この道、三回とおったよ。'], ['npc', 'normal', 'お兄ちゃんは、屋根の上で、鳩を飛ばしてる。わたしは、高いの、こわいから、のぼったことない。'], ['npc', 'normal', 'いちばん速い鳩のスルタンが、きのうから帰ってこないの。お兄ちゃん、ごはんも食べないで、屋根にいる。']];
      },
      hakim(S) {
        const f = S.f;
        if (S.back && f.dl_done) return [['npc', 'normal', '孫ふたりに両方から手を引かれて、四十年ぶりに屋根にのぼった。……ひざより、心がのぼりたがっとった。']];
        if (S.back) return [['npc', 'normal', '……路地は、夜になると、もっと迷う。']];
        if (f.dl_done) return [['npc', 'normal', '屋根から見たか。……わしが若いころと、同じ景色だったろう。']];
        if (f.dl_ha) return [['npc', 'normal', '三つ目の角を右……いや、左だったか。']];
        f.dl_ha = true;
        return [['npc', 'normal', 'スパイス屋のハキムだ。道か。……三つ目の角を右。いや、左だったか。'], ['npc', 'normal', '六十年ここで店をしとるが、路地のぜんぶは知らん。知っとるのは、屋根の上の、孫だけだ。'], ['npc', 'normal', 'わしも若いころは、屋根で鳩を飛ばしとった。……もう、ひざが、はしごをのぼらん。']];
      },
      faiz(S) {
        const f = S.f;
        if (S.back && f.dl_done) return [['npc', 'normal', 'スルタンは、旅の人が来た日に、帰ってきた。……きっと、迷子どうし、気が合ったんだ。']];
        if (S.back) return [['npc', 'normal', '……日が、沈んじゃった。暗いと、鳩は屋根を見つけられない。']];
        if (f.dl_done) return [['npc', 'normal', 'スルタン！ ……旅の人、見たろ。まっすぐ、おりてきた。']];
        if (f.dl_fa) return [['npc', 'normal', 'のぼってきなよ。……日が沈む前に。']];
        f.dl_fa = true;
        return [['npc', 'normal', 'おーい、旅の人！ ファイズだ。……上から見てたよ。同じところ、ぐるぐるしてたろ。'], ['npc', 'normal', 'のぼってきなよ。はしご、押さえててやる。上から見れば、道なんて、すぐわかる。'], ['npc', 'normal', 'スルタンが、帰ってこない。……暗くなったら、鳩は屋根を見つけられない。日が沈むまでが、勝負だ。'], ['npc', 'normal', 'だから、群れを飛ばしてる。仲間がまわってるのが見えたら、帰ってこられるかもしれない。']];
      },
      rooftopdl(S) {
        const f = S.f;
        if (S.back && f.dl_done) return [['me', '', '（夜の屋根。はしごのいちばん上に、小さなサンダルと、古いサンダルが、ならんでぬいである）']];
        if (S.back) return [['me', '', '（夜の屋根。鳩小屋の戸が、ひとつだけ、あいたままになっている）']];
        if (f.dl_done) return [['me', '', '（屋根の上を、鳩の群れが、ぐるりとまわっている）']];
        if (!(f.dl_zo && f.dl_ha && f.dl_fa)) return [['me', '', '（高い家の壁に、細いはしごが、屋根まで立てかけてある）']];
        f.dl_done = true;
        return [['me', '', '（ファイズに手を引かれて、はしごをのぼる。……屋根の上に出た）'], ['me', '', '（夕方の空。屋根、屋根、屋根。下では迷路だった路地が、上から見ると、ちゃんと大通りまでつながっている）'], ['me', '', '（日が沈む少し前。まわる群れをめがけて、遠くの空から、一羽の鳩が、まっすぐおりてきた）'], ['insight', '', '迷路の町も、屋根の上から見れば、帰り道は、ちゃんとつながっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 164 歩かない一日（こぐ舟の上でも、旅は両岸を流れていく）
  C.push({
    id: 'keralana', pace: 'pass', shape: '歩かない一日', name: 'ケララナ', sub: '水路の村', time: 'morning', screens: 5, far: 'mangrove_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [9.5, 76.3],
    hill: '#3a6a48', ground: ['#7a9a68', '#5a7a50', '#8aaa78'], tint: 'rgba(220,255,230,.06)', bscale: 1.0,
    props: [['palm', 400, 320], ['reeds', 1350, 80], ['palm', 2300, 330], ['pier', 3500, 70], ['duck_line', 3250, 30], ['vallam', 3920, 95], ['palm', 4550, 320]],
    buildings: [['sea_stilt', 800, 0.75], ['thatched_farm', 1850, 0.75]],
    npcs: [
      { id: 'anil', name: 'アニル', actor: 'fisherboy', x: 1000, face: 1 },
      { id: 'lakshmi', name: '舟こぎのラクシュミ', actor: 'market_woman', x: 2100, face: -1 },
      { id: 'varghese', name: 'アヒル飼いのヴァルギース', actor: 'island_fisher', x: 3150, face: -1 }
    ],
    places: [{ id: 'canalkl', name: 'こぐ舟の水路', x: 3950, verb: 'のる' }],
    weather: { clear: 6, drizzle: 3, wind: 1 },
    animals: [['duck', 3300], ['duck', 3400], ['hen', 1500]],
    talk: {
      anil(S) {
        const f = S.f;
        if (S.back && f.kl_done) return [['npc', 'normal', 'エンジンの舟は、速いよ。……でも、ときどき、母さんの舟で学校に行く。帰りに、カワセミを数えるんだ。']];
        if (S.back) return [['npc', 'normal', '……エンジンの舟、来週からだって。']];
        if (f.kl_done) return [['npc', 'normal', 'カワセミ、三羽もいた。……毎日、あそこ、とおってたのに。']];
        if (f.kl_an) return [['npc', 'normal', 'こぐ舟で学校に行くのは、ぼくだけ。……はずかしいよ。']];
        f.kl_an = true;
        return [['me', '', '（足の裏の豆が、つぶれた。……でも、歩かなければ、旅じゃない気がする）'], ['npc', 'normal', 'アニル。……母さんの舟、おそいんだ。学校まで、一時間もかかる。'], ['npc', 'normal', 'エンジンの舟なら、十五分。みんな、もう、そっちに乗ってる。……こぐ舟で行くのは、ぼくだけ。はずかしいよ。']];
      },
      lakshmi(S) {
        const f = S.f;
        if (S.back && f.kl_done) return [['npc', 'normal', '村の人たちが、朝の一便だけ、こぐ舟を残してくれたの。……お年寄りと、急がない人のためにね。']];
        if (S.back) return [['npc', 'normal', '……こぐ舟も、あと少しね。']];
        if (f.kl_done) return [['npc', 'normal', 'どう？ 足を、休められた？']];
        if (f.kl_la) return [['npc', 'normal', '乗っていきなさい。……東の船着き場まで、送るわ。']];
        f.kl_la = true;
        return [['npc', 'normal', '舟こぎのラクシュミよ。……旅の人、ひどい歩き方。足の裏ね。'], ['npc', 'normal', '来週から、この村の舟は、ぜんぶエンジンになるの。こぐ舟は、わたしのが最後。'], ['npc', 'normal', 'お代は、いらないわ。……こぐ舟の、最後のお客さんになって。']];
      },
      varghese(S) {
        const f = S.f;
        if (S.back && f.kl_done) return [['npc', 'normal', '朝の一便のあとを、アヒルたちが、ついて泳いどる。……わしの仕事も、もう少し続けられそうだ。']];
        if (S.back) return [['npc', 'normal', 'アヒルを、どこへ移すか、考えとる。']];
        if (f.kl_done) return [['npc', 'normal', 'な、アヒルが、ついてきたろう。']];
        if (f.kl_va) return [['npc', 'normal', 'エンジンの音で、アヒルは、ばらばらに逃げる。']];
        f.kl_va = true;
        return [['npc', 'normal', 'アヒル飼いのヴァルギースだ。……このアヒルたちはな、こぐ舟のあとなら、列になってついてくる。'], ['npc', 'normal', 'エンジンの音がすると、ばらばらに逃げる。……来週から、わしの仕事も、おしまいかもしれん。']];
      },
      canalkl(S) {
        const f = S.f;
        if (S.back && f.kl_done) return [['me', '', '（夕方の水路。こぐ舟が一そう、船着き場に、ていねいにつないである）']];
        if (S.back) return [['me', '', '（夕方の水路。エンジンの舟が、波をたてて、とおりすぎる）']];
        if (f.kl_done) return [['me', '', '（足の裏が、少し、楽になっている）']];
        if (!(f.kl_an && f.kl_la && f.kl_va)) return [['me', '', '（ヤシの木のあいだを、茶色い水路が、ゆっくり流れている）']];
        f.kl_done = true;
        return [['me', '', '（ラクシュミの舟に、アニルとならんですわる。舟が、すうっと岸をはなれる）'], ['me', '', '（岸で洗濯をする人、ヤシの上のカラス、水にとびこむカワセミ。……うしろを、アヒルの列がついてくる）'], ['me', '', '（アニルが、はじめて身をのりだした。「あれ、カワセミだ」。……ぼくは、一歩も歩いていない）'], ['insight', '', '歩かない一日にも、旅は、両岸を流れていった。']];
      }
    }
  });

// ---------------------------------------------------------------- 165 知らない家の夕ごはん（ふるさとの夕ごはんを、はじめて思い出す）
  C.push({
    id: 'tashkenta', pace: 'pass', shape: '知らない家の夕ごはん', name: 'タシケンタ', sub: '丸屋根の地下鉄の町', time: 'dusk', screens: 5, far: 'kasbah_noon', farBack: 'city_lights_night', timeBack: 'night', map: [41.3, 69.3],
    hill: '#8a7a68', ground: ['#b8a890', '#988870', '#c8b8a0'], tint: 'rgba(255,225,190,.07)', bscale: 1.0,
    props: [['tree_green', 450, 260], ['stool', 1350, 40], ['lantern_pole', 2350, 220], ['tree_old_roots', 3700, 280], ['tapchan', 3960, 100, null, 1], ['kazan_stove', 4200, 100], ['tree_green', 4600, 250]],
    buildings: [['city_building', 750, 0.9], ['caravan_gate', 1850, 0.75], ['uz_dome', 2850, 0.65]],
    npcs: [
      { id: 'malika', name: 'マリカ', actor: 'braidgirl', x: 1000, face: 1 },
      { id: 'oydin', name: 'オイディンばあちゃん', actor: 'ru_granny', x: 2100, face: -1 },
      { id: 'rustam', name: '地下鉄の駅員ルスタム', actor: 'stationmaster', x: 3150, face: -1 }
    ],
    places: [{ id: 'dastarkhan', name: '中庭の夕ごはんの卓', x: 3950, verb: 'すわる' }],
    weather: { clear: 8, wind: 2 },
    animals: [['cat_calico', 1500], ['crow', 2600]],
    talk: {
      malika(S) {
        const f = S.f;
        if (S.back && f.ts_done) return [['npc', 'normal', '金曜日に、親せきが、また来るようになったの。きのうは、十二人！']];
        if (S.back) return [['npc', 'normal', '……金曜日、また、ふたりだけだった。']];
        if (f.ts_done) return [['npc', 'normal', '父さん、来た！ ……プロフ、三杯も食べてた。']];
        if (f.ts_ma) return [['npc', 'normal', 'ばあちゃん、今夜も、二十人分作ってる。']];
        f.ts_ma = true;
        return [['me', '', '（日が暮れる。窓のあかりが、ひとつ、またひとつ、ともっていく。……どの家にも、夕ごはんがある）'], ['npc', 'normal', 'わたし、マリカ。……旅の人、ひとり？'], ['npc', 'normal', 'ばあちゃんは、金曜日になると、大きな鍋でプロフを作るの。むかしは、親せきが二十人も来たんだって。'], ['npc', 'normal', 'でも、父さんとばあちゃんがけんかしてから、だれも来なくなった。……わたしだけ、こっそり来てる。']];
      },
      oydin(S) {
        const f = S.f;
        if (S.back && f.ts_done) return [['npc', 'normal', '冬のあいだだけ、息子の塔の家に行くことにしたよ。……春には、この中庭に帰るけどね。']];
        if (S.back) return [['npc', 'normal', '鍋は、きょうも、二十人分だよ。']];
        if (f.ts_done) return [['npc', 'normal', '旅の人のおかげだよ。……ほら、もう一杯。']];
        if (f.ts_oy) return [['npc', 'normal', '入りなさい。旅の人は、神さまのお客だよ。']];
        f.ts_oy = true;
        return [['npc', 'normal', 'オイディンだよ。……旅の人、さみしそうな顔だね。おなか、すいてるだろう。'], ['npc', 'normal', 'うちは、金曜日の鍋を、一度も休んだことがない。来る人がいなくてもね。'], ['npc', 'normal', '息子は、この古い家を出て、塔の家に来いって言う。……わしは、この中庭から、動かないよ。'], ['npc', 'normal', '入りなさい。旅の人は、神さまのお客だよ。']];
      },
      rustam(S) {
        const f = S.f;
        if (S.back && f.ts_done) return [['npc', 'normal', '駅で、さみしそうな旅人を見たら、母さんの家を教えてる。……金曜日なら、だれでも食べられるって。']];
        if (S.back) return [['npc', 'normal', '……匂いがする。']];
        if (f.ts_done) return [['npc', 'normal', '……匂いに、負けた。']];
        if (f.ts_ru) return [['npc', 'normal', '金曜日のプロフの匂いは、駅にいても、わかるんだ。']];
        f.ts_ru = true;
        return [['npc', 'normal', '地下鉄の駅員の、ルスタムだ。……あの中庭の家か。おれの母さんの家だ。'], ['npc', 'normal', '古い家は、冬が寒い。だから、新しい塔の家に来いと言った。それだけなのに、けんかになった。'], ['npc', 'normal', '……金曜日のプロフの匂いは、駅にいても、わかるんだ。']];
      },
      dastarkhan(S) {
        const f = S.f;
        if (S.back && f.ts_done) return [['me', '', '（夜の中庭。卓の上に、皿が、たくさん重ねてある）']];
        if (S.back) return [['me', '', '（夜の中庭。大きな鍋に、ふたがしてある）']];
        if (f.ts_done) return [['me', '', '（おなかが、いっぱいだ）']];
        if (!(f.ts_ma && f.ts_oy && f.ts_ru)) return [['me', '', '（中庭の木の下に、大きな卓と、大きな鍋）']];
        f.ts_done = true;
        return [['me', '', '（中庭の木の下の卓に、オイディンばあちゃんが、山もりのプロフを置く）'], ['me', '', '（「旅の人の家では、夕ごはんに、何を食べるの？」……ふるさとの、花野の村の夕ごはんを思い出して、話す）'], ['me', '', '（話しているうちに、門がきしんだ。……ルスタムが、だまって入ってきて、卓のはしにすわった）'], ['insight', '', '知らない家の夕ごはんで、ふるさとの夕ごはんを、はじめて思い出した。']];
      }
    }
  });

// ---------------------------------------------------------------- 166 おそい者どうし（ならんで歩くと、遠い森が近い）
  C.push({
    id: 'almatina', pace: 'dense', shape: 'おそい者どうし', name: 'アルマティナ', sub: 'りんごの森の町', time: 'morning', screens: 5, far: 'autumn_morning', farBack: 'snow_peaks_noon', timeBack: 'dusk', map: [43.2, 76.9],
    hill: '#6a7a48', ground: ['#a8a070', '#888050', '#b8b080'], tint: 'rgba(255,240,210,.06)', bscale: 1.0,
    props: [['tree_autumn', 450, 260], ['berry_basket', 1350, 50], ['tree_autumn', 2350, 270], ['stump', 3300, 50], ['wild_apple_tree', 4200, 340], ['apple_sack', 3800, 45, (f) => f.aml_done]],
    buildings: [['house_small', 800, 0.8], ['stable', 1850, 0.75]],
    npcs: [
      { id: 'dana', name: 'ダナ', actor: 'schoolgirl', x: 1000, face: 1 },
      { id: 'arman', name: 'りんご畑のアルマン', actor: 'ranchhand', x: 2100, face: -1 },
      { id: 'zhanar', name: 'ジャナルばあちゃん', actor: 'herbgranny', x: 3150, face: -1 }
    ],
    places: [{ id: 'wildapple', name: '森のいちばん古い木', x: 3950, verb: 'あるく' }],
    weather: { clear: 8, wind: 2 },
    animals: [['horse_bay', 1600], ['crow', 2700]],
    talk: {
      dana(S) {
        const f = S.f;
        if (S.back && f.aml_done) return [['npc', 'normal', 'お父さんが、森の木の種を、畑のはしに植えたの。ばあちゃんと、わたしと、三人で。']];
        if (S.back) return [['npc', 'normal', '……ばあちゃん、ことしは、森に行かなかった。']];
        if (f.aml_done) return [['npc', 'normal', 'ばあちゃん、帰ってきた！ ふくろ、りんごでいっぱい。']];
        if (f.aml_da) return [['npc', 'normal', '森のりんご、すっぱいけど、おいしいよ。']];
        f.aml_da = true;
        return [['me', '', '（ずっと、ひとりで歩いてきた。……きょうは、それが、少しだけ重い）'], ['npc', 'normal', 'ダナよ。旅の人、このすっぱいりんご、食べる？ 山の森の、野生の木の実なの。'], ['npc', 'normal', 'ばあちゃんは毎年、秋になると、森のいちばん古い木まで歩くの。……でも、ことしは、ひざが痛いって。'], ['npc', 'normal', 'お父さんの畑のりんごは、病気で、葉っぱが黒くなっちゃった。']];
      },
      arman(S) {
        const f = S.f;
        if (S.back && f.aml_done) return [['npc', 'normal', '森の木の枝を、畑の木につぐことにした。……迷信じゃ、なかったな。']];
        if (S.back) return [['npc', 'normal', '畑の木を、半分、切った。']];
        if (f.aml_done) return [['npc', 'normal', '……森の木の葉は、ほんとうに、青かったのか。']];
        if (f.aml_ar) return [['npc', 'normal', '森の木は病気にならん、なんて、迷信だよ。']];
        f.aml_ar = true;
        return [['npc', 'normal', 'りんご畑のアルマンだ。……森のりんご？ 小さくて、すっぱい。売りものにならん。'], ['npc', 'normal', '畑の木が、病気でな。薬をまいても、止まらん。……ことしは、だめかもしれん。'], ['npc', 'normal', 'ばあちゃんは、森の古い木は病気にならんと言う。……そんなの、迷信だよ。']];
      },
      zhanar(S) {
        const f = S.f;
        if (S.back && f.aml_done) return [['npc', 'normal', 'こんどは、ダナと歩いたよ。……あの子の足は、速すぎてね。']];
        if (S.back) return [['npc', 'normal', '……あの木は、まだ、立っているかね。']];
        if (f.aml_done) return [['npc', 'normal', 'ひとりじゃ、行けなかったよ。……ありがとうね。']];
        if (f.aml_zh) return [['npc', 'normal', '旅の人も、ずいぶん、ゆっくり歩くね。……いっしょに行こうか。']];
        f.aml_zh = true;
        return [['npc', 'normal', 'ジャナルだよ。むかしは、木の学者だった。……森のいちばん古い木までは、半日かかる。'], ['npc', 'normal', 'ひとりで行くのは、もう、こわくてね。足がおそいから、だれかといっしょだと、迷惑をかける。'], ['npc', 'normal', '……旅の人も、ずいぶん、ゆっくり歩くね。いっしょに行こうか。おそい者どうし。']];
      },
      wildapple(S) {
        const f = S.f;
        if (S.back && f.aml_done) return [['me', '', '（夕方の森の道。小さな足あとと、杖のあとが、ならんで続いている）'], ['me', '', '（森の先は、草原の風。……カザフナでは、鷹を手放した。ここでは、ならんで、いっしょに歩く）']];
        if (S.back) return [['me', '', '（夕方の森の道。落ちたりんごの、あまずっぱい匂い）'], ['me', '', '（森の先は、草原の風。……カザフナでは、鷹を手放した。ここでは、ならんで、いっしょに歩く）']];
        if (f.aml_done) return [['me', '', '（ふくろの中で、小さなりんごが、ころころ鳴る）']];
        if (!(f.aml_da && f.aml_ar && f.aml_zh)) return [['me', '', '（山の斜面に、野生のりんごの森が広がっている）']];
        f.aml_done = true;
        return [['me', '', '（ジャナルと、ならんで、ゆっくり森の道をのぼる。……休むたびに、ジャナルが木の名前を教えてくれる）'], ['me', '', '（森のいちばん古いりんごの木。葉は、どれも青い。黒い病気の葉は、一枚もない）'], ['me', '', '（ジャナルが、落ちた実を、ふくろに集める。「この種を、アルマンに持って帰ろう。病気に強い木の種だよ」）'], ['insight', '', 'おそい者どうし、ならんで歩くと、遠い森が、近かった。']];
      }
    }
  });

// ---------------------------------------------------------------- 167 どこへも行かない輪の道（足が、また歩きたがる）
  C.push({
    id: 'kathmana', pace: 'dense', shape: 'どこへも行かない輪の道', name: 'カトマンズナ', sub: '仏の目の町', time: 'morning', screens: 5, far: 'mountains', farBack: 'city_lights_night', timeBack: 'dusk', map: [27.7, 85.3],
    hill: '#7a6a58', ground: ['#a89880', '#887860', '#b8a890'], tint: 'rgba(255,235,210,.06)', bscale: 1.0,
    props: [['prayer_flags', 450, 160], ['stool', 1350, 40], ['prayer_flags', 2350, 160], ['lantern_pole', 3300, 200], ['prayer_wheels', 3650, 60], ['boudha_stupa', 4180, 300]],
    buildings: [['white_plinth_house', 800, 0.6], ['cn_house', 1850, 0.75], ['ladakh_house', 2850, 0.55]],
    npcs: [
      { id: 'tenzin', name: 'テンジン', actor: 'boy_cap', x: 1000, face: 1 },
      { id: 'dolkar', name: 'ドルカルばあちゃん', actor: 'granny_broom', x: 2100, face: -1 },
      { id: 'pemba', name: 'もと荷運びのペンバ', actor: 'hunter', x: 3150, face: -1 }
    ],
    places: [{ id: 'kora', name: '塔のまわりの道', x: 3950, verb: 'まわる' }],
    weather: { clear: 7, fog: 2, wind: 1 },
    animals: [['dog_brown', 1500], ['crow', 2600], ['cow', 3500]],
    talk: {
      tenzin(S) {
        const f = S.f;
        if (S.back && f.ktm_done) return [['npc', 'normal', 'ばあちゃんのひざがなおるまで、毎朝、ぼくがまわったよ。……サッカーは、そのあと。']];
        if (S.back) return [['npc', 'normal', '……きょうも、まわらなかった。']];
        if (f.ktm_done) return [['npc', 'normal', 'もう一回、まわってこようかな。……ひまだし。']];
        if (f.ktm_te) return [['npc', 'normal', 'ぐるぐるまわって、何になるの。']];
        f.ktm_te = true;
        return [['me', '', '（……このまま、引き返そうか。ふと、そう思った）'], ['npc', 'normal', 'テンジン。ばあちゃんと、毎朝、あの白い塔のまわりを三回まわるんだ。……どこにも行かないのに。'], ['npc', 'normal', 'ぐるぐるまわって、何になるの。友だちは、サッカーしてるのに。'], ['npc', 'normal', 'きょうは、ばあちゃん、ひざが痛くて、まわれないって。……かわりに、ぼくが行けって。ひとりで。']];
      },
      dolkar(S) {
        const f = S.f;
        if (S.back && f.ktm_done) return [['npc', 'normal', 'ひざがなおって、テンジンと、ふたりでまわってる。……あの子のほうが、速いよ。']];
        if (S.back) return [['npc', 'normal', 'ひざが、痛むねえ。']];
        if (f.ktm_done) return [['npc', 'normal', 'まわってくれたかい。……足音が、聞こえた気がしたよ。']];
        if (f.ktm_do) return [['npc', 'normal', 'だれかの足が、わしのかわりにまわってくれたら、それでいいんだよ。']];
        f.ktm_do = true;
        return [['npc', 'normal', 'ドルカルだよ。六十年、毎朝、あの塔をまわってきた。……きょうは、ひざが、だめでね。'], ['npc', 'normal', 'テンジンに、まわってきておくれって頼んだ。あの子、いやがってね。'], ['npc', 'normal', 'だれかの足が、わしのかわりにまわってくれたら、それでいいんだよ。']];
      },
      pemba(S) {
        const f = S.f;
        if (S.back && f.ktm_done) return [['npc', 'normal', '旅の人、帰り道か。……顔が、晴れとるな。']];
        if (S.back) return [['npc', 'normal', '……ここで引き返す旅人も、多いよ。']];
        if (f.ktm_done) return [['npc', 'normal', '足は、動いたろう。']];
        if (f.ktm_pe) return [['npc', 'normal', '重い日は、次の一歩だけ見ればいい。']];
        f.ktm_pe = true;
        return [['npc', 'normal', 'ペンバだ。四十年、山の荷物を運んだ。……てっぺんには、一度も立っとらん。'], ['npc', 'normal', '旅の人、引き返そうか、って顔をしとる。わしも、そういう日は、何百回もあった。'], ['npc', 'normal', '重い日は、次の一歩だけ見ればいい。……塔のまわりなら、迷わんぞ。テンジンと、まわってこい。']];
      },
      kora(S) {
        const f = S.f;
        if (S.back && f.ktm_done) return [['me', '', '（夕方の塔のまわり。小さな足と、ゆっくりの足が、ならんで、同じ向きにまわっている）'], ['me', '', '（どこへも行かない輪の道。……ジャポネの棚田の曲がった一列は、人を帰らせる道だった）']];
        if (S.back) return [['me', '', '（夕方の塔のまわり。人の流れが、ゆっくりまわっている）'], ['me', '', '（どこへも行かない輪の道。……ジャポネの棚田の曲がった一列は、人を帰らせる道だった）']];
        if (f.ktm_done) return [['me', '', '（塔の上の大きな目が、町を見おろしている）']];
        if (!(f.ktm_te && f.ktm_do && f.ktm_pe)) return [['me', '', '（白い大きな塔のまわりを、人が、同じ向きに歩いている）']];
        f.ktm_done = true;
        return [['me', '', '（テンジンと、人の流れにまじって、白い塔のまわりを歩きはじめる）'], ['me', '', '（おじいさんも、赤ん坊を抱いた母親も、犬も、同じ向きに歩いている。……だれも、急いでいない）'], ['me', '', '（三回まわりおえると、テンジンが言った。「なんか、足が、かってに動いた」……ぼくの足も、まだ動く）'], ['insight', '', 'どこへも行かない輪の道で、足が、また歩きたがっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 168 船を海へおろす（引っぱる手のひとつになる）
  C.push({
    id: 'bugisana', pace: 'dense', shape: '船を海へおろす', name: 'ブギサナ', sub: '浜で船をつくる村', time: 'dusk', screens: 5, far: 'sea_dusk', farBack: 'sea_morning', timeBack: 'morning', map: [-5.5, 120.2],
    hill: '#5a6a58', ground: ['#d8c8a0', '#b8a880', '#e8d8b0'], tint: 'rgba(255,230,200,.07)', bscale: 1.0,
    props: [['palm', 400, 310], ['ship_rope', 1350, 50], ['palm', 2300, 320], ['ship_barrels', 3200, 60], ['rope_sand', 3800, 30, (f) => !f.bgs_done], ['pinisi_beach', 4180, 260, (f) => !f.bgs_done], ['pinisi_float', 4200, 260, (f, back) => !back && f.bgs_done], ['palm', 4650, 310]],
    buildings: [['sea_stilt', 800, 0.75], ['stilt_house', 1850, 0.75]],
    npcs: [
      { id: 'ilham', name: 'イルハム', actor: 'islandboy', x: 1000, face: 1 },
      { id: 'baso', name: '船大工のバソ', actor: 'builder', x: 2100, face: -1 },
      { id: 'sitti', name: 'シッティ（バソのおかみさん）', actor: 'mother', x: 3150, face: -1 }
    ],
    places: [{ id: 'launch', name: '船のおりる浜', x: 3950, verb: 'ひく' }],
    weather: { clear: 8, wind: 2 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      ilham(S) {
        const f = S.f;
        if (S.back && f.bgs_done) return [['npc', 'normal', 'あの船、東の島まで行ったって。……ぼく、大きくなったら、乗るんだ。']];
        if (S.back) return [['npc', 'normal', '……満潮、すぎちゃった。']];
        if (f.bgs_done) return [['npc', 'normal', 'うかんだ！ ……ぼくの手も、旅の人の手も、入ってたよ。']];
        if (f.bgs_il) return [['npc', 'normal', '引っぱる人が、足りないんだ。']];
        f.bgs_il = true;
        return [['me', '', '（体が、軽い。……ここのところ、たくさんの人に、助けてもらった）'], ['npc', 'normal', 'イルハム。……おじいちゃんの船、きょうの満潮のうちに、海へおろすの。'], ['npc', 'normal', 'でも、引っぱる人が、足りないんだ。若い人は、みんな、町に行っちゃった。'], ['npc', 'normal', 'ぼくも、引っぱるよ。……ぼくの手、一本ぶんだけど。']];
      },
      baso(S) {
        const f = S.f;
        if (S.back && f.bgs_done) return [['npc', 'normal', '旅の人も、海を行くんだろう。……海は、遠いぞ。でも、船は、ちゃんとうかぶ。']];
        if (S.back) return [['npc', 'normal', '次の満潮は、ひと月先だ。']];
        if (f.bgs_done) return [['npc', 'normal', '百人いると言われとる。……でも、六十一人で、うかんだ。']];
        if (f.bgs_ba) return [['npc', 'normal', '満潮は、きょうの夕方だけだ。']];
        f.bgs_ba = true;
        return [['npc', 'normal', '船大工のバソだ。この船は、図面なしで、わしの頭の中から作った。'], ['npc', 'normal', '浜から海へおろすには、百人の手がいると言われとる。……きょう集まったのは、六十人だ。'], ['npc', 'normal', '満潮は、きょうの夕方だけだ。次は、ひと月先。……そのあいだに、注文主は、ほかの船を買うだろう。']];
      },
      sitti(S) {
        const f = S.f;
        if (S.back && f.bgs_done) return [['npc', 'normal', '進水の話を聞いて、息子たちが、次の船のときは帰ってくるって。']];
        if (S.back) return [['npc', 'normal', 'ごはん、あまっちゃった。']];
        if (f.bgs_done) return [['npc', 'normal', 'さあ、食べて。……引っぱったぶん、おなかすいたでしょ。']];
        if (f.bgs_si) return [['npc', 'normal', '手が一本でも、多いほうがいいの。']];
        f.bgs_si = true;
        return [['npc', 'normal', 'シッティよ。バソのおかみさん。進水の日は、村じゅうに、ごはんを炊くの。'], ['npc', 'normal', 'わたしの息子たちも、町に出たきり。……進水の日くらい、帰ってきてくれたらね。'], ['npc', 'normal', '旅の人、食べてから、引っぱっていって。……手が一本でも、多いほうがいいの。']];
      },
      launch(S) {
        const f = S.f;
        if (S.back && f.bgs_done) return [['me', '', '（朝の浜。丸太のレールだけが、波打ちぎわまで残っている）'], ['me', '', '（……シャムラの水上の町では、舟が、そのまま道だった）']];
        if (S.back) return [['me', '', '（朝の浜。大きな船が、まだ、浜の上にのっている）'], ['me', '', '（……シャムラの水上の町では、舟が、そのまま道だった）']];
        if (f.bgs_done) return [['me', '', '（船が、波の上で、ゆっくりゆれている）']];
        if (!(f.bgs_il && f.bgs_ba && f.bgs_si)) return [['me', '', '（浜の上に、木の大きな船が、海を向いてのっている）']];
        f.bgs_done = true;
        return [['me', '', '（夕方の満潮。太い綱を、村じゅうの人とならんで、肩にかける）'], ['me', '', '（「せーの！」……ぼくの手も、綱を引く。船が、丸太の上を、少しずつすべっていく）'], ['me', '', '（最後のひと引きで、船が海にうかんだ。その向こうに、島も見えない海。……はじめて、遠い、と思った）'], ['insight', '', '引っぱる手のひとつになって、船を海へおろした。']];
      }
    }
  });

// ---------------------------------------------------------------- 169 波の地図（見えない島まで、海には道がある）
  C.push({
    id: 'marshana', pace: 'dense', shape: '波の地図', name: 'マーシャナ', sub: '波の地図の島', time: 'dusk', screens: 5, far: 'sea_dusk', farBack: 'sea_morning', timeBack: 'morning', map: [7.1, 171.2],
    hill: '#4a7a68', ground: ['#e8e0c0', '#c8c0a0', '#f8f0d0'], tint: 'rgba(255,235,210,.06)', bscale: 1.0,
    props: [['palm', 400, 310], ['ship_rope', 1350, 40], ['palm', 2300, 320], ['pier', 3500, 70], ['outrigger_canoe', 3950, 170], ['stick_chart', 3780, 55, (f, back) => back && f.msh_done], ['palm', 4600, 320]],
    buildings: [['sea_stilt', 800, 0.75], ['sea_shop', 1850, 0.75]],
    npcs: [
      { id: 'jebro', name: 'ジェブロ', actor: 'swimboy2', x: 1000, face: 1 },
      { id: 'lajon', name: 'ラジョンじいさん', actor: 'old_fisher', x: 2100, face: -1 },
      { id: 'linej', name: 'リネジ（ジェブロの母さん）', actor: 'islander', x: 3150, face: -1 }
    ],
    places: [{ id: 'outrigger', name: 'じいさんのカヌー', x: 3950, verb: 'わたる' }],
    weather: { clear: 7, wind: 3 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      jebro(S) {
        const f = S.f;
        if (S.back && f.msh_done) return [['npc', 'normal', 'あれから、ひとりで、魚の島まで行ってきた。……じいちゃんの波の地図を持って。']];
        if (S.back) return [['npc', 'normal', '……まだ、外の海に、出たことないんだ。']];
        if (f.msh_done) return [['npc', 'normal', 'となりの島まで行って、帰ってきた！ ……波って、ほんとうに、道があるんだね。']];
        if (f.msh_je) return [['npc', 'normal', '歩いては、行けないよ。……カヌーだけ。']];
        f.msh_je = true;
        return [['me', '', '（島が、小さい。まわりは、海しかない。……ここから先は、歩いていけない）'], ['npc', 'normal', 'ジェブロ。……旅の人、となりの島に行くの？ 歩いては、行けないよ。カヌーだけ。'], ['npc', 'normal', 'きょうの夕方、じいちゃんのカヌーで、わたるんだ。ぼくの、はじめての外の海。'], ['npc', 'normal', 'じいちゃん、目が、ほとんど見えないんだ。……それでも、行くって。']];
      },
      lajon(S) {
        const f = S.f;
        if (S.back && f.msh_done) return [['npc', 'normal', '波の地図は、ジェブロにやった。……わしの目は、もう、あの子の背中にある。']];
        if (S.back) return [['npc', 'normal', '……波は、きょうも、同じところで曲がっとる。']];
        if (f.msh_done) return [['npc', 'normal', 'わしは、ほとんど寝とった。……読んだのは、ジェブロだ。']];
        if (f.msh_la) return [['npc', 'normal', '海は、何もないように見えて、道だらけだよ。']];
        f.msh_la = true;
        return [['npc', 'normal', 'ラジョンだ。目は、もう、ほとんど見えん。でも、波は、体で読める。'], ['me', '', '（ヤシの葉の芯と貝で組んだ、ふしぎな格子を見せてくれる）'], ['npc', 'normal', '波の地図だ。島にぶつかって曲がる波の道を、しるしてある。……海は、何もないように見えて、道だらけだよ。'], ['npc', 'normal', 'ジェブロには、波の読み方を、まだ半分しか教えとらん。……きょうで、のこりの半分を渡す。']];
      },
      linej(S) {
        const f = S.f;
        if (S.back && f.msh_done) return [['npc', 'normal', '帰ってきたあの子、ひと晩で、少し大きくなってた。']];
        if (S.back) return [['npc', 'normal', '……あの子は、まだ、島の中。']];
        if (f.msh_done) return [['npc', 'normal', 'おかえり。……ふたりとも、日に焼けたね。']];
        if (f.msh_li) return [['npc', 'normal', '旅の人、あの子を、見ていてあげて。']];
        f.msh_li = true;
        return [['npc', 'normal', 'リネジよ。ジェブロの母さん。……あの子のお父さんは、遠くの漁に出ていて、いないの。'], ['npc', 'normal', '目の見えないじいちゃんが、あの子をのせて、外の海に出るなんて……わたしは、こわい。'], ['npc', 'normal', 'でも、旅の人がいっしょなら、少しは安心。……あの子を、見ていてあげて。']];
      },
      outrigger(S) {
        const f = S.f;
        if (S.back && f.msh_done) return [['me', '', '（朝の浜。カヌーの中に、ヤシの葉の格子が、だいじそうにしまってある）'], ['me', '', '（カナディアの湖は、自分で漕いで渡れた。……この海は、波の地図がないと、渡れない）']];
        if (S.back) return [['me', '', '（朝の浜。カヌーが、浜に引きあげてある）'], ['me', '', '（カナディアの湖は、自分で漕いで渡れた。……この海は、波の地図がないと、渡れない）']];
        if (f.msh_done) return [['me', '', '（体が、まだ、波にゆられている気がする）']];
        if (!(f.msh_je && f.msh_la && f.msh_li)) return [['me', '', '（浜に、片側にうきのついた、細いカヌーがある）']];
        f.msh_done = true;
        return [['me', '', '（夕方、ラジョンのカヌーに、ジェブロとならんで乗る。島が、うしろで、すぐに小さくなる）'], ['me', '', '（まわりは、海だけ。……こわい。でも、ラジョンは目をとじたまま、「ほら、波がこっちから曲がってきた」と言う）'], ['me', '', '（ジェブロが、カヌーの底に寝ころんで、波を背中で読む。「わかった！」……夜明け前、となりの島のヤシが見えた）'], ['insight', '', '波の地図をもらうと、見えない島までも、海には道があった。']];
      }
    }
  });

// ---------------------------------------------------------------- 170 海の底の石（見えなくても、みんなが知っている）
  C.push({
    id: 'yapna', shape: '海の底の石', name: 'ヤップナ', sub: '石のお金の島', time: 'noon', screens: 5, far: 'sea_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [9.5, 138.1],
    hill: '#3a6a48', ground: ['#a8a880', '#888860', '#b8b890'], tint: 'rgba(230,255,235,.05)', bscale: 1.0,
    props: [['palm', 400, 320], ['stone_wall_low', 1350, 60], ['palm', 2300, 320], ['rai_big', 3300, 150], ['rai_row', 3780, 140], ['rai_new', 4080, 55, (f, back) => back && f.yp_done], ['palm', 4500, 320]],
    buildings: [['thatched_farm', 800, 0.75], ['stilt_house', 1850, 0.75]],
    npcs: [
      { id: 'tamag', name: 'タマグ', actor: 'leafkid', x: 1000, face: 1 },
      { id: 'mara', name: 'マラ（タマグのおば）', actor: 'florist', x: 2100, face: -1 },
      { id: 'falan', name: '石の番のファラン', actor: 'na_elder', x: 3100, face: -1 }
    ],
    places: [{ id: 'stonepath', name: '石のお金の道', x: 3950, verb: 'ふれる' }],
    weather: { clear: 7, drizzle: 2, wind: 1 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      tamag(S) {
        const f = S.f;
        if (S.back && f.yp_done) return [['npc', 'normal', 'おばさんの石、ぼくが毎日、ふいてるんだ。……帰ってくるまで、ぴかぴかにしとく。']];
        if (S.back) return [['npc', 'normal', '……見えないお金なんて、って、また言われた。']];
        if (f.yp_done) return [['npc', 'normal', '……みんな、知ってるんだ。見えなくても。']];
        if (f.yp_ta) return [['npc', 'normal', '見えないお金なんて、ないのと同じだって。']];
        f.yp_ta = true;
        return [['npc', 'normal', 'タマグ。……旅の人、道ばたの、大きな石の輪、見た？ この島の、お金なんだ。'], ['npc', 'normal', 'うちの家のお金は、海の底にある。ひいひいじいちゃんが、遠い島から運ぶとちゅうで、しずんだんだって。'], ['npc', 'normal', '友だちは、「見えないお金なんて、ないのと同じ」って、わらうんだ。']];
      },
      mara(S) {
        const f = S.f;
        if (S.back && f.yp_done) return [['npc', 'normal', 'あした、出るの。……島のみんなが、わたしの石を一つ、道にならべてくれた。'], ['npc', 'normal', 'わたしがいないあいだも、ここにあるって。']];
        if (S.back) return [['npc', 'normal', '……船の日が、近いの。']];
        if (f.yp_done) return [['npc', 'normal', '……わすれられないって、こういうことかしら。']];
        if (f.yp_ma) return [['npc', 'normal', '海って、あいだにあると、なんでも見えなくするから。']];
        f.yp_ma = true;
        return [['npc', 'normal', 'マラよ。タマグのおば。……来月、遠くの大きな島に、働きに行くの。船で、何日も。'], ['npc', 'normal', '遠くに行ったら、島のみんな、わたしのこと、わすれちゃうんじゃないかって。'], ['npc', 'normal', '……海って、あいだにあると、なんでも見えなくするから。'], ['me', '', '（……ぼくも、ふるさとから、こんなに遠い。花野の村の人は、ぼくを、おぼえているだろうか）']];
      },
      falan(S) {
        const f = S.f;
        if (S.back && f.yp_done) return [['npc', 'normal', '海の底の石の話をしたら、子どもらが、自分の家の石のことも、聞きにくるようになった。']];
        if (S.back) return [['npc', 'normal', '石は、きょうも、ここにある。']];
        if (f.yp_done) return [['npc', 'normal', '見たかね。……見えんものを、みんなが見とったろう。']];
        if (f.yp_fa) return [['npc', 'normal', 'わしが死んだら、だれが、海の底の石の話をするかね。']];
        f.yp_fa = true;
        return [['npc', 'normal', 'ファランだ。この道の、石のお金の番をしとる。'], ['npc', 'normal', 'タマグの家の石は、百年前に海にしずんだ。だれも見とらん。……でも、島の年寄りは、あの家の石だと知っとる。'], ['npc', 'normal', 'わしが死んだら、だれが、海の底の石の話をするかね。']];
      },
      stonepath(S) {
        const f = S.f;
        if (S.back && f.yp_done) return [['me', '', '（夕方の道。大きな石の輪のならびの、いちばんはしに、新しい小さな石が一つ、ふえている）']];
        if (S.back) return [['me', '', '（夕方の道。石の輪に、長い影がのびている）']];
        if (f.yp_done) return [['me', '', '（石の輪は、ひんやりして、ざらざらしている）']];
        if (!(f.yp_ta && f.yp_ma && f.yp_fa)) return [['me', '', '（道ばたに、人の背より大きな、穴のあいた石の輪が、ずらりとならんでいる）']];
        f.yp_done = true;
        return [['me', '', '（大きな石の輪に、手をあてる。ファランが、海のほうを指さす。「タマグの石は、あの沖の底だ」）'], ['me', '', '（もちろん、何も見えない。……なのに、通りかかる人が、みんな沖を見て、「ああ、タマグの家の石だね」と言う）'], ['me', '', '（子どもも、年寄りも、同じことを言う。マラが、じっと聞いている）'], ['insight', '', '見えない海の底の石も、島じゅうの人が、あると知っていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 171 いちばん早い朝（きのうにいる人へ、きょうを話す）
  C.push({
    id: 'kiribatina', pace: 'pass', shape: 'いちばん早い朝', name: 'キリバティナ', sub: 'いちばん早い朝の島', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [1.9, -157.4],
    hill: '#4a7a68', ground: ['#e8e0c0', '#c8c0a0', '#f8f0d0'], tint: 'rgba(255,225,215,.07)', bscale: 1.0,
    props: [['palm', 400, 310], ['canoe', 1350, 50], ['palm', 2300, 320], ['signboard', 3300, 80], ['palm', 4500, 320]],
    buildings: [['sea_stilt', 800, 0.75], ['radio_hut', 3900, 0.38]],
    npcs: [
      { id: 'tebano', name: 'テバノ', actor: 'tribekid', x: 1000, face: 1 },
      { id: 'nei', name: 'ネイ（テバノのばあちゃん）', actor: 'fisher_granny', x: 2100, face: -1 },
      { id: 'kaure', name: 'ラジオ番のカウレ', actor: 'mechanic', x: 3150, face: -1 }
    ],
    places: [{ id: 'radiohut', name: '島のラジオ小屋', x: 3950, verb: 'はなす' }],
    weather: { clear: 8, wind: 2 },
    animals: [['dog_spot', 1500], ['hen', 2600]],
    talk: {
      tebano(S) {
        const f = S.f;
        if (S.back && f.kbt_done) return [['npc', 'normal', '毎朝、きょうのことを、三つ話すことにした。……話すことをさがして、早起きになったよ。']];
        if (S.back) return [['npc', 'normal', '……きょうも、話すこと、なんにもない。']];
        if (f.kbt_done) return [['npc', 'normal', '母さん、わらってた！ ……犬の話、もっと、すればよかった。']];
        if (f.kbt_te) return [['npc', 'normal', '毎日、同じだから、話すことなんてないよ。']];
        f.kbt_te = true;
        return [['me', '', '（世界の、いちばんはしの島。……ふるさとは、もう、あしたとか、きのうとかいうくらい、遠い）'], ['npc', 'normal', 'テバノ。この島は、世界でいちばん早く、あしたになるんだ。'], ['npc', 'normal', '母さんは、海のずっと向こうの国で、はたらいてる。あっちは、まだ、きのうなんだって。'], ['npc', 'normal', '毎朝ラジオで、母さんが「そっちのきょうは、どんな日？」って聞く。……でも、毎日、同じだから、話すことなんてないよ。']];
      },
      nei(S) {
        const f = S.f;
        if (S.back && f.kbt_done) return [['npc', 'normal', '母さんが、来年、帰ってくるって。……あの子の話の島を、自分の目で見たくなったって。']];
        if (S.back) return [['npc', 'normal', 'ラジオの前で、だまっとったよ。']];
        if (f.kbt_done) return [['npc', 'normal', '……ひさしぶりに、あの子の、はしゃいだ声を聞いたよ。']];
        if (f.kbt_ne) return [['npc', 'normal', 'あの子は、ラジオの前で、何も話さんようになった。']];
        f.kbt_ne = true;
        return [['npc', 'normal', 'ネイだよ。テバノのばあちゃん。……あの子の母さんは、もう三年、帰ってこない。'], ['npc', 'normal', 'ラジオの向こうで、母さんは、あの子のきょうを、たのしみに待っとる。'], ['npc', 'normal', 'でも、あの子は、ラジオの前で、何も話さんようになった。……わしが話しても、しかたないのにね。']];
      },
      kaure(S) {
        const f = S.f;
        if (S.back && f.kbt_done) return [['npc', 'normal', '電池は、次の船で届いた。……テバノの朝の話は、いまじゃ、島じゅうの人がラジオで聞いとる。']];
        if (S.back) return [['npc', 'normal', '電池が、もう、ない。']];
        if (f.kbt_done) return [['npc', 'normal', '電池、もったな。……ぎりぎりだった。']];
        if (f.kbt_ka) return [['npc', 'normal', 'つなげるのは、あと一回か、二回だ。']];
        f.kbt_ka = true;
        return [['npc', 'normal', 'ラジオ番のカウレだ。毎朝、海の向こうの人と、島の人を、このラジオでつなぐ。'], ['npc', 'normal', 'でも、電池が弱っとる。次の船が来るまで、つなげるのは、あと一回か、二回だ。'], ['npc', 'normal', 'テバノの母さんは、毎朝、まだ暗いうちから、向こうでラジオの前に座っとるそうだ。']];
      },
      radiohut(S) {
        const f = S.f;
        if (S.back && f.kbt_done) return [['me', '', '（夕方のラジオ小屋。壁に、テバノの字で「あしたの話」と書いた紙が、はってある）']];
        if (S.back) return [['me', '', '（夕方のラジオ小屋。ラジオは、しずかだ）']];
        if (f.kbt_done) return [['me', '', '（ラジオの向こうで、まだ、わらい声がしている）']];
        if (!(f.kbt_te && f.kbt_ne && f.kbt_ka)) return [['me', '', '（ヤシの葉の屋根の小屋に、古いラジオと、マイクが一本）']];
        f.kbt_done = true;
        return [['me', '', '（ラジオがつながる。テバノは、マイクの前で、だまってしまう）'], ['me', '', '（かわりに、ぼくが話す。「この島の朝は、空が、海から桃色になります。ヤシの葉が、光ります」）'], ['me', '', '（テバノが、マイクをうばった。「それから、ぼくの犬が、カニを追いかけて、ころんだ！」）'], ['me', '', '（……ラジオの向こうで、母さんが、わらった）'], ['insight', '', 'いちばん早い朝の島から、きのうにいる人へ、きょうを話した。']];
      }
    }
  });

// ---------------------------------------------------------------- 172 満ち潮の島（帰れない旅に出る子の手に）
  C.push({
    id: 'tuvaluna', shape: '満ち潮の島', name: 'ツバルナ', sub: '満ち潮の島', time: 'dusk', screens: 5, far: 'sea_dusk', farBack: 'sea_morning', timeBack: 'morning', map: [-8.5, 179.2],
    hill: '#4a7a68', ground: ['#d8d0b0', '#b8b090', '#e8e0c0'], tint: 'rgba(220,235,255,.07)', bscale: 1.0,
    props: [['palm', 400, 310], ['bucket', 1350, 40], ['palm', 2300, 320], ['pulaka_bundle', 3330, 90], ['flood_water', 3950, 40, (f, back) => !back && f.tvl_done], ['palm', 4500, 310]],
    buildings: [['sea_stilt', 800, 0.75], ['house_small', 1850, 0.75], ['sea_shop', 2850, 0.7]],
    npcs: [
      { id: 'selatv', name: 'セラ', actor: 'sailorgirl', x: 1000, face: 1 },
      { id: 'talia', name: 'タリアじいさん', actor: 'island_fisher', x: 2100, face: -1 },
      { id: 'seini', name: 'いも畑のセイニ', actor: 'ranchwife', x: 3150, face: -1 }
    ],
    places: [{ id: 'kingtide', name: '満ち潮の道', x: 3950, verb: 'まつ' }],
    weather: { clear: 6, wind: 3, drizzle: 1 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      selatv(S) {
        const f = S.f;
        if (S.back && f.tvl_done && f.msg_gar && !f.msg_gar_done) { f.msg_gar_done = true;
          return [['me', '', '（いちばん遠い島の、ガーウッドじいさんのことづけを、セラに伝える）'], ['me', '', '（「帰れんなら、持っていった株のまわりに、島をつくればいい」）'], ['npc', 'normal', '……島ごと、帰ってきた人がいるの？ ほんとに？'], ['npc', 'normal', 'じゃあ、向こうで、この株を植える。……まわりに、島をつくる。']]; }
        if (S.back && f.tvl_done) return [['npc', 'normal', 'あした、船が出るの。……いもの株は、ぬれた布でつつんで、ずっと持ってる。']];
        if (S.back) return [['npc', 'normal', '……行きたくないって、まだ、言えない。']];
        if (f.tvl_done) return [['npc', 'normal', '……こわいって、言っていいんだね。']];
        if (f.tvl_lo) return [['npc', 'normal', '行きたくないって言ったら、父さんが、こまる。']];
        f.tvl_lo = true;
        return [['npc', 'normal', 'セラ。……来月、家族で、遠い国に引っ越すの。もう、帰ってこない。'], ['npc', 'normal', 'この島は、海が満ちる日、道まで水が来るの。父さんは、ここにいたら、あぶないって。'], ['npc', 'normal', 'わたし、行きたくない。……でも、行きたくないって言ったら、父さんが、こまる。'], ['me', '', '（ぼくは、いつか、ふるさとに帰れる。……帰れない人も、いるんだ）']];
      },
      talia(S) {
        const f = S.f;
        if (S.back && f.tvl_done) return [['npc', 'normal', 'セラが行っても、わしは毎朝、海を見る。……向こうの国も、同じ海につながっとる。']];
        if (S.back) return [['npc', 'normal', '何を持たせてやればいいか、まだ、わからん。']];
        if (f.tvl_done) return [['npc', 'normal', 'あの株なら、どこでも育つ。……わしより、強い。']];
        if (f.tvl_ta) return [['npc', 'normal', 'セラに、何を持たせてやればいいか、わからん。']];
        f.tvl_ta = true;
        return [['npc', 'normal', 'タリアだ。セラのじいさんだ。……わしは、この島に残る。'], ['npc', 'normal', '海がこわくないのか、と聞かれる。……こわいさ。でも、ここで生まれて、ここで年をとった。'], ['npc', 'normal', 'セラに、何を持たせてやればいいか、わからん。島ごと、持たせてやれたらいいのにな。']];
      },
      seini(S) {
        const f = S.f;
        if (S.back && f.tvl_done) return [['npc', 'normal', 'セラにあげた株のあとに、新しい株を植えたの。……ここも、まだ、育つのよ。']];
        if (S.back) return [['npc', 'normal', '畑の水が、まだ、しょっぱいの。']];
        if (f.tvl_done) return [['npc', 'normal', 'あの子に、いちばんいい株をあげたの。']];
        if (f.tvl_se) return [['npc', 'normal', 'この株は、生きのこったの。……強いのよ。']];
        f.tvl_se = true;
        return [['npc', 'normal', 'いも畑のセイニよ。……満ち潮で、しょっぱい水が畑に入って、いもが半分、だめになった。'], ['npc', 'normal', 'でも、この株は、生きのこったの。……強いのよ。'], ['npc', 'normal', 'タリアじいさんが、セラに持たせるものを、さがしてるって。……島のものは、なんでも重いからねえ。']];
      },
      kingtide(S) {
        const f = S.f;
        if (S.back && f.tvl_done) return [['me', '', '（朝の道。水はひいて、ぬれた砂の上に、小さな足あとと、大きな足あとが、ならんで残っている）']];
        if (S.back) return [['me', '', '（朝の道。水たまりに、空がうつっている）']];
        if (f.tvl_done) return [['me', '', '（水が、ゆっくりひいていく）']];
        if (!(f.tvl_lo && f.tvl_ta && f.tvl_se)) return [['me', '', '（島のまん中を通る道。両側に、海が近い）']];
        f.tvl_done = true;
        return [['me', '', '（夕方、満ち潮。海が、道のまん中まで、しずかにのぼってくる。くるぶしまで、水につかる）'], ['me', '', '（セラが、ぼくに聞く。「旅の人も、遠いのは、こわい？」……「こわいよ」と答えると、セラは、少しわらった）'], ['me', '', '（タリアじいさんが、セイニの畑のいもの株を、セラの手にのせる。「しょっぱい水にも、負けなかった株だ」）'], ['insight', '', '帰れない旅に出る子の手に、しょっぱい水に負けなかった株がのった。']];
      }
    }
  });

// ---------------------------------------------------------------- 173 ひと回りの島（遠い世界も、ひと回りずつ）
  C.push({
    id: 'nauruna', pace: 'pass', shape: 'ひと回りの島', name: 'ナウルナ', sub: '一日で一周できる島', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-0.5, 166.9],
    hill: '#6a7a68', ground: ['#d8d0b8', '#b8b098', '#e8e0c8'], tint: 'rgba(255,245,225,.06)', bscale: 1.0,
    props: [['palm', 400, 310], ['rock2', 1350, 90], ['palm', 2300, 320], ['coral_pinnacles', 3300, 170], ['globe', 2250, 55], ['signboard', 3750, 80], ['palm', 4500, 320]],
    buildings: [['house_small', 800, 0.75], ['island_school', 1850, 0.65]],
    npcs: [
      { id: 'deiro', name: 'デイロ', actor: 'catkid', x: 1000, face: 1 },
      { id: 'aia', name: 'アイア先生', actor: 'doctor', x: 2100, face: -1 },
      { id: 'eigigu', name: 'エイギグばあちゃん', actor: 'latin_granny', x: 3150, face: -1 }
    ],
    places: [{ id: 'ringroad', name: '島を一周する道', x: 3950, verb: 'あるく' }],
    weather: { clear: 8, wind: 2 },
    animals: [['dog_spot', 1500], ['crow', 2600]],
    talk: {
      deiro(S) {
        const f = S.f;
        if (S.back && f.nau_done) return [['npc', 'normal', '教室の地球儀に、ぼくが島を描きこんだ。……先生は、わらって、ほめてくれた。']];
        if (S.back) return [['npc', 'normal', '……この島は、小さすぎるよ。']];
        if (f.nau_done) return [['npc', 'normal', 'ほんとに、一周した！ ……ちょっと、足が痛い。']];
        if (f.nau_de) return [['npc', 'normal', 'この島しか知らないから、遠くが、こわいんだ。']];
        f.nau_de = true;
        return [['me', '', '（ここまで来ると、どこを見ても、遠い。……でも、この島は、小さい）'], ['npc', 'normal', 'デイロ。この島は、一日で、歩いて一周できるんだ。世界でいちばん小さい国の、ひとつ。'], ['npc', 'normal', 'ぼく、大きくなったら、遠い国に行きたい。でも、こわいんだ。……この島しか、知らないから。']];
      },
      aia(S) {
        const f = S.f;
        if (S.back && f.nau_done) return [['npc', 'normal', 'デイロが、教室で、島一周の地図を描いたの。……みんな、自分の島を、はじめて地図で見たわ。']];
        if (S.back) return [['npc', 'normal', '地球儀は、きょうも、この島をのせてないわ。']];
        if (f.nau_done) return [['npc', 'normal', '一周して、どうだった？ ……顔が、ちがうわよ。']];
        if (f.nau_ai) return [['npc', 'normal', '「ないことになってる島」って、すねるのよ。']];
        f.nau_ai = true;
        return [['npc', 'normal', 'アイア先生よ。……教室の地球儀に、この島は、のってないの。小さすぎて。'], ['npc', 'normal', 'デイロは、「ぼくらは、ないことになってる島だ」って、すねるのよ。'], ['npc', 'normal', '……わたしも、子どものころ、同じことを思ったわ。']];
      },
      eigigu(S) {
        const f = S.f;
        if (S.back && f.nau_done) return [['npc', 'normal', '二万一周目は、デイロと、その友だちと、五人で歩いたよ。']];
        if (S.back) return [['npc', 'normal', '二万周目は、まだ、ひとりで歩けなくてねえ。']];
        if (f.nau_done) return [['npc', 'normal', '二万周、おめでとう、わたし。……ありがとうね。']];
        if (f.nau_ei) return [['npc', 'normal', 'だれか、二万周目を、いっしょに歩いてくれないかね。']];
        f.nau_ei = true;
        return [['npc', 'normal', 'エイギグだよ。毎朝、この島を一周歩いて、六十年。同じ道でも、毎日ちがうのよ。'], ['npc', 'normal', 'きょうで、ちょうど二万周目。……ひとりで歩くには、もったいなくてね。'], ['npc', 'normal', 'だれか、二万周目を、いっしょに歩いてくれないかね。']];
      },
      ringroad(S) {
        const f = S.f;
        if (S.back && f.nau_done) return [['me', '', '（夕方の一周の道。子どもたちが、歩いた数を、道の石に白い線で書いている）']];
        if (S.back) return [['me', '', '（夕方の一周の道。だれも、歩いていない）']];
        if (f.nau_done) return [['me', '', '（足の裏に、島ひとつぶんの道の感じが、のこっている）']];
        if (!(f.nau_de && f.nau_ai && f.nau_ei)) return [['me', '', '（海ぞいに、島をぐるりと一周する道がのびている）']];
        f.nau_done = true;
        return [['me', '', '（エイギグばあちゃんとデイロと、島を一周する道を歩きはじめる。ばあちゃんの、二万周目）'], ['me', '', '（海岸の岩、空港の横、むかしの鉱山の白い岩の林、ヤシの村。……夕方には、もとの場所にもどってきた）'], ['me', '', '（デイロが、指を折って数える。「一周で、こんなにいろいろあった。……世界も、一周ずつなら、歩けるかな」）'], ['insight', '', 'ひと回りできる国を歩くと、遠い世界も、ひと回りずつだと思えた。']];
      }
    }
  });

// ---------------------------------------------------------------- 174 花の輪がもどる（また、ここを通れる）
  C.push({
    id: 'tahitina', shape: '花の輪がもどる', name: 'タヒチナ', sub: '花かざりの港', time: 'dusk', screens: 5, far: 'sea_dusk', farBack: 'sea_dusk', timeBack: 'dusk', map: [-17.5, -149.6],
    hill: '#2a5a48', ground: ['#a8a080', '#888060', '#b8b090'], tint: 'rgba(255,225,210,.07)', bscale: 1.0,
    props: [['palm', 400, 320], ['wall_flowers', 1350, 90], ['palm', 2300, 330], ['lei_stall', 2850, 190], ['pier', 3750, 70], ['lei_post', 3700, 110, (f, back) => back && f.tht_done, 1], ['canoe', 4050, 50], ['lei_water', 4250, 35, (f, back) => !back && f.tht_done], ['palm', 4600, 320]],
    buildings: [['sea_twostory', 800, 0.75], ['sea_shop', 1850, 0.75]],
    npcs: [
      { id: 'vaimiti', name: 'ヴァイミティ', actor: 'kg_girl', x: 1000, face: 1 },
      { id: 'heiata', name: 'ヘイアタ（ヴァイミティの姉）', actor: 'wa_woman', x: 2100, face: -1 },
      { id: 'teva', name: '港のテヴァじいさん', actor: 'oldman', x: 3250, face: -1 }
    ],
    places: [{ id: 'leipier', name: '夕方の船着き場', x: 3950, verb: 'なげる' }],
    weather: { clear: 7, drizzle: 2, wind: 1 },
    animals: [['hen', 1500], ['dog_brown', 2600]],
    talk: {
      vaimiti(S) {
        const f = S.f;
        if (S.back && f.tht_done) return [['npc', 'normal', '旅の人、ほんとに、また通った！ ……レイの言い伝え、旅の人で、ためしたんだからね。']];
        if (S.back) return [['npc', 'normal', '……お姉ちゃん、レイを投げないで、行っちゃった。']];
        if (f.tht_done) return [['npc', 'normal', 'もどっていった！ 旅の人のレイ、岸のほうへ！']];
        if (f.tht_va) return [['npc', 'normal', 'ねえ、旅の人が、先に投げてみてよ。']];
        f.tht_va = true;
        return [['npc', 'normal', 'ヴァイミティ！ 港で、花のレイを売ってるの。……旅の人にも、ひとつあげる。'], ['npc', 'normal', 'お姉ちゃん、来週、行っちゃうの。レイは、わたしが、もう編んであるのに、「投げない」って。'], ['npc', 'normal', 'ねえ、旅の人が、先に投げてみてよ。旅の人も、遠くに行く人でしょう。']];
      },
      heiata(S) {
        const f = S.f;
        if (S.back && f.tht_done) return [['npc', 'normal', '休みで、帰ってきたの。……行く日、わたしのレイも、ちゃんと岸にもどったって、妹が見てた。']];
        if (S.back) return [['npc', 'normal', 'いつ帰れるか、わからない。']];
        if (f.tht_done) return [['npc', 'normal', '旅の人のレイ、もどってきた。……来週、わたしも、投げてみる。']];
        if (f.tht_he) return [['npc', 'normal', 'もどってこなかったら……って思うと、投げられない。']];
        f.tht_he = true;
        return [['npc', 'normal', 'ヘイアタ。ヴァイミティの姉よ。……来週、遠くの国の学校に行くの。船と飛行機で、何日も。'], ['npc', 'normal', '船から花のレイを海に投げて、それが岸にもどったら、また帰ってこられるって言い伝えがあるの。'], ['npc', 'normal', 'でも、もどってこなかったら……って思うと、こわくて、投げられない。'], ['me', '', '（……ぼくも、また、ここを通れるだろうか）']];
      },
      teva(S) {
        const f = S.f;
        if (S.back && f.glp_done) return [['npc', 'normal', '郵便樽の手紙……五十年前、わしが乗らなかった船の、友だちからだ。'], ['npc', 'normal', '「おまえのぶんも、海を見てくる」と書いてあった。……旅の人、運んでくれて、ありがとう。']];
        if (S.back && f.tht_done) return [['npc', 'normal', 'ヘイアタのレイを見て、わしも、五十年ぶりに船に乗った。……となりの島まで、だがな。']];
        if (S.back) return [['npc', 'normal', '夕方の潮は、きょうも、岸へむかっとる。']];
        if (f.tht_done) return [['npc', 'normal', 'な、もどったろう。……行った者のレイだけが、もどるんだ。']];
        if (f.tht_te) return [['npc', 'normal', '投げるなら、夕方だ。潮が、岸へむかう。']];
        f.tht_te = true;
        return [['npc', 'normal', 'テヴァだ。この港で、五十年、船を見送ってきた。'], ['npc', 'normal', 'わしも若いころ、船に乗るはずだった。……でも、投げたレイが、もどってこなかったらと思うと、こわくなって、船をおりた。'], ['npc', 'normal', '投げてもいないのにな。……投げるなら、夕方だ。潮が、岸へむかう。']];
      },
      leipier(S) {
        const f = S.f;
        if (S.back && f.tht_done) return [['me', '', '（夕方の船着き場。帰り道で、また、ここを通った。……桟橋の柱に、しおれた花のレイが、ひとつ、かけてある）']];
        if (S.back) return [['me', '', '（夕方の船着き場。波に、花びらが一枚、うかんでいる）']];
        if (f.tht_done) return [['me', '', '（首のまわりに、まだ、花のにおいがのこっている）']];
        if (!(f.tht_va && f.tht_he && f.tht_te)) return [['me', '', '（夕方の船着き場。湾の口のほうへ、小舟が一そう、つないである）']];
        f.tht_done = true;
        return [['me', '', '（テヴァの小舟で、湾の口まで出る。首には、ヴァイミティの花のレイ）'], ['me', '', '（レイを、海へ投げる。……白い花の輪が、波にゆれて、しばらく、どこへも行かない）'], ['me', '', '（やがて夕方の潮にのって、花の輪は、ゆっくり岸のほうへ流れていった。岸で、ヘイアタが、それを見ている）'], ['insight', '', '海に投げた花の輪が、岸へもどっていった。また、ここを通れる気がした。']];
      }
    }
  });

// ---------------------------------------------------------------- 175 小舟でむかえる船（こわいまま、みんなとこぐ）
  C.push({
    id: 'pitcairna', pace: 'pass', shape: '小舟でむかえる船', name: 'ピトケアナ', sub: '港のない島', time: 'noon', screens: 5, far: 'storm_sea', farBack: 'sea_dusk', timeBack: 'dusk', map: [-25.1, -130.1],
    hill: '#3a5a48', ground: ['#8a8a68', '#6a6a50', '#9a9a78'], tint: 'rgba(220,230,240,.07)', bscale: 1.0,
    weatherBack: { clear: 8, wind: 2 },
    props: [['palm', 400, 300], ['ship_crates', 1350, 60], ['tree_green', 2300, 260], ['ship_rope', 3300, 40], ['longboat', 3980, 120], ['parcel', 3780, 32, (f, back) => !back && f.ptc_done], ['glasses_case', 3780, 26, (f, back) => back && f.ptc_done], ['rock2', 4500, 100]],
    buildings: [['house_small', 800, 0.75], ['nordic_red', 1850, 0.7]],
    npcs: [
      { id: 'mia', name: 'ミア', actor: 'baker_girl', x: 1000, face: 1 },
      { id: 'nigel', name: '舵とりのナイジェル', actor: 'oldsmith', x: 2100, face: -1 },
      { id: 'carleen', name: 'カーリーンばあちゃん', actor: 'granny_nordic', x: 3150, face: -1 }
    ],
    places: [{ id: 'longboat', name: '荒れた浜の小舟', x: 3950, verb: 'こぐ' }],
    weather: { wind: 6, drizzle: 4 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      mia(S) {
        const f = S.f;
        if (S.back && f.ptc_done) return [['npc', 'normal', 'めがね、かけてるの！ 黒板の字、ぜんぶ読める。……旅の人の顔も、はじめて、はっきり見えた。']];
        if (S.back) return [['npc', 'normal', '……めがね、また、三か月先。']];
        if (f.ptc_done) return [['npc', 'normal', 'とどいた！ ……まだ、あけてない。家で、ゆっくりあける。']];
        if (f.ptc_mi) return [['npc', 'normal', '小舟を出さなかったら、また三か月。']];
        f.ptc_mi = true;
        return [['me', '', '（波が、高い。……こわい。でも、こわいと思うのに、少し、なれてきた）'], ['npc', 'normal', 'ミア。三か月前に、めがねを注文したの。黒板の字が、ぜんぜん見えなくて。'], ['npc', 'normal', 'きょう、三か月に一度の船が、沖に来るの。この島には港がないから、小舟でこいで、荷物を取りに行くのよ。'], ['npc', 'normal', 'でも、海が荒れてて、出すかどうか、まよってる。……出さなかったら、また三か月。']];
      },
      nigel(S) {
        const f = S.f;
        if (S.back && f.ptc_done) return [['npc', 'normal', 'こぎ手の足りん日は、ミアが手伝うと言いだした。……あの子は、もう、波がよく見えるからな。']];
        if (S.back) return [['npc', 'normal', '舟は、出さんかった。']];
        if (f.ptc_done) return [['npc', 'normal', 'こいだな、旅の人。……ふるえとったが。']];
        if (f.ptc_ni) return [['npc', 'normal', 'こぎ手が、ひとり足りん。']];
        f.ptc_ni = true;
        return [['npc', 'normal', '舵とりのナイジェルだ。……この波で小舟を出すのは、正直、こわい。'], ['npc', 'normal', 'それに、こぎ手が、ひとり足りん。漁で、肩をいためた者がおってな。'], ['npc', 'normal', '旅の人、こいだことは、あるか？ ……ないか。だろうな。']];
      },
      carleen(S) {
        const f = S.f;
        if (S.back && f.ptc_done) return [['npc', 'normal', 'あの日は、崖の上で、はじめて、息を止めずに見ていられたの。']];
        if (S.back) return [['npc', 'normal', '崖の上で、ずっと、海を見てたの。']];
        if (f.ptc_done) return [['npc', 'normal', 'おかえり。……みんな、ずぶぬれね。']];
        if (f.ptc_ca) return [['npc', 'normal', '舟が帰るまで、わたし、息が止まってるの。']];
        f.ptc_ca = true;
        return [['npc', 'normal', 'カーリーンよ。この島には、四十人しかいない。だれかが休めば、そのぶん、だれかがこぐの。'], ['npc', 'normal', '息子も、こぎ手なの。舟が出る日は、崖の上から見てて、帰るまで、わたし、息が止まってるの。'], ['npc', 'normal', 'こわい海に、知らない人を乗せるのは……わたしたちも、こわいのよ。']];
      },
      longboat(S) {
        const f = S.f;
        if (S.back && f.ptc_done) return [['me', '', '（夕方の浜。小舟が引きあげてあり、オールが一本、ほかより新しい）']];
        if (S.back) return [['me', '', '（夕方の浜。波は、おさまっている）']];
        if (f.ptc_done) return [['me', '', '（手のひらに、オールのあとが、赤くのこっている）']];
        if (!(f.ptc_mi && f.ptc_ni && f.ptc_ca)) return [['me', '', '（荒れた浜に、大きな木の小舟が、波を待っている）']];
        f.ptc_done = true;
        return [['me', '', '（ナイジェルの合図で、小舟が波につっこむ。ぼくも、オールをにぎる）'], ['me', '', '（大きな波に、舟が持ちあがる。こわい。……でも、みんなと同じ速さで、こぎつづける）'], ['me', '', '（沖の船から、箱がおろされる。小さな包みに「ミアへ」。……崖の上で、カーリーンばあちゃんが手をふっている）'], ['insight', '', 'こわいまま、みんなとこいだ。三か月に一度の船まで、とどいた。']];
      }
    }
  });

// ---------------------------------------------------------------- 176 郵便樽（樽の底の手紙は、旅人の足で海をこえる）
  C.push({
    id: 'galapagona', shape: '郵便樽', name: 'ガラパゴナ', sub: '郵便樽の島', time: 'morning', screens: 5, far: 'beach_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [-1.3, -90.4],
    hill: '#5a5a48', ground: ['#a89878', '#887858', '#b8a888'], tint: 'rgba(255,245,225,.06)', bscale: 1.0,
    props: [['cactus', 400, 180], ['rock2', 1350, 90], ['cactus', 2300, 200], ['post_barrel', 3960, 150], ['letter_bundle', 3830, 32, (f, back) => back && f.glp_done], ['marine_iguana', 4450, 60]],
    buildings: [['sea_shop', 800, 0.7], ['house_small', 1850, 0.75]],
    npcs: [
      { id: 'luciagp', name: 'ルシア', actor: 'girl', x: 1000, face: 1 },
      { id: 'pedro', name: '漁師のペドロ', actor: 'sailor_boy', x: 2100, face: -1 },
      { id: 'jacinto', name: '樽の番のハシント', actor: 'hermit', x: 3150, face: -1 }
    ],
    places: [{ id: 'barrel', name: '郵便樽', x: 3950, verb: 'さがす' }],
    weather: { clear: 8, wind: 2 },
    animals: [['turtle', 1600], ['crow', 2600]],
    talk: {
      luciagp(S) {
        const f = S.f;
        if (S.back && f.glp_done) return [['npc', 'normal', 'お父さんから、返事が来たの！ ……ペドロさんが、北の町で、ちゃんと手わたしてくれたって。']];
        if (S.back) return [['npc', 'normal', '……わたしの手紙、まだ、樽の中。']];
        if (f.glp_done) return [['npc', 'normal', 'ペドロさん、持っていってくれるって！ ……宛名、わたしが読んであげたの。']];
        if (f.glp_lu) return [['npc', 'normal', 'わたしの手紙、もう一年も、樽の中なの。']];
        f.glp_lu = true;
        return [['npc', 'normal', 'ルシア。この浜の樽は、郵便樽なの。宛名を書いて入れておくと、その町へ行く人が、手で運んでくれるの。'], ['npc', 'normal', 'わたしの手紙は、北の大きな町で働いてる、お父さんあて。……でも、もう一年も、樽の中。'], ['npc', 'normal', 'だれも、北の町には行かないのかな。……それとも、だれも、わたしの手紙なんか、見てないのかな。']];
      },
      pedro(S) {
        const f = S.f;
        if (S.back && f.glp_done) return [['npc', 'normal', 'ルシアの親父さん、手紙を読んで、泣いとった。……字の読めん、おれの前でな。']];
        if (S.back) return [['npc', 'normal', 'あしたも、北の町まで、魚を運ぶ。']];
        if (f.glp_done) return [['npc', 'normal', 'ルシアが、宛名を三回読んでくれた。……もう、おぼえた。']];
        if (f.glp_pe) return [['npc', 'normal', '……おれは、字が読めんのだ。']];
        f.glp_pe = true;
        return [['npc', 'normal', '漁師のペドロだ。あした、北の町まで、魚を運ぶ。'], ['npc', 'normal', '樽の手紙？ ……持っていってやりたいが、おれは、字が読めんのだ。宛名が、わからん。'], ['npc', 'normal', 'だれにも言ってないから、だまっててくれよ。']];
      },
      jacinto(S) {
        const f = S.f;
        if (S.back && f.glp_done) return [['npc', 'normal', '樽の底が、少し、軽くなった。……旅の人、あの手紙は、とどいたかね。']];
        if (S.back) return [['npc', 'normal', '樽の底の手紙は、きょうも、そのままだ。']];
        if (f.glp_done) return [['npc', 'normal', '五十年ぶりに、樽の底が見えた。']];
        if (f.glp_ja) return [['npc', 'normal', 'いちばん古い手紙は、五十年、樽の底にある。']];
        f.glp_ja = true;
        return [['npc', 'normal', 'ハシントだ。この郵便樽の番を、四十年しとる。'], ['npc', 'normal', 'いちばん古い手紙は、五十年、樽の底にある。……西の遠い島あてでな。だれも、そっちへは行かん。'], ['npc', 'normal', 'わしが番をやめる前に、あれだけは、出してやりたいんだが。']];
      },
      barrel(S) {
        const f = S.f;
        if (S.back && f.glp_done) return [['me', '', '（夕方の郵便樽。中に、新しい手紙が、何通もふえている）']];
        if (S.back) return [['me', '', '（夕方の郵便樽。ふたが、しまっている）']];
        if (f.glp_done) return [['me', '', '（かばんの中に、黄ばんだ封筒が一通）']];
        if (!(f.glp_lu && f.glp_pe && f.glp_ja)) return [['me', '', '（浜に、古い木の樽がひとつ、置いてある）']];
        f.glp_done = true;
        return [['me', '', '（ルシアが、ペドロに、手紙の宛名を読んで聞かせている。ペドロが、くりかえす）'], ['me', '', '（樽のいちばん底から、黄ばんだ封筒が出てきた。「タヒチナの港の、テヴァへ」……あの港の、テヴァじいさんだ）'], ['me', '', '（帰り道に、あの港を通る。封筒を、かばんにしまう）'], ['insight', '', '樽の底の手紙は、通りかかる旅人の足で、海をこえていく。']];
      }
    }
  });

// ---------------------------------------------------------------- 177 分け前の島（よそ者も、島の数のひとりに入る）
  C.push({
    id: 'tokelauna', pace: 'dense', shape: '分け前の島', name: 'トケラウナ', sub: '分け前の島', time: 'noon', screens: 5, far: 'sea_noon', farBack: 'sea_dusk', timeBack: 'dusk', map: [-9.2, -171.8],
    hill: '#4a7a68', ground: ['#e8e0c0', '#c8c0a0', '#f8f0d0'], tint: 'rgba(255,250,235,.05)', bscale: 1.0,
    props: [['palm', 400, 310], ['canoe', 1350, 50], ['palm', 2300, 320], ['bucket', 3300, 40], ['fish_piles', 3950, 45, (f, back) => !back], ['shell_line', 3950, 16, (f, back) => back && f.tkl_done], ['tuna', 1180, 38, (f, back) => !back && !f.tkl_done], ['palm', 4550, 320]],
    buildings: [['sea_stilt', 800, 0.75], ['thatched_farm', 1850, 0.7]],
    npcs: [
      { id: 'sionetk', name: 'シオネ', actor: 'swimboy', x: 1000, face: 1 },
      { id: 'meletk', name: 'メレばあちゃん', actor: 'granny_apron', x: 2100, face: -1 },
      { id: 'ioane', name: '分け前の番のイオアネ', actor: 'na_elder', x: 3150, face: -1 }
    ],
    places: [{ id: 'sharing', name: '浜の分け前の場', x: 3950, verb: 'うけとる' }],
    weather: { clear: 8, wind: 2 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      sionetk(S) {
        const f = S.f;
        if (S.back && f.tkl_done) return [['npc', 'normal', 'メレばあちゃんが、ぼくに、つり針の結び方を教えてくれた。……魚の、お返しなんだって。']];
        if (S.back) return [['npc', 'normal', '……ぼくの魚、みんなに取られた。']];
        if (f.tkl_done) return [['npc', 'normal', 'メレばあちゃんが、「きょうの魚は、いちばんおいしい」って。……ぼくのだって、言わなかった。']];
        if (f.tkl_si) return [['npc', 'normal', 'ぼくが、はじめてつった魚なのに。']];
        f.tkl_si = true;
        return [['npc', 'normal', 'シオネ！ 見て、この魚。ぼくが、生まれてはじめて、ひとりでつったんだ。'], ['npc', 'normal', 'でも、この島では、とれた魚は、ぜんぶ浜に出して、島じゅうで分けるきまりなんだ。'], ['npc', 'normal', 'ぼくが、はじめてつった魚なのに。……ぼくの家で、ぜんぶ食べたかった。']];
      },
      meletk(S) {
        const f = S.f;
        if (S.back && f.tkl_done) return [['npc', 'normal', 'シオネに、夫の結び方を教えたの。……やっと、お返しができた。']];
        if (S.back) return [['npc', 'normal', 'お返しが、まだ、できないの。']];
        if (f.tkl_done) return [['npc', 'normal', 'だれの魚か、知らないけど……いちばん、おいしかったよ。']];
        if (f.tkl_me) return [['npc', 'normal', 'だれのつった魚か、知らないまま、食べるのよ。']];
        f.tkl_me = true;
        return [['npc', 'normal', 'メレよ。わたしの家には、もう、海に出る人がいないの。夫が死んでから。'], ['npc', 'normal', 'それでも、毎日、ひとり分の魚がとどく。……だれのつった魚か、知らないまま、食べるのよ。'], ['npc', 'normal', 'いつか、お返しがしたいって、ずっと思ってるの。でも、返す相手が、わからない。']];
      },
      ioane(S) {
        const f = S.f;
        if (S.back && f.tkl_done) return [['npc', 'normal', 'また来たか。……きょうは、百四十四だ。赤ん坊が、ひとり、ふえた。旅の人も、入れてな。']];
        if (S.back) return [['npc', 'normal', '数えるのが、つらくなってきた。']];
        if (f.tkl_done) return [['npc', 'normal', '百四十三。……数え、まちがえなかったぞ。']];
        if (f.tkl_io) return [['npc', 'normal', '赤ん坊も、年寄りも、きょう島にいる客も、ひとり分だ。']];
        f.tkl_io = true;
        return [['npc', 'normal', 'イオアネだ。分け前の番を、三十年。とれた魚は、島にいる人の数で分ける。'], ['npc', 'normal', '赤ん坊も、年寄りも、きょう島にいる客も、ひとり分だ。……きょうは、百四十二人。'], ['npc', 'normal', '旅の人を入れて、百四十三だな。……目が悪くなって、数えまちがえんか、それだけが心配だ。'], ['me', '', '（……よそ者のぼくにも、ひとり分？）']];
      },
      sharing(S) {
        const f = S.f;
        if (S.back && f.tkl_done) return [['me', '', '（夕方の浜。分け前の山のあとに、子どもたちが、貝がらで数をならべて遊んでいる）'], ['me', '', '（ヤップナでは、海の底の石も、島じゅうが覚えていた。……ここでは、だれも、数からもれない）']];
        if (S.back) return [['me', '', '（夕方の浜。魚のあぶらの匂いがする）'], ['me', '', '（ヤップナでは、海の底の石も、島じゅうが覚えていた。……ここでは、だれも、数からもれない）']];
        if (f.tkl_done) return [['me', '', '（手の中の、ひと切れの魚が、まだ、あたたかい）']];
        if (!(f.tkl_si && f.tkl_me && f.tkl_io)) return [['me', '', '（浜に、葉を敷いて、とれた魚がならべてある）']];
        f.tkl_done = true;
        return [['me', '', '（浜に、とれた魚がならぶ。イオアネが、家ごとの山に、ひとつずつ分けていく）'], ['me', '', '（シオネの大きな魚も、切りわけられて、山の中へ。……そのひと切れが、メレばあちゃんの山にのる）'], ['me', '', '（さいごに、イオアネが、ぼくの手にも、ひと切れのせた。「百四十三人目」）'], ['insight', '', 'よそから来たぼくも、島の数のひとりに、入っていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 178 陸からいちばん遠い海（いちばん近い人は、空の上）
  C.push({
    id: 'albatross', pace: 'pass', ride: 'ship', shape: '陸からいちばん遠い海', name: 'アルバトロス号', sub: '船の上・陸からいちばん遠い海', time: 'night', screens: 5, far: 'sea_night', fore: false,
    farBack: 'sea_morning', timeBack: 'morning', weatherBack: { clear: 8, wind: 2 },
    ship: true, sea: true, map: [-48.9, -123.4],
    hill: '#1a2030', ground: ['#7a5e44', '#4e3a2a', '#8a6e50'], tint: 'rgba(30,40,70,.08)', bscale: 1.0,
    props: [['ship_crates', 450, 100], ['ship_mast', 1500, 430], ['ship_rope', 2100, 50], ['ship_wheel', 2950, 130], ['ship_mast', 3900, 440], ['ship_lantern', 4400, 150], ['ship_telescope', 3700, 80], ['space_dot', 4050, 26, (f, back) => !back && f.alb_done, 240]],
    buildings: [],
    npcs: [
      { id: 'kaialb', name: '見習いのカイ', actor: 'apprentice', x: 1000, face: 1 },
      { id: 'margit', name: 'マルギット船長', actor: 'scarfwoman', x: 2100, face: -1 },
      { id: 'ollie', name: 'コックのオリー', actor: 'chef', x: 3150, face: -1 }
    ],
    places: [{ id: 'deck', name: '夜の甲板', x: 3950, verb: 'みあげる' }],
    weather: { clear: 7, wind: 3 },
    animals: [],
    talk: {
      kaialb(S) {
        const f = S.f;
        if (S.back && f.alb_done) return [['npc', 'normal', 'おりなかったよ。……あの夜から、夜の見張り番が、好きになった。']];
        if (S.back) return [['npc', 'normal', '次の港で、おりるよ。']];
        if (f.alb_done) return [['npc', 'normal', '……ほんとに、いたな。空に。']];
        if (f.alb_ka) return [['npc', 'normal', 'こんなに遠いところ、こわくて、いやなんだ。']];
        f.alb_ka = true;
        return [['me', '', '（陸が、どこにも見えない。……でも、ふしぎと、前ほどこわくない）'], ['npc', 'normal', 'カイ。この船の見習いだ。はじめての、長い航海でさ。'], ['npc', 'normal', '今夜、陸からいちばん遠い海を通るんだって。いちばん近い陸まで、二千七百キロ。'], ['npc', 'normal', 'おれ、次の港で、船をおりる。……こんなに遠いところ、こわくて、いやなんだ。']];
      },
      margit(S) {
        const f = S.f;
        if (S.back && f.alb_done) return [['npc', 'normal', 'カイは、次の航海にも乗るって。……こわいまま、ね。']];
        if (S.back) return [['npc', 'normal', '……また、ひとり、海をこわがって、おりていく。']];
        if (f.alb_done) return [['npc', 'normal', '見たわね。……あれを見ると、ひとりじゃないって思えるのよ。']];
        if (f.alb_ma) return [['npc', 'normal', 'こわいまま、今夜だけは、見ておいてほしいの。']];
        f.alb_ma = true;
        return [['npc', 'normal', '船長のマルギットよ。三十年、この海を渡ってる。'], ['npc', 'normal', 'カイがおりたいって？ ……わたしも、はじめての航海で、同じことを言った。'], ['npc', 'normal', 'こわいのは、まちがいじゃないの。でも、こわいまま、今夜だけは、見ておいてほしいものがあるのよ。']];
      },
      ollie(S) {
        const f = S.f;
        if (S.back && f.alb_done) return [['npc', 'normal', '帰りの航海でも、空の船を見た。……カイが、手をふっとった。向こうは、気づかんだろうがな。']];
        if (S.back) return [['npc', 'normal', '雲で、何も見えんかった。']];
        if (f.alb_done) return [['npc', 'normal', '晴れた！ ……祈りが、きいたな。']];
        if (f.alb_ol) return [['npc', 'normal', '雲が出たら、見えん。……祈っててくれ。']];
        f.alb_ol = true;
        return [['npc', 'normal', 'コックのオリーだ。星を見るのが、趣味でな。'], ['npc', 'normal', '今夜、このあたりの空を、宇宙の船がとおる。人が住んどる、あの船だ。……わしが、時間を計算した。'], ['npc', 'normal', 'ただし、雲が出たら、見えん。……祈っててくれ。']];
      },
      deck(S) {
        const f = S.f;
        if (S.back && f.alb_done) return [['me', '', '（朝の甲板。カイが、空を見あげたまま、モップを動かしている）']];
        if (S.back) return [['me', '', '（朝の甲板。まわりは、どこまでも、海）']];
        if (f.alb_done) return [['me', '', '（星が、甲板の上まで、おりてきそうだ）']];
        if (!(f.alb_ka && f.alb_ma && f.alb_ol)) return [['me', '', '（夜の甲板。雲のあいだに、星がのぞいている）']];
        f.alb_done = true;
        return [['me', '', '（夜の甲板。まわり二千七百キロ、陸はひとつもない。カイと、ならんで寝ころぶ）'], ['me', '', '（オリーが時計を見て、空の一点を指さす。……星のあいだを、明るい点が一つ、すうっと動いていく）'], ['me', '', '（「あそこに、人がいるんだ」とカイ。……いちばん近い陸より、ずっと近い）'], ['insight', '', '陸からいちばん遠い海で、いちばん近い人は、空の上にいた。']];
      }
    }
  });

// ---------------------------------------------------------------- 179 煮えたつ湖への道（湖より、歩いてきた道をおぼえている）
  C.push({
    id: 'dominicana', pace: 'dense', shape: '煮えたつ湖への道', name: 'ドミニカナ', sub: '煮えたつ湖の山', time: 'morning', screens: 5, far: 'rainforest_noon', farBack: 'mountains', timeBack: 'dusk', map: [15.3, -61.3],
    hill: '#2a5a38', ground: ['#6a7a50', '#4a5a38', '#7a8a60'], tint: 'rgba(220,240,225,.07)', bscale: 1.0,
    props: [['big_tree1', 400, 300], ['bush', 1350, 70], ['big_forest_tree', 2350, 330], ['trail_signpost', 3300, 110], ['rock_moss', 3650, 90], ['boiling_lake', 4200, 150]],
    buildings: [['treehouse', 800, 0.7], ['house_small', 1850, 0.75]],
    npcs: [
      { id: 'jace', name: 'ジェイス', actor: 'herdboy', x: 1000, face: 1 },
      { id: 'benjamin', name: '案内人のベンジャミン', actor: 'ca_elder', x: 2100, face: -1 },
      { id: 'lorna', name: 'ローナばあちゃん', actor: 'ru_granny', x: 3150, face: -1 }
    ],
    places: [{ id: 'boilinglake', name: '煮えたつ湖', x: 3950, verb: 'のぞく' }, { id: 'treehut', name: '木の上の小屋', x: 900, verb: 'のぼる', when: (f, back) => back && f._end }], // なわばしごは帰り道だけ
    weather: { clear: 5, drizzle: 4, fog: 1 },
    animals: [['crow', 1500], ['hen', 2600]],
    talk: {
      jace(S) {
        const f = S.f;
        if (S.back && f.dmn_done) return [['npc', 'normal', '試験、合格したよ。……ベンジャミンさんが、「お客にあわせて、とまったから」って。']];
        if (S.back) return [['npc', 'normal', '……試験、来年だって。']];
        if (f.dmn_done) return [['npc', 'normal', '日が暮れる前に、もどれた！ ……ローナさん、湖で泣いてた。']];
        if (f.dmn_ja) return [['npc', 'normal', '日が暮れるまでに、行って、もどってくるんだ。']];
        f.dmn_ja = true;
        return [['npc', 'normal', 'ジェイス！ ……旅の人、煮えたつ湖に行くの？ 案内するよ。……ぼくが。'], ['npc', 'normal', 'きょうは、ぼくの案内人の試験なんだ。ベンジャミンさんが足をくじいて、ひとりで行けって。'], ['npc', 'normal', '日が暮れるまでに、お客を湖まで連れていって、もどってくる。……お客は、旅の人が、はじめて。']];
      },
      benjamin(S) {
        const f = S.f;
        if (S.back && f.dmn_done) return [['npc', 'normal', 'あの子、こんどは、谷の鳥の名前を、わしに聞きにくる。']];
        if (S.back) return [['npc', 'normal', '足首は、まだ、はれとる。']];
        if (f.dmn_done) return [['npc', 'normal', '……もどったか。ジェイス、顔つきが、ちがうな。']];
        if (f.dmn_be) return [['npc', 'normal', 'ジェイスは、道しか見とらん。']];
        f.dmn_be = true;
        return [['npc', 'normal', '案内人のベンジャミンだ。四十年。……足首をやって、きょうは、留守番だ。'], ['npc', 'normal', 'ジェイスは、道はおぼえとる。でも、道しか見とらん。谷の湯気も、鳥の声も、見とらん。'], ['npc', 'normal', '……旅の人。あんた、なんで歩いとる。車も、船もあるだろうに。'], ['me', '', '（……すぐには、答えが出なかった）']];
      },
      lorna(S) {
        const f = S.f;
        if (S.back && f.dmn_done) return [['npc', 'normal', '四回目で、やっと行けたの。……五回目も、行こうかしら。']];
        if (S.back) return [['npc', 'normal', '四回目は、来年ね。']];
        if (f.dmn_done) return [['npc', 'normal', '行けたわ。……足は、がくがくだけど。']];
        if (f.dmn_lo) return [['npc', 'normal', 'ゆっくりで、よければ、まぜてもらえるかしら。']];
        f.dmn_lo = true;
        return [['npc', 'normal', 'ローナよ。煮えたつ湖まで、三回、行きかけて、三回とも、とちゅうの谷で、ひきかえしたの。'], ['npc', 'normal', 'もう七十。……四回目が、最後かもしれない。'], ['npc', 'normal', 'ジェイスの試験に、まぜてもらえるかしら。……ゆっくりで、よければ。']];
      },
      treehut(S) {
        return [['me', '', '（木の上の小屋に、きょうは、なわばしごが下りている）'], ['me', '', '（のぼると、森の上に、湖まで歩いた道が、一本の細い線になって見える）'], ['me', '', '（……歩いているあいだは、こんな形の道だとは、知らなかった）']];
      },
      boilinglake(S) {
        const f = S.f;
        if (S.back && f.dmn_done) return [['me', '', '（夕方の山道の入り口。ジェイスの字で「とまる場所」と書いた木の札が、何本も立っている）']];
        if (S.back) return [['me', '', '（夕方の山道の入り口。湯気のにおいが、ここまでとどく）']];
        if (f.dmn_done) return [['me', '', '（足が、まだ、山道の形をおぼえている）']];
        if (!(f.dmn_ja && f.dmn_be && f.dmn_lo)) return [['me', '', '（森の奥へ、ぬかるんだ山道がのびている。遠くで、湯気が立っている）']];
        f.dmn_done = true;
        return [['me', '', '（ジェイスを先頭に、ローナと三人で山道を三時間。湯気の谷をこえる。ジェイスは、ローナにあわせて、何度もとまった）'], ['me', '', '（白い湯気のむこうで、灰色の湖が、ぼこぼこと煮えたっている）'], ['me', '', '（ローナが、すわりこんで笑う。「湖より、ここまでの道のほうが、ずっときれいだったわね」……ジェイスが、うなずいた）'], ['insight', '', '三時間歩いて見た湖より、歩いてきた道のほうを、よくおぼえていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 180 行くだけの火（空へ一瞬の火を、こぐ舟から見送る）
  C.push({
    id: 'guianana', pace: 'pass', shape: '行くだけの火', name: 'ギアナナ', sub: 'ロケットの見える川', time: 'dusk', screens: 5, far: 'mangrove_noon', farBack: 'river_bridge_night', timeBack: 'night', map: [5.2, -52.8],
    hill: '#2a4a38', ground: ['#7a7a58', '#5a5a40', '#8a8a68'], tint: 'rgba(255,225,200,.07)', bscale: 1.0,
    props: [['palm', 400, 300], ['canoe', 1350, 50], ['big_tree2', 2350, 320], ['stump', 3300, 50], ['pier', 3700, 70], ['pirogue', 4000, 60], ['rocket_tower', 4550, 230, (f, back) => back || !f.gyn_done], ['rocket_rise', 4500, 220, (f, back) => !back && f.gyn_done, 160]],
    buildings: [['stilt_house', 800, 0.75], ['thatched_farm', 1850, 0.7]],
    npcs: [
      { id: 'nadia', name: 'ナディア', actor: 'tribekid', x: 1000, face: 1 },
      { id: 'aboni', name: '舟大工のアボニじいちゃん', actor: 'island_fisher', x: 2100, face: -1 },
      { id: 'claire', name: 'クレール（ナディアの母）', actor: 'researcher', x: 3150, face: -1 }
    ],
    places: [{ id: 'riverlaunch', name: '夕方の川', x: 3950, verb: 'みおくる' }],
    weather: { clear: 7, drizzle: 3 },
    animals: [['crow', 1500], ['duck', 3500]],
    talk: {
      nadia(S) {
        const f = S.f;
        if (S.back && f.gyn_done) return [['npc', 'normal', 'お母さんと、じいちゃんと、三人で、次のロケットを、舟から見たの！']];
        if (S.back) return [['npc', 'normal', '……雲で、のびちゃった。']];
        if (f.gyn_done) return [['npc', 'normal', '見えた！ ……あっというまに、星になった。']];
        if (f.gyn_na) return [['npc', 'normal', 'ロケットなら、宇宙まで、十分なのに。']];
        f.gyn_na = true;
        return [['npc', 'normal', 'ナディア！ 旅の人、きょうの夕方、ロケットが飛ぶの。川のむこうの基地から。'], ['npc', 'normal', 'お母さんは、ロケットを作ってる人。きょうは、いちばんいそがしい日だから、いっしょには見られないの。'], ['npc', 'normal', '旅の人は、なんで歩いてるの？ ロケットなら、宇宙まで、十分なのに。'], ['me', '', '（……やっぱり、答えられない）']];
      },
      aboni(S) {
        const f = S.f;
        if (S.back && f.gyn_done) return [['npc', 'normal', 'こわかったが、……あれは、きれいだった。舟も、ひとり分、よぶんに作った。']];
        if (S.back) return [['npc', 'normal', '舟は、きょうも、作りかけだ。']];
        if (f.gyn_done) return [['npc', 'normal', '……ふるえたぞ。でも、見た。']];
        if (f.gyn_ab) return [['npc', 'normal', 'あんな火の柱は、こわいんだ。']];
        f.gyn_ab = true;
        return [['npc', 'normal', 'アボニだ。川の舟を、一本の木から作っとる。'], ['npc', 'normal', 'ロケット？ ……見たことはない。あんな火の柱は、こわいんだ。夕方は、舟を作っとるしな。'], ['npc', 'normal', 'ナディアが、ひとりで見るのを、さみしがっとる。……わかっとるんだが。']];
      },
      claire(S) {
        const f = S.f;
        if (S.back && f.gyn_done) return [['npc', 'normal', '打ち上げのあと、父の舟で、家まで帰ったの。……川は、ゆっくりで、いいわね。']];
        if (S.back) return [['npc', 'normal', 'まだ、打ち上げの日が、決まらないの。']];
        if (f.gyn_done) return [['npc', 'normal', '晴れて、よかった。……あとで、ナディアに、話を聞かせてもらう。']];
        if (f.gyn_cl) return [['npc', 'normal', 'ロケットは、行くだけで、帰ってこないの。']];
        f.gyn_cl = true;
        return [['npc', 'normal', 'クレールよ。ナディアの母。きょうの打ち上げの係なの。……空が晴れていれば、夕方。雲が出たら、また何日ものびる。'], ['npc', 'normal', 'ロケットは、行くだけで、帰ってこないの。……ナディアには、まだ言ってないけど、わたし、あれが少しさみしいのよ。']];
      },
      riverlaunch(S) {
        const f = S.f;
        if (S.back && f.gyn_done) return [['me', '', '（夜の川。舟着き場に、新しい木の舟が、二そうならんでいる）']];
        if (S.back) return [['me', '', '（夜の川。むこう岸の基地に、赤いあかりが、ともっている）']];
        if (f.gyn_done) return [['me', '', '（空の高いところに、白い煙のすじが、まだ、のこっている）']];
        if (!(f.gyn_na && f.gyn_ab && f.gyn_cl)) return [['me', '', '（夕方の川。むこう岸の遠くに、白い塔が立っている）']];
        f.gyn_done = true;
        return [['me', '', '（アボニの舟に、ナディアと乗る。アボニは、こわいと言いながら、川のまん中まで、ゆっくりこぐ）'], ['me', '', '（夕方の空に、火の柱がのぼっていく。……数分で、星のひとつになった）'], ['me', '', '（ナディアが、手をふる。アボニは、櫂をにぎったまま、空を見ていた。「……帰りは、こいで帰るぞ」）'], ['insight', '', '空へ一瞬で行く火を、ゆっくりこぐ舟の上から、見送った。']];
      }
    }
  });

// ---------------------------------------------------------------- 181 ナマケモノのわたる道（ゆっくりの道に、話がたまる）
  C.push({
    id: 'panamana', pace: 'pass', shape: 'ナマケモノのわたる道', name: 'パナマナ', sub: '船が山をこえる町', time: 'morning', screens: 5, far: 'rainforest_noon', farBack: 'harbor_morning', timeBack: 'dusk', map: [9.1, -79.7],
    hill: '#2a5a38', ground: ['#7a7a58', '#5a5a40', '#8a8a68'], tint: 'rgba(230,245,225,.06)', bscale: 1.0,
    props: [['big_tree1', 400, 300], ['stop_flag', 1130, 60], ['canal_lock_ship', 2700, 150], ['stool', 3300, 40], ['sloth_crawl', 3960, 38, (f) => !f.pnm_done], ['big_forest_tree', 4300, 330], ['sloth_hang', 4230, 70, (f) => f.pnm_done, 190]],
    buildings: [['mx_house', 800, 0.8], ['city_building', 1850, 0.8]],
    npcs: [
      { id: 'titopa', name: '道の番のティト', actor: 'boy_kite', x: 1000, face: 1 },
      { id: 'marisol', name: '水先案内人のマリソル', actor: 'postwoman', x: 2100, face: -1 },
      { id: 'eusebio', name: 'エウセビオじいさん', actor: 'ranchhand', x: 3150, face: -1 }
    ],
    places: [{ id: 'slothroad', name: '運河ぞいの道', x: 3950, verb: 'まつ' }],
    weather: { clear: 6, drizzle: 4 },
    animals: [['crow', 1500], ['dog_brown', 2700]],
    talk: {
      titopa(S) {
        const f = S.f;
        if (S.back && f.pnm_done) return [['npc', 'normal', 'あのナマケモノ、こんどは、子どもをおんぶして、わたってたよ。']];
        if (S.back) return [['npc', 'normal', '……トラックが、来ちゃった。']];
        if (f.pnm_done) return [['npc', 'normal', 'わたりきった！ トラックの前に、まにあった！']];
        if (f.pnm_ti) return [['npc', 'normal', 'お昼のトラックまでに、わたりきらないと。']];
        f.pnm_ti = true;
        return [['npc', 'normal', 'ティト！ 道の番だよ。ナマケモノが道をわたるときは、ぼくが旗で、車をとめるんだ。'], ['npc', 'normal', 'いま、一ぴき、わたりはじめた。……向こうの木まで、一時間はかかる。'], ['npc', 'normal', 'お昼になると、大きなトラックが来るんだ。それまでに、わたりきらないと。']];
      },
      marisol(S) {
        const f = S.f;
        if (S.back && f.pnm_done) return [['npc', 'normal', '仕事の前に、ときどき、エウセビオさんの話を聞きに来るの。……少し、早く家を出てね。']];
        if (S.back) return [['npc', 'normal', 'いそがしいの。またね。']];
        if (f.pnm_done) return [['npc', 'normal', '……遅刻よ。でも、船は待っててくれた。三日の山道の話、つづきを、また聞かせてほしいわ。']];
        if (f.pnm_ma) return [['npc', 'normal', 'ナマケモノのせいで、道がふさがってるのよ！']];
        f.pnm_ma = true;
        return [['npc', 'normal', 'マリソル。運河の水先案内人よ。大きな船を、海から海まで、山をこえて八時間で通すの。'], ['npc', 'normal', 'これから仕事なのに……ナマケモノのせいで、道がふさがってるのよ！'], ['npc', 'normal', '旅の人、歩いてるの？ 船なら、八時間よ。どうして、わざわざ歩くの？'], ['me', '', '（……三度目の問い。まだ、うまく言えない）']];
      },
      eusebio(S) {
        const f = S.f;
        if (S.back && f.pnm_done) return [['npc', 'normal', '水先案内人に、むかしの山道の地図を描いてやった。……船からは、見えん道だがな。']];
        if (S.back) return [['npc', 'normal', 'だれも、話を聞いてくれんよ。']];
        if (f.pnm_done) return [['npc', 'normal', '一時間も、話を聞いてもらったのは、何年ぶりかね。']];
        if (f.pnm_eu) return [['npc', 'normal', 'ナマケモノがわたるあいだくらい、ひまだろう。']];
        f.pnm_eu = true;
        return [['npc', 'normal', 'エウセビオだ。わしは若いころ、運河ができる前の山道を、ラバと三日かけて、手紙を運んだ。'], ['npc', 'normal', '……いまは、だれも、そんな話は聞きたがらんがね。'], ['npc', 'normal', 'ナマケモノがわたるあいだくらい、ひまだろう。……聞くかい。']];
      },
      slothroad(S) {
        const f = S.f;
        if (S.back && f.pnm_done) return [['me', '', '（夕方の運河ぞいの道。道ばたに、ベンチがひとつ、新しく置かれている）']];
        if (S.back) return [['me', '', '（夕方の運河ぞいの道。大きな船が、山の上の水路を、ゆっくり通っていく）']];
        if (f.pnm_done) return [['me', '', '（向こうの木の上で、ナマケモノが、もう眠っている）']];
        if (!(f.pnm_ti && f.pnm_ma && f.pnm_eu)) return [['me', '', '（運河ぞいの道のまん中を、毛のかたまりのようなものが、ゆっくり動いている）']];
        f.pnm_done = true;
        return [['me', '', '（ナマケモノが、道のまん中で、ゆっくり、ゆっくり、腕をのばす。ティトが、旗で車をとめる）'], ['me', '', '（一時間。そのあいだに、船が三そう、山をこえていった。道ばたで、マリソルとならんで、エウセビオの三日の山道の話を聞いた）'], ['me', '', '（ナマケモノが、向こうの木にたどりつく。マリソルが言った。「八時間で通ってたら、この話は、聞けなかったわね」）'], ['insight', '', '速く通る船のそばで、ゆっくりの道に、話がたまっていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 182 家が引っ越す島（家ごと動いても、窓は朝日のほうを向く）
  C.push({
    id: 'barbadona', pace: 'dense', shape: '家が引っ越す島', name: 'バルバドナ', sub: '家が引っ越す島', time: 'morning', screens: 5, far: 'sea_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [13.1, -59.6],
    hill: '#3a6a48', ground: ['#b8b090', '#989070', '#c8c0a0'], tint: 'rgba(255,240,220,.06)', bscale: 1.0,
    props: [['palm', 400, 310], ['wall_flowers', 1350, 90], ['palm', 2350, 320], ['stone_wall_low', 3300, 60], ['chattel_house', 4000, 170, (f, back) => !(back && f.brb_done)], ['empty_foundation', 4000, 30, (f, back) => back && f.brb_done], ['palm', 4550, 310]],
    buildings: [['house_small', 800, 0.75], ['mx_house', 1850, 0.75]],
    npcs: [
      { id: 'keishabb', name: 'キーシャ', actor: 'kg_girl', x: 1000, face: 1, when: (f, back) => !(back && f._end && f.brb_done) },
      { id: 'keishabb2', name: 'キーシャ', actor: 'kg_girl', x: 350, face: 1, when: (f, back) => back && f._end && f.brb_done }, // 見送り（帰り道）
      { id: 'clyde', name: 'クライドじいさん', actor: 'in_elder', x: 2100, face: -1 },
      { id: 'pearlbb', name: 'パールおばさん', actor: 'wa_woman', x: 3150, face: -1 }
    ],
    places: [{ id: 'housemove', name: '家の引っ越し', x: 3950, verb: 'もちあげる' }],
    weather: { clear: 8, wind: 2 },
    animals: [['hen', 1500], ['dog_spot', 2600]],
    talk: {
      keishabb2(S) {
        return [['npc', 'normal', '旅の人、帰るの？ ……わたし、毎朝、窓のすきまの海に、おはようって言ってる。'], ['npc', 'normal', '旅の人の、動かない家の窓は、どっち向き？'], ['me', '', '（……おぼえていない。帰ったら、まっ先に、確かめてみよう）'], ['npc', 'normal', 'わかったら、教えてね。……海の向こうからでも、いいから。']];
      },
      keishabb(S) {
        const f = S.f;
        if (S.back && f.brb_done) return [['npc', 'normal', '毎朝、窓のすきまの海に、おはようって言ってるの。']];
        if (S.back) return [['npc', 'normal', '……海が見えない家なんて、いや。']];
        if (f.brb_done) return [['npc', 'normal', '海、見えた！ ちょっとだけど！']];
        if (f.brb_ke) return [['npc', 'normal', 'わたし、この窓から見る海が、好きなのに。']];
        f.brb_ke = true;
        return [['npc', 'normal', 'キーシャ！ きょう、うちの家が引っ越すの。家ごと！'], ['npc', 'normal', 'うちは木の家で、石の台の上に、のってるだけ。だから、みんなで持ちあげて、運ぶの。'], ['npc', 'normal', 'でも、新しい場所は、海が見えないの。……わたし、この窓から見る海が、好きなのに。'], ['npc', 'normal', '旅の人の家は、どこにあるの？'], ['me', '', '（……ぼくの家は、花野の村にある。動かない家だ）']];
      },
      clyde(S) {
        const f = S.f;
        if (S.back && f.brb_done) return [['npc', 'normal', '新しい場所の朝日も、同じ朝日だった。']];
        if (S.back) return [['npc', 'normal', '家の向きが、まだ、決まらん。']];
        if (f.brb_done) return [['npc', 'normal', '東向きに、置けた。……あしたの朝が、たのしみだ。']];
        if (f.brb_cl) return [['npc', 'normal', '窓は、いつも、東向きに置いてきた。']];
        f.brb_cl = true;
        return [['npc', 'normal', 'クライドだ。この家は、わしの親父が建てた。……引っ越しは、これで四回目だ。'], ['npc', 'normal', '家は動いても、窓は、いつも東向きに置いてきた。朝日が入るように。'], ['npc', 'normal', '……新しい場所は、細長くてな。東向きに置けるかどうか、わからんのだ。']];
      },
      pearlbb(S) {
        const f = S.f;
        if (S.back && f.brb_done) return [['npc', 'normal', 'つぎは、となりの家の引っ越し。……旅の人、帰り道でも、肩を貸してくれる？']];
        if (S.back) return [['npc', 'normal', '引っ越しは、のびのびよ。']];
        if (f.brb_done) return [['npc', 'normal', '旅の人の肩、なかなか、しっかりしてたわよ。']];
        if (f.brb_pe) return [['npc', 'normal', '肩を貸してちょうだい。……ひとり、足りないの。']];
        f.brb_pe = true;
        return [['npc', 'normal', 'パールおばさんよ。引っ越しの日は、近所じゅうで、家を持ちあげるの。'], ['npc', 'normal', 'キーシャは、海が見えなくなるってすねてるし、クライドさんは、窓の向きばっかり気にしてる。'], ['npc', 'normal', '旅の人、肩を貸してちょうだい。……ひとり、足りないの。']];
      },
      housemove(S) {
        const f = S.f;
        if (S.back && f.brb_done) return [['me', '', '（夕方、もとの家のあと。石の台だけが、四角くのこっている）']];
        if (S.back) return [['me', '', '（夕方の木の家。石の台の上に、まだ、のっている）']];
        if (f.brb_done) return [['me', '', '（肩が、少し痛い）']];
        if (!(f.brb_ke && f.brb_cl && f.brb_pe)) return [['me', '', '（石の台の上に、小さな木の家がのっている）']];
        f.brb_done = true;
        return [['me', '', '（近所の人たちと、木の家の下に肩を入れて運ぶ。新しい場所で、クライドじいさんが、向きを何度も直させる）'], ['me', '', '（「東だ。朝日のほうだ」……窓を東に向けて、家がそっと、台の上におろされる）'], ['me', '', '（キーシャが窓から外を見て、声をあげる。家と家のすきまの、ずっと向こうに、細く、青い海が見えた）'], ['insight', '', '家ごと動いても、窓は、いつもの朝日のほうを向いていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 183 足でできる道（だれかが歩いたあとに、つぎの人の道）
  C.push({
    id: 'belizena', pace: 'pass', shape: '足でできる道', name: 'ベリーズナ', sub: '足でできた道の村', time: 'morning', screens: 5, far: 'rainforest_noon', farBack: 'firefly_forest_night', timeBack: 'dusk', map: [17.2, -88.7],
    hill: '#2a5a38', ground: ['#6a7a50', '#4a5a38', '#7a8a60'], tint: 'rgba(225,245,225,.07)', bscale: 1.0,
    props: [['big_tree1', 400, 300], ['bush', 1300, 70], ['big_tree2', 2300, 320], ['bush_berry', 3300, 80], ['jungle_thicket', 4000, 150, (f) => !f.blz_done], ['jungle_path', 4000, 150, (f) => f.blz_done], ['jungle_school', 4500, 140], ['big_forest_tree', 4800, 330]],
    buildings: [['stilt_house', 800, 0.75], ['thatched_farm', 1850, 0.7]],
    npcs: [
      { id: 'marlon', name: 'マーロン', actor: 'leafkid', x: 1000, face: 1 },
      { id: 'missana', name: 'アナばあちゃん', actor: 'fisher_granny', x: 2100, face: -1 },
      { id: 'mrpop', name: 'ポップさん', actor: 'hunter', x: 3150, face: -1 }
    ],
    places: [{ id: 'footpath', name: '森の中の学校道', x: 3950, verb: 'あるく' }],
    weather: { clear: 5, drizzle: 4, fog: 1 },
    animals: [['crow', 1500], ['hen', 2600]],
    talk: {
      marlon(S) {
        const f = S.f;
        if (S.back && f.blz_done) return [['npc', 'normal', '毎朝、ぼくが先に歩いてる。……うしろから、ちびたちが、ついてくるんだ。']];
        if (S.back) return [['npc', 'normal', '……学校、まだ、行けてない。']];
        if (f.blz_done) return [['npc', 'normal', 'ついた！ ……ふりむいたら、ちゃんと、道になってた。']];
        if (f.blz_ma) return [['npc', 'normal', 'あした、学校がはじまるのに。']];
        f.blz_ma = true;
        return [['npc', 'normal', 'マーロン。森の向こうの学校まで、子どもの足でできた道があるんだ。'], ['npc', 'normal', 'でも、雨の季節のあいだに、草とつるで、道がすっかり消えちゃった。あした、学校がはじまるのに。'], ['npc', 'normal', 'その年に、いちばん最初に歩いた子が、道をつくるきまり。……ことしは、ぼくの番。でも、ひとりじゃ、こわい。'], ['me', '', '（……ぼくが歩いた道を、だれかが、歩くことがあるだろうか）']];
      },
      missana(S) {
        const f = S.f;
        if (S.back && f.blz_done) return [['npc', 'normal', 'マーロンのうしろを、ちいさい子たちが、一列で歩いていくのよ。……かもの親子みたいに。']];
        if (S.back) return [['npc', 'normal', '道は、草の下にねむってるのよ。']];
        if (f.blz_done) return [['npc', 'normal', 'ふむと、思い出すのよ。道は。']];
        if (f.blz_an) return [['npc', 'normal', '道は、消えたんじゃない。草の下に、ねむってるの。']];
        f.blz_an = true;
        return [['npc', 'normal', 'アナよ。わたしも子どものころ、あの道を歩いて学校に行ったの。'], ['npc', 'normal', '道は、消えたんじゃない。草の下に、ねむってるの。……だれかが、ふんで起こしてやれば、思い出すのよ。'], ['npc', 'normal', 'でも、マーロンは、こわがりでね。……わたしの足は、もう、森の中は無理なの。']];
      },
      mrpop(S) {
        const f = S.f;
        if (S.back && f.blz_done) return [['npc', 'normal', '刃は、しまっといた。……あの道は、足が、毎日、切ってくれとる。']];
        if (S.back) return [['npc', 'normal', '……刃で、切っちまおうか。']];
        if (f.blz_done) return [['npc', 'normal', 'な。足でできた道は、刃でつくった道より、ながもちする。']];
        if (f.blz_po) return [['npc', 'normal', '刃で切った道は、すぐ消える。']];
        f.blz_po = true;
        return [['npc', 'normal', 'ポップだ。森の木を切って、くらしとる。……刃で切れば、学校道なんて、一時間だ。'], ['npc', 'normal', 'でもな、刃で切った道は、すぐ消える。足でふんでできた道は、ふまれるたびに、かたくなる。'], ['npc', 'normal', 'だから、わしは切らん。……マーロンが、自分の足で行かんとな。']];
      },
      footpath(S) {
        const f = S.f;
        if (S.back && f.blz_done) return [['me', '', '（夕方の森。草のあいだに、子どもの足の幅の道が、くっきり続いている）']];
        if (S.back) return [['me', '', '（夕方の森。どこが道だったのか、わからない）']];
        if (f.blz_done) return [['me', '', '（ふりかえると、草がたおれて、細い道ができている）']];
        if (!(f.blz_ma && f.blz_an && f.blz_po)) return [['me', '', '（森の入り口。草とつるが、すきまなくしげっている）']];
        f.blz_done = true;
        return [['me', '', '（マーロンとならんで、草の中へふみこむ。足もとをさぐると、草の下に、かたい土の筋があった）'], ['me', '', '（「あった！ 道だ！」……マーロンが、どんどん先に行く。ぼくは、うしろで、つるをよける）'], ['me', '', '（学校の屋根が見えた。ふりかえると、草がたおれて、二人ぶんの道ができていた）'], ['insight', '', 'だれかが歩いたあとに、つぎの人の道ができていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 184 魚のふる朝（聞いた話は、歩いて行った朝、目の前ではねていた）
  C.push({
    id: 'hondurana', pace: 'pass', shape: '魚のふる朝', name: 'ホンジュラナ', sub: '魚のふる町', time: 'morning', screens: 5, far: 'valley', farBack: 'mountains', timeBack: 'dusk', map: [15.1, -87.1],
    hill: '#3a6a48', ground: ['#7a8a58', '#5a6a40', '#8a9a68'], tint: 'rgba(220,235,245,.08)', bscale: 1.0,
    weatherBack: { clear: 8, wind: 2 },
    props: [['tree_green', 400, 260], ['bucket', 1350, 40], ['soup_pot', 2300, 80, (f) => f.hnd_done], ['tree_green', 2600, 270], ['fish_bucket', 3650, 45, (f) => f.hnd_done], ['fish_field', 4000, 40, (f, back) => !back && f.hnd_done], ['haystack', 4500, 120]],
    buildings: [['mx_house', 800, 0.8], ['mx_church', 1850, 0.7]],
    npcs: [
      { id: 'nelson', name: 'ネルソン', actor: 'boy_cap', x: 1000, face: 1 },
      { id: 'tina', name: 'ティナばあちゃん', actor: 'latin_granny', x: 2100, face: -1 },
      { id: 'juliohn', name: 'ラジオのフリオ', actor: 'reporter', x: 3150, face: -1 }
    ],
    places: [{ id: 'fishfield', name: '雨あがりの野原', x: 3950, verb: 'ひろう' }],
    weather: { drizzle: 7, wind: 3 },
    animals: [['hen', 1500], ['crow', 2600]],
    talk: {
      nelson(S) {
        const f = S.f;
        if (S.back && f.hnd_done) return [['npc', 'normal', 'ことしは、ぼく、ねぼうしなかった！ ……来年も、目覚まし、三つかける。']];
        if (S.back) return [['npc', 'normal', '……また、ねぼうした。']];
        if (f.hnd_done) return [['npc', 'normal', 'ほんとに、ふってた！ ……魚、ぼくの靴にまで、入ってた！']];
        if (f.hnd_ne) return [['npc', 'normal', '鳥と、お日さまより先に、行かないと。']];
        f.hnd_ne = true;
        return [['npc', 'normal', 'ネルソン！ ゆうべの大雨、聞いた？ 大雨のつぎの朝、この町の野原には、魚がふるんだ！'], ['npc', 'normal', 'でも、ぼく、毎年ねぼうして、見たことないんだ。行くと、もう鳥が食べちゃってる。'], ['npc', 'normal', 'お日さまが高くなったら、魚はかわいちゃう。……きょうは、起きられた。いまから行く！']];
      },
      tina(S) {
        const f = S.f;
        if (S.back && f.hnd_done) return [['npc', 'normal', 'ネルソンが、バケツを三つも運んでくれたの。……ことしのスープは、あの子の魚よ。']];
        if (S.back) return [['npc', 'normal', '……ことしは、スープ、作れなかったねえ。']];
        if (f.hnd_done) return [['npc', 'normal', 'さあ、村じゅうのスープを炊くよ。……旅の人も、食べていきな。']];
        if (f.hnd_ti) return [['npc', 'normal', '魚をひろう手が、足りないのよ。']];
        f.hnd_ti = true;
        return [['npc', 'normal', 'ティナだよ。魚のふった朝は、ひろった魚で、村じゅうにスープを炊くの。五十年。'], ['npc', 'normal', 'でも、わたしのひざじゃ、もう、野原をかがんで歩けない。魚をひろう手が、足りないのよ。'], ['npc', 'normal', '旅の人。……信じなくていいから、バケツだけ、持っていってちょうだい。']];
      },
      juliohn(S) {
        const f = S.f;
        if (S.back && f.hnd_done) return [['npc', 'normal', '町のラジオで話したら、だれも信じなかった。……だから、来年は、みんなを連れてくる。']];
        if (S.back) return [['npc', 'normal', '……話だけでも、番組になるさ。']];
        if (f.hnd_done) return [['npc', 'normal', '……マイクで話すのと、ぜんぜん、ちがうな。足が、ぬれてる。']];
        if (f.hnd_ju) return [['npc', 'normal', '話だけなら、ラジオで聞けるのに。']];
        f.hnd_ju = true;
        return [['npc', 'normal', '首都のラジオのフリオだ。「魚のふる町」の番組を作りに、車で来た。……正直、信じちゃいない。'], ['npc', 'normal', '旅の人、歩いて来たのか？ 話だけなら、ラジオで聞けるのに。なんで、わざわざ。'], ['me', '', '（……聞いた話は、自分の足で確かめるまで、半分だけ。オランジェで、そう教わった）']];
      },
      fishfield(S) {
        const f = S.f;
        if (S.back && f.hnd_done) return [['me', '', '（夕方の野原。ぬかるみに、小さな足あとと、長靴の足あとが、たくさん残っている）']];
        if (S.back) return [['me', '', '（夕方の野原。鳥が、何かをついばんでいる）']];
        if (f.hnd_done) return [['me', '', '（手が、魚のにおいになっている）']];
        if (!(f.hnd_ne && f.hnd_ti && f.hnd_ju)) return [['me', '', '（雨あがりの野原。草が、ぬれて光っている）']];
        f.hnd_done = true;
        return [['me', '', '（夜明け。雨あがりの野原に、銀色の小さな魚が、あちこちで、ぴちぴちはねている）'], ['me', '', '（ネルソンが、さけぶ。「ほんとに、ふってた！」……フリオが、マイクを落としそうになる）'], ['me', '', '（みんなで魚をバケツに集める。ティナばあちゃんのところへ運ぶと、もう、なべに火が入っていた）'], ['insight', '', '聞いた話は、歩いて行った朝、目の前で、はねていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 185 帰って話す（行けない人にも、旅がとどく）
  C.push({
    id: 'quisqueyana', shape: '帰って話す', name: 'キスケヤナ', sub: 'ドミノの店の町', time: 'dusk', screens: 5, far: 'harbor_morning', farBack: 'sea_dusk', timeBack: 'night', map: [18.5, -69.9],
    hill: '#3a6a48', ground: ['#b8a888', '#988868', '#c8b898'], tint: 'rgba(255,230,205,.07)', bscale: 1.0,
    props: [['palm', 400, 310], ['wall_flowers', 1350, 90], ['palm', 2350, 320], ['colmado', 3700, 200], ['domino_table', 3990, 65, null, 1], ['old_notebook', 4080, 24, (f, back) => back && f.qsq_done, 1], ['palm', 4600, 310]],
    buildings: [['mx_house', 800, 0.8], ['sea_shop', 1850, 0.75]],
    npcs: [
      { id: 'yunior', name: 'ユニオル', actor: 'backpacker', x: 1000, face: 1 },
      { id: 'mercedes', name: '店のメルセデス', actor: 'market_woman', x: 2100, face: -1 },
      { id: 'feliz', name: 'フェリスじいさん', actor: 'oldman', x: 3150, face: -1 }
    ],
    places: [{ id: 'colmado', name: 'ドミノの卓', x: 3950, verb: 'はなす' }],
    weather: { clear: 8, wind: 2 },
    animals: [['cat_orange', 1500], ['hen', 2600]],
    talk: {
      yunior(S) {
        const f = S.f;
        if (S.back && f.qsq_done && f.msg_lalo && !f.msg_lalo_done) { f.msg_lalo_done = true;
          return [['me', '', '（チロエナで、十年ぶりに帰ってきた人から、ことづけをあずかっている。ユニオルに伝える）'], ['me', '', '（「帰るのは、出ていくより、こわい。でも、いすは、とってある」）'], ['npc', 'normal', '……帰るほうが、こわいの？ ふうん。'], ['npc', 'normal', 'じゃあ、帰ってくるとき、こわくないように、じいちゃんのいす、だれにも座らせないでって、母さんに言っとく。']]; }
        if (S.back && f.qsq_done) return [['npc', 'normal', '来週、出るよ。……じいちゃんに、ノートをもらった。帰ってきたら、書いた話を、ぜんぶ聞かせろって。']];
        if (S.back) return [['npc', 'normal', '……じいちゃん、まだ、口をきいてくれない。']];
        if (f.qsq_done) return [['npc', 'normal', '……じいちゃんが、口をきいた！']];
        if (f.qsq_yu) return [['npc', 'normal', 'じいちゃん、口をきいてくれないんだ。']];
        f.qsq_yu = true;
        return [['npc', 'normal', 'ユニオル。来週、海の向こうの大きな町に、働きに行くんだ。'], ['npc', 'normal', 'じいちゃんは、それを聞いてから、口をきいてくれない。'], ['npc', 'normal', 'じいちゃんは、この町から、一度も出たことがない。……でも、旅の人の話を聞くのは、大好きなんだ。']];
      },
      mercedes(S) {
        const f = S.f;
        if (S.back && f.qsq_done) return [['npc', 'normal', 'ユニオルの部屋に、父さんが、地図をはったのよ。']];
        if (S.back) return [['npc', 'normal', '出発の日が、近いのに。']];
        if (f.qsq_done) return [['npc', 'normal', '父さん、ひさしぶりに、わらってた。']];
        if (f.qsq_me) return [['npc', 'normal', '父さんに、いっぱい話してあげて。']];
        f.qsq_me = true;
        return [['npc', 'normal', 'メルセデスよ。この店のおかみで、ユニオルの母。父さんとユニオル、どっちも頑固で。……出発まで、あと一週間なのに。'], ['npc', 'normal', '旅の人、父さんに、いっぱい話してあげて。父さんは、話を聞いてるときだけ、やさしい顔になるの。']];
      },
      feliz(S) {
        const f = S.f;
        if (S.back && f.qsq_done) return [['npc', 'normal', '旅の人、帰り道か！ ……行った先の話の、つづきを聞かせろ。']];
        if (S.back) return [['npc', 'normal', '行ってしまったら、帰ってこん。']];
        if (f.qsq_done) return [['npc', 'normal', '旅の人の話で、三つ、国を歩いた。……ユニオルの話では、いくつ歩けるかね。']];
        if (f.qsq_fe) return [['npc', 'normal', '話を聞かせろ。わしは、それで、世界を歩いてきた。']];
        f.qsq_fe = true;
        return [['npc', 'normal', 'フェリスだ。この店でドミノを打って、六十年。この町から、出たことがない。'], ['npc', 'normal', '旅の人か。どんな国を通った。話を聞かせろ。わしは、それで、世界を歩いてきた。'], ['npc', 'normal', '……ユニオル？ あいつは、行ってしまったら、帰ってこん。みんな、そうだ。']];
      },
      colmado(S) {
        const f = S.f;
        if (S.back && f.qsq_done) return [['me', '', '（夜のドミノの卓。じいさんの席のよこに、古いノートが一冊、置いてある）']];
        if (S.back) return [['me', '', '（夜のドミノの卓。じいさんが、ひとりで、ドミノをならべている）']];
        if (f.qsq_done) return [['me', '', '（話したぶん、通ってきた国が、近くなった気がする）']];
        if (!(f.qsq_yu && f.qsq_me && f.qsq_fe)) return [['me', '', '（店の前の卓で、年寄りたちが、ドミノを打っている）']];
        f.qsq_done = true;
        return [['me', '', '（ドミノの卓で、フェリスじいさんに、旅の話をする。カモメ号の霧、ヤップナの海の底の石、ナウルナの一日の一周）'], ['me', '', '（じいさんは、目をとじて聞いている。……店の入り口で、ユニオルも、だまって聞いていた）'], ['me', '', '（話しおえると、じいさんが言った。「ユニオル。行ってこい。……そのかわり、帰ってきて、話を聞かせろ」）'], ['insight', '', '行った人が帰って話すと、行けない人にも、旅がとどいた。']];
      }
    }
  });

// ---------------------------------------------------------------- 186 はじめの一歩（理由はなかった。歩きたいから歩いた）
  C.push({
    id: 'bahamana', pace: 'pass', shape: 'はじめの一歩', name: 'バハマナ', sub: '砂の浜の島', time: 'dusk', screens: 5, far: 'beach_noon', farBack: 'sea_morning', timeBack: 'morning', map: [25.0, -77.3],
    hill: '#4a7a68', ground: ['#f0e8d0', '#d0c8b0', '#fff8e0'], tint: 'rgba(255,230,210,.07)', bscale: 1.0,
    props: [['palm', 400, 310], ['bucket', 1350, 40], ['palm', 2350, 320], ['canoe', 3300, 50], ['toddler_steps', 3780, 50, (f, back) => !back], ['footprints_cane', 4000, 18, (f, back) => back && f.bhm_done], ['boat_home', 4400, 170], ['palm', 4700, 310]],
    buildings: [['house_small', 800, 0.75], ['sea_shop', 1850, 0.7]],
    npcs: [
      { id: 'tanisha', name: 'タニシャ', actor: 'girl', x: 1000, face: 1 },
      { id: 'ivy', name: 'アイヴィーばあちゃん', actor: 'granny_apron', x: 2100, face: -1 },
      { id: 'rolle', name: 'ロールじいさん', actor: 'na_elder', x: 3150, face: -1 }
    ],
    places: [{ id: 'sandwalk', name: '夕方の浜', x: 3950, verb: 'みまもる' }],
    weather: { clear: 8, wind: 2 },
    animals: [['hen', 1500], ['dog_spot', 2600]],
    talk: {
      tanisha(S) {
        const f = S.f;
        if (S.back && f.bhm_done) return [['npc', 'normal', 'デオン、もう、走るの。……追いかけるのは、わたしのほう。']];
        if (S.back) return [['npc', 'normal', '……デオン、まだ、すわったまま。']];
        if (f.bhm_done) return [['npc', 'normal', '父さん、見た！ ……泣いてた！']];
        if (f.bhm_ta) return [['npc', 'normal', '父さんの舟が帰るまでに、歩いてほしいの。']];
        f.bhm_ta = true;
        return [['npc', 'normal', 'タニシャ！ 弟のデオンが、もうすぐ歩きそうなの。'], ['npc', 'normal', '父さんは、二か月、漁に出てて、きょうの夕方に帰ってくるの。……はじめの一歩、父さんに見せたいの。'], ['npc', 'normal', 'でも、デオン、立つと、すぐ、すわっちゃうの。']];
      },
      ivy(S) {
        const f = S.f;
        if (S.back && f.bhm_done) return [['npc', 'normal', 'デオンとロールさんが、毎朝、ならんで浜を歩いてるのよ。']];
        if (S.back) return [['npc', 'normal', 'あせらなくていいのよ。']];
        if (f.bhm_done) return [['npc', 'normal', 'ほらね。歩きたくなったら、歩くのよ。']];
        if (f.bhm_iv) return [['npc', 'normal', '歩くのは、歩きたくなったときよ。']];
        f.bhm_iv = true;
        return [['npc', 'normal', 'アイヴィーだよ。タニシャは、あせりすぎ。歩くのは、歩きたくなったときよ。'], ['npc', 'normal', 'あの子は、なんで、あんなに歩きたがるのかね。……理由なんか、ないんだろうけど。'], ['me', '', '（……ぼくは、どうして、歩きはじめたんだっけ）']];
      },
      rolle(S) {
        const f = S.f;
        if (S.back && f.bhm_done) return [['npc', 'normal', '杖を、デオンに取られた。……かわりに、手をつないで歩いとる。']];
        if (S.back) return [['npc', 'normal', '浜を歩くのが、つらくなってきた。']];
        if (f.bhm_done) return [['npc', 'normal', 'わしより、歩くのが、うまいな。']];
        if (f.bhm_ro) return [['npc', 'normal', '足のほうが、先に、行きたがったんだ。']];
        f.bhm_ro = true;
        return [['npc', 'normal', 'ロールだ。毎朝、杖で、この浜を歩いとる。'], ['npc', 'normal', '去年、たおれてな。……歩くのを、もう一回、おぼえなおした。デオンと、同じだ。'], ['npc', 'normal', 'はじめの一歩は、こわかった。……でも、足のほうが、先に、行きたがったんだ。']];
      }
      ,
      sandwalk(S) {
        const f = S.f;
        if (S.back && f.bhm_done) return [['me', '', '（朝の浜。小さな足あとと、大きな足あとと、杖のあとが、ならんで続いている）']];
        if (S.back) return [['me', '', '（朝の浜。波が、砂をならしている）']];
        if (f.bhm_done) return [['me', '', '（砂の上に、小さな足あとが、五つ）']];
        if (!(f.bhm_ta && f.bhm_iv && f.bhm_ro)) return [['me', '', '（夕方の浜。沖のほうに、小さな舟の影が見える）']];
        f.bhm_done = true;
        return [['me', '', '（夕方の浜。タニシャが、弟の手をはなす。……一歩、二歩。すとんと、しりもち）'], ['me', '', '（ロールじいさんが、杖をおいて、しゃがむ。「ほら、ここまで」……デオンが、また立ちあがる）'], ['me', '', '（三歩、四歩、五歩。……ちょうど、沖から、父さんの舟が帰ってきた）'], ['insight', '', 'はじめの一歩に、理由はなかった。歩きたいから、歩いていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 187 わからないから行ってみる（言いかけて、とまる）
  C.push({
    id: 'surinana', pace: 'pass', shape: 'わからないから行ってみる', name: 'スリナナ', sub: '川のほとりの木の町', time: 'dusk', screens: 5, far: 'mangrove_noon', farBack: 'river_bridge_night', timeBack: 'night', map: [5.8, -55.2],
    hill: '#3a5a48', ground: ['#8a8a68', '#6a6a50', '#9a9a78'], tint: 'rgba(255,230,205,.07)', bscale: 1.0,
    props: [['palm', 400, 300], ['stool', 1350, 40], ['tree_green', 2350, 270], ['pier', 3300, 70], ['river_desk', 3950, 70, null, 1], ['river_ferry', 4400, 75], ['palm', 4650, 300]],
    buildings: [['white_mansion', 800, 0.7], ['house_large', 1850, 0.7]],
    npcs: [
      { id: 'dewin', name: 'デウィン', actor: 'sa_schoolboy', x: 1000, face: 1 },
      { id: 'sita', name: 'シタばあちゃん', actor: 'sari', x: 2100, face: -1 },
      { id: 'kwasi', name: '川の渡し舟のクワシ', actor: 'sailor_boy', x: 3150, face: -1 }
    ],
    places: [{ id: 'essaydesk', name: '川べりの机', x: 3950, verb: 'かく' }],
    weather: { clear: 7, drizzle: 3 },
    animals: [['cat_white', 1500], ['crow', 2600]],
    talk: {
      dewin(S) {
        const f = S.f;
        if (S.back && f.srn_done) return [['npc', 'normal', '作文、先生がクラスで読んだんだ。……「わからないから、行ってみたい」って。みんな、わらわなかった。']];
        if (S.back) return [['npc', 'normal', '……作文、まだ、白いまま。']];
        if (f.srn_done) return [['npc', 'normal', '書けた！ ……答えになってないけど、ほんとうのことだから。']];
        if (f.srn_de) return [['npc', 'normal', '「なんで？」って聞かれたら、こまるんだ。']];
        f.srn_de = true;
        return [['npc', 'normal', 'デウィン。あしたの朝までに、作文を書かなきゃいけないんだ。「大きくなったら、何がしたいか」。'], ['npc', 'normal', 'ぼく、「旅」って書きたい。……でも、先生は、ぜったい「なんで？」って聞くんだ。'], ['npc', 'normal', 'わかんないよ、なんでかなんて。……ねえ、旅の人は、なんで旅をしてるの？']];
      },
      sita(S) {
        const f = S.f;
        if (S.back && f.srn_done) return [['npc', 'normal', 'デウィンの作文、写して、わたしの父さんの写真のうらに、はっておいたの。']];
        if (S.back) return [['npc', 'normal', '……聞いておけば、よかった。']];
        if (f.srn_done) return [['npc', 'normal', 'わからないから、行ってみる。……父さんも、きっと、そうだったのね。']];
        if (f.srn_si) return [['npc', 'normal', 'なんで来たのか、聞く前に、死んじゃったの。']];
        f.srn_si = true;
        return [['npc', 'normal', 'シタよ。デウィンのばあちゃん。……わたしの父さんは、海のずっと向こうから、船でこの国に来たの。'], ['npc', 'normal', 'なんで来たのか、聞く前に、死んじゃったの。……ずっと、聞いておけばよかったと思ってる。'], ['npc', 'normal', 'だから、デウィンの「なんで」は、ちゃんと書かせてあげたいの。']];
      },
      kwasi(S) {
        const f = S.f;
        if (S.back && f.srn_done) return [['npc', 'normal', 'デウィンが、舟に乗りに来た。……向こう岸に何があるか、わからないから、だとさ。']];
        if (S.back) return [['npc', 'normal', '向こう岸に、待っとる人がおる。']];
        if (f.srn_done) return [['npc', 'normal', 'なんだ、答えが出たのか。……わしのより、むずかしいな。']];
        if (f.srn_kw) return [['npc', 'normal', '向こう岸に、待っとる人がおるからさ。']];
        f.srn_kw = true;
        return [['npc', 'normal', '渡し舟のクワシだ。この川を、行ったり来たり、三十年。'], ['npc', 'normal', 'なんで行ったり来たりするかって？ ……向こう岸に、待っとる人がおるからさ。かんたんだ。'], ['npc', 'normal', '旅の人の道は、向こう岸が、見えんのだろう。……そりゃ、答えにくいわな。']];
      },
      essaydesk(S) {
        const f = S.f;
        if (S.back && f.srn_done) return [['me', '', '（夜の川べりの机。消しゴムのかすが、少しだけ、のこっている）']];
        if (S.back) return [['me', '', '（夜の川べりの机。白い紙が、風にめくれている）']];
        if (f.srn_done) return [['me', '', '（言いかけた答えの、つづきが、まだ、胸の中にある）']];
        if (!(f.srn_de && f.srn_si && f.srn_kw)) return [['me', '', '（川べりの机に、白い紙と、短い鉛筆が一本）']];
        f.srn_done = true;
        return [['me', '', '（川べりの机で、デウィンが鉛筆をにぎる。「旅の人は、なんで歩くの？」）'], ['me', '', '（「聞いた話を、確かめに……」と言いかけて、とまる。それだけじゃない気がする。……まだ、うまく言えない）'], ['me', '', '（デウィンが、うなずいて、書く。「まだ、わからないから、行ってみたい」……シタばあちゃんが、目をほそめる）'], ['insight', '', 'わからないから、行ってみる。それも、歩く理由だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 188 三つの国のさかいの石（なぜ歩くのかに、答える）
  C.push({
    id: 'roraimana', pace: 'dense', shape: 'なぜ歩くのかに答える', name: 'ロライマナ', sub: '三つの国のさかいの山', time: 'morning', screens: 5, far: 'mesa_noon', farBack: 'sea_of_clouds_night', timeBack: 'dusk', map: [5.2, -60.8],
    hill: '#4a4a40', ground: ['#5a5a50', '#3a3a30', '#6a6a60'], tint: 'rgba(225,230,240,.10)', bscale: 1.0,
    props: [['rock2', 400, 110], ['rock_moss', 1350, 90], ['rock', 2350, 80], ['tepui_rocks', 3300, 140], ['pebble_toad', 3620, 24], ['porter_basket', 1160, 55], ['triple_marker', 3960, 105, null, 1], ['rock_moss', 4550, 100]],
    buildings: [],
    npcs: [
      { id: 'yanik', name: '荷運び見習いのヤニク', actor: 'chullo', x: 1000, face: 1, when: (f, back) => !(back && f._end && f.rrm_done) },
      { id: 'yanik2', name: '荷運び見習いのヤニク', actor: 'chullo', x: 350, face: 1, when: (f, back) => back && f._end && f.rrm_done }, // 見送り（帰り道）
      { id: 'tewa', name: 'テワじいさん', actor: 'andean_man', x: 2100, face: -1 },
      { id: 'helena', name: 'カエル学者のヘレナ', actor: 'researcher', x: 3150, face: -1 }
    ],
    places: [{ id: 'triplepoint', name: '三つの国のさかいの石', x: 3950, verb: 'こたえる' }],
    weather: { fog: 7, drizzle: 3 },
    weatherBack: { clear: 7, wind: 3 },
    animals: [['crow', 1500]],
    talk: {
      yanik2(S) {
        return [['me', '', '（山をおりる道の入り口で、ヤニクが、空の背負いかごを持って待っている）'], ['npc', 'normal', 'あの日の答え、ぼくも使ってるよ。「なんで荷運びになるの」って聞かれたら。'], ['npc', 'normal', '旅の人の荷物、ふもとまで、かつがせて。……見習いの、最初のお客さん。'], ['me', '', '（かばんをあずける。ヤニクが、うれしそうに、先に立って歩いていく）']];
      },
      yanik(S) {
        const f = S.f;
        if (S.back && f.rrm_done) return [['npc', 'normal', 'あの日の答え、ぼくも使っていい？ ……おじいちゃんに「なんで荷運びになる」って聞かれて、そう言ったんだ。']];
        if (S.back) return [['npc', 'normal', '……てっぺんは、きょうも、霧。']];
        if (f.rrm_done) return [['npc', 'normal', '……晴れた！ 三つの国、ぜんぶ見えた！']];
        if (f.rrm_ya) return [['npc', 'normal', 'お客さんは、みんな、何しに来るんだろう。']];
        f.rrm_ya = true;
        return [['npc', 'normal', 'ヤニク！ 荷運びの見習いだよ。お客さんの荷物をかついで、この台の形の山を、三日でのぼるんだ。'], ['npc', 'normal', 'てっぺんには、三つの国がくっつく石があるんだ。でも、いつも霧で、何も見えないの。'], ['npc', 'normal', 'お客さんは、みんな、何しに来るんだろう。……荷物は、重いのに。']];
      },
      tewa(S) {
        const f = S.f;
        if (S.back && f.rrm_done) return [['npc', 'normal', 'ヤニクが、晴れた頂上を見た。……わしより、運がいい。']];
        if (S.back) return [['npc', 'normal', '山は、見せたいときにしか、見せん。']];
        if (f.rrm_done) return [['npc', 'normal', '霧が、あんたの答えを、待っとったな。']];
        if (f.rrm_te) return [['npc', 'normal', '晴れるのは、ほんの何分かだ。']];
        f.rrm_te = true;
        return [['npc', 'normal', 'テワだ。四十年、この山の荷を運んだ。……晴れた頂上を見たのは、一度だけだ。'], ['npc', 'normal', '晴れるのは、ほんの何分か。あしたの朝には、山をおりる。'], ['npc', 'normal', 'ヤニクは、まだ一度も見とらん。……見せてやりたいが、こればかりは、山しだいだ。']];
      },
      helena(S) {
        const f = S.f;
        if (S.back && f.rrm_done) return [['npc', 'normal', 'あなたの答え、ノートに書いておいたわ。……カエルの記録の、となりに。']];
        if (S.back) return [['npc', 'normal', 'カエルは、きょうも、岩のすきまにいたわ。']];
        if (f.rrm_done) return [['npc', 'normal', '答えたわね。……わたしも、カエルに会いに、来年も歩くわ。']];
        if (f.rrm_he) return [['npc', 'normal', 'あなたも、何かに会いに来たんでしょう。']];
        f.rrm_he = true;
        return [['npc', 'normal', 'ヘレナよ。この山の上にしかいない、小さな黒いカエルを、三十年、調べてるの。'], ['npc', 'normal', '三日かけて、カエル一ぴきに会いに来るの。……人に話すと、わらわれるわ。'], ['npc', 'normal', '旅の人は？ ……あなたも、何かに会いに来たんでしょう。'], ['me', '', '（……答えは、もう、ほとんど、わかっている気がする）']];
      },
      triplepoint(S) {
        const f = S.f;
        if (S.back && f.rrm_done) return [['me', '', '（夕方のさかいの石。三つの国の森の上に、雲が、ゆっくり流れている）']];
        if (S.back) return [['me', '', '（夕方のさかいの石。霧で、何も見えない）']];
        if (f.rrm_done) return [['me', '', '（足の下に、三つの国が、まだ広がっている）']];
        if (!(f.rrm_ya && f.rrm_te && f.rrm_he)) return [['me', '', '（霧の中に、四角い石の印が、ぽつんと立っている）']];
        f.rrm_done = true;
        return [['me', '', '（三つの国のさかいの石の上。霧の中で、ヤニクが聞く。「旅の人は、なんで歩くの？」）'], ['me', '', '（今度は、答えられた。「聞いた話を、自分の足で確かめに行って、帰って、だれかに話すため」）'], ['me', '', '（「……それから、たぶん、歩くのが好きだから」）'], ['me', '', '（そのとき、霧が、さあっと晴れた。三つの国の森と川が、足の下に、どこまでも広がっていた）'], ['insight', '', 'なぜ歩くのか。行って、確かめて、帰って、話すため。それと、歩くのが好きだから。']];
      }
    }
  });

// ---------------------------------------------------------------- 189 帰りたくなる場所（馬は、どこまで走っても知っている）
  C.push({
    id: 'pampana', pace: 'dense', shape: '帰りたくなる場所', name: 'パンパナ', sub: '地平線の草原', time: 'dusk', screens: 5, far: 'wheat_noon', farBack: 'steppe_night', timeBack: 'night', map: [-36.6, -61.5],
    hill: '#6a7a48', ground: ['#a8a070', '#888050', '#b8b080'], tint: 'rgba(255,230,200,.07)', bscale: 1.0,
    props: [['haystack', 450, 110], ['nofence', 1350, 60], ['haystack', 2350, 120], ['nofence', 3300, 60], ['pickup_truck', 2300, 70, (f, back) => !back], ['ombu_tree', 4050, 320], ['horse_luna', 3760, 95, (f, back) => !back && f.pmp_done], ['nofence', 4650, 60]],
    buildings: [['ar_estancia', 800, 0.75], ['stable', 1850, 0.75]],
    npcs: [
      { id: 'solpa', name: 'ソル', actor: 'farmgirl', x: 1000, face: 1 },
      { id: 'paula', name: 'パウラ（ソルの母さん）', actor: 'ranchwife', x: 2100, face: -1 },
      { id: 'anselmopa', name: 'アンセルモじいさん', actor: 'cowboy', x: 3150, face: -1 }
    ],
    places: [{ id: 'querencia', name: '一本の木の下', x: 3950, verb: 'まつ' }],
    weather: { clear: 7, wind: 3 },
    animals: [['horse', 1600], ['cow', 2700]],
    talk: {
      solpa(S) {
        const f = S.f;
        if (S.back && f.pmp_done) return [['npc', 'normal', 'ルナは、毎晩、あの木の下で寝てるの。……わたしも、ときどき、となりで。']];
        if (S.back) return [['npc', 'normal', '……ルナ、帰ってこない。']];
        if (f.pmp_done) return [['npc', 'normal', 'ルナ！ ……ほんとに、帰ってきた！']];
        if (f.pmp_so) return [['npc', 'normal', '日が暮れたら、もう、見つからない。']];
        f.pmp_so = true;
        return [['npc', 'normal', 'ソル。……ゆうべの嵐で、わたしの馬のルナが、柵をこえて、どこかへ行っちゃったの。'], ['npc', 'normal', 'この草原は、どっちを見ても、地平線。日が暮れたら、もう、見つからない。'], ['npc', 'normal', 'じいちゃんは「待っていれば、帰ってくる」って。……そんなの、信じられない。']];
      },
      paula(S) {
        const f = S.f;
        if (S.back && f.pmp_done) return [['npc', 'normal', 'トラックで探さなくて、よかった。……馬のほうが、道を知ってたのね。']];
        if (S.back) return [['npc', 'normal', 'トラックで、もう一回、探してくる。']];
        if (f.pmp_done) return [['npc', 'normal', '……父さんの言うとおりだった。くやしいけど。']];
        if (f.pmp_pa) return [['npc', 'normal', '待ってるだけなんて、できないわ。']];
        f.pmp_pa = true;
        return [['npc', 'normal', 'パウラよ。ソルの母。……トラックで、もう三時間、探してるの。'], ['npc', 'normal', '父さんは、木の下で待てばいいって言うけど……待ってるだけなんて、できないわ。'], ['npc', 'normal', 'ガソリンも、あと少し。……日が暮れる前に、もう一回りだけ。']];
      },
      anselmopa(S) {
        const f = S.f;
        if (S.back && f.pmp_done) return [['npc', 'normal', '旅の人の、帰りたくなる場所は、どこだね。……ほう、花野の村か。いい名だ。']];
        if (S.back) return [['npc', 'normal', '馬は、帰りたくなる場所を、知っとる。']];
        if (f.pmp_done) return [['npc', 'normal', 'な。……どこまで走っても、ここに帰ってくる。']];
        if (f.pmp_an) return [['npc', 'normal', '馬には、帰りたくなる場所がある。']];
        f.pmp_an = true;
        return [['npc', 'normal', 'アンセルモだ。この草原で、牛を追って五十年。'], ['npc', 'normal', '馬にはな、帰りたくなる場所がある。ルナのは、あの一本の木の下だ。子馬のころから、あそこで寝とった。'], ['npc', 'normal', '旅の人にも、あるだろう。……帰りたくなる場所が。'], ['me', '', '（……ある。花野の村の、花の原っぱだ）']];
      },
      querencia(S) {
        const f = S.f;
        if (S.back && f.pmp_done) return [['me', '', '（朝の一本の木の下。草が、馬の形に、まるくへこんでいる）'], ['me', '', '（地平線まで、草と風。……モンゴーラの馬は、風の日には走らなかった。ここの馬は、風の中を帰ってくる）']];
        if (S.back) return [['me', '', '（朝の一本の木の下。だれも、いない）'], ['me', '', '（地平線まで、草と風。……モンゴーラの馬は、風の日には走らなかった。ここの馬は、風の中を帰ってくる）']];
        if (f.pmp_done) return [['me', '', '（木の下で、ルナが、草を食べている）']];
        if (!(f.pmp_so && f.pmp_pa && f.pmp_an)) return [['me', '', '（地平線まで草原。そのまん中に、大きな木が一本だけ、立っている）']];
        f.pmp_done = true;
        return [['me', '', '（ソルとならんで、一本の木の下にすわる。日が、地平線に近づいていく）'], ['me', '', '（夕日のまん中に、小さな点。……だんだん大きくなる。馬だ。たてがみを、風になびかせて）'], ['me', '', '（ルナは、まっすぐ木の下まで来て、立ちどまった。ソルが、首にだきつく。トラックの音が、遠くで止まった）'], ['insight', '', 'どんなに遠くまで走っても、馬は、帰りたくなる場所を知っていた。']];
      }
    }
  });

// ---------------------------------------------------------------- 190 歌の中のふるさと（行ったことのないふるさとが、歌にはある）
  C.push({
    id: 'gaimana', pace: 'pass', shape: '歌の中のふるさと', name: 'ガイマナ', sub: '遠いふるさとのお茶の町', time: 'dusk', screens: 5, far: 'valley', farBack: 'steppe_night', timeBack: 'night', map: [-43.3, -65.5],
    hill: '#7a7a58', ground: ['#a89878', '#887858', '#b8a888'], tint: 'rgba(255,235,215,.07)', bscale: 1.0,
    props: [['tree_green', 400, 260], ['wall_flowers', 1350, 90], ['tree_autumn', 2350, 260], ['tea_set', 3700, 65], ['song_stage', 4080, 100, null, 1], ['tree_green', 4600, 260]],
    buildings: [['uk_terrace', 800, 0.75], ['house_large', 1850, 0.7], ['tea_house', 3850, 0.8]],
    npcs: [
      { id: 'rhian', name: 'リアン', actor: 'braidgirl', x: 1000, face: 1 },
      { id: 'gwen', name: 'グウェンばあちゃん', actor: 'granny_nordic', x: 2100, face: -1 },
      { id: 'hughes', name: 'お茶の家のヒューズさん', actor: 'innkeeper', x: 3150, face: -1 }
    ],
    places: [{ id: 'teasong', name: 'お茶の家の歌の集まり', x: 3950, verb: 'きく' }],
    weather: { clear: 7, wind: 3 },
    animals: [['sheep', 1500], ['crow', 2600]],
    talk: {
      rhian(S) {
        const f = S.f;
        if (S.back && f.gmn_done) return [['npc', 'normal', '来年も、歌うことにしたの。……ばあちゃんに、つぎの歌も、教わってる。']];
        if (S.back) return [['npc', 'normal', '……歌わなかった。']];
        if (f.gmn_done) return [['npc', 'normal', '……声、ふるえてたでしょ。でも、さいごまで、歌った。']];
        if (f.gmn_rh) return [['npc', 'normal', 'わたしのふるさとは、ここなのに。']];
        f.gmn_rh = true;
        return [['npc', 'normal', 'リアン。この町は、百五十年前に、海の向こうの遠い国から来た人たちが、つくったの。'], ['npc', 'normal', '今夜、歌の集まりがあって、むかしのことばの歌を歌うの。……ばあちゃんは、声が出なくなって、ことしは歌えない。'], ['npc', 'normal', 'あの歌をおぼえてるのは、わたしだけ。……でも、わたしのふるさとは、ここなのに。知らない国の歌なんて。']];
      },
      gwen(S) {
        const f = S.f;
        if (S.back && f.gmn_done) return [['npc', 'normal', '（声の出ない口で、ゆっくり、「ありがとう」と動かす）']];
        if (S.back) return [['npc', 'normal', '（だまって、窓の外を見ている）']];
        if (f.gmn_done) return [['npc', 'normal', '（目をとじて、うなずいている）']];
        if (f.gmn_gw) return [['npc', 'normal', '（紙に書く。「リアンに、むりは、させないで」）']];
        f.gmn_gw = true;
        return [['me', '', '（おばあさんが、声の出ない口で、ほほえむ。紙に、ゆっくり字を書いてくれる）'], ['npc', 'normal', '（「六十年、毎年、あの歌を歌ってきたの。ことしは、声が出ない」）'], ['npc', 'normal', '（「リアンに、むりは、させないで。……あの子の、ふるさとは、ここだから」）']];
      },
      hughes(S) {
        const f = S.f;
        if (S.back && f.gmn_done) return [['npc', 'normal', '来年、あっちの国から、お客が来るそうだ。……この町の歌を聞きにな。']];
        if (S.back) return [['npc', 'normal', '……お茶は、きょうも、四時だ。']];
        if (f.gmn_done) return [['npc', 'normal', '……口ずさんじまった。行ったこともない国の歌なのにな。']];
        if (f.gmn_hu) return [['npc', 'normal', '行ったことはない。でも、毎日、お茶をいれとる。']];
        f.gmn_hu = true;
        return [['npc', 'normal', 'お茶の家のヒューズだ。ひいひいじいさんの国の作り方で、毎日、四時にお茶をいれとる。'], ['npc', 'normal', 'あっちの国？ ……行ったことはない。写真で見ただけだ。'], ['me', '', '（ぼくには、帰れるふるさとがある。花野の村は、地図の上に、ちゃんとある）']];
      },
      teasong(S) {
        const f = S.f;
        if (S.back && f.gmn_done) return [['me', '', '（夜のお茶の家。窓の中で、リアンとばあちゃんが、ならんで、歌の紙をめくっている）']];
        if (S.back) return [['me', '', '（夜のお茶の家。窓に、あかりがひとつ）']];
        if (f.gmn_done) return [['me', '', '（耳の奥に、まだ、知らないことばの歌がのこっている）']];
        if (!(f.gmn_rh && f.gmn_gw && f.gmn_hu)) return [['me', '', '（お茶の家に、町の人が集まりはじめている）']];
        f.gmn_done = true;
        return [['me', '', '（夕方の歌の集まり。リアンが立ちあがって、ばあちゃんの古いことばの歌を、小さな声で歌いはじめる）'], ['me', '', '（年寄りたちが、目をとじる。ヒューズさんが、そっと、いっしょに口ずさむ）'], ['me', '', '（歌がおわると、グウェンばあちゃんが、声の出ない口で、ありがとう、と動かした）'], ['insight', '', '行ったことのないふるさとが、歌の中には、ちゃんとあった。']];
      }
    }
  });

// ---------------------------------------------------------------- 191 ペンギンの帰る浜（何千キロ泳いでも、巣穴まで歩いて帰る）
  C.push({
    id: 'tombona', pace: 'dense', shape: 'ペンギンの帰る浜', name: 'トンボナ', sub: 'ペンギンの帰る浜', time: 'dusk', screens: 5, far: 'sea_dusk', farBack: 'sea_morning', timeBack: 'morning', map: [-44.0, -65.2],
    hill: '#7a7a60', ground: ['#b8a888', '#988868', '#c8b898'], tint: 'rgba(255,235,215,.06)', bscale: 1.0,
    props: [['bush', 400, 60], ['rock2', 1350, 90], ['bush', 2300, 60], ['penguin', 2450, 50], ['signboard', 3300, 80], ['penguin_burrows', 4050, 85], ['penguin_ringed', 3740, 55, (f, back) => !back && f.ptb_done], ['penguin_chick', 4300, 38, (f, back) => back && f.ptb_done, 1], ['rock2', 4700, 90]],
    buildings: [['house_small', 800, 0.7]],
    npcs: [
      { id: 'camila', name: '見まもり番見習いのカミラ', actor: 'scout', x: 1000, face: 1 },
      { id: 'marco', name: '漁師のマルコ', actor: 'island_fisher', x: 2100, face: -1 },
      { id: 'ruben', name: '見まもり番のルベン', actor: 'ca_elder', x: 3150, face: -1 }
    ],
    places: [{ id: 'burrow', name: '百一番の巣穴', x: 3950, verb: 'まつ' }, { id: 'guardhut', name: '見まもり番の小屋', x: 900, verb: 'のぞく', when: (f, back) => back && f._end }], // 小屋は帰り道だけ
    weather: { clear: 6, wind: 4 },
    animals: [['crow', 1500]],
    talk: {
      camila(S) {
        const f = S.f;
        if (S.back && f.ptb_done) return [['npc', 'normal', '百一番に、ひなが生まれたの！ ……ルベンさん、泣いてた。']];
        if (S.back) return [['npc', 'normal', '……百一番、まだ。']];
        if (f.ptb_done) return [['npc', 'normal', '帰ってきた！ ……二十年目も、ちゃんと。']];
        if (f.ptb_ca) return [['npc', 'normal', '巣の季節が、もうすぐ、おわっちゃう。']];
        f.ptb_ca = true;
        return [['npc', 'normal', 'カミラ。ペンギンの見まもり番の見習いよ。この浜には、毎年、何十万羽ものペンギンが、遠い海から、同じ巣穴に帰ってくるの。'], ['npc', 'normal', 'でも、足環の「百一番」のおばあちゃんペンギンが、まだ帰ってこないの。二十年、毎年、いちばんに帰ってきたのに。'], ['npc', 'normal', '巣の季節が、もうすぐ、おわっちゃう。……きょう来なかったら、もう、ことしは来ない。']];
      },
      marco(S) {
        const f = S.f;
        if (S.back && f.ptb_done) return [['npc', 'normal', '沖で、百一番が、ひなに泳ぎを教えとった。……わしの舟のよこでな。']];
        if (S.back) return [['npc', 'normal', '沖には、何もおらんかった。']];
        if (f.ptb_done) return [['npc', 'normal', '沖で見たのは、やっぱり、あいつだったか。']];
        if (f.ptb_ma) return [['npc', 'normal', 'ずいぶん、ゆっくり泳いどった。']];
        f.ptb_ma = true;
        return [['npc', 'normal', '漁師のマルコだ。……百一番？ 足環のついたやつなら、けさ、沖の岩で一羽見たぞ。'], ['npc', 'normal', 'ずいぶん、ゆっくり泳いどった。……年寄りの泳ぎだ。'], ['npc', 'normal', 'わしも、もう、若いころほど、沖まで出られん。……わかるよ、あの泳ぎ。']];
      },
      ruben(S) {
        const f = S.f;
        if (S.back && f.ptb_done) return [['npc', 'normal', '来年も、待つ。……わしのほうが、先にいなくなるかもしれんがな。']];
        if (S.back) return [['npc', 'normal', '番は、ことしで、やめる。']];
        if (f.ptb_done) return [['npc', 'normal', '……番、やめられんな。']];
        if (f.ptb_ru) return [['npc', 'normal', 'あいつが帰らんかったら、わしも、番をやめる。']];
        f.ptb_ru = true;
        return [['npc', 'normal', '見まもり番のルベンだ。百一番に足環をつけたのは、わしだ。二十年前の、この浜でな。'], ['npc', 'normal', 'ペンギンも、年をとる。……あいつが帰らんかったら、わしも、番をやめようと思っとる。'], ['me', '', '（……花野の村の、ぼくの家の戸も、ぼくが帰るのを、待っているだろうか）']];
      },
      guardhut(S) {
        const f = S.f;
        return [['me', '', '（見まもり番の小屋の戸が、あいている。壁に、二十年ぶんの、帰ってきた日の表）'], ...(f.ptb_done ? [['me', '', '（いちばん新しい行。「百一番、帰る。ひな一羽」。字が、少しふるえている）']] : [['me', '', '（いちばん新しい行の「百一番」のところだけ、まだ、空いている）']]), ['me', '', '（……ぼくが帰る日も、だれかが、どこかに書くのだろうか）']];
      },
      burrow(S) {
        const f = S.f;
        if (S.back && f.ptb_done) return [['me', '', '（朝の巣穴。入り口から、灰色の小さな頭が、のぞいている）']];
        if (S.back) return [['me', '', '（朝の巣穴。入り口に、風で砂がつもっている）']];
        if (f.ptb_done) return [['me', '', '（巣穴の中から、二羽の声が、かわるがわる聞こえる）']];
        if (!(f.ptb_ca && f.ptb_ma && f.ptb_ru)) return [['me', '', '（茂みの根もとに、ペンギンの巣穴が、いくつも口をあけている）']];
        f.ptb_done = true;
        return [['me', '', '（夕方、百一番の巣穴の前で、カミラとルベンと待つ。まわりの巣穴から、ペンギンの鳴き声）'], ['me', '', '（波打ちぎわから、一羽、よちよちと上がってくる。……足に、色あせた輪。百一番だ）'], ['me', '', '（百一番は、まっすぐ自分の巣穴まで歩いてきて、もぐりこんだ。中から、もう一羽の声が、こたえた）'], ['insight', '', '何千キロ泳いでも、ペンギンは、自分の巣穴まで、歩いて帰ってきた。']];
      }
    }
  });

// ---------------------------------------------------------------- 192 氷の壁の音（三百年歩いてきた氷が、ふるさとの音を立てる）
  C.push({
    id: 'peritona', pace: 'pass', shape: '氷の壁の音', name: 'ペリトナ', sub: '氷の壁の湖', time: 'dusk', screens: 5, far: 'drift_ice_morning', farBack: 'snow_peaks_noon', timeBack: 'morning', map: [-50.5, -73.0],
    hill: '#5a6a78', ground: ['#8a8a78', '#6a6a58', '#9a9a88'], tint: 'rgba(220,235,255,.08)', bscale: 1.0,
    props: [['pine', 400, 260], ['rock_moss', 1350, 90], ['pine', 2300, 270], ['signboard', 3300, 80], ['stool2', 3800, 40], ['glacier_wall', 4450, 250], ['ice_fall', 4250, 150, (f, back) => !back && f.prt_done, 1]],
    buildings: [['lumber_hut', 800, 0.75]],
    npcs: [
      { id: 'ema', name: 'エマ', actor: 'kg_girl', x: 1000, face: 1 },
      { id: 'valeria', name: 'ガイドのバレリア', actor: 'postwoman', x: 2100, face: -1 },
      { id: 'augusto', name: 'アウグストじいさん', actor: 'oldsmith', x: 3150, face: -1 }
    ],
    places: [{ id: 'icewall', name: '氷の壁の見はらし', x: 3950, verb: 'まつ' }],
    weather: { clear: 6, wind: 3, snow: 1 },
    animals: [['crow', 1500]],
    talk: {
      ema(S) {
        const f = S.f;
        if (S.back && f.prt_done) return [['npc', 'normal', 'おじいちゃんと、来年も来る約束したの。こんどは、テントで、夜の音も聞くの。']];
        if (S.back) return [['npc', 'normal', '……氷、落ちなかった。']];
        if (f.prt_done) return [['npc', 'normal', 'おじいちゃん、泣いてた。……でも、わらってた。']];
        if (f.prt_em) return [['npc', 'normal', 'あしたの朝には、帰りのバスなの。']];
        f.prt_em = true;
        return [['npc', 'normal', 'エマ。おじいちゃんと、氷の壁を見に来たの。遠い町から、バスで二日。'], ['npc', 'normal', 'おじいちゃんは、子どものころ、ここに住んでたんだって。氷が湖に落ちる音を、もう一回、聞きたいって。'], ['npc', 'normal', 'でも、いつ落ちるか、だれにもわからないの。……あしたの朝には、帰りのバス。']];
      },
      valeria(S) {
        const f = S.f;
        if (S.back && f.prt_done) return [['npc', 'normal', '待つお客さんが、少しふえたの。「氷が落ちるまで、帰らない」って。']];
        if (S.back) return [['npc', 'normal', '閉める時間よ。']];
        if (f.prt_done) return [['npc', 'normal', '閉めるの、ちょっとおくれたわ。……いいの、待つ人のためだから。']];
        if (f.prt_va) return [['npc', 'normal', '氷は、待つ人にしか、落ちないのに。']];
        f.prt_va = true;
        return [['npc', 'normal', 'ガイドのバレリアよ。この氷は、山の上にふった雪が、三百年かけて、ここまで歩いてきたもの。'], ['npc', 'normal', 'みんな、写真をとったら、すぐ帰っちゃうの。……氷は、待つ人にしか、落ちないのに。'], ['npc', 'normal', '見はらしは、日が沈んだら、閉めなきゃいけないの。']];
      },
      augusto(S) {
        const f = S.f;
        if (S.back && f.prt_done) return [['npc', 'normal', 'また来てしまった。……あの音が、呼ぶんだ。']];
        if (S.back) return [['npc', 'normal', '音は、もう、残っとらんのかもしれん。']];
        if (f.prt_done) return [['npc', 'normal', '家はなくても、音は、残っとった。']];
        if (f.prt_au) return [['npc', 'normal', 'あの音だけは、残っとるはずだ。']];
        f.prt_au = true;
        return [['npc', 'normal', 'アウグストだ。七十年ぶりに、ふるさとに帰ってきた。'], ['npc', 'normal', '子どものころ、夜中に、氷の落ちる音で目がさめた。……雷みたいな音でな。'], ['npc', 'normal', 'ふるさとの家は、もうない。……でも、あの音だけは、残っとるはずだ。'], ['me', '', '（……七十年。ぼくが花野の村に帰るとき、何が、残っているだろう）']];
      },
      icewall(S) {
        const f = S.f;
        if (S.back && f.prt_done) return [['me', '', '（朝の見はらし。湖に、青い氷のかけらが、いくつも、うかんでいる）']];
        if (S.back) return [['me', '', '（朝の見はらし。氷の壁は、しずかだ）']];
        if (f.prt_done) return [['me', '', '（湖に、氷の波紋が、まだ、ひろがっている）']];
        if (!(f.prt_em && f.prt_va && f.prt_au)) return [['me', '', '（湖の向こうに、青い氷の壁が、どこまでも続いている）']];
        f.prt_done = true;
        return [['me', '', '（夕方まで、三人で、青い氷の壁を見つめる。何も起きない。ほかの人は、みんな帰っていった）'], ['me', '', '（日が沈むころ、ぴしっ、と音がした。……大きな氷のかたまりが、ゆっくりかたむいて、湖に落ちる。雷みたいな音）'], ['me', '', '（アウグストじいさんが、目をとじた。「……これだ。ふるさとの音だ」）'], ['insight', '', '三百年歩いてきた氷が、ふるさとの音を立てて、湖に帰った。']];
      }
    }
  });

// ---------------------------------------------------------------- 193 とってあるいす（帰ってくる人のいすは、十年とってあった）
  C.push({
    id: 'chiloena', shape: 'とってあるいす', name: 'チロエナ', sub: '杭の上の家の島', time: 'dusk', screens: 5, far: 'sea_dusk', farBack: 'harbor_morning', timeBack: 'morning', map: [-42.5, -73.8],
    hill: '#3a5a48', ground: ['#8a8a70', '#6a6a58', '#9a9a80'], tint: 'rgba(225,235,245,.07)', bscale: 1.0,
    props: [['pine', 400, 260], ['canoe', 1350, 50], ['pine', 2350, 270], ['kept_chair', 3760, 55], ['tidal_flat', 3980, 26, (f, back) => !back], ['palafito', 4250, 240], ['canoe', 4600, 50]],
    buildings: [['sea_stilt', 800, 0.8], ['stilt_house', 1850, 0.75]],
    npcs: [
      { id: 'catalina', name: 'カタリナ', actor: 'schoolgirl', x: 1000, face: 1 },
      { id: 'teresa', name: 'テレサばあちゃん', actor: 'herbgranny', x: 2100, face: -1 },
      { id: 'hernan', name: 'エルナンじいさん', actor: 'old_fisher', x: 3150, face: -1 },
      { id: 'lalo', name: 'ラロ（カタリナの父さん）', actor: 'wrench', x: 3500, face: -1, when: (f, back) => back && f.chl_done }
    ],
    places: [{ id: 'tideflat', name: '潮の引いた浜', x: 3950, verb: 'むかえる' }],
    weather: { clear: 5, drizzle: 4, fog: 1 },
    animals: [['crow', 1500], ['dog_brown', 2600]],
    talk: {
      catalina(S) {
        const f = S.f;
        if (S.back && f.chl_done) return [['npc', 'normal', '父さん、毎朝、わたしを舟で学校まで送ってくれるの。……まだ、ちょっと、はずかしい。']];
        if (S.back) return [['npc', 'normal', '……父さん、まだ、来ない。']];
        if (f.chl_done) return [['npc', 'normal', '「おかえり」って、言えた。……小さい声だったけど。']];
        if (f.chl_ca) return [['npc', 'normal', 'なんて言えばいいのか、わかんない。']];
        f.chl_ca = true;
        return [['npc', 'normal', 'カタリナ。……きょう、父さんが帰ってくるの。十年ぶり。わたしが四つのときに、遠い港へ働きに行ったの。'], ['npc', 'normal', '顔、ほとんど、おぼえてない。……なんて言えばいいのか、わかんない。'], ['npc', 'normal', '潮が引いたら、浜を歩いてくるって。'], ['me', '', '（……ぼくが帰ったら、ゴンジは、なんて言うだろう）']];
      },
      teresa(S) {
        const f = S.f;
        if (S.back && f.chl_done) return [['npc', 'normal', 'もう、いすを、ふかなくてよくなった。……毎朝、だれかが座ってるからね。']];
        if (S.back) return [['npc', 'normal', '……きょうも、いすを、ふいたよ。']];
        if (f.chl_done) return [['npc', 'normal', '……座った。あの子が、あのいすに。']];
        if (f.chl_te) return [['npc', 'normal', 'あの子のいすは、十年、だれにも座らせなかった。']];
        f.chl_te = true;
        return [['npc', 'normal', 'テレサだよ。ラロの母さん。……あの子のいすは、十年、だれにも座らせなかった。毎朝、ふいとるよ。'], ['npc', 'normal', 'ばかみたいでしょう。……あの子は、手紙に「もう、ぼくのことなんか、わすれられてる」って書いてきた。'], ['npc', 'normal', 'わすれるもんかね。']];
      },
      hernan(S) {
        const f = S.f;
        if (S.back && f.chl_done) return [['npc', 'normal', 'ラロと、また、二人で舟に乗っとる。……歌は、あいかわらず、へただ。']];
        if (S.back) return [['npc', 'normal', '……歌の練習でも、しておくか。']];
        if (f.chl_done) return [['npc', 'normal', 'あいつ、歌の文句、おぼえとった。……へたなのも、変わらん。']];
        if (f.chl_he) return [['npc', 'normal', 'あいつ、おれの顔、わかるかな。']];
        f.chl_he = true;
        return [['npc', 'normal', 'エルナンだ。ラロとは、ガキのころ、いっしょに舟に乗った。'], ['npc', 'normal', '十年ぶりか。……あいつ、おれの顔、わかるかな。'], ['npc', 'normal', '浜で、むかしの歌を歌ってやるつもりだ。二人で歌った、へたくそな歌をな。']];
      },
      lalo(S) {
        const f = S.f;
        if (f.msg_lalo) return [['npc', 'normal', 'たのんだぞ。……出ていく若いのは、だいたい、こわいくせに、こわくないって顔をしとる。']];
        f.msg_lalo = true;
        return [['npc', 'normal', 'ラロだ。……旅の人、あの日、浜にいたな。帰るのは、出ていくより、こわかったよ。'], ['npc', 'normal', 'でも、いすが、とってあった。……旅の人のぶんも、どこかに、とってあるさ。'], ['npc', 'normal', '帰り道で、出ていこうとしとる若いのに会ったら、伝えてくれ。'], ['npc', 'normal', '「帰るのは、出ていくより、こわい。でも、いすは、とってある」ってな。']];
      },
      tideflat(S) {
        const f = S.f;
        if (S.back && f.chl_done) return [['me', '', '（朝の浜。杭の上の家の窓に、三つのいすがならんで見える）']];
        if (S.back) return [['me', '', '（朝の浜。潮が、杭の足もとまで満ちている）']];
        if (f.chl_done) return [['me', '', '（家の窓から、三人の声が聞こえる）']];
        if (!(f.chl_ca && f.chl_te && f.chl_he)) return [['me', '', '（海の上に、杭に乗った家がならんでいる。潮が、少しずつ引いていく）']];
        f.chl_done = true;
        return [['me', '', '（潮が引いて、杭の上の家の下まで、ぬれた砂の道ができる。遠くから、ひとりの男が、歩いてくる）'], ['me', '', '（エルナンが、へたくそな歌を歌いだす。男が、立ちどまって、いっしょに歌いはじめた）'], ['me', '', '（家にあがると、テレサばあちゃんが、ふいたばかりのいすを、だまって引いた。カタリナが、小さな声で「おかえり」と言った）'], ['insight', '', '帰ってくる人のいすは、十年、だれも座らずに、とってあった。']];
      }
    }
  });

// ---------------------------------------------------------------- 194 向かい風の帰り道（向かい風が、家の近さを教える）
  C.push({
    id: 'painena', pace: 'dense', shape: '向かい風の帰り道', name: 'パイネナ', sub: '風の吹く谷', time: 'morning', screens: 5, far: 'snow_peaks_noon', farBack: 'mountains', timeBack: 'dusk', map: [-51.0, -73.0],
    hill: '#5a6a58', ground: ['#9a9a78', '#7a7a58', '#aaaa88'], tint: 'rgba(225,235,245,.07)', bscale: 1.0,
    weatherBack: { wind: 8, clear: 2 },
    props: [['refuge_hut', 750, 180], ['rock2', 1350, 100], ['windswept_tree', 2350, 190], ['rock_moss', 3300, 90], ['cairn_built', 3950, 100, null, 1], ['red_kite', 4080, 130, (f) => f.pai_done, 160], ['rock2', 4550, 110]],
    buildings: [['stable', 1850, 0.7]],
    npcs: [
      { id: 'lola', name: 'ローラ', actor: 'flagkid', x: 1000, face: 1 },
      { id: 'olga', name: '山小屋のオルガ', actor: 'mother', x: 2100, face: -1 },
      { id: 'cirilo', name: 'シリロじいさん', actor: 'hermit', x: 3150, face: -1 }
    ],
    places: [{ id: 'windpass', name: '風の峠', x: 3950, verb: 'のぼる' }, { id: 'hutbook', name: '山小屋の帳面', x: 780, verb: 'よむ', when: (f, back) => back && f._end }], // 帳面は帰り道だけ
    weather: { wind: 8, clear: 2 },
    animals: [['horse_bay', 1600], ['crow', 2600]],
    talk: {
      lola(S) {
        const f = S.f;
        if (S.back && f.pai_done) return [['npc', 'normal', 'じいちゃんと、毎日、峠で凧をあげてる。……帰り道の向かい風、きらいじゃなくなった。']];
        if (S.back) return [['npc', 'normal', '……凧、まだ、あげてない。']];
        if (f.pai_done) return [['npc', 'normal', 'あがった！ ……ちぎれなかった！']];
        if (f.pai_lo) return [['npc', 'normal', '峠の上で、あげてみたいの。']];
        f.pai_lo = true;
        return [['npc', 'normal', 'ローラ。この谷は、いつも西から風がふくの。東へ行くときは追い風、帰りは、ずっと向かい風。'], ['npc', 'normal', 'じいちゃんが作ってくれた凧、一回も、あがったことないの。風が強すぎて、すぐ、ちぎれちゃう。'], ['npc', 'normal', 'きょう、峠の上で、あげてみたいの。……じいちゃんが、糸を、強いのに変えてくれたから。']];
      },
      olga(S) {
        const f = S.f;
        if (S.back && f.pai_done) return [['npc', 'normal', '峠は、きょうも、お昼まで。……でも、凧の日は、ちょっとだけ、のばすの。']];
        if (S.back) return [['npc', 'normal', '峠は、しめたわ。']];
        if (f.pai_done) return [['npc', 'normal', 'お昼、ぎりぎりだったわね。……おかえり。']];
        if (f.pai_ol) return [['npc', 'normal', '風が、お昼に向かって、強くなるの。']];
        f.pai_ol = true;
        return [['npc', 'normal', 'オルガよ。この山小屋の番で、ローラの母。'], ['npc', 'normal', '風が、お昼に向かって、どんどん強くなるの。お昼をすぎたら、峠は、しめるわ。'], ['npc', 'normal', '……ローラの凧？ 父さんたら、毎年、あきらめないのよ。']];
      },
      cirilo(S) {
        const f = S.f;
        if (S.back && f.pai_done) return [['npc', 'normal', '旅の人も、帰り道か。……向かい風だろう。家が、近いぞ。']];
        if (S.back) return [['npc', 'normal', '向かい風の帰り道は、家が近づく道だ。']];
        if (f.pai_done) return [['npc', 'normal', '凧は、向かい風で、あがるもんだ。……知っとったか。']];
        if (f.pai_ci) return [['npc', 'normal', '向かい風の帰り道のほうが、好きだった。']];
        f.pai_ci = true;
        return [['npc', 'normal', 'シリロだ。五十年、朝は追い風で牧場に出て、夕方は向かい風で、家に帰った。'], ['npc', 'normal', '向かい風の帰り道のほうが、好きだった。……一歩ごとに、家が近づくのが、わかるからな。'], ['me', '', '（……帰り道は、向かい風になる。それでも、一歩ごとに、花野の村が近づく）']];
      },
      hutbook(S) {
        const f = S.f;
        return [['me', '', '（山小屋の戸が、きょうは、あけはなしてある。机の上に、泊まった人の帳面）'], ...(f.sbs_done ? [['me', '', '（いちばん新しい字。「西へ。足はいたい。でも、半分だけ信じて、歩く。イナ」）']] : [['me', '', '（いちばん新しい字。「西へ帰る。向かい風。家が近い」）']]), ['me', '', '（ぼくも、一行書く。「世界の果てから、西へ。ふるさとまで、あと193か国」）']];
      },
      windpass(S) {
        const f = S.f;
        if (S.back && f.pai_done) return [['me', '', '（夕方の峠。向かい風の中、石積みの上で、赤い凧が、ぴんと立っている）']];
        if (S.back) return [['me', '', '（夕方の峠。向かい風で、前に、なかなか進めない）']];
        if (f.pai_done) return [['me', '', '（峠の上の空に、凧が、まだ、うなっている）']];
        if (!(f.pai_lo && f.pai_ol && f.pai_ci)) return [['me', '', '（谷の上に、石を積んだ峠が見える。風が、ごうごうと鳴っている）']];
        f.pai_done = true;
        return [['me', '', '（追い風に背中をおされて、ローラと峠をのぼる。足が、かってに前に出る）'], ['me', '', '（峠の上で、ローラが振りかえって、風に向かって凧をはなす。……ぶわっと、空へ。糸がうなる。ちぎれない）'], ['me', '', '（シリロじいさんが、うしろから、いっしょに糸をつかんだ。「帰りは、向かい風だぞ。……家が、近づく風だ」）'], ['insight', '', '行きは、風が背中をおした。帰りは、向かい風が、家の近さを教える。']];
      }
    }
  });

// ---------------------------------------------------------------- 195 帰りたくなる実（ふるさとへのおみやげ）
  C.push({
    id: 'calafatena', pace: 'pass', shape: '帰りたくなる実', name: 'カラファテナ', sub: '帰りたくなる実の村', time: 'noon', screens: 5, far: 'snow_peaks_noon', farBack: 'steppe_night', timeBack: 'dusk', map: [-50.3, -72.3],
    hill: '#6a6a50', ground: ['#a8a080', '#888060', '#b8b090'], tint: 'rgba(245,235,255,.06)', bscale: 1.0,
    props: [['bush', 400, 70], ['bush_berry', 1350, 80], ['old_bus', 2600, 130, (f, back) => !back], ['bush_berry', 3300, 80], ['calafate_bush', 3950, 95, null, 1], ['jam_jars', 2250, 38, (f) => f.clf_done], ['bush', 4550, 70]],
    buildings: [['house_small', 800, 0.75], ['ar_estancia', 1850, 0.7]],
    npcs: [
      { id: 'ailen', name: 'アイレン', actor: 'tribekid', x: 1000, face: 1 },
      { id: 'rosaura', name: 'ロサウラばあちゃん', actor: 'latin_granny', x: 2100, face: -1 },
      { id: 'ramiro', name: 'バスのラミロ', actor: 'mechanic', x: 3150, face: -1 }
    ],
    places: [{ id: 'calafatebush', name: 'カラファテのしげみ', x: 3950, verb: 'つむ' }],
    weather: { clear: 7, wind: 3 },
    animals: [['sheep', 1500], ['crow', 2600]],
    talk: {
      ailen(S) {
        const f = S.f;
        if (S.back && f.clf_done) return [['npc', 'normal', 'お父さんが、帰ってきたの！ ……「ジャムのせいだ」って、わらってた。']];
        if (S.back) return [['npc', 'normal', '……ジャム、まにあわなかった。']];
        if (f.clf_done) return [['npc', 'normal', 'まにあった！ ……旅の人のビン、割らないでね。']];
        if (f.clf_ai) return [['npc', 'normal', '食べたら、帰ってくるはずなのに。']];
        f.clf_ai = true;
        return [['npc', 'normal', 'アイレン。カラファテの実を、つんでるの。この実を食べた人は、またここへ帰ってくるって、言い伝えがあるの。'], ['npc', 'normal', 'お父さんは、北の町で働いてる。毎年、この実のジャムを送るの。……でも、三年、帰ってこない。'], ['npc', 'normal', 'きょうは、週に一度のバスの日。三時までに、ジャムを作らなきゃ。'], ['me', '', '（……花野の村に、何を持って帰ろう。ゴンジは、何をよろこぶだろう）']];
      },
      rosaura(S) {
        const f = S.f;
        if (S.back && f.clf_done) return [['npc', 'normal', '……言い伝えも、たまには、当たるもんだね。']];
        if (S.back) return [['npc', 'normal', '実が、足りなかったよ。']];
        if (f.clf_done) return [['npc', 'normal', 'ビン二本ぶん。……ぎりぎりだったね。']];
        if (f.clf_ro) return [['npc', 'normal', 'ことしは、実が、足りないんだよ。']];
        f.clf_ro = true;
        return [['npc', 'normal', 'ロサウラだよ。ジャムを作って、四十年。……ことしは雨が少なくて、実が足りない。ビン一本分にも、ならん。'], ['npc', 'normal', 'アイレンの父さんは、ジャムを食べても、帰ってこん。……言い伝えは、言い伝えさ。']];
      },
      ramiro(S) {
        const f = S.f;
        if (S.back && f.clf_done) return [['npc', 'normal', '帰りのバスに、あいつが乗っとった。……ジャムのビンを、空っぽにしてな。']];
        if (S.back) return [['npc', 'normal', 'バスは、もう出たよ。']];
        if (f.clf_done) return [['npc', 'normal', '三時、ちょうどだ。のせていくよ。']];
        if (f.clf_ra) return [['npc', 'normal', '三時までに持ってくれば、のせていく。']];
        f.clf_ra = true;
        return [['npc', 'normal', 'バスのラミロだ。週に一度、北の町へ走る。……ジャムのビン？ 三時までに持ってくれば、のせていく。'], ['npc', 'normal', '去年、アイレンの父さんに、ビンを手わたした。……あいつ、バス停で、その場でひと口食べとった。'], ['npc', 'normal', 'ずいぶん、長いこと、ビンを見とったな。']];
      },
      calafatebush(S) {
        const f = S.f;
        if (S.back && f.clf_done) return [['me', '', '（夕方のしげみ。紫の実が、また、少しずつ、ふくらみはじめている）']];
        if (S.back) return [['me', '', '（夕方のしげみ。実は、ほとんど、ない）']];
        if (f.clf_done) return [['me', '', '（かばんの中で、小さなビンが、ことりと鳴る）']];
        if (!(f.clf_ai && f.clf_ro && f.clf_ra)) return [['me', '', '（トゲだらけの低いしげみに、紫の小さな実が、ぽつぽつとなっている）']];
        f.clf_done = true;
        return [['me', '', '（トゲだらけのしげみに手を入れて、アイレンと、紫の小さな実をつむ。指が、紫にそまる）'], ['me', '', '（ばあちゃんのなべで、ジャムが煮える。……ちょうど、ビン一本と、小さなビンが、もう一本）'], ['me', '', '（大きなビンは、ラミロのバスへ。小さなビンを、アイレンが、ぼくの手にのせた）'], ['me', '', '（「旅の人のふるさとへ。……帰りたくなる実だから」）'], ['insight', '', '帰りたくなる実のジャムを、ふるさとへのおみやげにした。']];
      }
    }
  });

// ---------------------------------------------------------------- 196 壁の地図の毛糸（道のはじまりに、ふるさとの村）
  C.push({
    id: 'williamna', pace: 'pass', shape: '壁の地図の毛糸', name: 'ウィリアムナ', sub: 'いちばん南の村', time: 'dusk', screens: 5, far: 'fjord_morning2', farBack: 'sea_night', timeBack: 'night', map: [-54.9, -67.6],
    hill: '#3a4a48', ground: ['#7a7a68', '#5a5a48', '#8a8a78'], tint: 'rgba(220,230,245,.08)', bscale: 1.0,
    props: [['pine_snow', 400, 260], ['ship_rope', 1350, 40], ['pine', 2350, 270], ['signboard', 3300, 80], ['yarn_map', 3700, 140], ['pier', 4450, 70]],
    buildings: [['nordic_red', 800, 0.75], ['house_small', 1850, 0.75], ['end_hostel', 4150, 0.85]],
    npcs: [
      { id: 'nahuel', name: 'ナウエル', actor: 'graykid', x: 1000, face: 1 },
      { id: 'yolanda', name: 'ヨランダばあちゃん', actor: 'ru_granny', x: 2100, face: -1 },
      { id: 'ida', name: '宿のイダ', actor: 'researcher', x: 3150, face: -1 }
    ],
    places: [{ id: 'wallmap', name: '宿の壁の地図', x: 3950, verb: 'はる' }],
    weather: { clear: 5, wind: 3, snow: 2 },
    animals: [['dog_husky', 1500], ['crow', 2600]],
    talk: {
      nahuel(S) {
        const f = S.f;
        if (S.back && f.pwl_done) return [['npc', 'normal', '旅の人の毛糸、帰り道のぶんも、はっておいたよ。……ほら、もどっていく線。']];
        if (S.back) return [['npc', 'normal', '……毛糸、来月だって。']];
        if (f.pwl_done) return [['npc', 'normal', 'すごい……地図が、旅の人の毛糸で、いっぱい！']];
        if (f.pwl_na) return [['npc', 'normal', '毛糸、ぜったい、足りないよ。']];
        f.pwl_na = true;
        return [['npc', 'normal', 'ナウエル。この宿の壁の地図に、旅の人が、通ってきた道を、毛糸ではるの。'], ['npc', 'normal', '旅の人の道は、どこから？ ……花野の村？ そこから、ここまで？'], ['npc', 'normal', '毛糸、ぜったい、足りないよ。']];
      },
      yolanda(S) {
        const f = S.f;
        if (S.back && f.pwl_done) return [['npc', 'normal', 'セーターは、なくなったけど……壁にいる。毎日、見られるわ。']];
        if (S.back) return [['npc', 'normal', 'セーターは、まだ、たんすの中。']];
        if (f.pwl_done) return [['npc', 'normal', '毛糸、足りてよかった。']];
        if (f.pwl_yo) return [['npc', 'normal', 'この古いセーターを、ほどけばいいのよ。']];
        f.pwl_yo = true;
        return [['npc', 'normal', 'ヨランダよ。……毛糸がないの？ だったら、この古いセーターを、ほどけばいいのよ。'], ['npc', 'normal', 'ずっと前に、夫が着てたの。……たんすの中で、だれにも着られないより、どこかへ行ったほうが、いいでしょう。']];
      },
      ida(S) {
        const f = S.f;
        if (S.back && f.pwl_done) return [['npc', 'normal', 'あなたの毛糸を見て、北へ歩きだした子がいたの。……地図の、いちばん上まで、行くって。']];
        if (S.back) return [['npc', 'normal', '壁に、はれなかったわね。']];
        if (f.pwl_done) return [['npc', 'normal', 'こんな長い道、はじめてよ。']];
        if (f.pwl_id) return [['npc', 'normal', '毛糸は、船でしか届かないの。']];
        f.pwl_id = true;
        return [['npc', 'normal', 'イダよ。この宿をやって三十年。壁の地図に、何千人もの道を、毛糸ではってきたわ。'], ['npc', 'normal', '毛糸は、船でしか届かないの。次の船は、来月。……のこりは、ひと玉だけ。'], ['npc', 'normal', 'でも、あなたの道は、はりたい。ここまで歩いてきた人は、めったにいないから。']];
      },
      wallmap(S) {
        const f = S.f;
        if (S.back && f.pwl_done) return [['me', '', '（夜の宿の壁。ぼくの毛糸のとなりに、もう一本、北へもどっていく毛糸が、はられている）']];
        if (S.back) return [['me', '', '（夜の宿の壁。いろんな色の毛糸が、地図じゅうに、はりめぐらされている）']];
        if (f.pwl_done) return [['me', '', '（壁の地図の、いちばんはしの、小さな村を、もう一度見る）']];
        if (!(f.pwl_na && f.pwl_yo && f.pwl_id)) return [['me', '', '（宿の壁いっぱいに、大きな世界地図。たくさんの色の毛糸が、はってある）']];
        f.pwl_done = true;
        return [['me', '', '（ヨランダのセーターをほどいた毛糸で、壁の地図に、ぼくの道をはっていく。花野の村から、東へ、東へ）'], ['me', '', '（毛糸は、地図の上を、ぐるぐるとまわって、ようやくここにとどいた。ナウエルが、口をあけて見ている）'], ['me', '', '（毛糸のはじまりは、地図のはしの、小さな村。……そこから、こんなに遠くまで来た）'], ['insight', '', '毛糸の道のはじまりに、ふるさとの小さな村が、ちゃんとあった。']];
      }
    }
  });

// ---------------------------------------------------------------- 197 すれちがう旅人（旅のはじまりの言葉を、つぎの人にわたす）
  C.push({
    id: 'sebastiana', pace: 'dense', shape: 'すれちがう旅人', name: 'セバスチャナ', sub: 'さかいの小屋', time: 'dusk', screens: 5, far: 'steppe_night', farBack: 'wheat_noon', timeBack: 'morning', map: [-53.3, -68.6],
    hill: '#6a6a58', ground: ['#a8a080', '#888060', '#b8b090'], tint: 'rgba(240,230,220,.07)', bscale: 1.0,
    props: [['nofence', 400, 60], ['bush', 1350, 60], ['bread_table', 2300, 60], ['traveler_pack', 1150, 50, (f, back) => !back], ['border_hut', 4000, 170], ['nofence', 4650, 60]],
    buildings: [['lumber_hut', 1850, 0.7]],
    npcs: [
      { id: 'ina', name: '西へ行く旅人イナ', actor: 'backpacker', x: 1000, face: 1, when: (f, back) => !back },
      { id: 'lucio', name: 'パン売りのルシオ', actor: 'boy_kite', x: 2100, face: -1, when: (f, back) => !(back && f._end && f.sbs_done) },
      { id: 'lucio2', name: 'パン売りのルシオ', actor: 'boy_kite', x: 520, face: 1, when: (f, back) => back && f._end && f.sbs_done }, // 見送り（帰り道）
      { id: 'gastonsb', name: 'さかいの番のガストン', actor: 'stationmaster', x: 3150, face: -1 }
    ],
    places: [{ id: 'crossing', name: 'さかいの小屋', x: 3950, verb: 'すれちがう' }],
    weather: { clear: 6, wind: 4 },
    animals: [['sheep', 1500], ['sheep', 1600]],
    talk: {
      ina(S) {
        const f = S.f;
        if (f.sbs_done) return [['npc', 'normal', '半分だけ信じて、確かめに行く。……いい言葉ね。足、もう、いたくない気がする。']];
        if (f.sbs_in) return [['npc', 'normal', 'まだ一日目なのに、もう、帰りたいの。']];
        f.sbs_in = true;
        return [['npc', 'normal', 'イナ。世界の果ての町から、きのう、歩きだしたの。ずっと西の、世界のはしの村まで、歩いてみたいの。'], ['npc', 'normal', 'でも、まだ一日目なのに、もう足がいたい。……帰りたい。'], ['npc', 'normal', 'あなた、むこうから来たんでしょう。どんな道？ ……行くと、何があるの？'], ['me', '', '（……ぼくの旅の、はじめの日みたいだ）']];
      },
      lucio2(S) {
        return [['npc', 'normal', '西へ行く旅人が、みんな「半分だけ信じて」って言って通るんだ。旅の人のせいだよ。'], ['npc', 'normal', 'ねえ、さかいの柵まで、いっしょに歩かせて。こんどは、話のおわりを聞きたいんだ。'], ['me', '', '（パンをかじりながら、世界の果ての話をする。氷の壁が落ちた音のところで、柵に着いた）'], ['npc', 'normal', '……はじめて、おわりまで聞けた。つぎに来る旅の人に、話してあげるね。半分だけ信じてって。']];
      },
      lucio(S) {
        const f = S.f;
        if (S.back && f.sbs_done) return [['npc', 'normal', '西へ行く旅人が、みんな、「半分だけ信じて」って言いながら、通っていくんだ。……旅の人のせいだよ。']];
        if (S.back) return [['npc', 'normal', '……パン、あまっちゃった。']];
        if (f.sbs_done) return [['npc', 'normal', '東と西の旅人が、話してるの、はじめて最後まで聞いた。']];
        if (f.sbs_lu) return [['npc', 'normal', '旅の人どうしは、すれちがうとき、話をしていくんだ。']];
        f.sbs_lu = true;
        return [['npc', 'normal', 'ルシオ！ さかいの小屋で、旅の人にパンを売ってるんだ。'], ['npc', 'normal', '東へ行く人と、西へ行く人が、ここで、すれちがう。そのとき、みんな、何か話していくんだ。'], ['npc', 'normal', 'でも、ハンコを押したら、すぐ行っちゃう。……ぼく、話のおわりを、聞けたことがないんだ。']];
      },
      gastonsb(S) {
        const f = S.f;
        if (S.back && f.sbs_done) return [['npc', 'normal', 'あの娘のうわさが、とどいたぞ。西へ、十こめの国まで行ったそうだ。……うわさだがな。']];
        if (S.back) return [['npc', 'normal', 'さかいは、日が暮れたら、しめる。']];
        if (f.sbs_done) return [['npc', 'normal', 'ハンコ、ふたつ押したぞ。東と、西。']];
        if (f.sbs_ga) return [['npc', 'normal', '日が暮れたら、さかいをしめる。']];
        f.sbs_ga = true;
        return [['npc', 'normal', 'さかいの番のガストンだ。ここで、国が変わる。毎日、旅券にハンコを押しとる。'], ['npc', 'normal', '日が暮れたら、さかいをしめる。……あの西へ行く娘、さっきから、小屋の前で、すわりこんどる。'], ['npc', 'normal', 'わしは、この小屋から、どっちへも、行ったことがない。']];
      },
      crossing(S) {
        const f = S.f;
        if (S.back && f.sbs_done) return [['me', '', '（朝のさかいの小屋。壁に、西へ向かう矢印と「半分だけ信じて」という落書き）']];
        if (S.back) return [['me', '', '（朝のさかいの小屋。ハンコの音が、ひとつ）']];
        if (f.sbs_done) return [['me', '', '（イナの足あとが、西へのびていく）']];
        if (!(f.sbs_in && f.sbs_lu && f.sbs_ga)) return [['me', '', '（ひろい草原のまん中に、小さな小屋と、さかいの柵）']];
        f.sbs_done = true;
        return [['me', '', '（さかいの小屋の前で、イナとならんで、ガストンのハンコを待つ。ぼくは東へ、イナは西へ）'], ['me', '', '（イナに、オランジェで教わった言葉をわたす。「聞いた話は、自分の足で確かめるまで、半分だけ信じておく」）'], ['me', '', '（イナが、うなずく。「じゃあ、花野の村まで行ったら、ゴンジって人に、あなたの話をするね。……半分だけ信じてって」）'], ['insight', '', '旅の終わりの近くで、旅のはじまりの言葉を、つぎの人にわたした。']];
      }
    }
  });

// ---------------------------------------------------------------- 198 みんなで帰ってきた島（出ていくのも、帰ってくるのも、自分で決めた道）
  C.push({
    id: 'tristana', pace: 'pass', shape: 'みんなで帰ってきた島', name: 'トリスタナ', sub: 'いちばん遠い島', time: 'dusk', screens: 5, far: 'volcano', farBack: 'sea_morning', timeBack: 'morning', map: [-37.1, -12.3],
    hill: '#3a5a48', ground: ['#7a8a68', '#5a6a50', '#8a9a78'], tint: 'rgba(225,235,245,.07)', bscale: 1.0,
    props: [['bush', 400, 60], ['stone_wall_low', 1350, 60], ['haystack', 2300, 100], ['memorial_stone', 3950, 100, null, 1], ['pier', 4450, 70]],
    buildings: [['house_small', 800, 0.75], ['tristan_cottage', 1850, 0.85]],
    npcs: [
      { id: 'emily', name: 'エミリー', actor: 'sailorgirl', x: 1000, face: 1, when: (f, back) => !back },
      { id: 'joyce', name: '郵便のジョイス', actor: 'ranchwife', x: 2100, face: -1 },
      { id: 'garwood', name: 'ガーウッドじいさん', actor: 'na_elder', x: 3150, face: -1 }
    ],
    places: [{ id: 'returnstone', name: '帰ってきた日の石', x: 3950, verb: 'よむ' }],
    weather: { clear: 5, wind: 4, drizzle: 1 },
    animals: [['cow', 1500], ['sheep', 2600]],
    talk: {
      emily(S) {
        const f = S.f;
        if (f.tdc_done) return [['npc', 'normal', '……行ってくる。帰りたくなったら、帰ってくる。']];
        if (f.tdc_em) return [['npc', 'normal', 'あしたの朝の船で、出ていくの。']];
        f.tdc_em = true;
        return [['npc', 'normal', 'エミリー。この島には、大きい子の学校がないの。だから、あしたの朝の船で、海の向こうの国へ、勉強しに行くの。'], ['npc', 'normal', '船は、年に八回しか来ない。……出ていったら、帰ってくるのは、ずっと先。'], ['npc', 'normal', 'みんな、「帰ってくるよね」って聞くの。……わからないよ、そんなの。']];
      },
      joyce(S) {
        const f = S.f;
        if (S.back && f.tdc_done) return [['npc', 'normal', 'エミリーから、手紙が来たの！ 「帰りたくなったから、夏に帰る」って。']];
        if (S.back) return [['npc', 'normal', '……つぎの船は、まだ先よ。']];
        if (f.tdc_done) return [['npc', 'normal', '一通目の手紙は、つぎの船ね。……待つのは、なれてるの。']];
        if (f.tdc_jo) return [['npc', 'normal', 'この島の郵便は、船が来たときだけ。']];
        f.tdc_jo = true;
        return [['npc', 'normal', '郵便のジョイスよ。この島の郵便は、船が来たときだけ。年に八回。'], ['npc', 'normal', 'エミリーの手紙が来るのも、年に八回。……それで、いいのよ。'], ['npc', 'normal', 'でも、あの子、「帰ってくる」って、言ってくれないの。']];
      },
      garwood(S) {
        const f = S.f;
        if (S.back && f.tdc_done && f.tvl_done && !f.msg_gar) { f.msg_gar = true;
          return [['npc', 'normal', '旅の人も、帰り道か。……帰ると決めた顔だな。わしらも、そんな顔をしとったそうだ。'], ['me', '', '（ツバルナで会った、二度と島に帰れないセラの話をする）'], ['npc', 'normal', '……そうか。なら、その子に伝えてくれ。'], ['npc', 'normal', '「わしらは、島ごと逃げて、島ごと帰ってきた。帰れんなら、持っていった株のまわりに、島をつくればいい」']]; }
        if (S.back && f.tdc_done) return [['npc', 'normal', '旅の人も、帰り道か。……帰ると決めた顔だな。わしらも、そんな顔をしとったそうだ。']];
        if (S.back) return [['npc', 'normal', '帰るかどうかは、あの子が決めることだ。']];
        if (f.tdc_done) return [['npc', 'normal', 'あの子は、わしの八つのときより、ずっと、ちゃんとしとる。']];
        if (f.tdc_ga) return [['npc', 'normal', '二年して、みんなで、帰ってきた。']];
        f.tdc_ga = true;
        return [['npc', 'normal', 'ガーウッドだ。むかし、この島の山が火をふいてな。島の人は、みんな、遠い国へ逃げた。わしは八つだった。'], ['npc', 'normal', 'むこうの国は、便利だった。でも、二年して、みんなで、ここへ帰ってきた。……島じゅうで、決めたんだ。'], ['me', '', '（……世界の果てで折り返したら、ぼくは、花野の村へ帰る。もう、決めている）']];
      },
      returnstone(S) {
        const f = S.f;
        if (S.back && f.tdc_done) return [['me', '', '（朝の石。だれかが、小さな花を一輪、そなえていった）']];
        if (S.back) return [['me', '', '（朝の石。海風が、石のまわりの草を、ゆらしている）']];
        if (f.tdc_done) return [['me', '', '（沖の船の灯が、まだ、見えている）']];
        if (!(f.tdc_em && f.tdc_jo && f.tdc_ga)) return [['me', '', '（港の上に、古い石がひとつ。字が刻んである）']];
        f.tdc_done = true;
        return [['me', '', '（港の上の古い石。「火山のあと、島の人は、みんなで、ここへ帰ってきた」と刻んである）'], ['me', '', '（エミリーが、石を指でなぞる。ガーウッドじいさんが言う）'], ['me', '', '（「行っておいで。帰りたくなったら、帰ってくればいい。……わしらも、そうした」）'], ['me', '', '（沖に、年に八回の船の灯が見えた。……あしたの朝、エミリーは、あれに乗る）'], ['insight', '', '出ていくのも、帰ってくるのも、自分で決めた道だった。']];
      }
    }
  });

// ---------------------------------------------------------------- 199 行けない人の手紙をあずかる（旅人の背中で、世界の果てまで）
  C.push({
    id: 'kapuna', shape: '行けない人の手紙をあずかる', name: 'ケープナ', sub: '岬の町', time: 'noon', screens: 5, far: 'cliffs_morning', farBack: 'sea_dusk', timeBack: 'dusk', map: [-34.4, 18.5],
    hill: '#4a6a5a', ground: ['#b8b098', '#989078', '#c8c0a8'], tint: 'rgba(220,240,255,.05)', bscale: 1.0,
    props: [['bush', 500, 80], ['rock2', 1500, 100], ['stool2', 2300, 40], ['rock', 3100, 70], ['lighthouse', 4200, 330]],
    buildings: [['br_townhouse', 800, 0.9], ['sea_twostory', 2000, 0.85]],
    npcs: [
      { id: 'thandi', name: 'タンディ', actor: 'lanterngirl', x: 950, face: 1 },
      { id: 'gogo', name: 'ゴゴ（タンディのおばあちゃん）', actor: 'granny_scarf', x: 2100, face: -1 },
      { id: 'sipho', name: '灯台守のシポ', actor: 'navylantern', x: 3700, face: -1 }
    ],
    places: [],
    weather: { clear: 5, wind: 4, drizzle: 1 },
    animals: [['crow', 1300], ['dog_spot', 2600], ['hen', 1700]],
    talk: {
      thandi(S) {
        const f = S.f;
        if (S.back && f.cp_done && f.fg_end) return [['npc', 'normal', '果ての郵便局から、返事？ ……「ここには、来た道があります」。'], ['npc', 'normal', '来た道……旅の人が、歩いてきた道のことだ！ じゃあ、果ての先は、ここなんだね。わたしの岬も、その道の上だ。']];
        if (S.back && f.cp_done) return [['npc', 'normal', '旅の人、帰ってきた！ ……世界の果てに、だれか、いた？ 手紙、読んでもらえた？']];
        if (S.back) return [['npc', 'normal', '……旅の人、帰ってきたの？ 世界の果てって、どんなとこだった？']];
        if (f.cp_done) return [['npc', 'normal', 'シポさんの手紙も？ ……じゃあ、二通だね。重くない？']];
        if (f.cp_tha) return [['npc', 'normal', '世界の果てに行く人なんて、めったに来ないの。……旅の人が、はじめて。']];
        f.cp_tha = true;
        return [['me', '', '（女の子が、海に向かって、封筒を両手で持ち上げている）'], ['npc', 'normal', '旅の人、東へ行くの？ ……ずっと東の、世界の果てまで？'], ['npc', 'normal', 'わたし、世界の果ての人に、手紙を書いたの。「そこには、何がありますか」って。'], ['npc', 'normal', 'でも、そこまで行く船も、郵便も、ないんだって。……旅の人、持っていってくれる？']];
      },
      gogo(S) {
        const f = S.f;
        if (S.back && f.fg_end) return [['npc', 'normal', 'おかえり。……果ての返事は「来た道」かい。なら、わたしの前にも、道はあるわけだ。'], ['npc', 'normal', 'あした、となりの村まで歩いてみようかね。……六十年ぶりの、遠出だよ。']];
        if (S.back && f.cp_done) return [['npc', 'normal', 'おかえり。……世界の果てから、歩いて帰ってきたのかい。足は、だいじょうぶかい。']];
        if (S.back) return [['npc', 'normal', '……日が沈む。岬の灯台に、灯がともる時間だよ。']];
        return [['npc', 'normal', 'タンディに、世界の果ての話をしたのは、わたしさ。「果てにも、手紙を待ってる人がいる」ってね。'], ['npc', 'normal', '……ほんとうかどうかは、知らないよ。わたしも、この岬から出たことがないもの。'], ['npc', 'normal', '灯台のシポなんか、六十年、海を見てるくせに、一度も、向こうへ行ったことがない。'], ['npc', 'normal', '……わたしも一通、書こうかね。いや、やめとく。書いたら、行きたくなっちまうもの。']];
      },
      sipho(S) {
        const f = S.f;
        if (S.back && f.fg_keep) return [['npc', 'normal', '……返事を、持って帰ってくれたのか。「こちらの灯は、わしが見ています。あなたの灯も」。'], ['npc', 'normal', '六十年、ひとりで灯を守ってると思ってた。……世界の反対側に、同じやつがおったとはな。']];
        if (S.back && f.cp_done) return [['npc', 'normal', '……果てまで行ってきたのか。わしの手紙は、だれかの手に、わたったかね。']];
        if (S.back) return [['npc', 'normal', '灯をともす時間だ。……向こうの果てでも、だれか、灯をともしているかね。']];
        if (f.cp_done) return [['npc', 'normal', 'わしの足のかわりに、歩いてくれ。……わしは、ここで、灯を守っとるから。']];
        if (!f.cp_tha) return [['me', '', '（白いひげのおじいさんが、灯台の下で、海図をたたんでいる）'], ['npc', 'normal', 'ようこそ、岬へ。……ここから先は、海しかないよ。歩く道は、東へ続くがね。']];
        f.cp_done = true; f.cp_letters = true;
        return [['me', '', '（白いひげのおじいさんが、灯台の下で、海図をたたんでいる）'], ['me', '', 'タンディちゃんの手紙を、世界の果てまで持っていきます。'], ['npc', 'normal', '……そうか。行く人が、来たか。'], ['npc', 'normal', 'わしも、若いころ、手紙を書いた。……出すあてがなくて、六十年、海図にはさんだままだ。'], ['me', '', '（古い封筒をあずかった。宛名は「世界の果ての灯台守さま」）'], ['insight', '', '行けない人の手紙は、行く人の背中にのって、世界の果てまで歩いていく。']];
      }
    }
  });

// ---------------------------------------------------------------- 200 世界の果ては、来た道が新しくなる場所（旅の折り返し）
  C.push({
    id: 'fuegina', shape: '世界の果ては、来た道が新しくなる場所', name: 'フエギナ', sub: '世界の果ての町', time: 'morning', screens: 5, far: 'fjord_morning', farBack: 'aurora_night', timeBack: 'dusk', map: [-54.8, -68.3],
    hill: '#4a5a6a', ground: ['#a8b0b8', '#88909a', '#b8c0c8'], tint: 'rgba(210,225,255,.06)', bscale: 1.0,
    props: [['pine_snow', 400, 300], ['signboard', 1400, 110], ['stool2', 2200, 40], ['pine_snow', 3100, 300], ['lighthouse', 4300, 320]],
    buildings: [['nordic_red', 800, 0.85], ['sea_shop', 2000, 0.85], ['nordic_red', 3400, 0.8]],
    npcs: [
      { id: 'mateo', name: '郵便局の孫マテオ', actor: 'boy_sled', x: 1000, face: 1 },
      { id: 'amparo', name: '果ての郵便局のアンパロ', actor: 'es_granny', x: 2100, face: -1 },
      { id: 'keeperf', name: '果ての灯台守', actor: 'sailor', x: 4000, face: -1 }
    ],
    places: [{ id: 'endpost', name: '道しるべ', x: 4500, verb: '読む' }],
    weather: { clear: 4, wind: 4, snow: 2 },
    animals: [['dog_husky', 1500], ['crow', 2700], ['dog_samoyed', 3700]],
    talk: {
      mateo(S) {
        const f = S.f;
        if (S.back && f.fg_end) return [['npc', 'normal', 'ばあちゃんの返事、旅の人が持って帰るの？ ……ぼく、きょうから、返事を書く練習する！']];
        if (S.back) return [['npc', 'normal', '旅の人、果てまで行ってきたの？ ……何があった？']];
        if (f.fg_end) return [['npc', 'normal', '果ての道しるべ、読んだ？ ……ぼく、毎日そばを通るのに、ちゃんと読んだこと、なかったかも。']];
        if (f.fg_mat) return [['npc', 'normal', '世界じゅうから、「世界の果て」宛ての手紙が来るんだよ。ばあちゃんが、ぜんぶ返事を書くの。']];
        f.fg_mat = true;
        return [['me', '', '（男の子が、雪の積もった看板を、手袋でふいている）'], ['npc', 'normal', 'ようこそ、世界の果ての町へ！ ……ここから先は、もう、道がないんだよ。'], ['npc', 'normal', 'ばあちゃんは、世界の果ての郵便局をやってるの。世界じゅうから、ここ宛ての手紙が来るんだ。'], ['npc', 'normal', '……ぼく、いつか、ばあちゃんのかわりに返事を書きたい。でも、なんて書けばいいか、わからないの。']];
      },
      amparo(S) {
        const f = S.f;
        if (S.back && f.fg_end) return [['npc', 'normal', '返事を書いたよ。読んでごらん。'], ['me', '', '（「タンディさんへ。ここには、来た道があります。この手紙を運んできた人が、歩いてきた道です」）'], ['npc', 'normal', '灯台守の返事も、あずかってきた。……持って帰ってくれるかい。来た道を。']];
        if (S.back) return [['npc', 'normal', '……果ての灯台まで、行ったかい。']];
        if (f.fg_amp && !f.fg_end) return [['npc', 'normal', '返事は、果ての灯台を見てから書くよ。……あんたも、見てきておくれ。']];
        if (f.fg_end) return [['npc', 'normal', '……返事の書き出しは、決まったよ。「ここには、来た道があります」。']];
        f.fg_amp = true;
        if (f.cp_letters) return [['me', '', '（おばあさんが、山のような手紙を前に、ペンを走らせている）'], ['me', '', 'ケープナから、手紙を二通、あずかってきました。女の子と、灯台守さんからです。'], ['npc', 'normal', '……岬の町から、歩いて？ まあ。四十年、郵便局をやってるけど、手で届いた手紙は、はじめてだよ。'], ['npc', 'normal', '「そこには、何がありますか」……。いちばん多い問いだね。いちばん、返事のむずかしい問いさ。'], ['npc', 'normal', '果ての灯台を、見てきておくれ。……返事は、それから書く。']];
        return [['me', '', '（おばあさんが、山のような手紙を前に、ペンを走らせている）'], ['npc', 'normal', '世界の果ての郵便局へ、ようこそ。……四十年、ここ宛ての手紙に、返事を書いてる。'], ['npc', 'normal', 'いちばん多い問いは、「そこには、何がありますか」。……いちばん、返事のむずかしい問いさ。'], ['npc', 'normal', '果ての灯台を、見てきておくれ。……あんたの答えも、聞かせておくれ。']];
      },
      keeperf(S) {
        const f = S.f;
        if (S.back) return [['npc', 'normal', '帰るのかい。……来た道は、行きと同じ道だが、同じには見えんよ。']];
        if (f.cp_letters && !f.fg_keep) {
          f.fg_keep = true;
          return [['me', '', 'ケープナの灯台守さんから、手紙をあずかっています。「世界の果ての灯台守さま」へ。'], ['npc', 'normal', '……わしに？ 世界の反対側の、灯台守から？'], ['npc', 'normal', '「そちらの灯は、だれが見ていますか」。……六十年前の字だ。ふふ。こっちも、六十年、同じことを思ってた。']];
        }
        if (f.fg_end) return [['npc', 'normal', '読んだかい。……あれを読んで、引き返さなかった旅人は、いないよ。']];
        return [['npc', 'normal', '世界の果ての灯台へ、ようこそ。……ここから先は、海と、氷だけだ。'], ['npc', 'normal', '道しるべを読んでいきな。旅の人は、みんな、あれを読んで、何か考えて帰っていく。']];
      },
      endpost(S) {
        const f = S.f;
        if (S.back) return [['me', '', '（ふり返ると、道しるべの矢印が、来た道を指している。……世界じゅうの国の名前が、小さく、刻まれている）']];
        f.fg_end = true;
        return [['me', '', '（世界の果ての、道しるべ。矢印は、一本だけ。……来た道を、指している）'], ['me', '', '（矢印の下に、刻まれた字。「ここから先は、来た道」）'], ['me', '', '（歩いてきた国の顔が、ひとつずつ、浮かんでくる。……帰り道で、あの人たちは、どんな顔をしているだろう）'], ['insight', '', '世界の果ては、来た道を、もういちど新しく歩きはじめる場所だった。']];
      }
    }
  });

  // ---------------------------------------------------------------- 帰り道の「知られている」（設計書 第2節 原則7）
  // 世界の果てからの帰り道で、ふるさとの手前の国に着くと、nono のうわさが先に届いている。
  // 帰る順（チリーノ→ノルヴィーク→ブリテニア→サハリア→モンゴーラ→キャセイ）に、うわさが濃くなる。
  // その国で最初に話しかけたときだけ、いつもの帰りの台詞の前に足す。最後はオランジェのゴンジ「半分だけ信じとくよ」。
  const KNOWN = {
    saka: ['mizuchi', f => [['npc', 'normal', '港の船乗りが話してたよ。世界の果てから、歩いて帰ってくる旅人がいるって。']]],
    yuki: ['roujin', f => [['npc', 'normal', '東から来た船乗りが言うとった。世界の果てまで歩いた旅人が、こっちへ帰ってくると。'], ['npc', 'normal', '……おまえさんの、その靴の減りぐあい。ひょっとして、そうかね。']]],
    kiri: ['elf', f => [f.sbs_done ? ['npc', 'normal', 'あんたが、あの旅の人ね。西へ行く娘さんが、霧の中で、あんたの話をしていったわ。'] : ['npc', 'normal', 'あんたが、あの旅の人ね。世界の果てから歩いて帰る人。霧より先に、うわさが着いたわ。']]],
    suna: ['iwao', f => [['npc', 'normal', '……待て。花野の村の旅の人だろう。隊商が、あんたの話を運んできたぞ。']]],
    kaze: ['hayate', f => [['npc', 'normal', 'nono、だったな。草原じゅう、あんたの話だ。風より先に、うわさが走っとる。']]],
    koutou: ['teishu', f => [['npc', 'normal', 'nono じゃないか！ 都じゅう、あんたの話でもちきりだ。竜の背に乗って海を越えたって？'], ['me', '', '（……乗っていない。うわさは、ここでも、育っている）']]]
  };
  for (const [cid, [nid, lines]] of Object.entries(KNOWN)) {
    const c = C.find(c => c.id === cid), fn = c.talk[nid];
    c.talk[nid] = function (S) {
      const L = fn.call(this, S) || [];
      if (!(S.back && S.f._end) || S.f['kn_' + cid]) return L;
      S.f['kn_' + cid] = true;
      return [...lines(S.f), ...L];
    };
  }

  window.SEE_WORLD = { countries: C };
})();
