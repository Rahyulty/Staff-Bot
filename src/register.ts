import { REST, Routes, SlashCommandBuilder, ChannelType } from 'discord.js';
import { config } from './config';

const commands = [
    new SlashCommandBuilder()
        .setName('setup-request')
        .setDescription('Create a new HR request panel in a channel')
        .addStringOption(opt =>
            opt.setName('name').setDescription('Name for this request panel (e.g. "Demotion Request")').setRequired(true))
        .addChannelOption(opt =>
            opt.setName('request-channel').setDescription('Channel where the submit button will appear').addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addChannelOption(opt =>
            opt.setName('review-channel').setDescription('Channel where submissions are sent for review').addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addRoleOption(opt =>
            opt.setName('allowed-role').setDescription('Role allowed to submit requests').setRequired(true))
        .addChannelOption(opt =>
            opt.setName('ticket-category').setDescription('Category for ticket channels').addChannelTypes(ChannelType.GuildCategory).setRequired(true))
        .addChannelOption(opt =>
            opt.setName('log-channel').setDescription('Optional channel to log final outcomes').addChannelTypes(ChannelType.GuildText).setRequired(false))
        .setDefaultMemberPermissions(0),

    new SlashCommandBuilder()
        .setName('edit-panel')
        .setDescription('Edit an existing request panel')
        .addSubcommand(sub =>
            sub.setName('add-field')
                .setDescription('Add a form field to a panel')
                .addStringOption(opt => opt.setName('panel').setDescription('Panel name').setRequired(true))
                .addStringOption(opt => opt.setName('label').setDescription('Field label').setRequired(true))
                .addStringOption(opt =>
                    opt.setName('style').setDescription('Input style')
                        .addChoices({ name: 'Short (single line)', value: 'short' }, { name: 'Paragraph (multi-line)', value: 'paragraph' })
                        .setRequired(true))
                .addBooleanOption(opt => opt.setName('required').setDescription('Is this field required?').setRequired(true))
                .addStringOption(opt => opt.setName('placeholder').setDescription('Placeholder text').setRequired(false))
        )
        .addSubcommand(sub =>
            sub.setName('remove-field')
                .setDescription('Remove a form field from a panel')
                .addStringOption(opt => opt.setName('panel').setDescription('Panel name').setRequired(true))
                .addStringOption(opt => opt.setName('label').setDescription('Field label to remove').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('set-role')
                .setDescription('Change the allowed role for a panel')
                .addStringOption(opt => opt.setName('panel').setDescription('Panel name').setRequired(true))
                .addRoleOption(opt => opt.setName('role').setDescription('New allowed role').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('set-review-channel')
                .setDescription('Change the review channel for a panel')
                .addStringOption(opt => opt.setName('panel').setDescription('Panel name').setRequired(true))
                .addChannelOption(opt => opt.setName('channel').setDescription('New review channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('refresh')
                .setDescription('Re-send the button embed for a panel')
                .addStringOption(opt => opt.setName('panel').setDescription('Panel name').setRequired(true))
        )
        .setDefaultMemberPermissions(0),

    new SlashCommandBuilder()
        .setName('delete-panel')
        .setDescription('Delete a request panel')
        .addStringOption(opt => opt.setName('panel').setDescription('Panel name to delete').setRequired(true))
        .setDefaultMemberPermissions(0),

    new SlashCommandBuilder()
        .setName('list-panels')
        .setDescription('List all configured request panels')
        .setDefaultMemberPermissions(0),
];

async function register() {
    const rest = new REST({ version: '10' }).setToken(config.botToken);

    console.log('Registering slash commands...');
    await rest.put(
        Routes.applicationGuildCommands(config.clientId, config.guildId),
        { body: commands.map(c => c.toJSON()) },
    );
    console.log('Slash commands registered successfully.');
}

register().catch(console.error);
