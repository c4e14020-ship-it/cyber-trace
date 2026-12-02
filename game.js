'use strict';

const gameEvents = [
  [2, () => !state.warned, () => {
    state.opened = true;
    return 'ソラが偽の交換ルームに入った。';
  }],
  [3, () => state.session, () => {
    state.group = true;
    return 'チーム3人にユウ名義の偽の招待が届いた。';
  }],
  [4, () => state.sharing, () => {
    state.copied = true;
    return '連携アプリから限定フレンド一覧がコピーされた。';
  }],
  [5, () => state.group && !state.teamWarned, () => {
    state.teamJoined = true;
    return 'ゲンも交換ルームに入った。チーム集合は延期になった。';
  }]
];

const chatStamp = text => `<div class="chat-stamp">${text}</div>`;
const gameClues = {
  invite: '交換ルームの招待 · 登録情報なし',
  roster: '公式ロビーの記録 · 交換イベントなし',
  session: '20:13 · 未登録端末から送信'
};
const pin = (key, target) => ({
  label: state.clues.has(key) ? '保存済みの記録を見る' : 'この記録を保存',
  next: target,
  effect: () => state.clues.add(key)
});

function gameLobbyStatus() {
  if (state.teamJoined) return 'ゲンが偽のルームに入り、練習が延期になった。';
  if (!state.warned || !state.teamWarned || state.session || state.sharing) return 'チームの集合を待っている。';
  return state.opened
    ? 'ソラを公式ロビーに呼び戻した。練習は少し遅れて始まる。'
    : '全員が公式ロビーに集合できた。';
}

function gameIncidentOpen() {
  return !state.warned || !state.teamWarned || state.session || state.sharing;
}

function gameReport() {
  return card('ソラ',[
    state.opened ? '偽の交換ルームに入った。' : '偽の交換ルームには入っていない。',
    state.warned ? '公式ロビーへの案内を受け取った。' : 'まだ案内を受け取っていない。'
  ].join(' ')) +
  card('ゲームチーム',[
    state.group ? '3人に偽の招待が届いた。' : '偽の招待はソラ以外に届いていない。',
    state.teamWarned ? '正しい集合先を案内済み。' : 'チームへの案内は未送信。'
  ].join(' ')) +
  card('アカウントとデータ',[
    state.copied ? '限定フレンド一覧が流出。共有を止めても取得済みのコピーは残ります。' : '限定フレンド一覧の流出は確認されなかった。',
    state.session ? '未登録端末が利用中。' : '未登録端末をログアウト済み。',
    state.sharing ? '戦績シェアにアクセスを許可中。' : '戦績シェアへのアクセスを停止済み。',
    state.reported && '運営に偽ルームを報告済み。'
  ].filter(Boolean).join('<br>'));
}

const gameScreens = {
  intro: () => scene('CYBER TRACE', scenario.title,
    storyPhoto('') + '<p>チーム練習の直前、ソラにユウ名義の交換招待が届いた。偽の招待に気づかせ、仲間をいつものロビーに集めよう。</p>' +
    card('見る・動く', '通知、チャット、履歴は自由に確認できます。<b>「＋1分」「＋2分」</b>が付いた操作だけ、作中の時間が進みます。'),
    [{label:'スマホを開く', run:start}]),
  dm: () => scene('メッセージ','ソラ',
    chatStamp(scenario.time) + bubble('交換の招待、ユウが送った？ いつもの部屋の名前と違う気がする。') +
    (state.opened ? bubble('招待先に入っちゃった。交換はしてない。') : bubble('返事がなかったら、先に入って待ってるね。')) +
    (state.warned ? bubble('その招待は私のじゃない。いつもの公式ロビーに来て。', true) +
      bubble('了解。招待の部屋は閉じたよ。') : ''),
    [
      link('転送された招待を見る','sent'),
      ...(!state.warned ? [op('ソラに公式ロビーを案内する',1,()=>{state.warned=true;},'dm')] : []),
      link('チームのチャットを開く','group')
    ]),
  sent: () => scene('メッセージ','転送された交換招待',
    card('表示名：青空ユウ','練習前だけ。先着で限定アイテムを交換しよう。') +
    card('招待先：交換ルーム','大会・練習用の公式ロビーとは別の部屋です。登録された主催者情報はありません。'),
    [link('公式ロビーを確認する','delivery'),link('送信元の記録を見る','session'),pin('invite','evidence')]),
  group: () => scene('メッセージ','チームチャット',
    chatStamp(state.group ? time(3) : time(0)) + bubble('ゲン：今日も公式ロビー集合で合ってる？') +
    (state.group ? bubble('青空ユウ：練習はこっち。交換ルームに集合！') : '') +
    (state.teamJoined ? bubble('ゲン：交換ルームに来たけど知らない人がいる。今日は時間をずらそう。') : '') +
    (state.teamWarned ? bubble('交換ルームの招待は私の送信ではありません。公式ロビーに集合して。',true) +
      bubble('ゲン：了解。チームに共有するね。') : ''),
    [
      link('公式ロビーを確認する','delivery'),
      ...(!state.teamWarned ? [op('チームに正しい集合先を知らせる',1,()=>{state.teamWarned=true;},'group')] : [])
    ]),
  session: () => {
    const view = screens.session();
    return {
      ...view,
      body: view.body + card('招待の送信元','ソラに送られた交換招待は、この端末から送信されました。'),
      actions: [...view.actions, pin('session','evidence')]
    };
  },
  delivery: () => scene('ゲーム','公式ロビー',
    storyPhoto('チームの集合を待つユウ') +
    card('チーム練習 · 20:19','公式ロビーは作成済み。アイテム交換の予定はありません。') +
    card('現在の集合状況',gameLobbyStatus()),
    [link('公式ロビーの記録を開く','roster'),link('チームチャットを開く','group'),link('運営のサポートを開く','evidence')]),
  roster: () => scene('ゲーム','公式ロビーの記録',
    card('運営からの予定','20:19 チーム練習。参加者はソラ、ゲン、レン、ユウ。交換イベントの登録はありません。'),
    [pin('roster','evidence'),link('チームチャットを開く','group')]),
  evidence: () => scene('ゲームサポート','保存した記録',
    (state.clues.size ? [...state.clues].map(key => card(gameClues[key],'端末内に保存済み')).join('') :
      card('保存した記録はありません','交換招待、公式ロビー、端末の履歴から記録を保存できます。')) +
    card('運営への報告', state.reported ? '受付済み　偽ルームは運営が確認中です。' :
      state.clues.has('invite') && state.clues.has('roster') ? '招待と公式ロビーの記録を添付できます。' :
      '交換招待と公式ロビーの両方の記録を添付すると、集合先が違うことを確認できます。'),
    [
      ...(!state.reported && state.clues.has('invite') && state.clues.has('roster')
        ? [op('記録を添えて運営に報告する',1,()=>{state.reported=true;},'evidence')] : []),
      link('交換招待を見る','sent'),link('公式ロビーの記録を開く','roster')
    ]),
  summary: () => scene('対応状況','いま、どうなっている？',
    gameReport() + card('チーム練習',gameLobbyStatus()),
    [link('ソラとの会話','dm'),link('チームチャット','group'),link('結果を確定する','finish')]),
  report: () => scene('被害レポート',
    state.teamJoined ? '練習は延期になった' : gameIncidentOpen() ? 'まだ対応が残っている' :
    state.opened ? 'ソラを連れ戻した' : 'いつものロビーに全員集合',
    card('チーム練習',gameLobbyStatus()) + gameReport() +
    card('時間と対処の記録',timeline()) +
    card('振り返り','表示名は本物に見えても、集合先や送信元は公式ロビーと端末の履歴で照合できます。一人に連絡してもチーム全体には届かないため、誰に案内を送るかも重要です。'),
    [{label:'別の順番でやり直す',run:start},{label:'別のシナリオを選ぶ',run:showPicker}])
};
