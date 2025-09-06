const express = require('express');
const multer = require('multer');
const db = require('../dbconn');
const segredo = require('../secret-data');
const path = require('path');
const fs = require('fs');             // Importa o módulo fs padrão para funções síncronas
const fsp = require('fs').promises;   // Importa o módulo promisificado para async/await

const router = express.Router();

const folderPath = path.join(__dirname, '..', 'upload', 'identidades');

const cfgStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }
        cb(null, folderPath);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: cfgStorage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Apenas JPEG e PNG são permitidas.'));
        }
    }
});

router.get('/', async function (req, res, next) {
    try {
        const carroPretendido = req.query.carro;
        if (!carroPretendido) {
            return res.redirect('/carros');
        }

        const jsonPath = path.join(__dirname, '..', 'e_carros.json');
        const data = await fsp.readFile(jsonPath, 'utf8');
        const { carros } = JSON.parse(data);

        const carro = carros.find(c => c.nome === carroPretendido);

        if (!carro) {
            return res.render('car-list', {
                title: 'Nossos Modelos',
                carros,
                erro: 'O modelo selecionado não está disponível. Por favor, escolha outro.'
            });
        }

        const estoqueZerado = carro.estoque <= 0;
        const avisoEstoqueZerado = estoqueZerado ? `O modelo "${carro.nome}" está sem estoque. Deseja se inscrever na fila de espera?` : null;

        return res.render('cadastro-comprador', {
            title: estoqueZerado ? 'Cadastro - Fila de Espera' : 'Cadastro - Reserva',
            carro: carroPretendido,
            avisoEstoqueZerado,
            estoqueZerado,
            page_id: 'buyer-register',
        });
    } catch (error) {
        next(error);
    }
});

router.post('/', upload.single('img_identidade'), async function (req, res, next) {
    try {
        const {
            txtnome,
            txtemail,
            txttelefone,
            txtendereco,
            txtrenda,
            txtcarro,
            txtsenha,
            filaEsperando
        } = req.body;

        if (!txtsenha) {
            return res.render('cadastro-comprador', {
                title: 'Cadastro',
                erro: 'Senha é obrigatória.',
                carro: txtcarro,
                page_id: 'buyer-register',
            });
        }

        const jsonPath = path.join(__dirname, '..', 'e_carros.json');
        const data = await fsp.readFile(jsonPath, 'utf8');
        const { carros } = JSON.parse(data);

        const carro = carros.find(c => c.nome === txtcarro);

        if (!carro) {
            return res.render('car-list', {
                title: 'Nossos Modelos',
                carros,
                erro: 'O modelo selecionado não está disponível. Por favor, escolha outro.'
            });
        }

        if (!filaEsperando && carro.estoque <= 0) {
            return res.render('car-list', {
                title: 'Nossos Modelos',
                carros,
                erro: 'O modelo está sem estoque. Por favor, escolha outra opção ou inscreva-se na fila.',
            });
        }

        const senhaHash = await segredo.hashPassword(txtsenha);

        await db.none(
            `INSERT INTO tb_compradores 
       (nome, email, telefone, endereco, renda, senha_criptografada, carro_pretendido, fila_espera, data_cadastro)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
            [
                txtnome,
                txtemail,
                txttelefone,
                txtendereco,
                parseFloat(txtrenda),
                senhaHash,
                txtcarro,
                filaEsperando === 'true'
            ]
        );

        return res.render('cadastro-sucesso', {
            title: 'Cadastro realizado',
            nome: txtnome,
            carro: txtcarro,
            page_id: 'buyer-register',
        });

    } catch (error) {
        console.error(error);
        let msg = 'Erro ao processar cadastro. Tente novamente.';
        if (error.message && error.message.includes('Apenas JPEG e PNG')) {
            msg = error.message;
        }
        return res.render('cadastro-comprador', {
            title: 'Cadastro',
            erro: msg,
            carro: req.body.txtcarro,
            page_id: 'buyer-register',
        });
    }
});

module.exports = router;