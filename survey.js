'use strict';

// 体験中の選択値だけを保持する。画面の再読み込みで消える。
const learningSurvey = (() => {
  const questions = [
    '送信元が不明なメッセージの確認方法を説明できる',
    '写真やプロフィールの公開範囲を自分で確認できる',
    '情報が漏れたとき、被害を広げない対応を選べる'
  ];
  const scale = [
    'そう思わない',
    'あまりそう思わない',
    'どちらともいえない',
    'ややそう思う',
    'そう思う'
  ];
  let answers = {};

  function reset() {
    answers = {};
  }

  function open(phase, {onDone, onSkip}) {
    const page = document.querySelector('#survey-page');
    const after = phase === 'after';
    page.innerHTML = `
      <section class="survey-shell">
        <div class="survey-heading">
          <span class="wordmark">CYBER TRACE</span>
          <h1 id="survey-title" tabindex="-1">体験${after ? '後' : '前'}のアンケート</h1>
          <p>今の自分にどの程度当てはまるか選んでください。回答は任意で、この体験中だけ比較に使います。</p>
        </div>
        <form class="survey-form" aria-labelledby="survey-title">
          <p id="survey-scale" class="survey-scale">1 = そう思わない、5 = そう思う</p>
          ${questions.map((question, i) => `
            <fieldset aria-describedby="survey-scale">
              <legend>${question}</legend>
              <div class="survey-choices">
                ${scale.map((label, index) => `
                  <label class="survey-choice">
                    <input type="radio" name="q${i}" value="${index + 1}" aria-label="${index + 1}、${label}" required>
                    <span aria-hidden="true">${index + 1}</span>
                  </label>`).join('')}
              </div>
            </fieldset>`).join('')}
          <div class="survey-actions">
            <button class="action" type="submit">回答して進む</button>
            <button class="action secondary" type="button" data-skip-survey>回答せずに進む</button>
          </div>
        </form>
      </section>`;

    function complete(callback) {
      page.hidden = true;
      page.replaceChildren();
      callback();
    }
    page.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const values = questions.map((_, i) => Number(data.get('q' + i)));
      if (!values.every(value => Number.isInteger(value) && value >= 1 && value <= scale.length)) return;
      answers[phase] = values;
      complete(onDone);
    });
    page.querySelector('[data-skip-survey]').addEventListener('click', () => {
      delete answers[phase];
      complete(onSkip);
    });
    page.hidden = false;
    window.scrollTo(0, 0);
    page.querySelector('h1').focus({preventScroll:true});
  }

  function bar(phase, label, value) {
    return `<div class="survey-chart-row" data-phase="${phase}">
      <span>${label}</span>
      <span class="survey-track" aria-hidden="true">${value ? `<span class="survey-bar" style="--survey-fill:${value / scale.length * 100}%"></span>` : ''}</span>
      <span>${value ? value + ' / ' + scale.length : '未回答'}</span>
    </div>`;
  }

  function comparison() {
    if (!answers.before && !answers.after) {
      return '<section class="survey-results"><h2>アンケートの振り返り</h2><p>今回はアンケートへの回答がありません。</p></section>';
    }
    return `<section class="survey-results">
      <h2>アンケートの振り返り</h2>
      <p>自分で感じた理解度の変化です。1は「そう思わない」、5は「そう思う」を示します。${answers.before && answers.after ? '' : '前後両方の回答がそろうと変化を表示できます。'}</p>
      ${questions.map((question, i) => {
        const before = answers.before?.[i];
        const after = answers.after?.[i];
        const delta = before && after ? after - before : null;
        return `<section class="survey-chart">
          <h3>${question}</h3>
          ${bar('before','体験前',before)}
          ${bar('after','体験後',after)}
          ${delta === null ? '' : `<p class="survey-change">変化 ${delta === 0 ? 'なし' : (delta > 0 ? '+' : '−') + Math.abs(delta)}</p>`}
        </section>`;
      }).join('')}
    </section>`;
  }

  return {reset, open, comparison};
})();
