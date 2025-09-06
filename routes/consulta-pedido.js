const express = require('express');
const db = require('../dbconn');
const segredo = require('../secret-data');
const path = require('path');
const fs = require('fs');
const fsp = require('fs').promises;

const router = express.Router();

router.get('/', function (req, res, next) {
    res.render('consulta-pedido', { title: 'Consulta de Pedido' });
});

router.post('/', async function (req, res, next) {
    try {
        const { email, senha } = req.body;
        const comprador = await db.oneOrNone(
            'SELECT id, nome, email, senha_criptografada, carro_pretendido, data_cadastro, fila_espera FROM tb_compradores WHERE email = $1',
            [email]
        );

        if (!comprador) {
            return res.render('consulta-pedido', { title: 'Consulta de Pedido', erro: 'E-mail não cadastrado.' });
        }

        const senhaValida = await segredo.comparePasswords(senha, comprador.senha_criptografada);
        if (!senhaValida) {
            return res.render('consulta-pedido', { title: 'Consulta de Pedido', erro: 'Senha incorreta.' });
        }

        const jsonPath = path.join(__dirname, '..', 'e_carros.json');
        const data = await fs.promises.readFile(jsonPath, 'utf8');
        const { carros } = JSON.parse(data);

        const carro = carros.find(c => c.nome === comprador.carro_pretendido);
        if (!carro) {
            return res.render('consulta-pedido', { title: 'Consulta de Pedido', erro: 'Carro pretendido não encontrado.' });
        }

        const hoje = new Date();
        const cadastroData = new Date(comprador.data_cadastro);
        const diasDecorridos = Math.floor((hoje - cadastroData) / (1000 * 60 * 60 * 24));

        if (comprador.fila_espera) {
            // Comprador já está na fila de espera
            const diasPrevistos = 50 - diasDecorridos;
            const dias = diasPrevistos > 0 ? diasPrevistos : 0;
            const mensagem = `O modelo "${carro.nome}" ainda está com estoque zerado. A previsão é que seu carro esteja disponível em até ${dias} dias.`;
            return res.render('consulta-pedido', {
                title: 'Consulta de Pedido',
                mensagem,
                nome: comprador.nome,
                carro: carro.nome,
                exibirFila: false
            });
        } else if (carro.estoque > 0) {
            // Comprador de carro em estoque
            const diasRestantes = 30 - diasDecorridos;
            const dias = diasRestantes > 0 ? diasRestantes : 0;
            const mensagem = `Estamos providenciando tudo e seu carro estará disponível em até ${dias} dias.`;
            return res.render('consulta-pedido', {
                title: 'Consulta de Pedido',
                mensagem,
                nome: comprador.nome,
                carro: carro.nome,
                exibirFila: false
            });
        } else {
            // Sem estoque e comprador não está na fila
            const mensagem = `O modelo "${carro.nome}" está com estoque esgotado no momento. Por favor, faça seu cadastro na fila de espera.`;
            return res.render('consulta-pedido', {
                title: 'Consulta de Pedido',
                mensagem,
                nome: comprador.nome,
                carro: carro.nome,
                exibirFila: true
            });
        }
    } catch (error) {
        console.error(error);
        return res.render('consulta-pedido', { title: 'Consulta de Pedido', erro: 'Erro ao processar a consulta. Tente novamente.' });
    }
});

module.exports = router;
