'use strict';

// 通知・選択結果・レポートは固定の架空データから組み立てる。
const aftermaths = {
  school: {
    intro: state => state.copied
      ? '不審なDMのほかに、配送先もコピーされた。通知を整理していると、ユウと同じ名字を名乗る人から荷物について連絡が来た。'
      : '配送先の追加流出は確認できなかった。それでもミオに届いた文章は、送信を止める前から相手の端末に残っている。',
    steps: [
      {
        app: '配送アプリ',
        title: '受け取りの確認',
        body: state => state.rerouted && !state.restored
          ? '通知には置き配への変更が残っている。一方、メッセージには知らない相手から「代わりに受け取る」と届いた。'
          : '配送アプリには荷物が配達中と出ている。別のメッセージでは、知らない相手が「受け取る前に確認したい」と言っている。',
        options: [
          {
            id: 'delivery-hold', label: '配送アプリから対面受け取りを依頼', cost: 2,
            result: () => '受付に受け取り方法を確認した。荷物は配達員が保管し、玄関先には置かないことになった。'
          },
          {
            id: 'mute-stranger', label: '知らない相手をブロックして制作班を確認',
            result: state => state.copied
              ? '相手とのやり取りは止まった。配送会社への連絡はまだで、相手の手元にはコピーされた配送先が残っている。'
              : '相手とのやり取りは止まった。配送アプリで設定を再確認できる状態だ。'
          }
        ]
      },
      {
        app: 'メッセージ',
        title: '古いDMが転送される',
        body: state => state.initialRisk === 'school'
          ? 'レンから「最初に見せてくれた画像、別の班にも回ってきた」と届いた。制作班の仲間に、どのDMに注意すればいいか聞かれた。'
          : state.group
            ? '制作班のレンから「さっきのDM、別の班にも回ったらしい」と届いた。制作班の仲間に、どのDMに注意すればいいか聞かれた。'
            : 'ミオから「DMのスクショをレンに送った。偽物だと伝える前だった」と届いた。制作班の仲間に、どのDMに注意すればいいか聞かれた。',
        options: [
          {
            id: 'class-warning', label: '制作班に訂正と転送停止のお願いを送る',
            result: () => 'レンが訂正をピン留めした。班の端末に画像は残るが、次に受け取ったときに照合できる。'
          },
          {
            id: 'share-dm-screenshot', label: '他の班にも届く掲示板にDM画面を貼って注意する', risk: true,
            result: () => '他の班にも情報が届いた。画面にはミオの表示名と返信も写っていた。注意書きが切り取られ、画像だけがユウ本人の連絡として転送された。'
          },
          {
            id: 'friend-only', label: 'ミオに転送先を確認してもらう',
            result: () => 'ミオはレンへの転送を確認できた。ミオの手元だけでは、他の班に渡ったかまだ分からない。'
          }
        ]
      },
      {
        app: '学校のサポート',
        title: '提出前の偽アナウンス',
        body: (state, decisions) => {
          if (decisions.includes('share-dm-screenshot')) {
            return '別の班から「画像の提出先、本当に変わったの？」と聞かれた。ミオからも「私の返信まで送ったの？」と連絡が来た。';
          }
          return decisions.includes('class-warning')
            ? '別の班から「提出場所が変わったって本当？」と聞かれた。制作班の訂正は読まれているが、他の班にも伝える必要がある。'
            : 'レンから「署名がユウだから、普通の提出連絡だと思った」と届いた。授業の終了前に、案内を見た人へ伝える必要がある。';
        },
        options: [
          {
            id: 'teacher-receipt', label: '先生に送信時刻を伝え、掲示で訂正を頼む', cost: 2,
            result: () => '先生が授業の掲示板に、提出先は変わっていないと投稿した。問い合わせには正規の掲示を案内できる。'
          },
          {
            id: 'ask-ren', label: 'レンに、分かっている転送先への連絡を頼む',
            result: (state, decisions) => decisions.includes('class-warning')
              ? 'レンがピン留めを使い、転送先に訂正を送った。全員が読んだかは確認できていない。'
              : 'レンが直接知っている相手に連絡した。別の班が見た案内は訂正されていない。'
          }
        ]
      },
      {
        app: 'アカウント',
        title: 'もう一度、端末と共有を確認',
        body: state => state.session || state.sharing
          ? '送信や閲覧に使える経路がアカウントに残っている。目の前のDMを非表示にするだけでは、その経路は閉じない。'
          : '未登録端末と共有は停止済み。サポートから、停止した時刻を記録しておくよう連絡が来た。',
        options: [
          {
            id: 'account-audit', label: '端末と共有を点検して利用記録を残す', cost: 2,
            result: state => state.session || state.sharing
              ? '未登録端末と共有のうち残っていたものを停止し、停止の時刻を保存した。取得済みのコピーには作用しない。'
              : '不審な利用の時刻と停止の時刻を保存した。後日同じ連絡が来たら照合できる。'
          },
          {
            id: 'close-chat', label: '通知を整理して既読にする',
            result: state => state.session || state.sharing
              ? '一覧は見やすくなったが、アカウントの利用権限は変わっていない。'
              : '一覧を整理した。どの通知がいつ届いたかは、あとから見つけるのに時間がかかる。'
          }
        ]
      },
      {
        app: '配送アプリ',
        title: '配達員からの連絡',
        body: (state, decisions) => (state.initialDeliveryHold || decisions.includes('delivery-hold'))
          ? '配達員から「ご本人と直接会うまで、荷物は預かります」と通知が来た。今日は帰りが遅く、受け取りをやり直すか決める。'
          : state.rerouted && !state.restored
            ? '配送アプリにはまだ置き配と表示されている。配達員から、玄関前に置く直前だと通知が来た。'
            : '配達員が到着した。班に出した訂正の通知と同じタイミングで、受け取りを確認する通知が来た。',
        options: [
          {
            id: 'verified-pickup', label: '配送アプリで対面受け取りを再確認',
            result: () => '受け取り方法を確認し、荷物がユウに渡ったことを配送アプリで確かめた。'
          },
          {
            id: 'leave-delivery', label: '今の受け取り設定のまま帰る',
            result: (state, decisions) => (state.initialDeliveryHold || decisions.includes('delivery-hold'))
              ? '荷物は預かりのままになった。受け取りは翌日になった。'
              : state.rerouted && !state.restored
                ? '荷物は玄関前に配達された。帰宅した時に誰かが移動させており、受け取りは確認できなかった。'
                : '対面受け取りのまま配達された。'
          }
        ]
      }
    ],
    report(state, decisions) {
      const confirmed = decisions.includes('verified-pickup');
      const held = state.initialDeliveryHold || decisions.includes('delivery-hold');
      const exposedDelivery = !confirmed && !held && state.rerouted && !state.restored;
      const broadCorrection = decisions.includes('teacher-receipt');
      const accessRemains = !decisions.includes('account-audit') && (state.session || state.sharing);
      return {
        title: exposedDelivery ? '消えた荷物と残った転送' : accessRemains ? '訂正後もアカウントに経路が残った' :
          broadCorrection ? '提出先の混乱を抑えた' : '連絡を止めたあとも、訂正が残る',
        summary: '送信を止めたあとも、届いたコピーや変更された配達は別に確認が必要です。',
        sections: [
          {title:'学校への影響', text:broadCorrection ? '先生の掲示で正規の提出先を確認できるようになった。' :
            decisions.includes('class-warning') ? '制作班では訂正を読めるが、他の班の全員に届いたかは確認できていない。' :
            '確認できた相手にしか訂正が届いていない。'},
          ...(decisions.includes('share-dm-screenshot') ? [{
            title:'注意のために掲示した画像', text:'偽の提出案内と一緒に、ミオの表示名や返信も班の外へ転送された。' +
              (broadCorrection ? '先生の訂正後も、転送先の端末には画像が残る。' : '画像だけを受け取った人に訂正が届いたかは分からない。') +
              '注意の文面には、元のDM画面を載せずに要点と正しい提出先を記載できます。'
          }] : []),
          {title:'荷物', text:exposedDelivery ? '置かれた荷物を見つけられなかった。' :
            confirmed ? '対面受け取りを確認した。' : held ? '荷物は配達員が保管し、受け取りは翌日になった。' : '対面受け取りのまま配達された。'},
          {title:'アカウント', text:accessRemains ? '未登録端末か共有の少なくとも一方が未停止。' :
            '追加の利用経路は停止済み。流出済みのデータや転送画像は相手の手元に残る。'}
        ]
      };
    }
  },
  album: {
    intro: state => state.copied
      ? '写真を非公開にしても、見た人が保存した画像には撮影地が残る。サークルの参加者から、自分たちの写真が別の場所にあると連絡が来た。'
      : '撮影地情報の追加流出は確認されなかったが、公開リンクを開いた人には風景写真が表示されていた。参加者が別の投稿に同じ写真を見つけた。',
    steps: [
      {
        app: '写真アルバム',
        title: 'リンクの外にある写真',
        body: state => state.rerouted && !state.restored
          ? '公開マップと掲示板に同じ写真がある。アルバムの元画像を消しても、掲示板に貼られた画像は別の投稿として残る。'
          : '掲示板に、アルバムの表紙を保存したらしい画像が貼られている。公開リンクを無効にしても、こちらの画像は消えない。',
        options: [
          {
            id: 'record-copy', label: '投稿の時刻と掲載先を控える',
            result: () => '画像を送り直さずに、掲載先と投稿時刻だけ記録した。管理者が対象の投稿を確認できる。'
          },
          {
            id: 'hide-original', label: '元アルバムを一覧から非表示にする',
            result: () => '自分のアルバム一覧から写真を隠した。掲示板の投稿は、どの写真が転載されたか確認するまで残る。'
          }
        ]
      },
      {
        app: 'メッセージ',
        title: 'セナからの個別メッセージ',
        body: state => state.initialRisk === 'album'
          ? 'セナ：「最初に確認のために送ったリンク、サークル外で話題になってる。転載されているのはどの写真なの？」'
          : state.copied
            ? 'セナ：「写真に写った場所に行くことが多い。場所まで分かった人がいるなら、早めに教えてほしかった」'
            : 'セナ：「転載された写真はどれ？　私も写ったと思って心配してた。何が見えていたのか知りたい」',
        options: [
          {
            id: 'direct-explanation', label: 'セナに見えた内容と対処状況を説明',
            result: state => state.copied
              ? 'セナは撮影地データも見られていたと分かった。数日は集合場所を変えようと提案した。'
              : 'セナに確認できた範囲を伝えた。掲示板の画像は風景だけだったと分かり、追加の転載があれば知らせてもらうことにした。'
          },
          {
            id: 'repost-exposed-photo', label: 'どの写真か分かるようにサークルに画像を貼る', risk: true,
            result: state => state.copied
              ? '写真と撮影地の表示が一緒に共有された。投稿を見たメンバーが、サークル外の知り合いにも画像を転送した。'
              : '写真が新たにサークルのチャットに残った。参加していなかったメンバーが、どこで撮ったか聞くために画像を外部に転送した。'
          },
          {
            id: 'group-update', label: 'サークル全体に公開リンクの扱いを連絡',
            result: () => 'サークルで転送を控える連絡が読まれた。セナは自分に関係する内容の説明を待っている。'
          }
        ]
      },
      {
        app: '公開掲示板',
        title: '転載先の管理者に連絡',
        body: (state, decisions) => {
          if (decisions.includes('repost-exposed-photo')) {
            return 'サークル外からも写真について問い合わせが来た。掲示板の投稿を削除しても、チャットから転送された画像は別の場所に残る。';
          }
          return state.initialAlbumRecord || decisions.includes('record-copy')
            ? '管理者への報告画面を開いた。控えた場所と時刻で、どの投稿を確認してほしいか伝えられる。'
            : '管理者への報告画面を開いた。投稿を特定できると確認に移れるが、元画像を隠しただけなので時刻がまだ分からない。';
        },
        options: [
          {
            id: 'request-removal', label: '対象の投稿を特定して削除を依頼', cost: 2,
            result: (state, decisions) => (state.initialAlbumRecord || decisions.includes('record-copy'))
              ? '管理者が控えをもとに投稿を確認し、画像を非表示にした。保存された個別のコピーは回収できない。'
              : '掲示板を探してから依頼した。確認が始まるまでに、写真を見た人が保存していたと分かった。'
          },
          {
            id: 'leave-copy', label: '管理者への依頼を保留する',
            result: () => '転載された投稿は表示されている。元アルバムの公開設定とは独立している。'
          }
        ]
      },
      {
        app: '写真アルバム',
        title: 'アルバムへのアクセスを見直す',
        body: state => state.sharing || state.session
          ? '監査画面には公開リンクか未登録端末が残っている。次のアルバムを作る前に、残っているアクセスを見直せる。'
          : 'アルバムへの公開リンクと未登録端末は停止済み。メンバーから、次の撮影会の写真をどう共有するか聞かれた。',
        options: [
          {
            id: 'invite-members', label: '旧アクセスを停止し、招待制で共有準備', cost: 2,
            result: () => '旧リンクと未登録端末が停止していることを確認した。次のアルバムは個別に招待し、撮影地を共有しない設定にした。'
          },
          {
            id: 'pause-photos', label: '次のアルバムを作らず共有を休止',
            result: state => state.sharing || state.session
              ? '新しいアルバムは作らなかった。旧リンクと未登録端末のうち、残っているアクセスは停止されていない。'
              : '新しいアルバムは作らず、次の撮影会の相談まで共有を休止した。'
          }
        ]
      },
      {
        app: 'メッセージ',
        title: '次の撮影会までに',
        body: (state, decisions) => decisions.includes('direct-explanation')
          ? 'セナから「見られた内容が分かった。これから何を確認すればいいか教えて」と届いた。'
          : 'セナから「みんなへの返信は見たけど、自分の写真が出ていたか知りたい」と届いた。',
        options: [
          {
            id: 'publish-status', label: '確認できた被害と未確認の範囲を伝える',
            result: (state, decisions) => decisions.includes('request-removal')
              ? '掲載先で進めた対処と、保存済みのコピーは回収できないことを伝えた。セナは追加の転載を見かけたら連絡してくれる。'
              : '転載がまだ残っていることを伝え、セナと相談し直すことにした。'
          },
          {
            id: 'send-short', label: '写真の共有を休止したことだけ伝える',
            result: () => '共有予定は伝わった。どの情報が漏れたか、セナはまだ納得できる説明を求めている。'
          }
        ]
      }
    ],
    report(state, decisions) {
      const removal = decisions.includes('request-removal');
      const recorded = state.initialAlbumRecord || decisions.includes('record-copy');
      const told = decisions.includes('publish-status');
      const accessRemains = !decisions.includes('invite-members') && (state.sharing || state.session);
      const mapStillPublished = state.rerouted && !state.restored;
      return {
        title: !removal ? '閉じたアルバムの外に写真が残る' : accessRemains ? '転載を報告したあともアクセスが残る' :
          told ? '転載先と参加者の両方に対応した' : '対応の結果を待つ人がいる',
        summary: '公開リンクを無効にしても、別の場所へ保存された写真と、被害を受けた相手の不安は残ります。',
        sections: [
          {title:'掲示板',text:removal ? recorded ? '対象の投稿を特定でき、管理者が画像を非表示にした。' :
            '削除を依頼したが、調査を待つ間に保存されていた。' : '掲載先への削除依頼がなく、転載された写真が表示されたまま。'},
          {title:'公開マップ',text:mapStillPublished ? '撮影地つき写真が掲載されたまま。' :
            state.rerouted ? '撮影地つき写真の掲載を取り下げた。' : '撮影地つき写真の掲載は確認されなかった。'},
          ...(decisions.includes('repost-exposed-photo') ? [{
            title:'確認のために貼った画像',text:state.copied
              ? '撮影地が分かる画像がサークル外に転送された。掲示板への削除依頼では、このコピーは消えない。画像の代わりに、撮影地が見えていたことを文章で伝えられます。'
              : '写真がサークル外に転送された。掲示板への削除依頼では、このコピーは消えない。画像の代わりに、確認できた内容を文章で伝えられます。'
          }] : []),
          {title:'メンバーと共有設定',text:(told ? 'セナに被害と確認できていない範囲を伝えた。' : 'セナへの報告は共有予定にとどまった。') +
            (accessRemains ? '旧アクセスが一部残っている。' : '旧リンクと未登録端末は停止済み。')}
        ]
      };
    }
  },
  game: {
    intro: state => state.teamJoined
      ? 'ゲンが偽ルームに入り、練習は延期になった。ルームから抜けたあと、ゲンに「景品を受け取って」と別の招待が届く。'
      : '練習は延期にならずに済みそうだった。その直後、チーム外の知り合いから「ユウの景品告知、本物？」と聞かれた。最初の招待以外にもコピーが出回っている。',
    steps: [
      {
        app: 'ゲームロビー',
        title: 'チーム外への招待',
        body: state => state.copied
          ? '限定フレンド一覧にいた知り合いにも偽の告知が届いた。「ユウの知り合いから来たから本物だと思った」とソラが言う。'
          : '限定フレンド一覧のコピーは確認できなかった。それでも一度送られた招待を、受け取った人がチーム外に転送していた。',
        options: [
          {
            id: 'freeze-invites', label: '公式ロビーの招待を一時停止して告知する',
            result: () => '追加の公式招待を一時停止した。外の偽招待は残るが、いま新規募集をしていないことを公式ロビーに表示できた。'
          },
          {
            id: 'keep-lobby', label: '練習ロビーを開いたまま案内する',
            result: () => '本来の参加者はすぐ入れる。公式の招待も出ているため、古い招待を見た人はどちらへ入るか迷っている。'
          }
        ]
      },
      {
        app: 'チームチャット',
        title: 'ゲンからの交換確認',
        body: state => state.initialRisk === 'game'
          ? 'ゲン：「ユウのアカウントから貼られた招待が、別の友だちからも回ってきた。どれに注意すればいい？」'
          : state.teamJoined
            ? 'ゲン：「相手、チームの名前を知ってた。景品はもらってないけど、交換したことになってないか見てほしい」'
            : 'ゲン：「招待は見た。練習が終わってからでいいって言われたけど、ユウからの連絡か確かめたい」',
        options: [
          {
            id: 'voice-check', label: 'いつもの通話で本人と交換履歴を確認', cost: 2,
            result: state => state.teamJoined
              ? '公式ロビーの通話で本人に連絡し、ゲーム内の交換履歴も確認した。交換は成立していなかった。'
              : 'いつもの通話で本人に連絡できた。ゲンは偽の招待を破棄し、交換の予約を取り消した。'
          },
          {
            id: 'quote-fake-invite', label: 'ゲンへの返信に招待を引用して見分けてもらう', risk: true,
            result: () => 'ゲンは注意書きを読んだ。別のメンバーには招待の部分だけが転送され、ユウが送り直した本物の招待だと受け取られた。'
          },
          {
            id: 'pinned-text', label: 'チームチャットに公式ロビーを再掲する',
            result: (state, decisions) => decisions.includes('freeze-invites')
              ? 'ゲンは告知を見て公式ロビーに来た。交換したかどうかは確認できていない。'
              : '案内を読み直しても、複数の招待が同時に届いていた。ゲンと直接話せていない。'
          }
        ]
      },
      {
        app: 'ゲームサポート',
        title: '偽ルームの対応状況',
        body: (state, decisions) => {
          if (decisions.includes('quote-fake-invite')) {
            return 'レンから「ユウが送り直したと思って、交換ルームに入った」と届いた。追加で招待を受け取った人がいることも運営に伝えられる。';
          }
          return state.reported
            ? '最初に報告した偽ルームの調査が始まった。運営は、チーム外へ届いた追加の招待についても参照できる記録を求めている。'
            : 'サポートでは、偽の招待と公式ロビーの見分けに使った記録を添えて報告できる。';
        },
        options: [
          {
            id: 'followup-report', label: '運営に記録と確認済みの被害を送る', cost: 2,
            result: (state, decisions) => state.reported || state.clues.has('invite') && state.clues.has('roster')
              ? '最初の記録と追加の招待を照合できたため、運営が偽ルームを停止した。'
              : (decisions.includes('voice-check')
                ? '招待履歴と本人からの説明を添えた。運営は受付済みだが、停止前に照合が残る。'
                : '運営は報告を受け付けた。公式ロビーの情報と被害の確認が足りず、ルームはすぐには停止されていない。')
          },
          {
            id: 'avoid-room', label: 'チーム内の警告を優先する',
            result: state => state.reported
              ? '最初の偽ルームは引き続き確認中。チーム外への招待は報告されていない。'
              : 'チームには注意が届いたが、公式運営には報告がない。偽ルームを見つけたチーム外の人には告知が届いていない。'
          }
        ]
      },
      {
        app: 'アカウント',
        title: '交換に使われた経路を閉じる',
        body: state => state.session || state.sharing
          ? 'アカウント画面を見ると、利用中の未登録端末か、フレンド情報を読める連携アプリが残っている。練習を再開する前に点検できる。'
          : 'アカウント画面で、未登録端末と戦績シェアへの権限停止を確認できた。チームから練習の再開について聞かれている。',
        options: [
          {
            id: 'recheck-account', label: 'アカウントと連携アプリを点検', cost: 2,
            result: state => state.sharing || state.session
              ? '残っていた端末と連携のアクセスを停止した。すでにコピーされたフレンド情報は相手の手元に残る。'
              : 'アカウントと連携アプリの停止を確認した。コピー済みデータの扱いはサポートの報告に残した。'
          },
          {
            id: 'rejoin-practice', label: '公開状態を変えずに公式ロビーへ戻る',
            result: state => state.sharing || state.session
              ? '練習の打ち合わせに戻った。不審なアクセスはまだ止めていない。'
              : '練習の打ち合わせに戻った。未登録端末と連携アプリの権限は停止したまま。'
          }
        ]
      },
      {
        app: 'チームチャット',
        title: '練習を再開するか',
        body: (state, decisions) => decisions.includes('voice-check')
          ? 'ゲンは交換の有無を確認できて安心したという。ソラは次の練習から、招待を受け取ったときの確認方法を決めようと提案した。'
          : 'ゲンの交換履歴は確認できていない。ソラから「警告は見たけど、練習の案内はどうすればいい？」と届く。',
        options: [
          {
            id: 'restart-verified', label: '参加者を照合し、公式ロビーで再開を調整',
            result: (state, decisions) => decisions.includes('voice-check')
              ? '登録済みの仲間にだけ再開を連絡した。次回は予定と集合先を公式ロビーで照合する。'
              : 'メンバーを照合できたが、ゲンの交換履歴は未確認なので次の練習前に状況を聞くことにした。'
          },
          {
            id: 'reschedule', label: '招待を出さず、練習を次の日にする',
            result: () => '新しい招待は送らず、練習は翌日に延期した。すでに外部へ渡った招待記録については、別途確認が続く。'
          }
        ]
      }
    ],
    report(state, decisions) {
      const roomClosed = decisions.includes('followup-report') &&
        (state.reported || state.clues.has('invite') && state.clues.has('roster'));
      const accessRemains = !decisions.includes('recheck-account') && (state.sharing || state.session);
      const verified = decisions.includes('voice-check');
      const resumed = decisions.includes('restart-verified');
      return {
        title: accessRemains ? '公式ロビーに戻っても経路は開いている' :
          roomClosed && verified ? '仲間を確認し、偽ルームの停止まで進めた' :
          resumed && verified ? '練習を立て直し、追加の招待を調べている' : '練習のあとも確認が続く',
        summary: '不正ログインを止めても、仲間に渡った招待と相手がコピーした情報は別の場所に残ります。',
        sections: [
          {title:'招待と偽ルーム',text:roomClosed ? '運営が記録を照合し、偽ルームを停止した。' :
            decisions.includes('followup-report') ? '報告は受け付けられた。偽ルームの停止は確認できていない。' : 'チーム外に届いた招待までの報告は行っていない。'},
          {title:'仲間の状況',text:(verified ? 'いつもの通話で本人の交換状況まで確認した。' : 'チャットで案内したが、交換履歴は未確認。') +
            (resumed ? '参加者を照合してロビーの再開を調整した。' : '練習は翌日に延期した。')},
          ...(decisions.includes('quote-fake-invite') ? [{
            title:'注意と一緒に送った招待',text:'注意書きのない招待が転送され、レンが偽ルームへ入った。' +
              (roomClosed ? '偽ルームは停止されたが、転送されたメッセージは残る。' : '同じ招待が届いた相手すべてには連絡できていない。') +
              '集合先は公式ロビーの名前だけを伝えて照合できます。'
          }] : []),
          {title:'公式ロビーの招待',text:decisions.includes('freeze-invites') ? '公式の招待を一時停止し、本来の募集が止まっていることを告知した。' : '公式の招待と転送された招待が同時に届いたため、集合先を個別に照合する必要があった。'},
          {title:'情報と権限',text:(accessRemains ? '未登録端末か連携アプリにアクセスが残った。' : '端末と連携のアクセスは停止済み。') +
            (state.copied ? '限定フレンド一覧の流出済みコピーは残る。' : '限定フレンド一覧の追加流出は確認されなかった。')}
        ]
      };
    }
  }
};
