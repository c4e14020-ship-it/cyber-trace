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

const initialRiskRoutes = {
  school: {
    label:'スクショを制作班に送って確かめる',
    detail:'受け取った画面をそのまま班のチャットに貼ります。',
    category:'制作班のチャット', target:'group',
    alert:'送ったスクショが別の班にも共有された。ミオの連絡先が写っていた。',
    report:'スクショの転送で、ミオの架空の連絡先が別の班にも渡りました。',
    lesson:'内容を確認するときは、連絡先やリンクを含めず、要点だけを伝えます。'
  },
  album: {
    label:'公開リンクをサークルに送り、見えるか聞く',
    detail:'アルバムの表示をメンバーに試してもらいます。',
    category:'サークルのチャット', target:'group',
    alert:'共有したリンクがサークル外へ渡った。風景写真が別の端末に保存された。',
    report:'確認用に公開リンクを送った結果、サークル外でも写真が見られ、コピーが作られました。',
    lesson:'公開設定はアプリ内で確認し、見えてしまうリンクを配らずに確認できます。'
  },
  game: {
    label:'招待をチームに転送して心当たりを聞く',
    detail:'ソラに届いた招待をチーム全体に共有します。',
    category:'チームチャット', target:'group',
    alert:'転送された招待が3人に届いた。ゲンは公式の集合先が変わったと思っている。',
    report:'確認のために招待を転送した結果、ソラ以外のチームメンバーにも偽の招待が渡りました。',
    lesson:'招待そのものを転送せず、公式ロビーで予定を照合してから集合先だけを知らせます。'
  }
};

function initialRiskReport() {
  const risk = initialRiskRoutes[state.initialRisk];
  return risk ? card('自分の操作で広がった被害', risk.report + '<br>' + risk.lesson) : '';
}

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
  const risk = initialRiskRoutes[scenario.id];
  if (!state.initialRisk && (scenario.id !== 'album' || state.sharing)) {
    actions.risk = {
      ...op(risk.label,1,()=>{
        state.initialRisk = scenario.id;
        state.initialRiskMinute = state.minutes;
        if (scenario.id === 'game' && !state.group) {
          state.group = true;
          state.groupMinute = state.minutes;
        }
        return risk.alert;
      },risk.target),
      category:risk.category, detail:risk.detail, risk:true
    };
  }
  return actions;
}

function initialOptions() {
  const actions = initialResponseActions();
  return {
    available: [actions.reply, state.compromised && actions.revoke, actions.stop, actions.extra, actions.risk, actions.review].filter(choice=>choice && !choice.completed),
    done: [actions.reply, state.compromised && actions.revoke, actions.stop, actions.extra].filter(choice=>choice?.completed)
  };
}

function initialStatus() {
  const {available, done} = initialOptions();
  const pending = available.filter(choice=>choice.cost && !choice.risk);
  return '<ul class="initial-status-list">' +
    [...done.map(choice=>'<li>対応済み · ' + choice.label + '</li>'),
     ...pending.map(choice=>'<li>未対応 · ' + choice.label + '</li>')].join('') + '</ul>';
}
