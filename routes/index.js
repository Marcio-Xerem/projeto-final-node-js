const express = require('express');
const router = express.Router();

/* GET página principal */
router.get('/', function (req, res, next) {
  res.render('index', {
    title: 'E-Cars - O Futuro é Elétrico',
    page_id: 'home'
  });
});

module.exports = router;
