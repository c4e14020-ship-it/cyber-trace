'use strict';

// 初動画面と各アプリは同じ操作を使い、どちらから対処しても結果は同じになる。
const initialResponses = {
  school: {
    reply: 'ミオに偽のDMだと伝える',
    replyDetail: 'ミオにリンクを開かないよう伝えます。',
    review: '送られたDMを見る'
  },
  album: {
    reply: 'ナオに転送を止めてもらう',
    replyDetail: 'ナオに追加の転送を控えてもらいます。',
    review: '送られたアルバムを見る'
  },
  game: {
    reply: 'ソラに公式ロビーを案内する',
    replyDetail: 'ソラに正しい集合先を個別に伝えます。',
    review: '転送された招待を見る'
  }
};

function initialResponseActions() {
  const options = initialResponses[scenario.id];
  const reply = () => {
    state.warned = true;
    return scenario.friend + 'に連絡しました。すでに別の人へ届いたメッセージは残ります。';
  };
  const revoke = () => {
    state.session = false;
    return '未登録端末をログアウトしました。この端末からの新しい送信は止まります。';
  };
  const stop = () => {
    state.sharing = false;
    return scenario.id === 'album'
      ? '公開リンクを無効にしました。誰かが保存した画像は残ります。'
      : '新しいデータ取得を止めました。相手に渡ったコピーは残ります。';
  };

  const actions = {
    reply: {...op(options.reply,1,reply,'dm'), category:'メッセージ', detail:options.replyDetail, completed:state.warned},
    revoke: {...op('未登録端末をログアウト',2,revoke,'session'), category:'アカウント', detail:'この端末からの新しい送信を止めます。', completed:!state.session},
    stop: {...op(scenario.stopSharing || '共有権限を取り消す',1,stop,'permission'), category:'共有設定',
      detail:scenario.id === 'album' ? '公開リンクから写真が見られなくなります。' : '連携サービスによる追加取得を止めます。', completed:!state.sharing},
    review: {...link(options.review,'sent'), category:'送信履歴', detail:'内容と送信元を確認します。時間は進みません。'}
  };

  if (scenario.id === 'game') {
    actions.extra = {...op('チームに正しい集合先を知らせる',1,()=>{
      state.teamWarned = true;
      return 'チームチャットに正しい集合先を投稿しました。ソラには個別に連絡できます。';
    },'group'), category:'チームチャット', detail:'チームメンバー全員に案内を出します。', completed:state.teamWarned};
  } else if (scenario.id === 'album') {
    actions.extra = {...op('共有の時刻と写真の情報を控える',1,()=>{
      state.initialAlbumRecord = true;
      return '共有時刻と写真の情報を端末内に保存しました。後で転載先を調べる手がかりになります。';
    },'privacy'), category:'共有履歴', detail:'掲載先に削除を依頼するときの手がかりを残します。', completed:state.initialAlbumRecord};
  } else {
    actions.extra = {...op('配送アプリで対面受け取りを指定',2,()=>{
      state.initialDeliveryHold = true;
      state.restored = state.rerouted;
      return '対面受け取りを指定しました。配送先のコピーは相手の手元に残ります。';
    },'delivery'), category:'配送アプリ', detail:'玄関先に荷物が置かれないよう指定します。', completed:state.initialDeliveryHold};
  }
  return actions;
}

function initialOptions() {
  const actions = initialResponseActions();
  return {
    available: [actions.reply, actions.revoke, actions.stop, actions.extra, actions.review].filter(choice=>!choice.completed),
    done: [actions.reply, actions.revoke, actions.stop, actions.extra].filter(choice=>choice.completed)
  };
}

function initialStatus() {
  const {available, done} = initialOptions();
  const pending = available.filter(choice=>choice.cost);
  return '<ul class="initial-status-list">' +
    [...done.map(choice=>'<li>対応済み · ' + choice.label + '</li>'),
     ...pending.map(choice=>'<li>未対応 · ' + choice.label + '</li>')].join('') + '</ul>';
}
