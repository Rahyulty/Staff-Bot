import { Client, GatewayIntentBits } from 'discord.js';
import { config } from './config';
import { onInteractionCreate } from './events/interactionCreate';

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
    ],
});

client.once('ready', () => {
    console.log(`Logged in as ${client.user?.tag}`);
});

client.on('interactionCreate', onInteractionCreate);

client.login(config.botToken);
