const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// Caminho para o arquivo JSON
const jsonPath = path.join(__dirname, '..', 'e_carros.json');

/* GET página da lista de carros */
router.get('/', function (req, res, next) {
    fs.readFile(jsonPath, 'utf8', (err, data) => {
        if (err) {
            console.error(err);
            return next(err);
        }
        const { carros } = JSON.parse(data);
        res.render('car-list', {
            title: 'Nossos Modelos',
            carros: carros,
            page_id: 'car-list'
        });
    });
});

/* GET página de detalhe do carro */
router.get('/:nome', function (req, res, next) {
    const carName = req.params.nome;

    fs.readFile(jsonPath, 'utf8', (err, data) => {
        if (err) {
            console.error(err);
            return next(err);
        }

        const { carros } = JSON.parse(data);

        const carro = carros.find(c => c.nome.toLowerCase().replace(/\s+/g, '-') === carName.toLowerCase());

        if (!carro) {
            return next(new Error('Carro não encontrado.'));
        }

        res.render('car-detail', {
            title: carro.nome,
            carro: carro,
            page_id: 'car-detail'
        });
    });
});

module.exports = router;