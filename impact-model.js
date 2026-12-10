'use strict';

const endings = {
  prevented: {title:'被害の完全防止', description:'日常の操作で公開先や利用するサービスを確認したことで、想定されていた流出・不正アクセス・二次被害を防ぎました。'},
  contained: {title:'被害の最小化', description:'最初の流出は発生しましたが、追加の閲覧や広い範囲への拡散を抑えました。すでに渡った情報は相手の手元に残り得ます。'},
  recovered: {title:'復旧成功', description:'二次被害は発生しましたが、利用経路を閉じて主要な被害に対応しました。第三者の保存済みコピーは回収できないことがあります。'},
  secondary: {title:'二次被害の発生', description:'渡った情報が別の行動に使われました。対応できた範囲と残っている被害を確認してください。'},
  expanded: {title:'被害の拡大', description:'複数の相手や掲載先へ広がった情報が、新たな被害や未解決の拡散を生みました。'}
};

const impactData = {
  school: {base:['氏名','メールアドレス'], extra:'配送先', source:'端末のプロフィール', exposure:'非公式の確認サービス'},
  album: {base:['風景写真のプレビュー'], extra:'写真の撮影地情報', source:'写真アルバム', exposure:'公開リンクを開いた閲覧者'},
  game: {base:['プレイヤー名'], extra:'限定のフレンド一覧', source:'ゲームプロフィール', exposure:'非公式の連携アプリ'}
};

function buildImpact(scenario, state, final = false) {
  const {id, friend, group} = scenario;
  const data = impactData[id];
  const decisions = state.aftermath?.decisions || [];
  const chose = name => decisions.includes(name);
  const leaked = [], protectedData = [], pending = [], secondary = [], edges = [];
  const add = (from, to, label, status = 'occurred') => edges.push({from,to,label,status});
  const harm = (message, from, to, cause) => {
    secondary.push(message);
    add(from,to,cause);
  };

  if (!state.leaked) {
    if (final) add(data.source,data.exposure,'共有範囲または提供元を確認したため、この経路で流出しなかった','prevented');
    return {
      leaked, protected:[...data.base,data.extra], secondary, edges,
      access:'不正アクセスは確認されていません',
      ending:endings.prevented
    };
  }

  leaked.push(...data.base);
  add(data.source,data.exposure,data.base.join('・') + 'が渡った');
  if (state.copied) {
    leaked.push(data.extra);
    add(data.source,data.exposure,'追加取得 · ' + data.extra);
  } else if (!state.sharing || state.minutes >= (id === 'game' ? 4 : scenario.minutes[0])) {
    protectedData.push(data.extra);
  } else {
    pending.push(data.extra);
  }

  if (state.compromised) add(data.exposure,'未登録端末','不正なセッションが使われた');
  const entry = state.compromised ? '未登録端末' : 'アルバムの共有先';
  add(entry,friend,id === 'album' ? '公開リンクが届いた' : 'ユウ名義の連絡が届いた');
  if (state.opened) harm(scenario.report[1],friend,id === 'album' ? '転送先の閲覧者' : '不審なページ・ルーム',
    id === 'album' ? '共有リンクの転送先で写真を閲覧' : '届いた案内を開いた');
  const groupFromUser = id === 'game' && state.initialRisk && state.groupMinute === state.initialRiskMinute;
  if (state.group && !groupFromUser) harm(scenario.report[2],entry,group,id === 'album' ? 'リンクが再共有された' : 'ユウ名義の案内が届いた');

  if (state.initialRisk) {
    const risk = initialRiskRoutes[id];
    if (id === 'school') leaked.push('ミオの連絡先（スクリーンショット）');
    harm(risk.report,'ユウが確認のために共有',id === 'school' ? '別の班' : id === 'album' ? 'サークル外の閲覧者' : 'ゲームチーム',
      id === 'school' ? '連絡先の写ったスクリーンショットが再転送' : id === 'album' ? '公開リンクがさらに転送' : '偽の招待が届いた');
  }
  if (state.rerouted) harm(id === 'school' ? '受け取り方法が置き配に変更された' : '公開マップに撮影地つきの写真が載った',
    data.exposure,id === 'school' ? '配送の受け取り設定' : '公開マップ',data.extra + 'が使われた');
  if (state.teamJoined) harm('ゲンが偽のルームに入り、練習が延期された',group,'偽の交換ルーム','届いた招待で集合先を誤認');

  const repair = {school:'account-audit',album:'invite-members',game:'recheck-account'};
  const repairedAccess = final && chose(repair[id]);
  const activeSession = state.session && !repairedAccess;
  const activeSharing = state.sharing && !repairedAccess;
  const access = !state.compromised ? '不正ログインは確認されていません。公開リンクによる閲覧が発生しました。'
    : activeSession ? '未登録端末のセッションが利用可能' : '不正アクセスが発生。未登録端末のセッションは停止済み。';
  const sharing = activeSharing ? '公開リンクまたは連携サービスの権限が有効' : '公開リンクまたは連携サービスの権限を停止済み';

  const initialSecondary = secondary.length;
  const revealed = state.aftermath?.revealed ?? -1;
  let recovered = false;
  let expanded = false;
  if (final) {
    if (id === 'school') {
      if (revealed >= 1) harm('受信画面のコピーが制作班に残った',friend,'制作班のレン','受信画面をスクリーンショットで転送');
      if (chose('share-dm-screenshot')) {
        leaked.push('ミオの表示名と返信');
        harm('注意用の画像からミオの表示名と返信が別の班に渡った',group,'別の班','元DM画像を再共有');
      }
      const parcelLost = state.rerouted && !state.restored && !state.initialDeliveryHold &&
        !chose('delivery-hold') && !chose('verified-pickup');
      if (parcelLost) harm('置き配された荷物の受け取りを確認できなくなった','置き配','受け取り不可','対面受け取りを再確認しなかった');
      recovered = chose('teacher-receipt') && !parcelLost;
      expanded = parcelLost || chose('share-dm-screenshot') && !chose('teacher-receipt');
    } else if (id === 'album') {
      const removed = chose('request-removal') && (state.initialAlbumRecord || chose('record-copy'));
      if (revealed >= 0) harm('閲覧できた写真のコピーが公開掲示板に載った','写真を閲覧した人','公開掲示板','画像を転載');
      if (removed) add('公開掲示板','管理者','掲載を非表示にした。保存済みコピーは残る');
      if (chose('repost-exposed-photo')) harm('確認用に貼った画像がサークル外へ再転送された',group,'サークル外の閲覧者','チャットに貼った画像を転送');
      recovered = removed && (!state.rerouted || state.restored) && chose('publish-status');
      expanded = chose('repost-exposed-photo') && !removed || state.rerouted && !state.restored && !removed;
    } else {
      const closed = chose('followup-report') && (state.reported || state.clues.has('invite') && state.clues.has('roster'));
      if (revealed >= 0) harm('チーム外へも招待のコピーが届いた',friend,'チーム外の知り合い','招待を転送');
      if (chose('quote-fake-invite')) harm('注意書きと切り離された招待が転送された',group,'チーム外の知り合い','返信に含めた招待を再共有');
      recovered = closed && chose('voice-check');
      expanded = state.teamJoined && !closed || chose('quote-fake-invite') && !closed;
    }
  }

  const spreadInFollowup = chose('share-dm-screenshot') || chose('repost-exposed-photo') || chose('quote-fake-invite');
  const accessContained = !activeSession && !activeSharing;
  const ending = expanded || !accessContained && secondary.length >= 3 ? endings.expanded
    : accessContained && !initialSecondary && !spreadInFollowup && recovered ? endings.contained
    : accessContained && recovered && secondary.length ? endings.recovered
    : secondary.length ? endings.secondary : endings.contained;
  return {leaked, protected:protectedData, pending, secondary, edges, access, sharing, ending};
}
