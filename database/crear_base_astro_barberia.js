const nombreBase = db.getName();

if (nombreBase !== "astro_barberia_demo") {
    throw new Error("Selecciona la base astro_barberia_demo.");
}

const colecciones = [
    "users",
    "citas",
    "productos",
    "ordens",
    "membresias",
    "contactos"
];

const existentes = new Set(db.getCollectionNames());

for (const nombre of colecciones) {
    if (!existentes.has(nombre)) {
        db.createCollection(nombre);
    }
}

db.users.createIndex(
    { email: 1 },
    { name: "email_1", unique: true }
);

db.citas.createIndex(
    { sucursal: 1, fecha: 1, hora: 1, cupo: 1 },
    {
        name: "cupo_unico_por_sucursal",
        unique: true,
        partialFilterExpression: { cupo: { $type: "number" } }
    }
);

print("Estructura lista en " + nombreBase);
printjson(colecciones);
