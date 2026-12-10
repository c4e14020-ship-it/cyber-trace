'use strict';

function impactText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function impactList(items, empty) {
  return items?.length
    ? `<ul>${items.map(item => `<li>${impactText(item)}</li>`).join('')}</ul>`
    : `<p>${impactText(empty)}</p>`;
}

function impactFlow(edges, live) {
  if (!edges?.length) return '';
  const statusLabels = {occurred: '発生', prevented: '防止'};
  return `<section class="impact-flow">
    <h${live ? 3 : 2}>被害と対処のつながり</h${live ? 3 : 2}>
    <ul class="impact-edges" role="list">
      ${edges.map(edge => {
        const label = Object.hasOwn(statusLabels, edge.status) ? statusLabels[edge.status] : '';
        return `<li class="impact-edge${label ? ' impact-edge-' + edge.status : ''}">
          <span class="impact-node">${impactText(edge.from)}</span>
          <span class="impact-connector">
            <span class="impact-edge-label">${label ? `<strong>${label}</strong>` : ''}${impactText(edge.label)}</span>
            <span class="impact-visually-hidden">その結果</span>
          </span>
          <span class="impact-node">${impactText(edge.to)}</span>
        </li>`;
      }).join('')}
    </ul>
  </section>`;
}

function impactReport(model, {live = false} = {}) {
  const level = live ? 3 : 2;
  return `<div class="impact-report${live ? ' impact-live' : ''}">
    <div class="impact-grid">
      <section class="impact-panel impact-leaked">
        <h${level}>流出したデータ</h${level}>
        ${impactList(model.leaked, 'この時点で確認されていません。')}
      </section>
      <section class="impact-panel impact-protected">
        <h${level}>${live ? '未流出のデータ' : '守れたデータ'}</h${level}>
        ${impactList(model.protected, 'この時点で確認されていません。')}
        ${model.pending?.length ? `<p>まだ共有を停止していない情報 · ${impactText(model.pending.join('、'))}</p>` : ''}
      </section>
      <section class="impact-panel">
        <h${level}>不正アクセス</h${level}>
        <p>${impactText(model.access)}</p>
        ${model.sharing ? `<p>${impactText(model.sharing)}</p>` : ''}
      </section>
      <section class="impact-panel">
        <h${level}>二次被害</h${level}>
        ${impactList(model.secondary, 'この時点で確認されていません。')}
      </section>
    </div>
    ${impactFlow(model.edges, live)}
  </div>`;
}
