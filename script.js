const API_URL = 'https://script.google.com/macros/s/AKfycbxwPzOy4cgNVX-AOBRjBP_66RNhm6LR8gRp1Pct26sArE2v4rqZBX-pWutzVOPLZPA/exec';
  const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  let linhas = [];
  let editandoId = null;

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style:'currency', currency:'BRL' });

  function gerarMeses() {
    const sel = $('mes');
    const hoje = new Date();
    const fim = new Date(hoje.getFullYear() + 1, 11, 1);
    let d = new Date(2026, 9, 1); // outubro/2026
    while (d <= fim) {
      const o = document.createElement('option');
      o.value = `${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
      o.textContent = `${MESES[d.getMonth()]}/${d.getFullYear()}`;
      sel.appendChild(o);
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    const atual = `${String(hoje.getMonth() + 1).padStart(2, '0')}-${hoje.getFullYear()}`;
    sel.value = [...sel.options].some(o => o.value === atual) ? atual : '10-2026';
  }

  async function carregar() {
    $('status').textContent = 'Carregando...';
    try {
      const r = await fetch(`${API_URL}?acao=listar&mes=${encodeURIComponent($('mes').value)}`);
      const j = await r.json();
      if (!j.ok) throw new Error(j.erro);
      linhas = j.linhas;
      render();
      $('status').textContent = '';
    } catch (e) {
      $('status').textContent = 'Erro ao carregar: ' + e.message;
    }
  }

  function render() {
    $('corpo').innerHTML = linhas.length
      ? linhas.map(l => `<tr>
          <td>${esc(l.empresa)}</td>
          <td class="oculto-m">${esc(l.cnpj)}</td>
          <td>${esc(l.socio)}</td>
          <td class="num">${brl(l.valor)}</td>
          <td class="num acoes">
            <button class="btn-light" onclick="abrirEditar('${l.id}')">Editar</button>
            <button class="btn-danger" onclick="excluir('${l.id}')">Excluir</button>
          </td></tr>`).join('')
      : '<tr><td colspan="5" class="vazio">Nenhum lançamento neste mês.</td></tr>';
    $('total').textContent = brl(linhas.reduce((s, l) => s + Number(l.valor || 0), 0));
  }

  async function enviar(payload) {
    const r = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, mes: $('mes').value })
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.erro || 'Falha na operação');
    return j;
  }

  function abrirNovo() {
    editandoId = null;
    $('modal-titulo').textContent = 'Novo lançamento';
    ['f-empresa', 'f-cnpj', 'f-socio', 'f-valor'].forEach(i => $(i).value = '');
    $('overlay').classList.add('ativo');
  }

  function abrirEditar(id) {
    const l = linhas.find(x => x.id === id);
    editandoId = id;
    $('modal-titulo').textContent = 'Editar lançamento';
    $('f-empresa').value = l.empresa;
    $('f-cnpj').value = l.cnpj;
    $('f-socio').value = l.socio;
    $('f-valor').value = l.valor;
    $('overlay').classList.add('ativo');
  }

  function fecharModal() { $('overlay').classList.remove('ativo'); }

  async function salvar(ev) {
    ev.preventDefault();
    const dados = {
      empresa: $('f-empresa').value.trim(),
      cnpj: $('f-cnpj').value.trim(),
      socio: $('f-socio').value.trim(),
      valor: Number($('f-valor').value)
    };
    try {
      if (editandoId) await enviar({ acao: 'editar', dados: { ...dados, id: editandoId } });
      else await enviar({ acao: 'criar', dados });
      fecharModal();
      await carregar();
    } catch (e) {
      alert('Erro: ' + e.message);
    }
  }

  async function excluir(id) {
    if (!confirm('Excluir este lançamento?')) return;
    try {
      await enviar({ acao: 'excluir', id });
      await carregar();
    } catch (e) {
      alert('Erro: ' + e.message);
    }
  }

  gerarMeses();
  $('mes').onchange = carregar;
  carregar();