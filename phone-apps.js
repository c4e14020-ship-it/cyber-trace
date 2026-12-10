'use strict';

// 仮想スマートフォンのアプリに表示する、シナリオ内の架空データ。
const phoneAppCatalog = {
  school: {
    groupGlyph: '制',
    accountHandle: '@yuu.demo',
    club: '制作班の連絡',
    post: '次の制作会は放課後。提出の連絡はいつもの制作班チャットで。',
    ownPost: '教室に戻ったら、昨日の台本を確認する。',
    album: '放課後の記録',
    photo: '夕方の教室',
    location: '西校舎の教室（架空）',
    photoCount: '1枚'
  },
  album: {
    groupGlyph: '写',
    accountHandle: '@yuu.photos',
    club: '写真サークルの連絡',
    post: '次の展示に向けて、週末の写真をサークル内で確認します。',
    ownPost: '週末のフォトログ。共有先はサークルの予定。',
    album: '週末のフォトログ',
    photo: '写真を整理した夜',
    location: '夕凪公園周辺（架空）',
    photoCount: '3枚'
  },
  game: {
    groupGlyph: 'G',
    accountHandle: '@yuu.play',
    club: 'ゲームチームの連絡',
    post: '今夜の練習はいつもの公式ロビー。交換会の予定はありません。',
    ownPost: '次はチーム練習。集合案内は公式ロビーで確認する。',
    album: '練習の記録',
    photo: '集合前のユウ',
    location: '自宅（作品内の表示）',
    photoCount: '1枚'
  }
};

const phoneAppInfo = () => phoneAppCatalog[scenario.id];
const phoneAppInPrologue = () => state.phase === 'prologue';
const phoneAppInRecovery = () => Boolean(state.aftermath);

function phoneAppRow(label, target, sender, preview, icon, tone, stamp = '') {
  return {...link(label, target), sender, preview, appRow: {icon, tone, stamp}};
}

function phoneAppAvatar(text, tone = 'blue') {
  return `<span class="phone-app-avatar ${tone}" aria-hidden="true">${text}</span>`;
}

function phoneAppPost(author, handle, text, timestamp, tone = 'blue', showPhoto = false) {
  return `<article class="phone-post">
    <header>${phoneAppAvatar(author[0],tone)}<div><h3>${author}</h3><p>${handle} · ${timestamp}</p></div></header>
    <p>${text}</p>
    ${showPhoto ? '<img src="' + photo(scenario) + '" alt="' + scenario.alt + '">' : ''}
  </article>`;
}

function phoneAppSettingsRow(label,target,icon,tone,detailed,stamp = '') {
  return phoneAppRow(label,target,label,detailed,icon,tone,stamp);
}

const phoneAppScreens = {
  notices: () => {
    if (phoneAppInPrologue()) {
      const story = prologues[scenario.id];
      return scene('通知センター','通知センター','',[
        phoneAppRow(story.notice + 'を開く','prologue-message',story.notice,story.message,'✦','green',story.time),
        phoneAppRow(story.app + 'を開く',story.official,story.app,'アプリ内で予定や共有先を確認できます。',story.appIcon,'blue')
      ]);
    }

    const notificationLabels = {
      dm: ['メッセージ','✦','green'],
      group: ['グループ','✦','green'],
      privacy: ['プライバシー','●','violet'],
      delivery: ['アプリからの通知','◆','orange'],
      impact: ['情報漏洩の記録','!','orange']
    };
    const updates = state.notifications.map(({message,target,time: stamp}) => {
      const [sender,icon,tone] = notificationLabels[target] || ['最近の通知','●','blue'];
      return phoneAppRow('通知の詳細を開く',target,sender,message,icon,tone,stamp);
    });
    return scene('通知センター','通知センター','',[
      ...updates,
      phoneAppRow(scenario.friend + 'との会話','dm',scenario.friend,scenario.first,scenario.friend[0],'green',time()),
      ...(state.compromised ? [
        phoneAppRow('ログイン通知','login','アカウント','登録されていない端末がログインしました。','●','violet',time(-1))
      ] : []),
      phoneAppRow('共有履歴','privacy','設定',scenario.id === 'album'
        ? '写真アルバムの公開リンクが作成されました。' : scenario.service + 'がデータへのアクセスを開始しました。','⚙','gray',time(-3)),
      phoneAppRow('被害のつながりを見る','impact','情報漏洩の記録','流出した情報がどこまで渡ったかを確認できます。','!','orange')
    ]);
  },
  messages: () => {
    const contact = scenario.friend;
    if (phoneAppInPrologue()) {
      const story = prologues[scenario.id];
      return scene('メッセージ','メッセージ','',[
        phoneAppRow(story.notice + 'を開く','prologue-message',story.notice,story.message,story.notice[0],'blue',story.time)
      ]);
    }
    return scene('メッセージ','メッセージ','',[
      phoneAppRow(contact + 'との会話','dm',contact,state.opened ? scenario.openedReply : state.warned ? scenario.reaction : scenario.first,contact[0],'blue',time()),
      phoneAppRow(scenario.group + 'のグループ','group',scenario.group,state.group ? 'ユウ名義のメッセージが届いた。' : scenario.normal,
        phoneAppInfo().groupGlyph,'violet',state.groupMinute == null ? time(-4) : time(state.groupMinute)),
      phoneAppRow('自分の送信履歴','sent','送信履歴',scenario.bait,'↑','gray')
    ]);
  },
  sns: () => {
    const info = phoneAppInfo();
    const activity = phoneAppInPrologue()
      ? 'いつものグループから連絡が届いています。'
      : (state.group ? 'ユウ名義の投稿について、グループに新しい連絡があります。' : '新しいグループ投稿はありません。');
    const content = phoneAppPost(info.club,'グループ限定',info.post,time(-8),'teal') +
      phoneAppPost('青空ユウ',info.accountHandle,info.ownPost,time(-14),'blue',true);
    return scene('SNS','フィード',content,[
      phoneAppRow('アクティビティを見る','sns-activity','アクティビティ',activity,'✦','teal'),
      phoneAppRow('プロフィールを開く','sns-profile','プロフィール','青空ユウ · ' + info.accountHandle,'●','violet')
    ]);
  },
  'sns-activity': () => {
    const info = phoneAppInfo();
    const story = prologues[scenario.id];
    const activity = phoneAppInPrologue() ? [
      phoneAppRow('関連する連絡を開く','prologue-message',story.notice,story.message,story.notice[0],'blue'),
      phoneAppRow('公式アプリを開く',story.official,story.app,'アプリ内の予定や共有先を確認できます。','◆','teal')
    ] : [
      ...(!phoneAppInRecovery() ? [
        phoneAppRow('グループの投稿を確認','group',scenario.group,state.group ? 'ユウ名義の新着メッセージがあります。' : scenario.normal,info.groupGlyph,'violet'),
        phoneAppRow('本人からの連絡を確認','dm',scenario.friend,scenario.first,scenario.friend[0],'blue')
      ] : []),
      phoneAppRow('被害のつながりを見る','impact','情報漏洩の記録','連絡先やグループまで広がった情報を確認できます。','!','orange')
    ];
    return scene('SNS','アクティビティ','',[...activity,link('フィードに戻る','sns')]);
  },
  'sns-profile': () => {
    const info = phoneAppInfo();
    const profile = `<section class="phone-profile">${phoneAppAvatar('青','violet')}<div><h3>青空ユウ</h3><p>${info.accountHandle}</p></div></section>`;
    return scene('SNS','プロフィール',profile + phoneAppPost('青空ユウ',info.accountHandle,info.ownPost,time(-14),'blue'),[
      link('フィードに戻る','sns')
    ]);
  },
  photos: () => {
    const info = phoneAppInfo();
    const thumbnail = `<figure class="photo-tile"><img src="${photo(scenario)}" alt="${scenario.alt}"><figcaption>${info.album}<small>${info.photoCount}</small></figcaption></figure>`;
    return scene('写真','写真',thumbnail,[
      phoneAppRow('アルバムを開く','photos-albums',info.album,info.photoCount,'▧','orange'),
      phoneAppRow('写真の共有状況','photos-sharing','共有','共有範囲を確認','↑','teal')
    ]);
  },
  'photos-albums': () => {
    const info = phoneAppInfo();
    return scene('写真',info.album,storyPhoto(info.photo),[
      phoneAppRow('撮影情報を見る','photos-info',info.photo,'撮影時刻と場所を確認','●','blue',time(-23)),
      ...(scenario.id === 'album' && !phoneAppInRecovery() ? [
        phoneAppRow('公式アルバムを開く',phoneAppInPrologue() ? prologues[scenario.id].official : 'delivery','公式アルバム','写真の掲載状況を確認','▧','orange')
      ] : [])
    ]);
  },
  'photos-info': () => {
    const info = phoneAppInfo();
    return scene('写真','写真の情報',storyPhoto(info.photo) +
      `<dl class="phone-photo-details"><div><dt>撮影</dt><dd>${time(-23)}</dd></div><div><dt>撮影地</dt><dd>${info.location}</dd></div></dl>`,
      [link('アルバムに戻る','photos-albums'),link('写真の共有状況','photos-sharing')]);
  },
  'photos-sharing': () => {
    const info = phoneAppInfo();
    const showPermission = scenario.id === 'album' && !phoneAppInPrologue();
    const accessRecovered = state.aftermath?.decisions.includes('invite-members');
    const audience = showPermission
      ? (accessRecovered ? '招待したメンバーのみ' : state.sharing ? 'リンクを知っている全員' : '公開リンクは無効')
      : '端末内';
    return scene('写真','共有状況',
      `<dl class="phone-photo-details"><div><dt>アルバム</dt><dd>${info.album}</dd></div><div><dt>共有範囲</dt><dd>${audience}</dd></div></dl>`,[
        ...(showPermission ? [phoneAppInRecovery() ? link('被害のつながりを見る','impact') : link('共有履歴','privacy')] : []),
        link('写真に戻る','photos')
      ]);
  },
  settings: () => {
    const profile = `<section class="phone-profile">${phoneAppAvatar('青','violet')}<div><h3>青空ユウ</h3><p>この端末のアカウント</p></div></section>`;
    const localSettings = [
      phoneAppSettingsRow('通知の設定','settings-notifications','✦','blue','アプリごとの通知'),
      phoneAppSettingsRow('端末情報','settings-device','●','gray','端末名と保存先')
    ];
    return scene('設定','設定',profile,phoneAppInPrologue() || phoneAppInRecovery() ? localSettings : [
      phoneAppSettingsRow('共有履歴','privacy','●','violet',state.sharing ? '許可中のサービスが1件あります。' : '許可中のサービスはありません。'),
      phoneAppSettingsRow('認証情報','password','◆','teal','ログイン情報を管理'),
      phoneAppSettingsRow('多要素認証','mfa','✓','green','アカウントの保護',state.mfa ? '有効' : '未設定'),
      ...localSettings
    ]);
  },
  'settings-notifications': () => scene('設定','通知',`<dl class="phone-photo-details">
    <div><dt>メッセージ</dt><dd>通知センター、バナー</dd></div>
    <div><dt>SNS</dt><dd>通知センター</dd></div>
    <div><dt>連携アプリ</dt><dd>通知センター</dd></div>
  </dl>`,[
    link('通知センターを開く',phoneAppInRecovery() ? 'aftermath-notices' : 'notices'),
    link('設定に戻る','settings')
  ]),
  'settings-device': () => scene('設定','端末情報',`<dl class="phone-photo-details">
    <div><dt>端末名</dt><dd>青空ユウのスマートフォン</dd></div>
    <div><dt>写真の保存先</dt><dd>端末内ライブラリ</dd></div>
    <div><dt>設定の保存先</dt><dd>この体験のプレイ中のみ</dd></div>
  </dl>`,[link('設定に戻る','settings')])
};
