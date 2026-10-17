
const dns = require("dns");

dns.setServers([
    "8.8.8.8",
    "8.8.4.4"
]);

const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 15000,
    family: 4
});

async function connectToMongoDB() {
    try {
        await client.connect();

        console.log("MongoDB conectado correctamente");

        return client;
    } catch (error) {
        console.error("Error conectando a MongoDB:", error.message);
        throw error;
    }
}

module.exports = {
    connectToMongoDB,
    client
};
