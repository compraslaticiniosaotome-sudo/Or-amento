// ============================================================
// script.js - Sistema de Orçamentos com LocalStorage
// Versão 2.0 - Com Veículo e Placa
// ============================================================

(function() {
    'use strict';

    // ===== BANCO DE DADOS LOCAL =====
    let db = {
        clientes: [],
        orcamentos: []
    };

    // ===== CONSTANTES =====
    const STORAGE_KEY = 'roberto_orcamentos_db';
    let editingId = null;
    let logoBase64 = null;

    // ===== REFERÊNCIAS DOM =====
    const searchInput = document.getElementById('searchInput');
    const orcamentosList = document.getElementById('orcamentosList');
    const totalOrcamentos = document.getElementById('totalOrcamentos');
    const totalClientes = document.getElementById('totalClientes');
    const valorTotalGeral = document.getElementById('valorTotalGeral');

    // Modal
    const modal = document.getElementById('modalOrcamento');
    const modalTitle = document.getElementById('modalTitle');
    const modalClose = document.getElementById('modalClose');
    const btnNovoOrcamento = document.getElementById('btnNovoOrcamento');
    const btnCancelar = document.getElementById('btnCancelar');
    const btnSalvarOrcamento = document.getElementById('btnSalvarOrcamento');
    const btnGerarPDF = document.getElementById('btnGerarPDF');

    // Formulário
    const selectCliente = document.getElementById('selectCliente');
    const formData = document.getElementById('formData');
    const formVeiculo = document.getElementById('formVeiculo');
    const formPlaca = document.getElementById('formPlaca');
    const formClienteNome = document.getElementById('formClienteNome');
    const formClienteTel = document.getElementById('formClienteTel');
    const formClienteEndereco = document.getElementById('formClienteEndereco');
    const formClienteCnpj = document.getElementById('formClienteCnpj');
    const formServicosBody = document.getElementById('formServicosBody');
    const formSubtotal = document.getElementById('formSubtotal');
    const formTotal = document.getElementById('formTotal');
    const addServicoBtn = document.getElementById('addServicoBtn');
    const novoClienteFields = document.getElementById('novoClienteFields');

    // ===== CARREGAR LOGO COMO BASE64 =====
    function carregarLogo() {
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = 'img/logo.jpeg';
            
            img.onload = function() {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                logoBase64 = canvas.toDataURL('image/jpeg', 0.95);
                resolve(logoBase64);
            };
            
            img.onerror = function() {
                console.warn('Logo não encontrada, usando fallback');
                const canvas = document.createElement('canvas');
                canvas.width = 200;
                canvas.height = 200;
                const ctx = canvas.getContext('2d');
                
                const gradient = ctx.createRadialGradient(100, 100, 0, 100, 100, 100);
                gradient.addColorStop(0, '#2d5a3d');
                gradient.addColorStop(1, '#1a3c2a');
                ctx.beginPath();
                ctx.arc(100, 100, 95, 0, Math.PI * 2);
                ctx.fillStyle = gradient;
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 4;
                ctx.stroke();
                
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 90px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('R', 100, 105);
                
                logoBase64 = canvas.toDataURL('image/png');
                resolve(logoBase64);
            };
        });
    }

    // ===== FUNÇÕES DE PERSISTÊNCIA =====
    function loadFromStorage() {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                db = JSON.parse(stored);
                if (!db.clientes) db.clientes = [];
                if (!db.orcamentos) db.orcamentos = [];
            } catch (e) {
                db = { clientes: [], orcamentos: [] };
            }
        } else {
            db = {
                clientes: [
                    { id: 1, nome: 'José Manoel', telefone: '999019901', endereco: 'Rua José Manoel', cnpj: '12345678921' },
                    { id: 2, nome: 'Maria Silva', telefone: '988887777', endereco: 'Av. Principal, 100', cnpj: '98765432100' }
                ],
                orcamentos: [
                    {
                        id: 1,
                        clienteId: 1,
                        veiculo: 'Fiat Uno',
                        placa: 'ABC-1234',
                        data: '2026-07-28',
                        servicos: [
                            { descricao: 'PINTURA TETO', qtde: 1, valor: 200 },
                            { descricao: 'PINTURA CAPO', qtde: 1, valor: 150 },
                            { descricao: 'material pintura', qtde: 1, valor: 346 },
                            { descricao: 'recuperação capo', qtde: 1, valor: 150 }
                        ],
                        status: 'aberto'
                    }
                ]
            };
            saveToStorage();
        }
        
        if (db.clientes.length > 0) {
            const maxId = Math.max(...db.clientes.map(c => c.id || 0));
            if (typeof window.nextClienteId === 'undefined' || window.nextClienteId <= maxId) {
                window.nextClienteId = maxId + 1;
            }
        } else {
            window.nextClienteId = 1;
        }
        
        if (db.orcamentos.length > 0) {
            const maxId = Math.max(...db.orcamentos.map(o => o.id || 0));
            if (typeof window.nextOrcamentoId === 'undefined' || window.nextOrcamentoId <= maxId) {
                window.nextOrcamentoId = maxId + 1;
            }
        } else {
            window.nextOrcamentoId = 1;
        }
    }

    function saveToStorage() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }

    // ===== FUNÇÕES DE UTILIDADE =====
    function getClienteNome(clienteId) {
        const cliente = db.clientes.find(c => c.id === clienteId);
        return cliente ? cliente.nome : 'Cliente não encontrado';
    }

    function getClienteTelefone(clienteId) {
        const cliente = db.clientes.find(c => c.id === clienteId);
        return cliente ? cliente.telefone : '-';
    }

    function getCliente(clienteId) {
        return db.clientes.find(c => c.id === clienteId);
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    }

    function formatDate(dateStr) {
        if (!dateStr) return '-';
        const parts = dateStr.split('-');
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    function calcularTotal(servicos) {
        return servicos.reduce((total, s) => total + (s.qtde || 0) * (s.valor || 0), 0);
    }

    function getStatusBadge(status) {
        const statusMap = {
            'aberto': 'status-aberto',
            'finalizado': 'status-finalizado',
            'cancelado': 'status-cancelado'
        };
        const labelMap = {
            'aberto': 'Aberto',
            'finalizado': 'Finalizado',
            'cancelado': 'Cancelado'
        };
        return `<span class="status-badge ${statusMap[status] || 'status-aberto'}">${labelMap[status] || 'Aberto'}</span>`;
    }

    // ===== RENDERIZAR LISTA =====
    function renderLista(filtro = '') {
        let orcamentos = db.orcamentos;
        
        if (filtro) {
            const filtroLower = filtro.toLowerCase();
            orcamentos = orcamentos.filter(o => {
                const cliente = db.clientes.find(c => c.id === o.clienteId);
                const nomeCliente = cliente ? cliente.nome.toLowerCase() : '';
                const veiculo = (o.veiculo || '').toLowerCase();
                const placa = (o.placa || '').toLowerCase();
                return nomeCliente.includes(filtroLower) || 
                       o.id.toString().includes(filtroLower) ||
                       veiculo.includes(filtroLower) ||
                       placa.includes(filtroLower) ||
                       (cliente && cliente.telefone && cliente.telefone.includes(filtro));
            });
        }

        if (orcamentos.length === 0) {
            orcamentosList.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px; color: #7a8f86;">
                        <div style="font-size: 48px; margin-bottom: 10px;">📋</div>
                        <div>Nenhum orçamento encontrado</div>
                        <div style="font-size: 14px; margin-top: 5px;">Clique em "Novo Orçamento" para começar</div>
                    </td>
                </tr>
            `;
        } else {
            orcamentosList.innerHTML = orcamentos.map(o => {
                const total = calcularTotal(o.servicos);
                return `
                    <tr>
                        <td><strong>#${o.id}</strong></td>
                        <td>${getClienteNome(o.clienteId)}</td>
                        <td>${o.veiculo || '-'}</td>
                        <td><strong>${o.placa || '-'}</strong></td>
                        <td>${formatDate(o.data)}</td>
                        <td><strong>${formatCurrency(total)}</strong></td>
                        <td>${getStatusBadge(o.status)}</td>
                        <td>
                            <div class="action-btns">
                                <button class="btn btn-view" data-action="view" data-id="${o.id}">👁️</button>
                                <button class="btn btn-edit" data-action="edit" data-id="${o.id}">✏️</button>
                                <button class="btn btn-delete" data-action="delete" data-id="${o.id}">🗑️</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');

            document.querySelectorAll('[data-action="view"]').forEach(btn => {
                btn.addEventListener('click', function() {
                    visualizarOrcamento(parseInt(this.dataset.id));
                });
            });
            
            document.querySelectorAll('[data-action="edit"]').forEach(btn => {
                btn.addEventListener('click', function() {
                    editarOrcamento(parseInt(this.dataset.id));
                });
            });
            
            document.querySelectorAll('[data-action="delete"]').forEach(btn => {
                btn.addEventListener('click', function() {
                    excluirOrcamento(parseInt(this.dataset.id));
                });
            });
        }

        totalOrcamentos.textContent = db.orcamentos.length;
        const clientesUnicos = new Set(db.orcamentos.map(o => o.clienteId));
        totalClientes.textContent = clientesUnicos.size;
        
        const totalGeral = db.orcamentos.reduce((acc, o) => acc + calcularTotal(o.servicos), 0);
        valorTotalGeral.textContent = formatCurrency(totalGeral);
    }

    // ===== FUNÇÕES DO MODAL =====
    function openModal() {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
        editingId = null;
        btnGerarPDF.style.display = 'none';
        btnSalvarOrcamento.textContent = '💾 Salvar Orçamento';
        modalTitle.textContent = 'Novo Orçamento';
        limparFormulario();
    }

    function limparFormulario() {
        formServicosBody.innerHTML = '';
        formData.value = new Date().toISOString().slice(0, 10);
        formVeiculo.value = '';
        formPlaca.value = '';
        formSubtotal.textContent = 'R$ 0,00';
        formTotal.textContent = 'R$ 0,00';
        selectCliente.value = '';
        formClienteNome.value = '';
        formClienteTel.value = '';
        formClienteEndereco.value = '';
        formClienteCnpj.value = '';
        novoClienteFields.style.display = 'none';
        adicionarLinhaServico();
    }

    function adicionarLinhaServico(descricao = '', qtde = 1, valor = 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input class="input-servico" type="text" value="${descricao}" placeholder="Descrição do serviço"></td>
            <td><input class="input-servico input-qtd" type="number" min="0" step="1" value="${qtde}"></td>
            <td><input class="input-servico input-valor" type="number" min="0" step="0.01" value="${valor}"></td>
            <td><button class="remove-servico" onclick="this.closest('tr').remove(); atualizarTotaisForm();">✕</button></td>
        `;
        formServicosBody.appendChild(tr);
        
        tr.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', atualizarTotaisForm);
        });
        
        atualizarTotaisForm();
    }

    function atualizarTotaisForm() {
        let subtotal = 0;
        const rows = formServicosBody.querySelectorAll('tr');
        rows.forEach(row => {
            const inputs = row.querySelectorAll('input');
            if (inputs.length >= 3) {
                const qtde = parseFloat(inputs[1].value) || 0;
                const valor = parseFloat(inputs[2].value) || 0;
                subtotal += qtde * valor;
            }
        });
        
        formSubtotal.textContent = formatCurrency(subtotal);
        formTotal.textContent = formatCurrency(subtotal);
    }

    function carregarClientesSelect() {
        selectCliente.innerHTML = '<option value="">Selecione um cliente</option>';
        selectCliente.innerHTML += '<option value="novo">+ Novo Cliente</option>';
        db.clientes.forEach(cliente => {
            selectCliente.innerHTML += `<option value="${cliente.id}">${cliente.nome}</option>`;
        });
    }

    // ===== EVENTOS DO MODAL =====
    selectCliente.addEventListener('change', function() {
        if (this.value === 'novo') {
            novoClienteFields.style.display = 'grid';
            formClienteNome.focus();
        } else if (this.value) {
            novoClienteFields.style.display = 'none';
            const cliente = db.clientes.find(c => c.id === parseInt(this.value));
            if (cliente) {
                formClienteNome.value = cliente.nome;
                formClienteTel.value = cliente.telefone || '';
                formClienteEndereco.value = cliente.endereco || '';
                formClienteCnpj.value = cliente.cnpj || '';
            }
        } else {
            novoClienteFields.style.display = 'none';
            formClienteNome.value = '';
            formClienteTel.value = '';
            formClienteEndereco.value = '';
            formClienteCnpj.value = '';
        }
    });

    // Máscara para placa
    formPlaca.addEventListener('input', function() {
        let valor = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (valor.length > 3) {
            valor = valor.substring(0, 3) + '-' + valor.substring(3, 7);
        }
        this.value = valor;
    });

    addServicoBtn.addEventListener('click', function() {
        adicionarLinhaServico();
    });

    // ===== SALVAR ORÇAMENTO =====
    btnSalvarOrcamento.addEventListener('click', function() {
        let clienteId = parseInt(selectCliente.value);
        let clienteNome = formClienteNome.value.trim();
        let veiculo = formVeiculo.value.trim();
        let placa = formPlaca.value.trim().toUpperCase();
        
        if (!clienteNome) {
            alert('Por favor, informe o nome do cliente.');
            formClienteNome.focus();
            return;
        }

        if (!veiculo) {
            alert('Por favor, informe o veículo.');
            formVeiculo.focus();
            return;
        }

        if (!placa) {
            alert('Por favor, informe a placa do veículo.');
            formPlaca.focus();
            return;
        }

        if (selectCliente.value === 'novo' || !selectCliente.value) {
            let existing = db.clientes.find(c => c.nome.toLowerCase() === clienteNome.toLowerCase());
            if (existing) {
                clienteId = existing.id;
            } else {
                clienteId = window.nextClienteId++;
                db.clientes.push({
                    id: clienteId,
                    nome: clienteNome,
                    telefone: formClienteTel.value.trim(),
                    endereco: formClienteEndereco.value.trim(),
                    cnpj: formClienteCnpj.value.trim()
                });
            }
            saveToStorage();
            carregarClientesSelect();
        }

        const servicos = [];
        const rows = formServicosBody.querySelectorAll('tr');
        rows.forEach(row => {
            const inputs = row.querySelectorAll('input');
            if (inputs.length >= 3) {
                const descricao = inputs[0].value.trim();
                const qtde = parseFloat(inputs[1].value) || 0;
                const valor = parseFloat(inputs[2].value) || 0;
                if (descricao && qtde > 0 && valor > 0) {
                    servicos.push({ descricao, qtde, valor });
                }
            }
        });

        if (servicos.length === 0) {
            alert('Por favor, adicione pelo menos um serviço válido.');
            return;
        }

        if (editingId) {
            const index = db.orcamentos.findIndex(o => o.id === editingId);
            if (index !== -1) {
                db.orcamentos[index] = {
                    ...db.orcamentos[index],
                    clienteId: clienteId,
                    veiculo: veiculo,
                    placa: placa,
                    data: formData.value,
                    servicos: servicos,
                    status: 'aberto'
                };
            }
        } else {
            db.orcamentos.push({
                id: window.nextOrcamentoId++,
                clienteId: clienteId,
                veiculo: veiculo,
                placa: placa,
                data: formData.value,
                servicos: servicos,
                status: 'aberto'
            });
        }

        saveToStorage();
        renderLista(searchInput.value);
        closeModal();
        alert(editingId ? 'Orçamento atualizado com sucesso!' : 'Orçamento criado com sucesso!');
    });

    // ===== FUNÇÕES DE AÇÃO =====
    function visualizarOrcamento(id) {
        const orcamento = db.orcamentos.find(o => o.id === id);
        if (!orcamento) return;
        
        const cliente = getCliente(orcamento.clienteId);
        const total = calcularTotal(orcamento.servicos);
        
        let html = `
            <div style="padding: 20px; max-width: 600px; margin: 0 auto;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <img src="img/logo.jpeg" alt="Logo" style="width: 80px; height: 80px; border-radius: 50%; border: 3px solid #1a3c2a; object-fit: cover;">
                    <h2 style="color: #1a3c2a; margin-top: 10px;">ROBERTO</h2>
                    <p style="color: #4a6b57;">Funilaria e Pintura Automotiva</p>
                </div>
                
                <div style="background: #f8faf9; padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                    <p><strong>Orçamento #${orcamento.id}</strong></p>
                    <p><strong>Cliente:</strong> ${cliente ? cliente.nome : 'N/A'}</p>
                    <p><strong>Veículo:</strong> ${orcamento.veiculo || '-'}</p>
                    <p><strong>Placa:</strong> ${orcamento.placa || '-'}</p>
                    <p><strong>Data:</strong> ${formatDate(orcamento.data)}</p>
                    <p><strong>Telefone:</strong> ${cliente ? cliente.telefone : '-'}</p>
                </div>
                
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                    <thead>
                        <tr style="background: #1a3c2a; color: white;">
                            <th style="padding: 10px; text-align: left;">Serviço</th>
                            <th style="padding: 10px; text-align: center;">Qtde</th>
                            <th style="padding: 10px; text-align: right;">Valor</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${orcamento.servicos.map(s => `
                            <tr style="border-bottom: 1px solid #e8edea;">
                                <td style="padding: 8px 10px;">${s.descricao}</td>
                                <td style="padding: 8px 10px; text-align: center;">${s.qtde}</td>
                                <td style="padding: 8px 10px; text-align: right;">${formatCurrency(s.qtde * s.valor)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr style="background: #f8faf9; font-weight: bold;">
                            <td colspan="2" style="padding: 12px 10px; text-align: right;">TOTAL:</td>
                            <td style="padding: 12px 10px; text-align: right; color: #1a3c2a; font-size: 18px;">${formatCurrency(total)}</td>
                        </tr>
                    </tfoot>
                </table>
                
                <div style="text-align: center; font-size: 12px; color: #7a8f86; border-top: 1px solid #e8edea; padding-top: 15px;">
                    <p>Todo serviço é iniciado com 50% de sinal.</p>
                    <p>Obrigado pela confiança!</p>
                </div>
            </div>
        `;
        
        const viewModal = document.createElement('div');
        viewModal.className = 'modal active';
        viewModal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2>Orçamento #${orcamento.id}</h2>
                    <button class="modal-close" onclick="this.closest('.modal').remove();">✕</button>
                </div>
                <div class="modal-body">
                    ${html}
                </div>
                <div class="modal-footer">
                    <button class="btn btn-pdf" onclick="gerarPDF(${orcamento.id})">📄 Gerar PDF</button>
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove();">Fechar</button>
                </div>
            </div>
        `;
        document.body.appendChild(viewModal);
        document.body.style.overflow = 'hidden';
    }

    function editarOrcamento(id) {
        const orcamento = db.orcamentos.find(o => o.id === id);
        if (!orcamento) return;
        
        editingId = id;
        modalTitle.textContent = `Editar Orçamento #${id}`;
        btnSalvarOrcamento.textContent = '💾 Atualizar Orçamento';
        btnGerarPDF.style.display = 'inline-flex';
        btnGerarPDF.onclick = function() { 
            gerarPDF(id); 
        };
        
        formData.value = orcamento.data;
        formVeiculo.value = orcamento.veiculo || '';
        formPlaca.value = orcamento.placa || '';
        selectCliente.value = orcamento.clienteId;
        
        const cliente = db.clientes.find(c => c.id === orcamento.clienteId);
        if (cliente) {
            formClienteNome.value = cliente.nome;
            formClienteTel.value = cliente.telefone || '';
            formClienteEndereco.value = cliente.endereco || '';
            formClienteCnpj.value = cliente.cnpj || '';
            novoClienteFields.style.display = 'none';
        }
        
        formServicosBody.innerHTML = '';
        orcamento.servicos.forEach(s => {
            adicionarLinhaServico(s.descricao, s.qtde, s.valor);
        });
        
        if (orcamento.servicos.length === 0) {
            adicionarLinhaServico();
        }
        
        carregarClientesSelect();
        openModal();
    }

    function excluirOrcamento(id) {
        if (!confirm(`Tem certeza que deseja excluir o orçamento #${id}?`)) return;
        
        db.orcamentos = db.orcamentos.filter(o => o.id !== id);
        saveToStorage();
        renderLista(searchInput.value);
    }

    // ===== GERAR PDF PROFISSIONAL =====
    function gerarPDF(id) {
        const orcamento = db.orcamentos.find(o => o.id === id);
        if (!orcamento) {
            alert('Orçamento não encontrado!');
            return;
        }
        
        const cliente = getCliente(orcamento.clienteId);
        const total = calcularTotal(orcamento.servicos);
        const logoImg = logoBase64 || '';
        
        const container = document.createElement('div');
        container.id = 'pdf-content';
        container.style.cssText = `
            padding: 40px 35px;
            max-width: 794px;
            margin: 0 auto;
            font-family: 'Segoe UI', Arial, sans-serif;
            background: #ffffff;
            position: absolute;
            left: -9999px;
            top: 0;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
        `;
        
        container.innerHTML = `
            <!-- CABEÇALHO COM LOGO -->
            <div style="border-bottom: 4px solid #1a3c2a; padding-bottom: 20px; margin-bottom: 25px; display: flex; align-items: center; gap: 20px; position: relative;">
                <div style="position: absolute; bottom: -4px; left: 0; width: 150px; height: 4px; background: #2d5a3d;"></div>
                <img src="${logoImg}" alt="Roberto Funilaria" 
                     style="width: 80px; height: 80px; border-radius: 50%; border: 3px solid #1a3c2a; object-fit: cover; flex-shrink: 0; background: #ffffff;">
                <div>
                    <h1 style="color: #1a3c2a; font-size: 28px; margin: 0; letter-spacing: 2px; font-weight: 800;">ROBERTO</h1>
                    <p style="color: #2d5a3d; font-size: 13px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; margin: 2px 0;">Funilaria e Pintura Automotiva</p>
                    <p style="color: #4a6b57; font-size: 12px; margin: 0;">📍 Coronel Pacheco · 📞 (32) 99907-9860</p>
                </div>
                <div style="margin-left: auto; text-align: right; border-left: 2px solid #e8edea; padding-left: 20px;">
                    <div style="background: #1a3c2a; color: white; padding: 8px 20px; border-radius: 30px; display: inline-block;">
                        <span style="font-size: 12px; letter-spacing: 2px; font-weight: 600;">ORÇAMENTO</span>
                    </div>
                    <p style="color: #4a6b57; font-size: 14px; margin: 5px 0 0; font-weight: 600;">#${orcamento.id.toString().padStart(4, '0')}</p>
                </div>
            </div>
            
            <!-- INFORMAÇÕES DO CLIENTE E VEÍCULO -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background: #f8faf9; padding: 20px 25px; border-radius: 12px; margin-bottom: 25px; border-left: 5px solid #1a3c2a;">
                <div>
                    <p style="font-size: 11px; color: #7a8f86; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 5px;">👤 Cliente</p>
                    <p style="font-size: 18px; font-weight: 700; color: #1a3c2a; margin: 0;">${cliente ? cliente.nome : 'N/A'}</p>
                    ${cliente && cliente.endereco ? `<p style="font-size: 14px; color: #4a6b57; margin: 3px 0 0;">📍 ${cliente.endereco}</p>` : ''}
                    ${cliente && cliente.cnpj ? `<p style="font-size: 12px; color: #7a8f86; margin: 2px 0 0;">📄 ${cliente.cnpj}</p>` : ''}
                    <p style="font-size: 13px; color: #4a6b57; margin: 3px 0 0;">🚗 <strong>${orcamento.veiculo || '-'}</strong></p>
                    <p style="font-size: 13px; color: #4a6b57; margin: 2px 0 0;">🔢 Placa: <strong>${orcamento.placa || '-'}</strong></p>
                </div>
                <div style="text-align: right;">
                    <p style="font-size: 11px; color: #7a8f86; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 5px;">📞 Contato</p>
                    <p style="font-size: 16px; color: #1a3c2a; margin: 0; font-weight: 600;">${cliente ? cliente.telefone : '-'}</p>
                    <p style="font-size: 13px; color: #4a6b57; margin: 3px 0 0;">📅 ${formatDate(orcamento.data)}</p>
                    <p style="font-size: 12px; color: #7a8f86; margin: 2px 0 0;">Status: <span style="color: #2d5a3d; font-weight: 600;">Aberto</span></p>
                </div>
            </div>
            
            <!-- TABELA DE SERVIÇOS -->
            <div style="margin-bottom: 25px; border-radius: 12px; overflow: hidden; border: 1px solid #e8edea;">
                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                    <thead>
                        <tr style="background: #1a3c2a; color: white;">
                            <th style="padding: 14px 20px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Descrição do Serviço</th>
                            <th style="padding: 14px 20px; text-align: center; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Qtde</th>
                            <th style="padding: 14px 20px; text-align: right; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Valor Unit.</th>
                            <th style="padding: 14px 20px; text-align: right; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${orcamento.servicos.map((s, index) => `
                            <tr style="${index % 2 === 0 ? 'background: #ffffff;' : 'background: #f8faf9;'} border-bottom: 1px solid #e8edea;">
                                <td style="padding: 12px 20px; color: #2d3e35; font-weight: 500;">${s.descricao}</td>
                                <td style="padding: 12px 20px; text-align: center; color: #2d3e35;">${s.qtde}</td>
                                <td style="padding: 12px 20px; text-align: right; color: #2d3e35;">${formatCurrency(s.valor)}</td>
                                <td style="padding: 12px 20px; text-align: right; color: #1a3c2a; font-weight: 600;">${formatCurrency(s.qtde * s.valor)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr style="background: #f0f2f1; border-top: 2px solid #1a3c2a;">
                            <td colspan="3" style="padding: 14px 20px; text-align: right; font-weight: 700; font-size: 16px; color: #1a3c2a;">TOTAL DO ORÇAMENTO</td>
                            <td style="padding: 14px 20px; text-align: right; font-weight: 700; font-size: 22px; color: #1a3c2a;">${formatCurrency(total)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            
            <!-- OBSERVAÇÕES E CONDIÇÕES -->
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px; margin-bottom: 20px;">
                <div style="background: #f8faf9; padding: 15px 20px; border-radius: 10px; border-left: 4px solid #2d5a3d;">
                    <p style="font-size: 11px; color: #7a8f86; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 8px;">📋 Observações</p>
                    <p style="font-size: 13px; color: #2d3e35; margin: 0; line-height: 1.8;">
                        • Todo serviço é iniciado com <strong>50% de sinal</strong>.<br>
                        • Prazo de entrega: 5 dias úteis após aprovação.<br>
                        • Garantia de 90 dias sobre os serviços realizados.<br>
                        • Orçamento válido por 15 dias.
                    </p>
                </div>
                <div style="background: linear-gradient(135deg, #1a3c2a, #2d5a3d); padding: 15px 20px; border-radius: 10px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
                    <p style="color: #a8d5b8; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; margin: 0;">Validade</p>
                    <p style="color: white; font-size: 24px; font-weight: 700; margin: 5px 0 0;">15 dias</p>
                </div>
            </div>
            
            <!-- RODAPÉ -->
            <div style="border-top: 3px solid #1a3c2a; padding-top: 18px; margin-top: 10px; display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <p style="font-size: 11px; color: #7a8f86; margin: 0; line-height: 1.5;">
                        <span style="font-weight: 600; color: #1a3c2a;">ROBERTO Funilaria e Pintura</span><br>
                        CNPJ: 47.684.044/0001-41<br>
                        Rua São Vicente de Paulo 265, Centro - Coronel Pacheco
                    </p>
                </div>
                <div style="text-align: right;">
                    <p style="font-size: 11px; color: #7a8f86; margin: 0; font-style: italic;">
                        "Qualidade e confiança em cada serviço"
                    </p>
                    <p style="font-size: 13px; color: #1a3c2a; margin: 3px 0 0; font-weight: 700;">
                        Obrigado pela preferência! 🙏
                    </p>
                </div>
            </div>
            
            <!-- ASSINATURAS -->
            <div style="margin-top: 25px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; padding-top: 15px; border-top: 1px dashed #d8e2dc;">
                <div style="text-align: center;">
                    <div style="border-top: 2px solid #1a3c2a; width: 80%; margin: 0 auto 8px;"></div>
                    <p style="font-size: 11px; color: #7a8f86; margin: 0; font-weight: 500;">Assinatura do Cliente</p>
                    <p style="font-size: 10px; color: #a0b8ab; margin: 2px 0 0;">Data: ___/___/_____</p>
                </div>
                <div style="text-align: center;">
                    <div style="border-top: 2px solid #1a3c2a; width: 80%; margin: 0 auto 8px;"></div>
                    <p style="font-size: 11px; color: #7a8f86; margin: 0; font-weight: 500;">Assinatura da Empresa</p>
                    <p style="font-size: 10px; color: #a0b8ab; margin: 2px 0 0;">Roberto Funilaria</p>
                </div>
            </div>
        `;
        
        document.body.appendChild(container);
        
        html2canvas(container, {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false,
            backgroundColor: '#ffffff',
            width: 794,
            height: container.scrollHeight
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/jpeg', 0.98);
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`orcamento_${orcamento.id}_${cliente ? cliente.nome.replace(/\s+/g, '_') : 'cliente'}.pdf`);
            
            document.body.removeChild(container);
        }).catch(error => {
            console.error('Erro ao gerar PDF:', error);
            document.body.removeChild(container);
            alert('Erro ao gerar PDF. Tente novamente.');
        });
    }

    // ===== EXPOR FUNÇÕES GLOBAIS =====
    window.visualizarOrcamento = visualizarOrcamento;
    window.editarOrcamento = editarOrcamento;
    window.excluirOrcamento = excluirOrcamento;
    window.gerarPDF = gerarPDF;
    window.atualizarTotaisForm = atualizarTotaisForm;

    // ===== EVENTOS =====
    btnNovoOrcamento.addEventListener('click', function() {
        editingId = null;
        modalTitle.textContent = 'Novo Orçamento';
        btnSalvarOrcamento.textContent = '💾 Salvar Orçamento';
        btnGerarPDF.style.display = 'none';
        limparFormulario();
        carregarClientesSelect();
        openModal();
    });

    modalClose.addEventListener('click', closeModal);
    btnCancelar.addEventListener('click', closeModal);

    modal.addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });

    searchInput.addEventListener('input', function() {
        renderLista(this.value);
    });

    // ===== INICIALIZAÇÃO =====
    carregarLogo().then(() => {
        loadFromStorage();
        carregarClientesSelect();
        renderLista();
        limparFormulario();
        console.log('Logo carregada com sucesso!');
    });

})();