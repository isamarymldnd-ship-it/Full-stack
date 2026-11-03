
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        rol: {
            type: String,
            enum: ["cliente", "admin"],
            default: "cliente"
        },

        // ==================================
        // GOOGLE AUTHENTICATOR - 2FA
        // ==================================

        twoFactorEnabled: {
            type: Boolean,
            default: false
        },

        // SECRETO CIFRADO DEL 2FA ACTIVO
        twoFactorSecretEncrypted: {
            type: String,
            default: null,
            select: false
        },

        // SECRETO TEMPORAL DURANTE CONFIGURACIÓN
        twoFactorPendingEncrypted: {
            type: String,
            default: null,
            select: false
        },

        // CÓDIGOS DE RECUPERACIÓN EN HASH
        twoFactorBackupHashes: {
            type: [String],
            default: [],
            select: false
        },

        // IDENTIFICA UN INTENTO DE LOGIN 2FA
        twoFactorLoginNonceHash: {
            type: String,
            default: null,
            select: false
        },

        // IMPIDE REUTILIZAR EL MISMO TOTP
        twoFactorLastStep: {
            type: Number,
            default: -1,
            select: false
        },

        // INTENTOS FALLIDOS
        twoFactorFailedAttempts: {
            type: Number,
            default: 0
        },

        // BLOQUEO TEMPORAL
        twoFactorLockedUntil: {
            type: Date,
            default: null
        },

        // INVALIDAR TOKENS ANTIGUOS
        tokenVersion: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
