import dotenv from 'dotenv';
dotenv.config();

function required(key: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}

export const config = {
    botToken: required('BOT_TOKEN'),
    guildId: required('GUILD_ID'),
    clientId: required('CLIENT_ID'),
};
