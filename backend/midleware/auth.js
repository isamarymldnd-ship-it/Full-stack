const jwt = require("jsonwebtoken");

const protegerRuta = (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                mensaje: "No autorizado. Debes iniciar sesión."
            });
        }

        const token = authorization.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.usuario = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            mensaje: "Token inválido o expirado."
        });
    }
};

const soloAdmin = (req, res, next) => {

    if (!req.usuario || req.usuario.rol !== "admin") {
        return res.status(403).json({
            mensaje: "Acceso exclusivo para administradores."
        });
    }

    next();
};

module.exports = {
    protegerRuta,
    soloAdmin
};