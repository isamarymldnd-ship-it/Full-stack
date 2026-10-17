const serverless = require("serverless-http");

const app = require("../../backend/server");

const { connectToMongoDB } = require("../../backend/mongoConnection");

// Adaptar Express a Netlify Functions
const expressHandler = serverless(app);

// Funcion principal de Netlify
exports.handler = async (event, context) => {
    try {
        // Conectar con MongoDB Atlas
        await connectToMongoDB();

        // Procesar la solicitud HTTP
        return await expressHandler(event, context);

    } catch (error) {
        console.error("Error en Astro Barberia:", error);

        return {
            statusCode: 500,
            body: JSON.stringify({
                mensaje: "Error interno del servidor"
            })
        };
    }
};