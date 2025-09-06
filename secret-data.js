const bcrypt = require('bcrypt');

async function hashPassword(password) {
    const saltRounds = 10; // Adjust this value for more security/performance
    try {
        const salt = await bcrypt.genSalt(saltRounds);
        const hash = await bcrypt.hash(password, salt);
        return hash;
    } catch (err) {
        console.error(err);
        throw new Error('Erro ao encriptar senha.');
    }
}

async function comparePasswords(password, hashedPassword) {
    try {
        return await bcrypt.compare(password, hashedPassword);
    } catch (err) {
        console.error(err);
        throw new Error('Erro ao comparar senhas.');
    }
}

module.exports = { hashPassword, comparePasswords };